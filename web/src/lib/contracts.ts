import type { Address } from "viem";

export const SPHEREX_CONTRACTS = {
  identity: (process.env.NEXT_PUBLIC_SPHEREX_IDENTITY || "") as Address | "",
  credentials: (process.env.NEXT_PUBLIC_SPHEREX_CREDENTIALS || "") as Address | "",
  escrow: (process.env.NEXT_PUBLIC_SPHEREX_ESCROW || "") as Address | "",
  mockMyrc: (process.env.NEXT_PUBLIC_MOCK_MYRC || "") as Address | "",
};

export const HAS_LIVE_CONTRACTS = Boolean(
  SPHEREX_CONTRACTS.identity && SPHEREX_CONTRACTS.credentials && SPHEREX_CONTRACTS.escrow
);

export const SPHEREX_IDENTITY_ABI = [
  {
    type: "function",
    name: "registerHandle",
    stateMutability: "nonpayable",
    inputs: [
      { name: "handle", type: "string" },
      { name: "metadataUri", type: "string" },
    ],
    outputs: [],
  },
  {
    type: "function",
    name: "registerHandleWithVoucher",
    stateMutability: "nonpayable",
    inputs: [
      { name: "handle", type: "string" },
      { name: "metadataUri", type: "string" },
      { name: "voucherCode", type: "string" },
    ],
    outputs: [],
  },
  {
    type: "function",
    name: "renewHandle",
    stateMutability: "nonpayable",
    inputs: [{ name: "handle", type: "string" }],
    outputs: [],
  },
  {
    type: "function",
    name: "getHandlePrice",
    stateMutability: "view",
    inputs: [{ name: "handle", type: "string" }],
    outputs: [{ name: "", type: "uint256" }],
  },
  {
    type: "function",
    name: "isHandleAvailable",
    stateMutability: "view",
    inputs: [{ name: "handle", type: "string" }],
    outputs: [{ name: "", type: "bool" }],
  },
  {
    type: "function",
    name: "updateProfile",
    stateMutability: "nonpayable",
    inputs: [{ name: "metadataUri", type: "string" }],
    outputs: [],
  },
  {
    type: "function",
    name: "setAvatar",
    stateMutability: "nonpayable",
    inputs: [{ name: "avatarUri", type: "string" }],
    outputs: [],
  },
  {
    type: "function",
    name: "addProject",
    stateMutability: "nonpayable",
    inputs: [
      { name: "title", type: "string" },
      { name: "metadataUri", type: "string" },
      { name: "deployedContract", type: "address" },
    ],
    outputs: [{ name: "projectId", type: "uint256" }],
  },
  {
    type: "function",
    name: "getProjects",
    stateMutability: "view",
    inputs: [{ name: "user", type: "address" }],
    outputs: [
      {
        name: "",
        type: "tuple[]",
        components: [
          { name: "id", type: "uint256" },
          { name: "title", type: "string" },
          { name: "metadataUri", type: "string" },
          { name: "deployedContract", type: "address" },
          { name: "addedAt", type: "uint64" },
        ],
      },
    ],
  },
  {
    type: "function",
    name: "attestTier",
    stateMutability: "nonpayable",
    inputs: [
      { name: "builder", type: "address" },
      { name: "tier", type: "uint8" },
      { name: "credentialCommitment", type: "bytes32" },
      { name: "issuerLabel", type: "string" },
    ],
    outputs: [],
  },
  {
    type: "function",
    name: "resolveHandle",
    stateMutability: "view",
    inputs: [{ name: "handle", type: "string" }],
    outputs: [{ name: "", type: "address" }],
  },
  {
    type: "function",
    name: "didOf",
    stateMutability: "view",
    inputs: [{ name: "user", type: "address" }],
    outputs: [{ name: "", type: "string" }],
  },
  {
    type: "function",
    name: "tierOf",
    stateMutability: "view",
    inputs: [{ name: "user", type: "address" }],
    outputs: [{ name: "", type: "uint8" }],
  },
] as const;

export const SPHEREX_CREDENTIALS_ABI = [
  {
    type: "function",
    name: "balanceOf",
    stateMutability: "view",
    inputs: [{ name: "owner", type: "address" }],
    outputs: [{ name: "", type: "uint256" }],
  },
  {
    type: "function",
    name: "locked",
    stateMutability: "view",
    inputs: [{ name: "tokenId", type: "uint256" }],
    outputs: [{ name: "", type: "bool" }],
  },
  {
    type: "function",
    name: "tokensOfOwner",
    stateMutability: "view",
    inputs: [{ name: "owner", type: "address" }],
    outputs: [{ name: "", type: "uint256[]" }],
  },
  {
    type: "function",
    name: "issueCertificate",
    stateMutability: "nonpayable",
    inputs: [
      { name: "recipient", type: "address" },
      { name: "title", type: "string" },
      { name: "issuerOrg", type: "string" },
      { name: "metadataUri", type: "string" },
      { name: "proofHash", type: "bytes32" },
    ],
    outputs: [{ name: "tokenId", type: "uint256" }],
  },
  {
    type: "function",
    name: "mintAchievement",
    stateMutability: "nonpayable",
    inputs: [
      { name: "recipient", type: "address" },
      { name: "title", type: "string" },
      { name: "metadataUri", type: "string" },
      { name: "proofHash", type: "bytes32" },
    ],
    outputs: [{ name: "tokenId", type: "uint256" }],
  },
] as const;

export const SPHEREX_ESCROW_ABI = [
  {
    type: "function",
    name: "isZeroYield",
    stateMutability: "view",
    inputs: [],
    outputs: [{ name: "", type: "bool" }],
  },
  {
    type: "function",
    name: "createOpportunity",
    stateMutability: "payable",
    inputs: [
      { name: "kind", type: "uint8" },
      { name: "asset", type: "address" },
      { name: "assetSymbol", type: "string" },
      { name: "totalBudget", type: "uint256" },
      { name: "minTier", type: "uint8" },
      { name: "deadline", type: "uint64" },
      { name: "title", type: "string" },
      { name: "metadataUri", type: "string" },
    ],
    outputs: [{ name: "oppId", type: "uint256" }],
  },
  {
    type: "function",
    name: "submitWork",
    stateMutability: "nonpayable",
    inputs: [
      { name: "oppId", type: "uint256" },
      { name: "submissionUri", type: "string" },
      { name: "proofHash", type: "bytes32" },
    ],
    outputs: [],
  },
  {
    type: "function",
    name: "awardAndDistribute",
    stateMutability: "nonpayable",
    inputs: [
      { name: "oppId", type: "uint256" },
      { name: "winners", type: "address[]" },
      { name: "amounts", type: "uint256[]" },
      { name: "badgeTitles", type: "string[]" },
      { name: "markComplete", type: "bool" },
    ],
    outputs: [],
  },
  {
    type: "function",
    name: "cancelAndRefund",
    stateMutability: "nonpayable",
    inputs: [{ name: "oppId", type: "uint256" }],
    outputs: [],
  },
] as const;
