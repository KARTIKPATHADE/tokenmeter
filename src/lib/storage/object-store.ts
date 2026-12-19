import { parseEnv } from "@neon/env";
import { Files } from "files-sdk";
import { neon as neonStorageAdapter } from "files-sdk/neon";
import neonConfig from "../../../neon";
import { WorkloadLineInput, WorkloadReportResult } from "../models/types";

export interface PublicReportSnapshotPayload {
  slug: string;
  createdAt: string;
  workloadLines: WorkloadLineInput[];
  result: WorkloadReportResult;
}

export function isObjectStorageConfigured(): boolean {
  return Boolean(
    process.env.AWS_ACCESS_KEY_ID?.trim() &&
      process.env.AWS_SECRET_ACCESS_KEY?.trim() &&
      process.env.AWS_ENDPOINT_URL_S3?.trim() &&
      process.env.AWS_REGION?.trim()
  );
}

function getBucketName(): string {
  return process.env.S3_BUCKET?.trim() || "uploads";
}

function createNeonFilesClient(): Files | null {
  if (!isObjectStorageConfigured()) {
    return null;
  }

  const { storage } = parseEnv(neonConfig, [
    "AWS_ACCESS_KEY_ID",
    "AWS_SECRET_ACCESS_KEY",
    "AWS_ENDPOINT_URL_S3",
    "AWS_REGION",
  ]);

  return new Files({
    adapter: neonStorageAdapter({
      bucket: getBucketName(),
      endpoint: storage.endpoint,
      region: storage.region,
      accessKeyId: storage.accessKeyId,
      secretAccessKey: storage.secretAccessKey,
    }),
  });
}

export async function uploadReportSnapshot(
  slug: string,
  payload: PublicReportSnapshotPayload
): Promise<string | null> {
  const files = createNeonFilesClient();
  if (!files) return null;

  const key = `reports/${slug}.json`;
  await files.upload(key, JSON.stringify(payload, null, 2), {
    contentType: "application/json",
    cacheControl: "public, max-age=31536000, immutable",
  });

  return key;
}

export async function getPresignedReportUrl(
  storageKey: string,
  expiresInSeconds = 3600
): Promise<string | null> {
  const files = createNeonFilesClient();
  if (!files) return null;

  return files.url(storageKey, { expiresIn: expiresInSeconds });
}

export async function downloadReportSnapshot(
  storageKey: string
): Promise<string | null> {
  const files = createNeonFilesClient();
  if (!files) return null;

  const stored = await files.download(storageKey);
  return stored.text();
}

export async function deleteReportSnapshot(storageKey: string): Promise<void> {
  const files = createNeonFilesClient();
  if (!files) return;

  await files.delete(storageKey);
}
