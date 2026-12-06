import type { Readable } from "node:stream";
import { Client } from "minio";
import { getStorageConfig } from "@/core/config/app-config";

let cached: { client: Client; bucket: string; region: string } | null = null;
let bucketReady: Promise<void> | null = null;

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
  await ensureBucket();
  const { client, bucket } = connection();
  await client.putObject(bucket, key, body, body.length, {
    "Content-Type": contentType,
  });
}

export async function getObject(key: string): Promise<Readable> {
  const { client, bucket } = connection();
  return client.getObject(bucket, key);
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
  const { client, bucket } = connection();
  await client.removeObject(bucket, key);
}
