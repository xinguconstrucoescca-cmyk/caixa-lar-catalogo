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
    const { data } = await supabase
      .from("app_settings")
      .select("key, published_value")
      .in("key", ["simulation_button_label", "simulation_button_url"]);

    const map = new Map((data || []).map((r) => [r.key, r.published_value]));
    return {
      label: map.get("simulation_button_label") || defaultConfig.label,
      url: map.get("simulation_button_url") || defaultConfig.url,
    };
  } catch (error) {
    console.error("Error fetching published simulation config:", error);
    return defaultConfig;
  }
}

/**
 * Publish all draft data (properties and settings)
 */
export async function publishAllChanges(): Promise<{ success: boolean; error?: string }> {
  try {
    const { data: properties, error: fetchError } = await supabase
      .from("properties")
      .select("id, title, short_description, full_description, location, bedrooms, bathrooms, parking_spots, floor_area, price, status, main_image, gallery_images, floor_plan_image, simulation_label, simulation_url");

    if (fetchError) throw fetchError;

    if (properties && properties.length > 0) {
      const updates = properties.map((prop) => ({
        id: prop.id,
        published_data: {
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
        },
      }));

      const { error: updateError } = await supabase
        .from("properties")
        .upsert(updates, { onConflict: "id" });

      if (updateError) throw updateError;
    }

    const { data: settings, error: settingsError } = await supabase
      .from("app_settings")
      .select("id, value");

    if (settingsError) throw settingsError;

    if (settings && settings.length > 0) {
      const settingUpdates = settings.map((s) => ({ id: s.id, published_value: s.value }));
      const { error: settingsUpdateError } = await supabase
        .from("app_settings")
        .upsert(settingUpdates, { onConflict: "id" });

      if (settingsUpdateError) throw settingsUpdateError;
    }

    return { success: true };
  } catch (error) {
    console.error("Error publishing changes:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Erro desconhecido ao publicar",
    };
  }
}

