import { supabase } from "@/integrations/supabase/client";

const BUCKET_NAME = "property-images";

function isBase64(s: unknown): s is string {
  return typeof s === "string" && s.startsWith("data:image/");
}

/** Convert a base64 data URL to a Blob */
function dataUrlToBlob(dataUrl: string): Blob {
  const [header, base64] = dataUrl.split(",");
  const mime = header.match(/data:(.*?);/)?.[1] || "image/jpeg";
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new Blob([bytes], { type: mime });
}

async function uploadBase64(dataUrl: string, folder: string): Promise<string | null> {
  try {
    const blob = dataUrlToBlob(dataUrl);
    const ext = (blob.type.split("/")[1] || "jpg").replace("jpeg", "jpg");
    const fileName = `${folder}/migrated-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const { error } = await supabase.storage
      .from(BUCKET_NAME)
      .upload(fileName, blob, { cacheControl: "3600", upsert: false, contentType: blob.type });
    if (error) {
      console.error("Upload error:", error);
      return null;
    }
    const { data } = supabase.storage.from(BUCKET_NAME).getPublicUrl(fileName);
    return data.publicUrl;
  } catch (e) {
    console.error("dataUrl conversion failed:", e);
    return null;
  }
}

export interface MigrationResult {
  success: boolean;
  propertiesConverted: number;
  imagesConverted: number;
  error?: string;
}

/**
 * Convert all base64 images stored in the properties table into
 * Supabase Storage URLs, then update the rows. Idempotent — properties
 * with no base64 images are skipped.
 */
export async function migrateBase64Images(
  onProgress?: (done: number, total: number) => void
): Promise<MigrationResult> {
  try {
    const { data: properties, error } = await supabase
      .from("properties")
      .select("id, main_image, gallery_images, card_image_urls, floor_plan_image");

    if (error) throw error;

    const list = properties || [];
    let propertiesConverted = 0;
    let imagesConverted = 0;

    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      onProgress?.(i, list.length);

      const update: Record<string, unknown> = {};
      let changed = false;

      // main_image
      if (isBase64(p.main_image)) {
        const url = await uploadBase64(p.main_image, "main");
        if (url) { update.main_image = url; imagesConverted++; changed = true; }
      }

      // gallery_images
      const gallery = (p.gallery_images as string[]) || [];
      if (gallery.some(isBase64)) {
        const newGallery: string[] = [];
        for (const img of gallery) {
          if (isBase64(img)) {
            const url = await uploadBase64(img, "gallery");
            if (url) { newGallery.push(url); imagesConverted++; }
          } else {
            newGallery.push(img);
          }
        }
        update.gallery_images = newGallery;
        changed = true;
      }

      // card_image_urls
      const cards = (p.card_image_urls as string[]) || [];
      if (cards.some(isBase64)) {
        const newCards: string[] = [];
        for (const img of cards) {
          if (isBase64(img)) {
            const url = await uploadBase64(img, "main");
            if (url) { newCards.push(url); imagesConverted++; }
          } else {
            newCards.push(img);
          }
        }
        update.card_image_urls = newCards;
        changed = true;
      }

      // floor_plan_image
      if (isBase64(p.floor_plan_image)) {
        const url = await uploadBase64(p.floor_plan_image, "floorplan");
        if (url) { update.floor_plan_image = url; imagesConverted++; changed = true; }
      }

      if (changed) {
        const { error: updateError } = await supabase
          .from("properties")
          .update(update)
          .eq("id", p.id);
        if (!updateError) propertiesConverted++;
      }
    }

    onProgress?.(list.length, list.length);
    return { success: true, propertiesConverted, imagesConverted };
  } catch (e) {
    return {
      success: false,
      propertiesConverted: 0,
      imagesConverted: 0,
      error: e instanceof Error ? e.message : "Erro desconhecido",
    };
  }
}
