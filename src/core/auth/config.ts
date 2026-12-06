import NextAuth, { type DefaultSession } from "next-auth";
import type { UserRole } from "@prisma/client";
import { authCallbacks } from "./config/callbacks";
import { buildProviders } from "./config/providers";
import { edgeAuthConfig } from "./edge-config";

declare module "next-auth" {
  interface Session {
    user: { id: string; roles: UserRole[] } & DefaultSession["user"];
  }
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...edgeAuthConfig,
  providers: buildProviders(),
  callbacks: authCallbacks,
});
