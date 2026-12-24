import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { getR2Object, putR2Object } from "./cloudflareStore";

const BASE32_ALPHABET = "abcdefghijklmnopqrstuvwxyz234567";
const LOCAL_CACHE_DIR = path.join(process.cwd(), ".ipfs-cache");
const MAX_MEMORY_ENTRIES = 100;
const MEMORY_CACHE = new Map<string, { bytes: Uint8Array; mimeType: string }>();

export interface IpfsPinResult {
  cid: string;
  uri: string;
  gatewayUrl: string;
  provider: "pinata" | "r2" | "local-ipfs";
  mimeType: string;
  size: number;
}

function base32Encode(bytes: Uint8Array): string {
  let bits = 0;
  let value = 0;
  let out = "";
  for (let i = 0; i < bytes.length; i++) {
    value = (value << 8) | bytes[i];
    bits += 8;
    while (bits >= 5) {
      out += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) {
    out += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  }
  return out;
}

/**
 * Computes a genuine IPFS CIDv1 (raw codec 0x55, SHA-256 multihash 0x12 0x20, base32 lower 'b' prefix -> `bafkrei...`).
 */
export function computeCidV1(bytes: Uint8Array): string {
  const digest = createHash("sha256").update(bytes).digest();
  const cidBytes = new Uint8Array(4 + digest.length);
  cidBytes[0] = 0x01; // CIDv1
  cidBytes[1] = 0x55; // raw multicodec
  cidBytes[2] = 0x12; // sha2-256
  cidBytes[3] = 0x20; // 32 bytes
  cidBytes.set(digest, 4);
  return `b${base32Encode(cidBytes)}`;
}

/**
 * Resolves `ipfs://<cid>` URIs to the local gateway `/api/ipfs/<cid>` (or configured public gateway).
 */
export function resolveIpfsUrl(uri?: string | null): string | null {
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

export function isValidCid(cid: string): boolean {
  return /^[a-z0-9]{16,128}$/i.test(cid);
}

async function saveLocal(
  cid: string,
  bytes: Uint8Array,
  mimeType: string,
  name: string
): Promise<void> {
  if (MEMORY_CACHE.size >= MAX_MEMORY_ENTRIES) {
    const oldestKey = MEMORY_CACHE.keys().next().value;
    if (oldestKey) MEMORY_CACHE.delete(oldestKey);
  }
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  MEMORY_CACHE.set(cid, { bytes: copy, mimeType });
  await putR2Object(cid, copy, mimeType).catch(() => false);

  try {
    await mkdir(LOCAL_CACHE_DIR, { recursive: true });
    await writeFile(path.join(LOCAL_CACHE_DIR, cid), bytes);
    await writeFile(
      path.join(LOCAL_CACHE_DIR, `${cid}.meta.json`),
      JSON.stringify({ cid, mimeType, name, size: bytes.byteLength, pinnedAt: new Date().toISOString() }),
      "utf8"
    );
  } catch {
    // serverless/read-only fs (e.g. Cloudflare Workers) — in-memory cache + Pinata active
  }
}

export async function readLocalIpfs(
  cid: string
): Promise<{ bytes: Buffer; mimeType: string } | null> {
  if (!isValidCid(cid)) return null;
  const hit = MEMORY_CACHE.get(cid);
  if (hit) {
    return { bytes: Buffer.from(hit.bytes), mimeType: hit.mimeType };
  }
  const r2Hit = await getR2Object(cid);
  if (r2Hit) {
    return r2Hit;
  }
  try {
    const [bytes, metaRaw] = await Promise.all([
      readFile(path.join(LOCAL_CACHE_DIR, cid)),
      readFile(path.join(LOCAL_CACHE_DIR, `${cid}.meta.json`), "utf8").catch(() => ""),
    ]);
    let mimeType = "application/octet-stream";
    if (metaRaw) {
      const parsed = JSON.parse(metaRaw) as { mimeType?: string };
      if (parsed.mimeType) mimeType = parsed.mimeType;
    }
    return { bytes, mimeType };
  } catch {
    return null;
  }
}

export async function pinJsonToIpfs(
  payload: unknown,
  name = "spherex-metadata.json"
): Promise<IpfsPinResult> {
  const jsonText = JSON.stringify(payload, null, 2);
  const bytes = Buffer.from(jsonText, "utf8");
  const jwt = process.env.PINATA_JWT;

  if (jwt) {
    try {
      const res = await fetch("https://api.pinata.cloud/pinning/pinJSONToIPFS", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: `Bearer ${jwt}`,
        },
        body: JSON.stringify({
          pinataMetadata: { name },
          pinataContent: payload,
        }),
        signal: AbortSignal.timeout(12_000),
      });
      if (res.ok) {
        const data = (await res.json()) as { IpfsHash: string };
        const cid = data.IpfsHash;
        await saveLocal(cid, bytes, "application/json", name).catch(() => {});
        return {
          cid,
          uri: `ipfs://${cid}`,
          gatewayUrl: `/api/ipfs/${cid}`,
          provider: "pinata",
          mimeType: "application/json",
          size: bytes.byteLength,
        };
      }
    } catch {
      // fall through to local content-addressed IPFS cache
    }
  }

  const cid = computeCidV1(bytes);
  const storedInR2 = await putR2Object(cid, bytes, "application/json");
  await saveLocal(cid, bytes, "application/json", name);
  return {
    cid,
    uri: `ipfs://${cid}`,
    gatewayUrl: `/api/ipfs/${cid}`,
    provider: storedInR2 ? "r2" : "local-ipfs",
    mimeType: "application/json",
    size: bytes.byteLength,
  };
}

export async function pinFileToIpfs(
  bytes: Uint8Array,
  filename: string,
  mimeType: string
): Promise<IpfsPinResult> {
  const jwt = process.env.PINATA_JWT;

  if (jwt) {
    try {
      const form = new FormData();
      const copy = new Uint8Array(bytes.byteLength);
      copy.set(bytes);
      form.append("file", new Blob([copy], { type: mimeType }), filename);
      form.append("pinataMetadata", JSON.stringify({ name: filename }));

      const res = await fetch("https://api.pinata.cloud/pinning/pinFileToIPFS", {
        method: "POST",
        headers: { authorization: `Bearer ${jwt}` },
        body: form,
        signal: AbortSignal.timeout(20_000),
      });
      if (res.ok) {
        const data = (await res.json()) as { IpfsHash: string };
        const cid = data.IpfsHash;
        await saveLocal(cid, bytes, mimeType, filename).catch(() => {});
        return {
          cid,
          uri: `ipfs://${cid}`,
          gatewayUrl: `/api/ipfs/${cid}`,
          provider: "pinata",
          mimeType,
          size: bytes.byteLength,
        };
      }
    } catch {
      // fall through to R2 / local content-addressed IPFS cache
    }
  }

  const cid = computeCidV1(bytes);
  const storedInR2 = await putR2Object(cid, bytes, mimeType);
  await saveLocal(cid, bytes, mimeType, filename);
  return {
    cid,
    uri: `ipfs://${cid}`,
    gatewayUrl: `/api/ipfs/${cid}`,
    provider: storedInR2 ? "r2" : "local-ipfs",
    mimeType,
    size: bytes.byteLength,
  };
}
