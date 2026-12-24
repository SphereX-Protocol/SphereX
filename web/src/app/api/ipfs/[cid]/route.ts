import { NextRequest, NextResponse } from "next/server";
import { isValidCid, readLocalIpfs } from "@/lib/ipfs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ cid: string }> }
) {
  const { cid } = await context.params;
  if (!isValidCid(cid)) {
    return NextResponse.json({ error: "Invalid CID" }, { status: 400 });
  }

  const local = await readLocalIpfs(cid);
  if (local) {
    return new NextResponse(new Uint8Array(local.bytes), {
      status: 200,
      headers: {
        "content-type": local.mimeType,
        "cache-control": "public, max-age=31536000, immutable",
      },
    });
  }

  const gateway = (
    process.env.NEXT_PUBLIC_IPFS_GATEWAY || "https://gateway.pinata.cloud/ipfs"
  ).replace(/\/+$/, "");

  try {
    const upstream = await fetch(`${gateway}/${cid}`, {
      signal: AbortSignal.timeout(10_000),
    });
    if (!upstream.ok) {
      return NextResponse.json({ error: "CID not found" }, { status: 404 });
    }
    const contentType = upstream.headers.get("content-type") || "application/octet-stream";
    const buf = await upstream.arrayBuffer();
    return new NextResponse(new Uint8Array(buf), {
      status: 200,
      headers: {
        "content-type": contentType,
        "cache-control": "public, max-age=31536000, immutable",
      },
    });
  } catch {
    return NextResponse.json({ error: "CID not found locally or via gateway" }, { status: 404 });
  }
}
