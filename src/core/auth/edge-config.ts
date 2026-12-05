import type { NextAuthConfig } from "next-auth";
import type { UserRole } from "@prisma/client";

export const edgeAuthConfig: NextAuthConfig = {
  providers: [],
  trustHost: true,
  session: { strategy: "jwt" },
  pages: {
    signIn: "/sign-in",
  },
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        if (user.id) {
          token.sub = user.id;
        }
        const candidateRoles = (user as { roles?: UserRole[] }).roles;
        if (Array.isArray(candidateRoles)) {
          token["roles"] = candidateRoles;
        }
      }
      return token;
    },
    session({ session, token }) {
      const roles = Array.isArray(token["roles"])
        ? (token["roles"] as UserRole[])
        : [];
      return {
        ...session,
        user: {
          ...session.user,
          id: typeof token.sub === "string" ? token.sub : "",
          roles,
        },
      };
    },
  },
};
