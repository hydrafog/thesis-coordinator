import { createReadStream } from "node:fs";
import { mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import type { Readable } from "node:stream";
import { Client } from "minio";
import { getStorageConfig } from "@/core/config/app-config";
import { logger } from "@/core/logging/logger";

const LOCAL_STORAGE_ROOT = path.resolve(process.cwd(), ".storage");

let cached: { client: Client; bucket: string; region: string } | null = null;
let bucketReady: Promise<void> | null = null;
let warnedLocalFallback = false;

export function parseMinioEndpoint(raw: string): {
  endPoint: string;
  port: number;
  useSSL: boolean;
} {
  const trimmed = raw.trim();
  const normalized = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `http://${trimmed}`;
  const endpoint = new URL(normalized);
  const useSSL = endpoint.protocol === "https:";
  return {
    endPoint: endpoint.hostname,
    port: endpoint.port ? Number(endpoint.port) : useSSL ? 443 : 80,
    useSSL,
  };
}

function isConnectionRefused(error: unknown): boolean {
  if (!error || typeof error !== "object") {
    return false;
  }
  const err = error as { code?: string; errors?: unknown[] };
  if (err.code === "ECONNREFUSED") {
    return true;
  }
  if (Array.isArray(err.errors)) {
    return err.errors.some(isConnectionRefused);
  }
  return false;
}

function resolveLocalPath(key: string): string {
  const target = path.resolve(LOCAL_STORAGE_ROOT, key);
  if (
    target !== LOCAL_STORAGE_ROOT &&
    !target.startsWith(`${LOCAL_STORAGE_ROOT}${path.sep}`)
  ) {
    throw new Error("Invalid storage key.");
  }
  return target;
}

function warnLocalFallback(): void {
  if (warnedLocalFallback) {
    return;
  }
  warnedLocalFallback = true;
  logger.warn("MinIO unreachable; using local .storage fallback");
}

function connection() {
  if (cached) {
    return cached;
  }
  const config = getStorageConfig();
  const { endPoint, port, useSSL } = parseMinioEndpoint(config.endpoint);
  const client = new Client({
    endPoint,
    port,
    useSSL,
    accessKey: config.accessKey,
    secretKey: config.secretKey,
    region: config.region,
  });
  cached = { client, bucket: config.bucket, region: config.region };
  return cached;
}

async function ensureBucket(): Promise<void> {
  const { client, bucket, region } = connection();
  bucketReady ??= client
    .bucketExists(bucket)
    .then(async (exists) => {
      if (!exists) {
        await client.makeBucket(bucket, region);
      }
    })
    .catch((error: unknown) => {
      bucketReady = null;
      throw error;
    });
  await bucketReady;
}

export async function putObject(
  key: string,
  body: Buffer,
  contentType: string,
): Promise<void> {
  try {
    await ensureBucket();
    const { client, bucket } = connection();
    await client.putObject(bucket, key, body, body.length, {
      "Content-Type": contentType,
    });
  } catch (error) {
    if (!isConnectionRefused(error)) {
      throw error;
    }
    warnLocalFallback();
    const target = resolveLocalPath(key);
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, body);
  }
}

export async function getObject(key: string): Promise<Readable> {
  try {
    const { client, bucket } = connection();
    return await client.getObject(bucket, key);
  } catch (error) {
    if (!isConnectionRefused(error)) {
      throw error;
    }
    warnLocalFallback();
    return createReadStream(resolveLocalPath(key));
  }
}

export async function getObjectBuffer(key: string): Promise<Buffer> {
  const stream = await getObject(key);
  const chunks: Buffer[] = [];
  for await (const chunk of stream) {
    if (Buffer.isBuffer(chunk)) {
      chunks.push(chunk);
    } else if (typeof chunk === "string") {
      chunks.push(Buffer.from(chunk));
    } else {
      chunks.push(Buffer.from(chunk as Uint8Array));
    }
  }
  return Buffer.concat(chunks);
}

export async function removeObject(key: string): Promise<void> {
  try {
    const { client, bucket } = connection();
    await client.removeObject(bucket, key);
  } catch (error) {
    if (!isConnectionRefused(error)) {
      throw error;
    }
    warnLocalFallback();
    await rm(resolveLocalPath(key), { force: true });
  }
}
