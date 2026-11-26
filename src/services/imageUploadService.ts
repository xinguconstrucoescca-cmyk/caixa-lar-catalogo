import { supabase } from "@/integrations/supabase/client";
import { compressImageFile, PERFIL_PLANTA } from "@/lib/compressImage";

const BUCKET_NAME = "property-images";

/**
 * Generate a unique filename for uploaded images
 */
function generateFileName(originalName: string, prefix: string = "img"): string {
  const ext = originalName.split(".").pop()?.toLowerCase() || "jpg";
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(2, 8);
  return `${prefix}-${timestamp}-${random}.${ext}`;
}

/**
 * Upload a file to Supabase Storage
 * @param file The file to upload
 * @param folder The folder within the bucket (e.g., "main", "gallery", "floorplan")
 * @returns The public URL of the uploaded file, or null if failed
 */
export async function uploadImage(
  file: File,
  folder: "main" | "gallery" | "floorplan"
): Promise<string | null> {
  try {
    // Comprime antes de enviar (WebP, até 1920 px; plantas até 2560 px):
    // fotos de 5–7 MB viram ~200–400 KB e o tráfego do site cai ~90%.
    const otimizado = await compressImageFile(file, folder === "floorplan" ? PERFIL_PLANTA : {});
    const fileName = generateFileName(otimizado.name, folder);
    const filePath = `${folder}/${fileName}`;

    const { error: uploadError } = await supabase.storage
      .from(BUCKET_NAME)
      .upload(filePath, otimizado, {
        // Nome único por upload: pode ficar em cache por 1 ano.
        cacheControl: "31536000",
        contentType: otimizado.type || undefined,
        upsert: false,
      });

    if (uploadError) {
      console.error("Upload error:", uploadError);
      return null;
    }

    // Get public URL
    const { data: urlData } = supabase.storage
      .from(BUCKET_NAME)
      .getPublicUrl(filePath);

    return urlData.publicUrl;
  } catch (error) {
    console.error("Error uploading image:", error);
    return null;
  }
}

/**
 * Delete an image from Supabase Storage
 * @param url The public URL of the image
 */
export async function deleteImage(url: string): Promise<boolean> {
  try {
    // Extract the path from the URL
    const bucketUrl = supabase.storage.from(BUCKET_NAME).getPublicUrl("").data.publicUrl;
    if (!url.startsWith(bucketUrl)) {
      // Not a storage URL, skip deletion
      return true;
    }

    const path = url.replace(bucketUrl, "");
    if (!path) return true;

    const { error } = await supabase.storage.from(BUCKET_NAME).remove([path]);

    if (error) {
      console.error("Delete error:", error);
      return false;
    }

    return true;
  } catch (error) {
    console.error("Error deleting image:", error);
    return false;
  }
}

/**
 * Check if a URL is a Base64 data URL
 */
export function isBase64Image(url: string): boolean {
  return url?.startsWith("data:image/") || false;
}

/**
 * Check if a URL is from Supabase Storage
 */
export function isStorageUrl(url: string): boolean {
  if (!url) return false;
  return url.includes("supabase") && url.includes("/storage/");
}
