import { NextRequest, NextResponse } from "next/server";
import { isAddress, verifyMessage } from "viem";
import { checkRateLimit } from "@/lib/rateLimit";
import {
  clearSessionCookie,
  createSessionToken,
  getSessionFromRequest,
  setSessionCookie,
} from "@/lib/session";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const session = await getSessionFromRequest(req);
  if (!session) {
    return NextResponse.json({ authenticated: false, address: null });
  }
  return NextResponse.json({
    authenticated: true,
    address: session.address,
    expiresAt: new Date(session.exp * 1000).toISOString(),
  });
}

export async function POST(req: NextRequest) {
  const rl = checkRateLimit(req, "siwe-verify", 20, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { verified: false, error: "Too many sign-in attempts. Please wait a minute." },
      { status: 429 }
    );
  }

  try {
    const body = (await req.json()) as {
      address?: string;
      message?: string;
      signature?: string;
    };

    const address = body.address ?? "";
    const message = body.message ?? "";
    const signature = body.signature ?? "";

    if (!isAddress(address) || !message || !signature.startsWith("0x")) {
      return NextResponse.json({ verified: false, error: "Invalid signature payload" }, { status: 400 });
    }

    const ok = await verifyMessage({
      address,
      message,
      signature: signature as `0x${string}`,
    });

    if (!ok) {
      return NextResponse.json({ verified: false, error: "Signature mismatch" }, { status: 401 });
    }

    const token = await createSessionToken(address);
    const res = NextResponse.json({
      verified: true,
      address,
      verifiedAt: new Date().toISOString(),
    });
    setSessionCookie(res, token);
    return res;
  } catch (err) {
    return NextResponse.json(
      { verified: false, error: err instanceof Error ? err.message : "Verification error" },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true, authenticated: false });
  clearSessionCookie(res);
  return res;
}
