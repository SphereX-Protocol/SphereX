import { NextRequest, NextResponse } from "next/server";
import { isAddress, verifyMessage } from "viem";

export async function POST(req: NextRequest) {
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

    return NextResponse.json({
      verified: true,
      address,
      verifiedAt: new Date().toISOString(),
    });
  } catch (err) {
    return NextResponse.json(
      { verified: false, error: err instanceof Error ? err.message : "Verification error" },
      { status: 500 }
    );
  }
}
