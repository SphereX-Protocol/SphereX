import { createPublicClient, http, isAddress, type Address } from "viem";
import {
  HAS_LIVE_CONTRACTS,
  SPHEREX_CONTRACTS,
  SPHEREX_CREDENTIALS_ABI,
  SPHEREX_ESCROW_ABI,
  SPHEREX_IDENTITY_ABI,
} from "./contracts";
import { TEIZA_DEVNET } from "./teiza";
import { teizaDevnetChain } from "./onchainWrite";

export const teizaPublicClient = createPublicClient({
  chain: teizaDevnetChain,
  transport: http(TEIZA_DEVNET.rpcUrl, { timeout: 4_000 }),
});

export async function readBuilderOnChain(address: string): Promise<{
  did: string | null;
  tier: number | null;
  badgeCount: number | null;
} | null> {
  if (!HAS_LIVE_CONTRACTS || !SPHEREX_CONTRACTS.identity || !SPHEREX_CONTRACTS.credentials) {
    return null;
  }
  if (!isAddress(address)) return null;

  try {
    const addr = address as Address;
    const [did, tier, badgeCount] = await Promise.all([
      teizaPublicClient.readContract({
        address: SPHEREX_CONTRACTS.identity,
        abi: SPHEREX_IDENTITY_ABI,
        functionName: "didOf",
        args: [addr],
      }),
      teizaPublicClient.readContract({
        address: SPHEREX_CONTRACTS.identity,
        abi: SPHEREX_IDENTITY_ABI,
        functionName: "tierOf",
        args: [addr],
      }),
      teizaPublicClient.readContract({
        address: SPHEREX_CONTRACTS.credentials,
        abi: SPHEREX_CREDENTIALS_ABI,
        functionName: "balanceOf",
        args: [addr],
      }),
    ]);

    return {
      did: typeof did === "string" && did.length > 0 ? did : null,
      tier: Number(tier),
      badgeCount: Number(badgeCount),
    };
  } catch {
    return null;
  }
}

export async function readEscrowZeroYield(): Promise<boolean | null> {
  if (!HAS_LIVE_CONTRACTS || !SPHEREX_CONTRACTS.escrow) return null;
  try {
    const res = await teizaPublicClient.readContract({
      address: SPHEREX_CONTRACTS.escrow,
      abi: SPHEREX_ESCROW_ABI,
      functionName: "isZeroYield",
    });
    return Boolean(res);
  } catch {
    return null;
  }
}

export async function readContractBytecode(address: string): Promise<{
  isContract: boolean;
  bytecodeBytes: number;
}> {
  if (!isAddress(address)) {
    return { isContract: false, bytecodeBytes: 0 };
  }
  const code = await teizaPublicClient.getCode({ address: address as Address });
  const isContract = Boolean(code && code !== "0x" && code.length > 2);
  return {
    isContract,
    bytecodeBytes: isContract && code ? Math.floor((code.length - 2) / 2) : 0,
  };
}
