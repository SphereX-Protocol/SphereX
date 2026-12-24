import { NextRequest, NextResponse } from "next/server";
import { isAddress } from "viem";
import { TEIZA_DEVNET } from "@/lib/teiza";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { address?: string };
    const address = (body.address ?? "").trim();
    if (!isAddress(address)) {
      return NextResponse.json(
        { ok: false, error: "Enter a valid 0x contract address on TEIZA Devnet." },
        { status: 400 }
      );
    }

    const rpcRes = await fetch(TEIZA_DEVNET.rpcUrl, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "eth_getCode",
        params: [address, "latest"],
      }),
      signal: AbortSignal.timeout(4_000),
    });

    if (!rpcRes.ok) {
      return NextResponse.json(
        { ok: false, error: "TEIZA Devnet RPC did not respond." },
        { status: 502 }
      );
    }

    const data = (await rpcRes.json()) as { result?: string; error?: { message?: string } };
    if (data.error) {
      return NextResponse.json(
        { ok: false, error: data.error.message || "RPC error" },
        { status: 502 }
      );
    }

    const bytecode = typeof data.result === "string" ? data.result : "0x";
    const isContract = bytecode.length > 2 && bytecode !== "0x";
    const bytecodeBytes = isContract ? Math.floor((bytecode.length - 2) / 2) : 0;

    return NextResponse.json({
      ok: true,
      address,
      isContract,
      bytecodeBytes,
      explorerUrl: `${TEIZA_DEVNET.explorerUrl}/address/${address}`,
      chainId: TEIZA_DEVNET.chainId,
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Verification failed" },
      { status: 500 }
    );
  }
}
