import { NextRequest, NextResponse } from "next/server";
import { verifySession, SESSION_COOKIE } from "@/lib/session";

export async function proxy(request: NextRequest) {
  const session = await verifySession(
    request.cookies.get(SESSION_COOKIE)?.value,
  );
  if (session) return NextResponse.next();

  const loginUrl = new URL("/login", request.url);
  loginUrl.searchParams.set(
    "next",
    `${request.nextUrl.pathname}${request.nextUrl.search}`,
  );
  return NextResponse.redirect(loginUrl);
}

export const config = {
  matcher: [
    "/dashboard",
    "/dashboard/:path*",
    "/my-learning",
    "/my-learning/:path*",
    "/opportunities",
    "/opportunities/:path*",
    "/certificates",
    "/certificates/:path*",
    "/digital-tools",
    "/digital-tools/:path*",
    "/webinars",
    "/webinars/:path*",
    "/settings",
    "/settings/:path*",
    "/support",
    "/support/:path*",
    "/faq",
    "/faq/:path*",
  ],
};
