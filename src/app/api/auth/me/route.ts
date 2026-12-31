import { NextResponse } from "next/server";
import { DEMO_USERS, getCurrentUser } from "@/lib/auth";

export async function GET() {
  const user = await getCurrentUser();
  return NextResponse.json({ user, demoUsers: DEMO_USERS });
}
