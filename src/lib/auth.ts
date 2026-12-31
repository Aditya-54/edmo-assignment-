import crypto from "crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import type { SessionUser } from "@/types/domain";

export const SESSION_COOKIE_NAME = "edmo360_session";

export const DEMO_USERS: SessionUser[] = [
  {
    id: "usr_maya_marketing",
    email: "maya.patel@example.edu",
    name: "Maya Patel",
    role: "marketing",
    title: "Director of Enrollment Marketing",
  },
  {
    id: "usr_jordan_advisor",
    email: "jordan.lee@example.edu",
    name: "Jordan Lee",
    role: "admissions_advisor",
    title: "Admissions Advisor",
  },
];

function getSessionSecret(): string {
  const configured = process.env.SESSION_SECRET?.trim();
  if (configured && configured.length >= 16) return configured;
  // Local/test fallback only — production should always set SESSION_SECRET.
  return "edmo360-local-dev-secret-change-in-production";
}

function signPayload(payloadB64: string): string {
  return crypto
    .createHmac("sha256", getSessionSecret())
    .update(payloadB64)
    .digest("base64url");
}

export function createSessionToken(user: SessionUser): string {
  const payload = {
    sub: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    title: user.title,
    iat: Date.now(),
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload), "utf8").toString(
    "base64url"
  );
  const sig = signPayload(payloadB64);
  return `${payloadB64}.${sig}`;
}

export function verifySessionToken(token: string | undefined): SessionUser | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payloadB64, providedSig] = parts;
  if (!payloadB64 || !providedSig) return null;

  const expectedSig = signPayload(payloadB64);
  const a = Buffer.from(providedSig, "utf8");
  const b = Buffer.from(expectedSig, "utf8");
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(payloadB64, "base64url").toString("utf8")
    ) as {
      sub?: string;
      email?: string;
      name?: string;
      role?: string;
      title?: string;
    };
    if (
      !parsed.sub ||
      !parsed.email ||
      !parsed.name ||
      (parsed.role !== "marketing" && parsed.role !== "admissions_advisor")
    ) {
      return null;
    }
    return {
      id: parsed.sub,
      email: parsed.email,
      name: parsed.name,
      role: parsed.role,
      title: parsed.title ?? "",
    };
  } catch {
    return null;
  }
}

export function findDemoUserByEmail(email: string): SessionUser | null {
  const normalized = email.trim().toLowerCase();
  return DEMO_USERS.find((u) => u.email.toLowerCase() === normalized) ?? null;
}

export async function getCurrentUser(): Promise<SessionUser | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE_NAME)?.value;
  return verifySessionToken(token);
}

export function authorizeMarketingUser(
  user: SessionUser | null
):
  | { ok: true; user: SessionUser }
  | { ok: false; response: NextResponse } {
  if (!user) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          error: "Authentication required. Please sign in as a Marketing user.",
          code: "UNAUTHENTICATED",
        },
        { status: 401 }
      ),
    };
  }

  if (user.role !== "marketing") {
    return {
      ok: false,
      response: NextResponse.json(
        {
          error:
            "Access denied. Admissions Advisors cannot access the Campaign Planner.",
          code: "FORBIDDEN_ROLE",
          role: user.role,
        },
        { status: 403 }
      ),
    };
  }

  return { ok: true, user };
}

export async function requireMarketingUser() {
  const user = await getCurrentUser();
  return authorizeMarketingUser(user);
}
