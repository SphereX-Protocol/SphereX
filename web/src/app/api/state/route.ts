import { NextRequest, NextResponse } from "next/server";
import { readSharedState, writeSharedState } from "@/lib/cloudflareStore";
import { checkRateLimit } from "@/lib/rateLimit";
import { getSessionFromRequest } from "@/lib/session";

export const dynamic = "force-dynamic";

const MAX_STATE_BYTES = 2 * 1024 * 1024; // 2 MB

export async function GET() {
  const result = await readSharedState();
  return NextResponse.json({
    ok: true,
    ...result,
  });
}

export async function PUT(req: NextRequest) {
  const rl = checkRateLimit(req, "state-write", 30, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { ok: false, error: "Too many state updates. Please slow down." },
      { status: 429 }
    );
  }

  if (process.env.REQUIRE_SIWE_AUTH === "true") {
    const session = await getSessionFromRequest(req);
    if (!session) {
      return NextResponse.json(
        { ok: false, error: "SIWE session required to write shared state." },
        { status: 401 }
      );
    }
  }

  try {
    const text = await req.text();
    if (text.length > MAX_STATE_BYTES) {
      return NextResponse.json(
        { ok: false, error: "State payload exceeds 2 MB limit." },
        { status: 413 }
      );
    }
    const parsed = JSON.parse(text) as {
      builders?: unknown[];
      opportunities?: unknown[];
      receipts?: unknown[];
    };
    if (
      !parsed ||
      !Array.isArray(parsed.builders) ||
      !Array.isArray(parsed.opportunities) ||
      !Array.isArray(parsed.receipts)
    ) {
      return NextResponse.json(
        { ok: false, error: "Invalid SphereX state structure." },
        { status: 400 }
      );
    }

    const saved = await writeSharedState(parsed);
    return NextResponse.json({ ok: true, ...saved });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Failed to save state" },
      { status: 500 }
    );
  }
}
