import { randomBytes } from 'node:crypto';
import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { awsConfig, isS3Configured } from './config';

const ALLOWED_TYPES: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/avif': 'avif',
};

const ALLOWED_FOLDERS = new Set(['spotlights', 'events', 'team', 'volunteers']);
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

let s3Client: S3Client | null = null;

function getS3Client(): S3Client {
  if (!s3Client) {
    s3Client = new S3Client({ region: awsConfig.region });
  }
  return s3Client;
}

export interface PresignedUploadResult {
  uploadUrl: string;
  publicUrl: string;
  key: string;
}

export async function createPresignedImageUpload(params: {
  folder: string;
  contentType: string;
  sizeBytes: number;
}): Promise<PresignedUploadResult> {
  if (!isS3Configured()) {
    throw new Error('S3_MEDIA_BUCKET is not configured.');
  }

  const ext = ALLOWED_TYPES[params.contentType];
  if (!ext) {
    throw new Error('Unsupported image format. Please upload JPG, PNG, WebP, GIF, or AVIF.');
  }

  if (!Number.isFinite(params.sizeBytes) || params.sizeBytes <= 0 || params.sizeBytes > MAX_UPLOAD_BYTES) {
    throw new Error('Image must be between 1 byte and 5 MB.');
  }

  const folder = ALLOWED_FOLDERS.has(params.folder) ? params.folder : 'spotlights';
  const stamp = new Date().toISOString().slice(0, 10);
  const rand = randomBytes(6).toString('hex');
  const key = `uploads/${folder}/${stamp}-${rand}.${ext}`;

  const command = new PutObjectCommand({
    Bucket: awsConfig.s3Bucket,
    Key: key,
    ContentType: params.contentType,
    CacheControl: 'public, max-age=31536000, immutable',
  });

  const uploadUrl = await getSignedUrl(getS3Client(), command, { expiresIn: 120 });
  const publicUrl = `${awsConfig.s3PublicBaseUrl}/${key}`;

  return { uploadUrl, publicUrl, key };
}
