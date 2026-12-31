import { NextResponse } from "next/server";
import { z } from "zod";
import {
  createSessionToken,
  findDemoUserByEmail,
  SESSION_COOKIE_NAME,
} from "@/lib/auth";

const LoginSchema = z.object({
  email: z.string().email(),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = LoginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Valid @example.edu email is required." },
        { status: 400 }
      );
    }

    const user = findDemoUserByEmail(parsed.data.email);
    if (!user) {
      return NextResponse.json(
        {
          error:
            "Unknown demo account. Use maya.patel@example.edu (Marketing) or jordan.lee@example.edu (Admissions Advisor).",
        },
        { status: 401 }
      );
    }

    const token = createSessionToken(user);
    const response = NextResponse.json({ user });
    response.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    return response;
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }
}
