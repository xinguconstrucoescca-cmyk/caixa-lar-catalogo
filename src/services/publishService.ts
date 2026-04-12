import { supabase } from "@/integrations/supabase/client";

export interface PublishedProperty {
  id: string;
  title: string;
  shortDescription: string;
  fullDescription: string;
  location: string;
  bedrooms: number;
  bathrooms: number;
  parking: number;
  area: number;
  priceRange?: string;
  status: "active" | "inactive";
  mainImage: string;
  galleryImages: string[];
  floorPlanImage?: string;
  simulationButtonLabel?: string;
  simulationButtonUrl?: string;
}

interface PublishedDataJson {
  title: string;
  short_description: string;
  full_description: string;
  location: string;
  bedrooms: number;
  bathrooms: number;
  parking_spots: number;
  floor_area: number;
  price: string | null;
  status: string;
  main_image: string | null;
  gallery_images: string[] | null;
  floor_plan_image: string | null;
  simulation_label: string | null;
  simulation_url: string | null;
}

/**
 * Fetch published properties for public display (optimized for listing)
 * Fetches only essential fields to reduce payload size
 * Only returns properties where status is active
 */
export async function getPublishedProperties(): Promise<PublishedProperty[]> {
  // Fetch from direct columns instead of published_data JSONB to avoid loading images
  const { data, error } = await supabase
    .from("properties")
    .select("id, title, short_description, location, bedrooms, bathrooms, parking_spots, floor_area, price, status, main_image")
    .eq("status", "active");

  if (error) {
    console.error("Error fetching published properties:", error);
    return [];
  }

  const properties: PublishedProperty[] = (data || []).map((row) => ({
    id: row.id,
    title: row.title,
    shortDescription: row.short_description,
    fullDescription: "", // Not needed for listing
    location: row.location,
    bedrooms: row.bedrooms,
    bathrooms: row.bathrooms,
    parking: row.parking_spots,
    area: row.floor_area,
    priceRange: row.price || undefined,
    status: row.status as "active" | "inactive",
    mainImage: row.main_image || "",
    galleryImages: [], // Not needed for listing
    floorPlanImage: undefined, // Not needed for listing
    simulationButtonLabel: undefined,
    simulationButtonUrl: undefined,
  }));

  return properties;
}

/**
 * Fetch a single published property by ID
 */
export async function getPublishedPropertyById(id: string): Promise<PublishedProperty | null> {
  const { data, error } = await supabase
    .from("properties")
    .select("id, published_data")
    .eq("id", id)
    .not("published_data", "is", null)
    .maybeSingle();

  if (error || !data) {
    console.error("Error fetching published property:", error);
    return null;
  }

  const pd = data.published_data as unknown as PublishedDataJson | null;
  if (!pd || pd.status !== "active") return null;

  return {
    id: data.id,
    title: pd.title,
    shortDescription: pd.short_description,
    fullDescription: pd.full_description,
    location: pd.location,
    bedrooms: pd.bedrooms,
    bathrooms: pd.bathrooms,
    parking: pd.parking_spots,
    area: pd.floor_area,
    priceRange: pd.price || undefined,
    status: pd.status as "active" | "inactive",
    mainImage: pd.main_image || "",
    galleryImages: pd.gallery_images || [],
    floorPlanImage: pd.floor_plan_image || undefined,
    simulationButtonLabel: pd.simulation_label || undefined,
    simulationButtonUrl: pd.simulation_url || undefined,
  };
}

/**
 * Fetch published simulation button settings
 */
export async function getPublishedSimulationConfig(): Promise<{ label: string; url: string }> {
  const defaultConfig = {
    label: "Simular Financiamento",
    url: "https://www8.caixa.gov.br/siopiinternet-web/simulaOperacaoInternet.do?method=inicializarCasoUso",
  };

  try {
    const [{ data: labelData }, { data: urlData }] = await Promise.all([
      supabase
        .from("app_settings")
        .select("published_value")
        .eq("key", "simulation_button_label")
        .maybeSingle(),
      supabase
        .from("app_settings")
        .select("published_value")
        .eq("key", "simulation_button_url")
        .maybeSingle(),
    ]);

    return {
      label: labelData?.published_value || defaultConfig.label,
      url: urlData?.published_value || defaultConfig.url,
    };
  } catch (error) {
    console.error("Error fetching published simulation config:", error);
    return defaultConfig;
  }
}

