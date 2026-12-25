import { NextRequest, NextResponse } from "next/server";
import { keccak256, toHex } from "viem";
import { checkRateLimit } from "@/lib/rateLimit";
import { createSessionToken, setSessionCookie } from "@/lib/session";

export const dynamic = "force-dynamic";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const OTP_TTL_MS = 10 * 60 * 1000; // 10 minutes
const DISPOSABLE_DOMAINS = new Set([
  "mailinator.com",
  "tempmail.com",
  "guerrillamail.com",
  "10minutemail.com",
  "yopmail.com",
  "sharklasers.com",
  "trashmail.com",
  "throwawaymail.com",
]);

const DEV_SECRET = "spherex-dev-otp-secret-change-in-prod";

function getSecret(): string {
  const secret = process.env.SESSION_SECRET;
  if (!secret && process.env.EMAIL_AUTH_STRICT === "true") {
    throw new Error("SESSION_SECRET must be configured in strict mode.");
  }
  return secret || DEV_SECRET;
}

function canonicalizeEmail(raw: string): string {
  const trimmed = raw.toLowerCase().trim();
  const [local, domain] = trimmed.split("@");
  if (!local || !domain) return trimmed;
  if (domain === "gmail.com" || domain === "googlemail.com") {
    const cleanLocal = local.split("+")[0].replace(/\./g, "");
    return `${cleanLocal}@gmail.com`;
  }
  return `${local.split("+")[0]}@${domain}`;
}

async function hmacHex(input: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(getSecret()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = new Uint8Array(
    await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(input))
  );
  return Array.from(sig, (b) => b.toString(16).padStart(2, "0")).join("");
}

function deriveEmbeddedAddress(email: string): string {
  const canonical = canonicalizeEmail(email);
  const hash = keccak256(toHex(`spherex:email:${canonical}`));
  return `0x${hash.slice(-40)}`;
}

async function generateDeterministicCode(email: string, windowSlot: number): Promise<string> {
  const mac = await hmacHex(`${email.toLowerCase().trim()}|${windowSlot}`);
  const num = parseInt(mac.slice(0, 8), 16) % 1_000_000;
  return String(num).padStart(6, "0");
}

export async function POST(req: NextRequest) {
  const rl = checkRateLimit(req, "email-auth", 20, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { ok: false, error: "Too many sign-in attempts. Please wait a minute." },
      { status: 429 }
    );
  }

  try {
    const body = (await req.json()) as {
      action?: "send-code" | "verify-code";
      email?: string;
      code?: string;
      challenge?: string;
    };

    const email = (body.email ?? "").trim().toLowerCase();
    if (!EMAIL_RE.test(email)) {
      return NextResponse.json(
        { ok: false, error: "Enter a valid email address." },
        { status: 400 }
      );
    }
    const domain = email.split("@")[1] ?? "";
    if (DISPOSABLE_DOMAINS.has(domain)) {
      return NextResponse.json(
        { ok: false, error: "Disposable email addresses are not allowed." },
        { status: 400 }
      );
    }

    if (body.action === "send-code") {
      const expiresAt = Date.now() + OTP_TTL_MS;
      const slot = Math.floor(Date.now() / OTP_TTL_MS);
      const code = await generateDeterministicCode(email, slot);
      const challengeSig = await hmacHex(`otp|${email}|${slot}|${expiresAt}`);
      const challenge = `${slot}.${expiresAt}.${challengeSig}`;

      return NextResponse.json({
        ok: true,
        email,
        challenge,
        expiresAt: new Date(expiresAt).toISOString(),
        // Pilot preview code returned when no outbound SMTP provider (e.g. Resend / Cloudflare Email) is wired.
        demoCode: process.env.EMAIL_AUTH_STRICT === "true" ? undefined : code,
      });
    }

    if (body.action === "verify-code") {
      const code = (body.code ?? "").replace(/\s+/g, "");
      const challenge = body.challenge ?? "";
      if (!/^\d{6}$/.test(code) || !challenge) {
        return NextResponse.json(
          { ok: false, error: "Enter the 6-digit verification code." },
          { status: 400 }
        );
      }

      const [slotStr, expStr, sig] = challenge.split(".");
      const slot = Number(slotStr);
      const expiresAt = Number(expStr);
      if (!Number.isFinite(slot) || !Number.isFinite(expiresAt) || !sig) {
        return NextResponse.json({ ok: false, error: "Invalid challenge." }, { status: 400 });
      }
      if (Date.now() > expiresAt) {
        return NextResponse.json(
          { ok: false, error: "Code expired. Request a new code." },
          { status: 401 }
        );
      }

      const expectedSig = await hmacHex(`otp|${email}|${slot}|${expiresAt}`);
      if (expectedSig !== sig) {
        return NextResponse.json({ ok: false, error: "Invalid verification challenge." }, { status: 401 });
      }

      const expectedCode = await generateDeterministicCode(email, slot);
      if (code !== expectedCode) {
        return NextResponse.json({ ok: false, error: "Incorrect 6-digit code." }, { status: 401 });
      }

      const address = deriveEmbeddedAddress(email);
      const verifiedAt = new Date().toISOString();
      const token = await createSessionToken(address);

      const res = NextResponse.json({
        ok: true,
        email,
        address,
        verifiedAt,
      });
      setSessionCookie(res, token);
      return res;
    }

    return NextResponse.json({ ok: false, error: "Invalid action." }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Email sign-in error" },
      { status: 500 }
    );
  }
}
