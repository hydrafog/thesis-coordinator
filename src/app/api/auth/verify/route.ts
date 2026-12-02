import { NextResponse } from "next/server";
import { AccountStatus } from "@prisma/client";
import { prisma } from "@/core/db/prisma";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const token = url.searchParams.get("token")?.trim();

  if (!token) {
    return NextResponse.redirect(new URL("/onboarding?verified=invalid", url));
  }

  const record = await prisma.verificationToken.findUnique({
    where: { token },
  });

  if (!record || record.expires.getTime() < Date.now()) {
    if (record) {
      await prisma.verificationToken.delete({ where: { token } });
    }
    return NextResponse.redirect(new URL("/onboarding?verified=expired", url));
  }

  await prisma.$transaction([
    prisma.user.updateMany({
      where: { email: record.identifier },
      data: {
        emailVerified: new Date(),
        status: AccountStatus.ACTIVE,
      },
    }),
    prisma.verificationToken.delete({
      where: { token: record.token },
    }),
  ]);

  return NextResponse.redirect(new URL("/onboarding?verified=1", url));
}