/**
 * Publish all draft data (properties and settings)
 * This copies current draft state to published state
 */
export async function publishAllChanges(): Promise<{ success: boolean; error?: string }> {
  try {
    // 1. Update all properties: copy current fields to published_data
    const { data: properties, error: fetchError } = await supabase
      .from("properties")
      .select("*");

    if (fetchError) throw fetchError;

    // Update each property's published_data with current values
    for (const prop of properties || []) {
      const publishedData = {
        title: prop.title,
        short_description: prop.short_description,
        full_description: prop.full_description,
        location: prop.location,
        bedrooms: prop.bedrooms,
        bathrooms: prop.bathrooms,
        parking_spots: prop.parking_spots,
        floor_area: prop.floor_area,
        price: prop.price,
        status: prop.status,
        main_image: prop.main_image,
        gallery_images: prop.gallery_images,
        floor_plan_image: prop.floor_plan_image,
        simulation_label: prop.simulation_label,
        simulation_url: prop.simulation_url,
      };

      const { error: updateError } = await supabase
        .from("properties")
        .update({ published_data: publishedData })
        .eq("id", prop.id);

      if (updateError) throw updateError;
    }

    // 2. Update app_settings: copy value to published_value
    const { data: settings, error: settingsError } = await supabase
      .from("app_settings")
      .select("*");

    if (settingsError) throw settingsError;

    for (const setting of settings || []) {
      const { error: updateError } = await supabase
        .from("app_settings")
        .update({ published_value: setting.value })
        .eq("id", setting.id);

      if (updateError) throw updateError;
    }

    return { success: true };
  } catch (error) {
    console.error("Error publishing changes:", error);
    return { 
      success: false, 
      error: error instanceof Error ? error.message : "Erro desconhecido ao publicar" 
    };
  }
}

/**
 * Check if there are unpublished changes
 */
export async function hasUnpublishedChanges(): Promise<boolean> {
  try {
    // Check properties for differences
    const { data: properties } = await supabase
      .from("properties")
      .select("title, short_description, full_description, location, bedrooms, bathrooms, parking_spots, floor_area, price, status, main_image, gallery_images, floor_plan_image, simulation_label, simulation_url, published_data");

    for (const prop of properties || []) {
      const pd = prop.published_data as unknown as PublishedDataJson | null;
      
      // New property never published
      if (!pd) return true;
      
      // Check if any field differs
      if (
        pd.title !== prop.title ||
        pd.short_description !== prop.short_description ||
        pd.full_description !== prop.full_description ||
        pd.location !== prop.location ||
        pd.bedrooms !== prop.bedrooms ||
        pd.bathrooms !== prop.bathrooms ||
        pd.parking_spots !== prop.parking_spots ||
        pd.floor_area !== prop.floor_area ||
        pd.price !== prop.price ||
        pd.status !== prop.status ||
        pd.main_image !== prop.main_image ||
        pd.floor_plan_image !== prop.floor_plan_image ||
        pd.simulation_label !== prop.simulation_label ||
        pd.simulation_url !== prop.simulation_url ||
        JSON.stringify(pd.gallery_images) !== JSON.stringify(prop.gallery_images)
      ) {
        return true;
      }
    }

    // Check settings
    const { data: settings } = await supabase
      .from("app_settings")
      .select("value, published_value");

    for (const setting of settings || []) {
      if (setting.value !== setting.published_value) {
        return true;
      }
    }

    return false;
  } catch (error) {
    console.error("Error checking unpublished changes:", error);
    return false;
  }
}
