import { getCloudflareContext } from "@opennextjs/cloudflare";

interface D1PreparedStatement {
  bind: (...values: unknown[]) => D1PreparedStatement;
  first: <T = unknown>() => Promise<T | null>;
  run: () => Promise<unknown>;
}

interface D1DatabaseLike {
  prepare: (sql: string) => D1PreparedStatement;
  exec: (sql: string) => Promise<unknown>;
}

interface R2ObjectBodyLike {
  arrayBuffer: () => Promise<ArrayBuffer>;
  httpMetadata?: { contentType?: string };
}

interface R2BucketLike {
  put: (
    key: string,
    value: Uint8Array | ArrayBuffer,
    options?: { httpMetadata?: { contentType?: string } }
  ) => Promise<unknown>;
  get: (key: string) => Promise<R2ObjectBodyLike | null>;
}

interface SphereCloudflareEnv {
  DB?: D1DatabaseLike;
  IPFS_BUCKET?: R2BucketLike;
}

const STATE_KEY = "global-v11";
let MEMORY_STATE: string | null = null;

async function getCfEnv(): Promise<SphereCloudflareEnv | null> {
  try {
    const ctx = await getCloudflareContext({ async: true });
    return (ctx?.env as SphereCloudflareEnv | undefined) ?? null;
  } catch {
    return null;
  }
}

export async function readSharedState(): Promise<{
  source: "d1" | "memory" | "empty";
  state: unknown | null;
  updatedAt?: string;
}> {
  const env = await getCfEnv();
  if (env?.DB) {
    try {
      await env.DB.exec(
        "CREATE TABLE IF NOT EXISTS sphere_state (key TEXT PRIMARY KEY, payload TEXT NOT NULL, updated_at TEXT NOT NULL);"
      );
      const row = await env.DB.prepare(
        "SELECT payload, updated_at FROM sphere_state WHERE key = ?"
      )
        .bind(STATE_KEY)
        .first<{ payload: string; updated_at: string }>();
      if (row?.payload) {
        return {
          source: "d1",
          state: JSON.parse(row.payload),
          updatedAt: row.updated_at,
        };
      }
      return { source: "empty", state: null };
    } catch {
      // fall back to in-memory
    }
  }

  if (MEMORY_STATE) {
    try {
      return { source: "memory", state: JSON.parse(MEMORY_STATE) };
    } catch {
      return { source: "empty", state: null };
    }
  }

  return { source: "empty", state: null };
}

export async function writeSharedState(payload: unknown): Promise<{
  storage: "d1" | "memory";
  updatedAt: string;
}> {
  const serialized = JSON.stringify(payload);
  const updatedAt = new Date().toISOString();
  MEMORY_STATE = serialized;

  const env = await getCfEnv();
  if (env?.DB) {
    try {
      await env.DB.exec(
        "CREATE TABLE IF NOT EXISTS sphere_state (key TEXT PRIMARY KEY, payload TEXT NOT NULL, updated_at TEXT NOT NULL);"
      );
      await env.DB.prepare(
        "INSERT INTO sphere_state (key, payload, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET payload = excluded.payload, updated_at = excluded.updated_at"
      )
        .bind(STATE_KEY, serialized, updatedAt)
        .run();
      return { storage: "d1", updatedAt };
    } catch {
      // fall back to memory
    }
  }

  return { storage: "memory", updatedAt };
}

export async function putR2Object(
  key: string,
  bytes: Uint8Array,
  mimeType: string
): Promise<boolean> {
  const env = await getCfEnv();
  if (!env?.IPFS_BUCKET) return false;
  try {
    await env.IPFS_BUCKET.put(key, bytes, { httpMetadata: { contentType: mimeType } });
    return true;
  } catch {
    return false;
  }
}

export async function getR2Object(
  key: string
): Promise<{ bytes: Buffer; mimeType: string } | null> {
  const env = await getCfEnv();
  if (!env?.IPFS_BUCKET) return null;
  try {
    const obj = await env.IPFS_BUCKET.get(key);
    if (!obj) return null;
    const buf = await obj.arrayBuffer();
    return {
      bytes: Buffer.from(buf),
      mimeType: obj.httpMetadata?.contentType || "application/octet-stream",
    };
  } catch {
    return null;
  }
}
