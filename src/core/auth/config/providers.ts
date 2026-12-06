import bcrypt from "bcryptjs";
import type { NextAuthConfig } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import { AccountStatus } from "@prisma/client";
import { getAuthConfig } from "@/core/config/app-config";
import { prisma } from "@/core/db/prisma";
import { normalizeEmail } from "../domain";

async function authorizeCredentials(
  credentials: Partial<Record<"email" | "password", unknown>> | undefined,
) {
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
}

export function buildProviders(): NextAuthConfig["providers"] {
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
        authorize: authorizeCredentials,
      }),
    );
  }

  return providers;
}
