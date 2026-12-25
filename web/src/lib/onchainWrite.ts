"use client";

import {
  createWalletClient,
  custom,
  defineChain,
  isAddress,
  parseUnits,
  type Address,
  type EIP1193Provider,
} from "viem";
import {
  HAS_LIVE_CONTRACTS,
  SPHEREX_CONTRACTS,
  SPHEREX_CREDENTIALS_ABI,
  SPHEREX_ESCROW_ABI,
  SPHEREX_IDENTITY_ABI,
} from "./contracts";
import { TEIZA_DEVNET } from "./teiza";
import type { AssetSymbol, ComplianceTier, OpportunityKind } from "./types";

const ERC20_APPROVE_ABI = [
  {
    type: "function",
    name: "approve",
    stateMutability: "nonpayable",
    inputs: [
      { name: "spender", type: "address" },
      { name: "amount", type: "uint256" },
    ],
    outputs: [{ name: "", type: "bool" }],
  },
] as const;

const ZERO_ADDRESS: Address = "0x0000000000000000000000000000000000000000";

function kindToUint(kind: OpportunityKind): number {
  if (kind === "hackathon") return 1;
  if (kind === "grant") return 2;
  return 0;
}

function assetAddressFor(symbol: AssetSymbol): Address {
  if (symbol === "MYRC" && SPHEREX_CONTRACTS.mockMyrc && isAddress(SPHEREX_CONTRACTS.mockMyrc)) {
    return SPHEREX_CONTRACTS.mockMyrc;
  }
  return ZERO_ADDRESS;
}

export const teizaDevnetChain = defineChain({
  id: TEIZA_DEVNET.chainId,
  name: TEIZA_DEVNET.name,
  nativeCurrency: TEIZA_DEVNET.nativeCurrency,
  rpcUrls: {
    default: { http: [TEIZA_DEVNET.rpcUrl] },
  },
  blockExplorers: {
    default: { name: "TEIZA Explorer", url: TEIZA_DEVNET.explorerUrl },
  },
});

export interface AnchorResult {
  mode: "onchain" | "ipfs-only";
  txHash?: string;
}

function getClient(provider: unknown, account: Address) {
  return createWalletClient({
    account,
    chain: teizaDevnetChain,
    transport: custom(provider as EIP1193Provider),
  });
}

export async function writeRegisterOrUpdateProfile(args: {
  provider: unknown | null;
  account: string;
  handle: string;
  metadataUri: string;
  isNew: boolean;
  voucherCode?: string;
  priceMyrc?: number;
}): Promise<AnchorResult> {
  if (!HAS_LIVE_CONTRACTS || !SPHEREX_CONTRACTS.identity || !args.provider || !isAddress(args.account)) {
    return { mode: "ipfs-only" };
  }
  const client = getClient(args.provider, args.account);
  if (!args.isNew) {
    const txHash = await client.writeContract({
      address: SPHEREX_CONTRACTS.identity,
      abi: SPHEREX_IDENTITY_ABI,
      functionName: "updateProfile",
      args: [args.metadataUri],
    });
    return { mode: "onchain", txHash };
  }

  if (args.voucherCode?.trim()) {
    const txHash = await client.writeContract({
      address: SPHEREX_CONTRACTS.identity,
      abi: SPHEREX_IDENTITY_ABI,
      functionName: "registerHandleWithVoucher",
      args: [args.handle, args.metadataUri, args.voucherCode.trim().toUpperCase()],
    });
    return { mode: "onchain", txHash };
  }

  if (args.priceMyrc && args.priceMyrc > 0 && SPHEREX_CONTRACTS.mockMyrc && isAddress(SPHEREX_CONTRACTS.mockMyrc)) {
    await client.writeContract({
      address: SPHEREX_CONTRACTS.mockMyrc,
      abi: ERC20_APPROVE_ABI,
      functionName: "approve",
      args: [SPHEREX_CONTRACTS.identity, parseUnits(String(args.priceMyrc), 18)],
    });
  }

  const txHash = await client.writeContract({
    address: SPHEREX_CONTRACTS.identity,
    abi: SPHEREX_IDENTITY_ABI,
    functionName: "registerHandle",
    args: [args.handle, args.metadataUri],
  });
  return { mode: "onchain", txHash };
}

