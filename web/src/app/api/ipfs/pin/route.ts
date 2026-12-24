import { NextRequest, NextResponse } from "next/server";
import { pinJsonToIpfs } from "@/lib/ipfs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { payload?: unknown; name?: string };
    if (body.payload === undefined || body.payload === null) {
      return NextResponse.json({ ok: false, error: "Missing JSON payload" }, { status: 400 });
    }
    const serialized = JSON.stringify(body.payload);
    if (serialized.length > 512_000) {
      return NextResponse.json({ ok: false, error: "Payload too large (max 500 KB)" }, { status: 413 });
    }
    const result = await pinJsonToIpfs(body.payload, body.name || "spherex-metadata.json");
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Failed to pin JSON" },
      { status: 500 }
    );
  }
}
