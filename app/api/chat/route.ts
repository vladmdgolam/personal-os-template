import { NextRequest, NextResponse } from "next/server";
import { Recipient, Message } from "@/types/messages";
import { initialContacts } from "@/data/messages/initial-contacts";
import { getConversationState } from "@/lib/messages/temporal-context";
import {
  applyRateLimitHeaders,
  applySessionCookie,
  checkRateLimit,
  getClientIdentity,
  parseJsonBodyWithLimit,
  pickMostConstrainedRateLimit,
} from "@/lib/server/request-security";

export const maxDuration = 14;

const CHAT_MAX_BODY_BYTES = 128 * 1024;
const CHAT_MAX_RECIPIENTS = 4;
const CHAT_MAX_RECIPIENT_NAME_CHARS = 80;
const CHAT_MAX_MESSAGES = 60;
const CHAT_MAX_MESSAGE_CHARS = 1200;
const CHAT_MAX_TOTAL_MESSAGE_CHARS = 12000;
const CHAT_RATE_LIMIT_SESSION = { scope: "chat_session", limit: 30, windowMs: 60_000 } as const;
const CHAT_RATE_LIMIT_IP = { scope: "chat_ip", limit: 120, windowMs: 60_000 } as const;

// Canned phrasebook used by the stub responder. Replace the body of
// pickActions() with a real LLM call once you wire up a provider — the response
// shape (`{ actions: [...] }`) is what the messages app expects either way.
const GENERIC_OPENERS = [
  "interesting",
  "ha, fair",
  "say more",
  "hmm",
  "ok yeah",
  "totally",
  "right right",
  "love that",
];

const GENERIC_CLOSERS = [
  "what made you think of that?",
  "what's your take?",
  "curious where you're going with this",
  "tell me more",
  "and then?",
];

const REACTIONS = ["heart", "like", "laugh", "emphasize"] as const;

