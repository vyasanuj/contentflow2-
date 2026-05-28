import { v2 as cloudinary } from "cloudinary";

// ─── Configure once, import everywhere ───────────────────────────────────────
cloudinary.config({
  cloud_name: process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME,
  api_key:    process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

// ─── Types ────────────────────────────────────────────────────────────────────
export interface CloudinaryVideoResult {
  public_id:   string;
  secure_url:  string;
  format:      string;
  duration:    number;
  bytes:       number;
  width:       number;
  height:      number;
  [key: string]: unknown;
}

// ─── Guards ───────────────────────────────────────────────────────────────────
export function cloudinaryEnvCheck(): string | null {
  if (
    !process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME ||
    !process.env.CLOUDINARY_API_KEY ||
    !process.env.CLOUDINARY_API_SECRET
  ) {
    return "Cloudinary credentials are not configured in environment variables.";
  }
  return null;
}

// ─── Core upload helper ───────────────────────────────────────────────────────
/**
 * Streams a Buffer to Cloudinary and resolves with the full upload result.
 *
 * @param buffer      - Raw file buffer
 * @param publicId    - Cloudinary public_id  e.g. "My Project raw video"
 * @param folder      - Cloudinary folder     e.g. "raw-videos" | "final-videos"
 */
export async function uploadVideoToCloudinary(
  buffer: Buffer,
  publicId: string,
  folder: string
): Promise<CloudinaryVideoResult> {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        resource_type: "video",
        folder,
        public_id: publicId,          // Deterministic ID matches our naming convention
        overwrite: true,              // Replacing an upload keeps the same public_id
        transformation: [
          { quality: "auto", fetch_format: "mp4" },
        ],
      },
      (error, result) => {
        if (error || !result) {
          reject(error ?? new Error("Cloudinary returned no result"));
        } else {
          resolve(result as CloudinaryVideoResult);
        }
      }
    );
    uploadStream.end(buffer);
  });
}