export async function writeRenewHandle(args: {
  provider: unknown | null;
  account: string;
  handle: string;
  priceMyrc: number;
}): Promise<AnchorResult> {
  if (!HAS_LIVE_CONTRACTS || !SPHEREX_CONTRACTS.identity || !args.provider || !isAddress(args.account)) {
    return { mode: "ipfs-only" };
  }
  const client = getClient(args.provider, args.account);
  if (args.priceMyrc > 0 && SPHEREX_CONTRACTS.mockMyrc && isAddress(SPHEREX_CONTRACTS.mockMyrc)) {
    await client.writeContract({
      address: SPHEREX_CONTRACTS.mockMyrc,
      abi: ERC20_APPROVE_ABI,
      functionName: "approve",
      args: [SPHEREX_CONTRACTS.identity, parseUnits(String(args.priceMyrc), 18)],
    });
  }
  const txHash = await client.writeContract({
    address: SPHEREX_CONTRACTS.identity,
    abi: SPHEREX_IDENTITY_ABI,
    functionName: "renewHandle",
    args: [args.handle],
  });
  return { mode: "onchain", txHash };
}

export async function writeSetAvatar(args: {
  provider: unknown | null;
  account: string;
  avatarUri: string;
}): Promise<AnchorResult> {
  if (!HAS_LIVE_CONTRACTS || !SPHEREX_CONTRACTS.identity || !args.provider || !isAddress(args.account)) {
    return { mode: "ipfs-only" };
  }
  const client = getClient(args.provider, args.account);
  const txHash = await client.writeContract({
    address: SPHEREX_CONTRACTS.identity,
    abi: SPHEREX_IDENTITY_ABI,
    functionName: "setAvatar",
    args: [args.avatarUri],
  });
  return { mode: "onchain", txHash };
}

export async function writeAddProject(args: {
  provider: unknown | null;
  account: string;
  title: string;
  metadataUri: string;
  deployedContract?: string;
}): Promise<AnchorResult> {
  if (!HAS_LIVE_CONTRACTS || !SPHEREX_CONTRACTS.identity || !args.provider || !isAddress(args.account)) {
    return { mode: "ipfs-only" };
  }
  const target: Address =
    args.deployedContract && isAddress(args.deployedContract)
      ? args.deployedContract
      : "0x0000000000000000000000000000000000000000";
  const client = getClient(args.provider, args.account);
  const txHash = await client.writeContract({
    address: SPHEREX_CONTRACTS.identity,
    abi: SPHEREX_IDENTITY_ABI,
    functionName: "addProject",
    args: [args.title, args.metadataUri, target],
  });
  return { mode: "onchain", txHash };
}

export async function writeSubmitWork(args: {
  provider: unknown | null;
  account: string;
  onChainId: number;
  submissionUri: string;
  proofHash: `0x${string}`;
}): Promise<AnchorResult> {
  if (!HAS_LIVE_CONTRACTS || !SPHEREX_CONTRACTS.escrow || !args.provider || !isAddress(args.account)) {
    return { mode: "ipfs-only" };
  }
  const client = getClient(args.provider, args.account);
  const txHash = await client.writeContract({
    address: SPHEREX_CONTRACTS.escrow,
    abi: SPHEREX_ESCROW_ABI,
    functionName: "submitWork",
    args: [BigInt(args.onChainId), args.submissionUri, args.proofHash],
  });
  return { mode: "onchain", txHash };
}

export async function writeIssueCertificate(args: {
  provider: unknown | null;
  account: string;
  recipient: string;
  title: string;
  issuerOrg: string;
  metadataUri: string;
  proofHash: `0x${string}`;
}): Promise<AnchorResult> {
  if (
    !HAS_LIVE_CONTRACTS ||
    !SPHEREX_CONTRACTS.credentials ||
    !args.provider ||
    !isAddress(args.account) ||
    !isAddress(args.recipient)
  ) {
    return { mode: "ipfs-only" };
  }
  const client = getClient(args.provider, args.account);
  const txHash = await client.writeContract({
    address: SPHEREX_CONTRACTS.credentials,
    abi: SPHEREX_CREDENTIALS_ABI,
    functionName: "issueCertificate",
    args: [args.recipient, args.title, args.issuerOrg, args.metadataUri, args.proofHash],
  });
  return { mode: "onchain", txHash };
}