function pickRandom<T>(items: readonly T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

function bioSnippet(name: string): string | null {
  const contact = initialContacts.find((c) => c.name === name);
  if (!contact?.bio) return null;
  // Just the first sentence so the canned reply stays short.
  const firstSentence = contact.bio.split(/\.\s/)[0];
  return firstSentence.length > 0 ? firstSentence : null;
}

function buildOneOnOneActions(recipient: Recipient) {
  const opener = pickRandom(GENERIC_OPENERS);
  const closer = pickRandom(GENERIC_CLOSERS);
  const bio = bioSnippet(recipient.name);

  const messages = bio
    ? [opener, `${bio.toLowerCase()}, so ${closer}`]
    : [opener, closer];

  const action: Record<string, unknown> = {
    action: "respond",
    participant: recipient.name,
    messages,
  };

  if (Math.random() < 0.25) {
    action.reaction = pickRandom(REACTIONS);
  }

  return [action];
}

function buildGroupActions(
  recipients: Recipient[],
  state: { lastSpeaker: string | null; messagesSinceHuman: number }
) {
  // After several AI turns in a row, hand the mic back to the human.
  if (state.messagesSinceHuman >= 3) {
    return [{ action: "wait" }];
  }

  const eligible = state.lastSpeaker && state.lastSpeaker !== "me"
    ? recipients.filter((r) => r.name !== state.lastSpeaker)
    : recipients;

  const speaker = (eligible.length > 0 ? eligible : recipients)[
    Math.floor(Math.random() * (eligible.length > 0 ? eligible.length : recipients.length))
  ];

  const opener = pickRandom(GENERIC_OPENERS);
  const closer = pickRandom(GENERIC_CLOSERS);
  const bio = bioSnippet(speaker.name);

  const messages = bio
    ? [opener, `${bio.toLowerCase()} — ${closer}`]
    : [opener, closer];

  const action: Record<string, unknown> = {
    action: "respond",
    participant: speaker.name,
    messages,
  };

  if (Math.random() < 0.2) {
    action.reaction = pickRandom(REACTIONS);
  }

  return [action];
}

function pickActions(
  recipients: Recipient[],
  messages: Message[],
  isOneOnOne: boolean
) {
  if (recipients.length === 0) return [{ action: "wait" }];

  const state = getConversationState(messages);

  if (isOneOnOne) {
    return buildOneOnOneActions(recipients[0]);
  }

  return buildGroupActions(recipients, state);
}

export async function POST(req: NextRequest) {
  const identity = getClientIdentity(req);
  const sessionRateLimit = checkRateLimit(identity.sessionId, CHAT_RATE_LIMIT_SESSION);
  const ipRateLimit = checkRateLimit(identity.ip, CHAT_RATE_LIMIT_IP);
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
        actions: [{ action: "wait" }],
        degraded: true,
        reason: "rate_limited",
        retryAfterSeconds,
      },
      { status: 200 },
      blockedRateLimit
    );
    response.headers.set("Retry-After", retryAfterSeconds.toString());
    return response;
  }

  try {
    const parsedBody = await parseJsonBodyWithLimit<Record<string, unknown>>(
      req,
      CHAT_MAX_BODY_BYTES
    );

    if (!parsedBody.ok) {
      if (parsedBody.reason === "too_large") {
        return jsonResponse(
          {
            actions: [{ action: "wait" }],
            degraded: true,
            reason: "payload_too_large",
          },
          { status: 200 }
        );
      }
      return jsonResponse({ error: "Invalid JSON body" }, { status: 400 });
    }

    const {
      recipients: recipientsRaw,
      messages: messagesRaw,
      isOneOnOne: isOneOnOneRaw = false,
    } = parsedBody.body;

    if (Array.isArray(recipientsRaw) && recipientsRaw.length > CHAT_MAX_RECIPIENTS) {
      return jsonResponse(
        { error: `Too many recipients (max ${CHAT_MAX_RECIPIENTS})` },
        { status: 400 }
      );
    }

    const isRecipientLike = (value: unknown): value is Recipient => {
      if (!value || typeof value !== "object") return false;
      const maybeName = (value as { name?: unknown }).name;
      return (
        typeof maybeName === "string" &&
        maybeName.trim().length > 0 &&
        maybeName.trim().length <= CHAT_MAX_RECIPIENT_NAME_CHARS
      );
    };

    const recipients = (Array.isArray(recipientsRaw) ? recipientsRaw : []).filter(
      isRecipientLike
    );

    if (recipients.length === 0) {
      return jsonResponse(
        { error: "Missing or invalid recipients" },
        { status: 400 }
      );
    }

    if (Array.isArray(messagesRaw) && messagesRaw.length > CHAT_MAX_MESSAGES) {
      return jsonResponse(
        { error: `Too many messages (max ${CHAT_MAX_MESSAGES})` },
        { status: 400 }
      );
    }

    const isMessageLike = (value: unknown): value is Message => {
      if (!value || typeof value !== "object") return false;
      const v = value as { sender?: unknown; content?: unknown };
      return (
        typeof v.sender === "string" &&
        typeof v.content === "string" &&
        v.content.length <= CHAT_MAX_MESSAGE_CHARS
      );
    };

    const messages = (Array.isArray(messagesRaw) ? messagesRaw : []).filter(
      isMessageLike
    );

    const totalMessageChars = messages.reduce(
      (sum, message) => sum + message.content.length,
      0
    );
    if (totalMessageChars > CHAT_MAX_TOTAL_MESSAGE_CHARS) {
      return jsonResponse(
        { error: `Message content too large (max ${CHAT_MAX_TOTAL_MESSAGE_CHARS} chars total)` },
        { status: 400 }
      );
    }

    const isOneOnOne = isOneOnOneRaw === true && recipients.length === 1;

    // Simulate the natural latency of an LLM call so the typing indicator
    // gets a chance to show up.
    await new Promise((resolve) => setTimeout(resolve, 600 + Math.random() * 700));

    const actions = pickActions(recipients, messages, isOneOnOne);
    return jsonResponse({ actions });
  } catch (error) {
    console.error("Error:", error);
    return jsonResponse(
      {
        error: "Failed to generate message",
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}
