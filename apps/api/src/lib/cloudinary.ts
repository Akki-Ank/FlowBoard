/**
 * Cloudinary signed-upload support. The client uploads directly to
 * Cloudinary with a short-lived signature from here — file bytes never
 * transit our API.
 */
import { v2 as cloudinary } from "cloudinary";
import { nanoid } from "nanoid";
import { env, features } from "../config/env";
import { ApiError } from "./errors";
import type { SignedUploadParams } from "@flowboard/shared";

if (features.cloudinary) {
  cloudinary.config({
    cloud_name: env.CLOUDINARY_CLOUD_NAME,
    api_key: env.CLOUDINARY_API_KEY,
    api_secret: env.CLOUDINARY_API_SECRET,
  });
}

export function signUpload(workspaceId: string): SignedUploadParams {
  if (!features.cloudinary) {
    throw new ApiError(503, "UPLOADS_DISABLED", "File uploads are not configured on this server");
  }
  const timestamp = Math.floor(Date.now() / 1000);
  const folder = `flowboard/${workspaceId}`;
  const publicId = nanoid(20);
  const signature = cloudinary.utils.api_sign_request(
    { folder, public_id: publicId, timestamp },
    env.CLOUDINARY_API_SECRET as string,
  );
  return {
    cloudName: env.CLOUDINARY_CLOUD_NAME as string,
    apiKey: env.CLOUDINARY_API_KEY as string,
    timestamp,
    signature,
    folder,
    publicId,
  };
}

export async function deleteAsset(publicId: string): Promise<void> {
  if (!features.cloudinary) return;
  try {
    await cloudinary.uploader.destroy(publicId);
  } catch {
    // Orphaned media is acceptable; failed deletes must never break the API path.
  }
}
