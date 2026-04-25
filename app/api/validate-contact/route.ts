import { NextRequest, NextResponse } from "next/server";
import {
  applyRateLimitHeaders,
  applySessionCookie,
  checkRateLimit,
  getClientIdentity,
  parseJsonBodyWithLimit,
  pickMostConstrainedRateLimit,
} from "@/lib/server/request-security";

const VALIDATE_CONTACT_MAX_BODY_BYTES = 4 * 1024;
const VALIDATE_RATE_LIMIT_SESSION = {
  scope: "validate_contact_session",
  limit: 15,
  windowMs: 60_000,
} as const;
const VALIDATE_RATE_LIMIT_IP = {
  scope: "validate_contact_ip",
  limit: 60,
  windowMs: 60_000,
} as const;

// A name is anything that looks like a person's name: letters (incl. accents),
// spaces, apostrophes, periods, and hyphens. 1–80 chars after trim.
// Replace this with a real LLM check (or your own validator) if you need more
// nuanced filtering.
const NAME_PATTERN = /^[\p{L}][\p{L}\p{M}'\-. ]{0,79}$/u;

function validateName(name: string): { validation: boolean; reason?: string } {
  const trimmed = name.trim();
  if (trimmed.length === 0) {
    return { validation: false, reason: "Name is required." };
  }
  if (trimmed.length > 80) {
    return { validation: false, reason: "Name must be 80 characters or fewer." };
  }
  if (!NAME_PATTERN.test(trimmed)) {
    return {
      validation: false,
      reason: "Name should only contain letters, spaces, hyphens, apostrophes, or periods.",
    };
  }
  return { validation: true };
}

export async function POST(req: NextRequest) {
  const identity = getClientIdentity(req);
  const sessionRateLimit = checkRateLimit(
    identity.sessionId,
    VALIDATE_RATE_LIMIT_SESSION
  );
  const ipRateLimit = checkRateLimit(identity.ip, VALIDATE_RATE_LIMIT_IP);
  const activeRateLimit = pickMostConstrainedRateLimit([
    sessionRateLimit,
    ipRateLimit,
  ]);

  const jsonResponse = (
    body: unknown,
    init?: ResponseInit,
    rateLimit = activeRateLimit
  ) => {
    const response = NextResponse.json(body, init);
    applyRateLimitHeaders(response.headers, rateLimit);
    applySessionCookie(response, identity);
    return response;
  };

  if (!sessionRateLimit.allowed || !ipRateLimit.allowed) {
    const blockedRateLimit = !sessionRateLimit.allowed
      ? sessionRateLimit
      : ipRateLimit;
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil(blockedRateLimit.retryAfterMs / 1000)
    );
    const response = jsonResponse(
      {
        validation: false,
        error: "Too many requests. Please try again shortly.",
      },
      { status: 429 },
      blockedRateLimit
    );
    response.headers.set("Retry-After", retryAfterSeconds.toString());
    return response;
  }

  try {
    const parsedBody = await parseJsonBodyWithLimit<Record<string, unknown>>(
      req,
      VALIDATE_CONTACT_MAX_BODY_BYTES
    );

    if (!parsedBody.ok) {
      if (parsedBody.reason === "too_large") {
        return jsonResponse(
          { validation: false, error: "Request body too large" },
          { status: 413 }
        );
      }
      return jsonResponse(
        { validation: false, error: "Invalid JSON body" },
        { status: 400 }
      );
    }

    const name = parsedBody.body.name;
    if (typeof name !== "string") {
      return jsonResponse(
        { validation: false, error: "name must be a string" },
        { status: 400 }
      );
    }

    return jsonResponse(validateName(name));
  } catch (error) {
    console.error("Error in validate-contact route:", error);
    return jsonResponse(
      { validation: false, error: String(error) },
      { status: 500 }
    );
  }
}