export async function writeAttestTier(args: {
  provider: unknown | null;
  account: string;
  builder: string;
  tier: ComplianceTier;
  commitment: `0x${string}`;
  issuerLabel: string;
}): Promise<AnchorResult> {
  if (
    !HAS_LIVE_CONTRACTS ||
    !SPHEREX_CONTRACTS.identity ||
    !args.provider ||
    !isAddress(args.account) ||
    !isAddress(args.builder)
  ) {
    return { mode: "ipfs-only" };
  }
  const client = getClient(args.provider, args.account);
  const txHash = await client.writeContract({
    address: SPHEREX_CONTRACTS.identity,
    abi: SPHEREX_IDENTITY_ABI,
    functionName: "attestTier",
    args: [args.builder, args.tier, args.commitment, args.issuerLabel],
  });
  return { mode: "onchain", txHash };
}

export async function writeCreateOpportunity(args: {
  provider: unknown | null;
  account: string;
  kind: OpportunityKind;
  assetSymbol: AssetSymbol;
  totalBudget: number;
  minTier: ComplianceTier;
  deadlineUnix: number;
  title: string;
  metadataUri: string;
}): Promise<AnchorResult> {
  if (
    !HAS_LIVE_CONTRACTS ||
    !SPHEREX_CONTRACTS.escrow ||
    !args.provider ||
    !isAddress(args.account)
  ) {
    return { mode: "ipfs-only" };
  }
  const client = getClient(args.provider, args.account);
  const amountWei = parseUnits(String(args.totalBudget), 18);
  const assetAddr = assetAddressFor(args.assetSymbol);

  if (assetAddr !== ZERO_ADDRESS) {
    await client.writeContract({
      address: assetAddr,
      abi: ERC20_APPROVE_ABI,
      functionName: "approve",
      args: [SPHEREX_CONTRACTS.escrow, amountWei],
    });
  }

  const txHash = await client.writeContract({
    address: SPHEREX_CONTRACTS.escrow,
    abi: SPHEREX_ESCROW_ABI,
    functionName: "createOpportunity",
    args: [
      kindToUint(args.kind),
      assetAddr,
      args.assetSymbol,
      amountWei,
      args.minTier,
      BigInt(args.deadlineUnix),
      args.title,
      args.metadataUri,
    ],
    value: assetAddr === ZERO_ADDRESS ? amountWei : 0n,
  });
  return { mode: "onchain", txHash };
}

export async function writeAwardAndDistribute(args: {
  provider: unknown | null;
  account: string;
  onChainId: number;
  winners: string[];
  amounts: number[];
  badgeTitles: string[];
  markComplete: boolean;
}): Promise<AnchorResult> {
  if (
    !HAS_LIVE_CONTRACTS ||
    !SPHEREX_CONTRACTS.escrow ||
    !args.provider ||
    !isAddress(args.account)
  ) {
    return { mode: "ipfs-only" };
  }
  const validWinners = args.winners.filter((w): w is Address => isAddress(w));
  if (validWinners.length !== args.winners.length) {
    return { mode: "ipfs-only" };
  }
  const client = getClient(args.provider, args.account);
  const amountsWei = args.amounts.map((a) => parseUnits(String(a), 18));
  const txHash = await client.writeContract({
    address: SPHEREX_CONTRACTS.escrow,
    abi: SPHEREX_ESCROW_ABI,
    functionName: "awardAndDistribute",
    args: [
      BigInt(args.onChainId),
      validWinners,
      amountsWei,
      args.badgeTitles,
      args.markComplete,
    ],
  });
  return { mode: "onchain", txHash };
}

export async function writeCancelAndRefund(args: {
  provider: unknown | null;
  account: string;
  onChainId: number;
}): Promise<AnchorResult> {
  if (
    !HAS_LIVE_CONTRACTS ||
    !SPHEREX_CONTRACTS.escrow ||
    !args.provider ||
    !isAddress(args.account)
  ) {
    return { mode: "ipfs-only" };
  }
  const client = getClient(args.provider, args.account);
  const txHash = await client.writeContract({
    address: SPHEREX_CONTRACTS.escrow,
    abi: SPHEREX_ESCROW_ABI,
    functionName: "cancelAndRefund",
    args: [BigInt(args.onChainId)],
  });
  return { mode: "onchain", txHash };
}

/**
 * Helper to resolve `ipfs://` URIs safely in client components without importing `node:fs`.
 */
export function clientResolveIpfsUrl(uri?: string | null): string | null {
  if (!uri) return null;
  const trimmed = uri.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith("ipfs://")) {
    const cid = trimmed.slice("ipfs://".length).replace(/^ipfs\//, "");
    const gw = process.env.NEXT_PUBLIC_IPFS_GATEWAY?.replace(/\/+$/, "");
    return gw ? `${gw}/${cid}` : `/api/ipfs/${cid}`;
  }
  return trimmed;
}
