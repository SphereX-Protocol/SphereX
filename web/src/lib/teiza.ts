export const TEIZA_DEVNET = {
  chainId: 36854461,
  chainIdHex: "0x23257bd",
  name: "TEIZA Devnet",
  rpcUrl: "https://rpc.devnet.teiza.com",
  explorerUrl: "https://explorer.devnet.teiza.com",
  docsUrl: "https://teiza.gitbook.io/teiza",
  faucetUrl: "https://teiza.com",
  nativeCurrency: {
    name: "TEIZA Test Token",
    symbol: "TTT",
    decimals: 18,
  },
} as const;

export interface TeizaNetworkStatus {
  ok: boolean;
  chainId: number;
  chainIdHex: string;
  blockNumber: number;
  latencyMs: number;
  rpcUrl: string;
  fetchedAt: string;
}

export interface TeizaAccountSummary {
  ok: boolean;
  address: string;
  chainId: number;
  balanceWei: string;
  balanceFormatted: string;
  balanceNumber: number;
  txCount: number;
  isContract: boolean;
  recentTxCount: number;
  explorerOk: boolean;
  fetchedAt: string;
}

async function rpcCall<T>(method: string, params: unknown[], timeoutMs = 2500): Promise<T> {
  const rpcUrl = process.env.TEIZA_DEVNET_RPC || TEIZA_DEVNET.rpcUrl;
  const res = await fetch(rpcUrl, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      accept: "application/json",
      "user-agent": "SphereX/1.0",
    },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
    signal: AbortSignal.timeout(timeoutMs),
    cache: "no-store",
  });

  if (!res.ok) {
    throw new Error(`TEIZA RPC HTTP ${res.status}`);
  }
  const json = (await res.json()) as { result?: T; error?: { message?: string } };
  if (json.error) {
    throw new Error(json.error.message || "RPC Error");
  }
  return json.result as T;
}

function formatEtherSimple(wei: bigint): string {
  const divisor = 10n ** 18n;
  const whole = wei / divisor;
  const frac = ((wei % divisor) * 10_000n) / divisor;
  const fracStr = frac.toString().padStart(4, "0").replace(/0+$/, "");
  return fracStr ? `${whole.toLocaleString()}.${fracStr}` : whole.toLocaleString();
}

export async function fetchTeizaDevnetStatus(timeoutMs = 2500): Promise<TeizaNetworkStatus> {
  const rpcUrl = process.env.TEIZA_DEVNET_RPC || TEIZA_DEVNET.rpcUrl;
  const start = Date.now();
  try {
    const blockHex = await rpcCall<string>("eth_blockNumber", [], timeoutMs);
    return {
      ok: true,
      chainId: TEIZA_DEVNET.chainId,
      chainIdHex: TEIZA_DEVNET.chainIdHex,
      blockNumber: parseInt(blockHex || "0x0", 16),
      latencyMs: Date.now() - start,
      rpcUrl,
      fetchedAt: new Date().toISOString(),
    };
  } catch {
    return {
      ok: false,
      chainId: TEIZA_DEVNET.chainId,
      chainIdHex: TEIZA_DEVNET.chainIdHex,
      blockNumber: 0,
      latencyMs: Date.now() - start,
      rpcUrl,
      fetchedAt: new Date().toISOString(),
    };
  }
}

export async function fetchTeizaAccount(address: string): Promise<TeizaAccountSummary> {
  const fetchedAt = new Date().toISOString();
  try {
    const [balHex, nonceHex, codeHex] = await Promise.all([
      rpcCall<string>("eth_getBalance", [address, "latest"]),
      rpcCall<string>("eth_getTransactionCount", [address, "latest"]),
      rpcCall<string>("eth_getCode", [address, "latest"]),
    ]);

    const wei = BigInt(balHex || "0x0");
    const balanceNumber = Number(wei) / 1e18;
    const txCount = parseInt(nonceHex || "0x0", 16);
    const isContract = Boolean(codeHex && codeHex !== "0x");

    let recentTxCount = txCount;
    let explorerOk = false;

    try {
      const expRes = await fetch(
        `${TEIZA_DEVNET.explorerUrl}/api/v2/addresses/${encodeURIComponent(address)}/counters`,
        { signal: AbortSignal.timeout(4000), cache: "no-store" }
      );
      if (expRes.ok) {
        const expJson = (await expRes.json()) as { transactions_count?: string | number };
        if (expJson.transactions_count !== undefined) {
          recentTxCount = Number(expJson.transactions_count) || txCount;
          explorerOk = true;
        }
      }
    } catch {
      // Blockscout probe is optional enhancement
    }

    return {
      ok: true,
      address,
      chainId: TEIZA_DEVNET.chainId,
      balanceWei: wei.toString(),
      balanceFormatted: formatEtherSimple(wei),
      balanceNumber,
      txCount,
      isContract,
      recentTxCount,
      explorerOk,
      fetchedAt,
    };
  } catch {
    return {
      ok: false,
      address,
      chainId: TEIZA_DEVNET.chainId,
      balanceWei: "0",
      balanceFormatted: "0",
      balanceNumber: 0,
      txCount: 0,
      isContract: false,
      recentTxCount: 0,
      explorerOk: false,
      fetchedAt,
    };
  }
}
