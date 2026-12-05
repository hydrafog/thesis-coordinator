import { randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import NextAuth, { type DefaultSession, type NextAuthConfig } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import { AccountStatus, UserRole } from "@prisma/client";
import { getAppUrl, getAuthConfig } from "@/core/config/app-config";
import { prisma } from "@/core/db/prisma";
import { registrationConfirmation } from "@/core/mail/templates";
import { sendMail } from "@/core/mail/transport";
import {
  inferInitialRoleFromEmail,
  isAllowedUniversityEmail,
  normalizeEmail,
} from "./domain";
import { edgeAuthConfig } from "./edge-config";

declare module "next-auth" {
  interface Session {
    user: { id: string; roles: UserRole[] } & DefaultSession["user"];
  }
}

const VERIFICATION_TTL_MS = 24 * 60 * 60 * 1000;

async function issueRegistrationConfirmation(
  email: string,
  recipientName: string,
): Promise<void> {
  const token = randomBytes(24).toString("hex");
  const expires = new Date(Date.now() + VERIFICATION_TTL_MS);

  await prisma.verificationToken.create({
    data: {
      identifier: email,
      token,
      expires,
    },
  });

  const verifyUrl = `${getAppUrl()}/api/auth/verify?token=${encodeURIComponent(token)}`;
  const template = registrationConfirmation({ recipientName, verifyUrl });
  await sendMail({
    to: email,
    subject: template.subject,
    text: template.text,
  });
}

function buildProviders(): NextAuthConfig["providers"] {
  const authConfig = getAuthConfig();
  const providers: NextAuthConfig["providers"] = [];

  if (authConfig.googleClientId && authConfig.googleClientSecret) {
    providers.push(
      Google({
        clientId: authConfig.googleClientId,
        clientSecret: authConfig.googleClientSecret,
      }),
    );
  }

  if (authConfig.demoAuthEnabled) {
    providers.push(
      Credentials({
        id: "credentials",
        name: "Demonstration account",
        credentials: {
          email: { label: "Email", type: "email" },
          password: { label: "Password", type: "password" },
        },
        async authorize(credentials) {
          const emailRaw = credentials?.email;
          const passwordRaw = credentials?.password;
          if (typeof emailRaw !== "string" || typeof passwordRaw !== "string") {
            return null;
          }
          const email = normalizeEmail(emailRaw);
          if (!email || !passwordRaw) {
            return null;
          }

          const user = await prisma.user.findUnique({
            where: { email },
            include: { roles: { select: { role: true } } },
          });
          if (!user || !user.hashedPassword) {
            return null;
          }
          if (user.status !== AccountStatus.ACTIVE) {
            return null;
          }

          const valid = await bcrypt.compare(passwordRaw, user.hashedPassword);
          if (!valid) {
            return null;
          }

          return {
            id: user.id,
            email: user.email,
            name: user.name,
            image: user.image,
            roles: user.roles.map((entry) => entry.role),
          };
        },
      }),
    );
  }

  return providers;
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...edgeAuthConfig,
  providers: buildProviders(),
  callbacks: {
    async signIn({ user, account }) {
      if (!account) {
        return false;
      }
      if (account.provider === "credentials") {
        return Boolean(user.id);
      }

      if (account.provider === "google") {
        const email = user.email ? normalizeEmail(user.email) : "";
        const authConfig = getAuthConfig();
        if (
          !email ||
          !isAllowedUniversityEmail(email, authConfig.allowedDomains)
        ) {
          return false;
        }

        const existing = await prisma.user.findUnique({
          where: { email },
          include: { roles: { select: { role: true } } },
        });

        if (existing) {
          if (existing.status === AccountStatus.SUSPENDED) {
            return false;
          }
          user.id = existing.id;
          (user as { roles?: UserRole[] }).roles = existing.roles.map(
            (entry) => entry.role,
          );
          return true;
        }

        const initialRole = inferInitialRoleFromEmail(email);
        const created = await prisma.user.create({
          data: {
            email,
            name: user.name ?? email.split("@")[0],
            image: user.image,
            status: AccountStatus.ACTIVE,
            roles: {
              create: { role: initialRole },
            },
          },
          include: { roles: { select: { role: true } } },
        });

        user.id = created.id;
        (user as { roles?: UserRole[] }).roles = created.roles.map(
          (entry) => entry.role,
        );

        await issueRegistrationConfirmation(
          created.email,
          created.name ?? created.email,
        );
        return true;
      }

      return false;
    },
    async jwt({ token, user }) {
      if (user) {
        if (user.id) {
          token.sub = user.id;
        }
        const candidateRoles = (user as { roles?: UserRole[] }).roles;
        if (Array.isArray(candidateRoles)) {
          token["roles"] = candidateRoles;
        }
      }
      if (token.sub && !Array.isArray(token["roles"])) {
        const account = await prisma.user.findUnique({
          where: { id: token.sub },
          select: { status: true, roles: { select: { role: true } } },
        });
        token["roles"] =
          account && account.status === AccountStatus.ACTIVE
            ? account.roles.map((entry) => entry.role)
            : [];
      }
      return token;
    },
    async session(params) {
      const userId = "token" in params ? params.token.sub : undefined;
      const account = userId
        ? await prisma.user.findUnique({
            where: { id: userId },
            select: {
              name: true,
              email: true,
              image: true,
              status: true,
              roles: { select: { role: true } },
            },
          })
        : null;
      const active =
        account !== null && account.status === AccountStatus.ACTIVE;
      return {
        expires: new Date(params.session.expires).toISOString(),
        user: {
          ...params.session.user,
          name: active ? (account.name ?? params.session.user?.name) : null,
          email: active ? account.email : "",
          image: active ? account.image : null,
          id: active && userId ? userId : "",
          roles: active ? account.roles.map((entry) => entry.role) : [],
        },
      };
    },
  },
});
