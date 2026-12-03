import NextAuth from "next-auth";
import { NextResponse } from "next/server";
import {
  canAccessPath,
  defaultHomePathForRoles,
  isPublicRoute,
} from "@/core/auth/domain";
import { edgeAuthConfig } from "@/core/auth/edge-config";

const { auth } = NextAuth(edgeAuthConfig);

export default auth((request) => {
  const { pathname } = request.nextUrl;

  if (isPublicRoute(pathname)) {
    if (pathname === "/sign-in" && request.auth?.user?.id) {
      const target = defaultHomePathForRoles(request.auth.user.roles);
      return NextResponse.redirect(new URL(target, request.url));
    }
    return NextResponse.next();
  }

  const sessionUser = request.auth?.user;
  if (!sessionUser || !sessionUser.id) {
    const signInUrl = new URL("/sign-in", request.url);
    if (pathname !== "/") {
      signInUrl.searchParams.set("callbackUrl", pathname);
    }
    return NextResponse.redirect(signInUrl);
  }

  if (!canAccessPath(pathname, sessionUser.roles)) {
    const fallback = defaultHomePathForRoles(sessionUser.roles);
    return NextResponse.redirect(new URL(fallback, request.url));
  }

  return NextResponse.next();
});

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
