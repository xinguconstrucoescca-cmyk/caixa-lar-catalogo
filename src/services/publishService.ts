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
  cardImages?: string[];
  galleryImages: string[];
  floorPlanImage?: string;
  simulationButtonLabel?: string;
  simulationButtonUrl?: string;
  installmentValue?: string;
  installmentEnabled?: boolean;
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
  installment_value?: string | null;
  installment_enabled?: boolean | null;
}

/**
 * Fetch published properties for public display (optimized for listing)
 * Fetches only essential fields to reduce payload size
 * Only returns properties where status is active
 */
const isUrl = (s: unknown) => typeof s === "string" && (s.startsWith("http") || s.startsWith("/"));

export async function getPublishedProperties(): Promise<PublishedProperty[]> {
  // Fast path: RPC strips heavy base64 images server-side (tiny payload).
  const { data: rpcData, error: rpcError } = await supabase.rpc("get_catalog_properties");

  if (!rpcError && Array.isArray(rpcData)) {
    return rpcData.map((row: Record<string, unknown>) => {
      const cardImages = ((row.card_images as string[]) || []).filter(isUrl);
      return {
        id: row.id as string,
        title: row.title as string,
        shortDescription: (row.short_description as string) || "",
        fullDescription: "",
        location: (row.location as string) || "",
        bedrooms: (row.bedrooms as number) ?? 0,
        bathrooms: (row.bathrooms as number) ?? 0,
        parking: (row.parking_spots as number) ?? 0,
        area: (row.floor_area as number) ?? 0,
        priceRange: (row.price as string) || undefined,
        status: row.status as "active" | "inactive",
        mainImage: cardImages[0] || "",
        cardImages,
        galleryImages: [],
        floorPlanImage: undefined,
        simulationButtonLabel: undefined,
        simulationButtonUrl: undefined,
        installmentValue: (row.installment_value as string) || undefined,
        installmentEnabled: row.installment_enabled === true,
      };
    });
  }

  // Fallback (RPC not deployed yet): lightweight select without heavy columns.
  const { data, error } = await supabase
    .from("properties")
    .select("id, title, short_description, location, bedrooms, bathrooms, parking_spots, floor_area, price, status, main_image, card_image_urls, installment_value, installment_enabled")
    .eq("status", "active");

  if (error) {
    console.error("Error fetching published properties:", error);
    return [];
  }

  return (data || []).map((row) => {
    const mainImg = isUrl(row.main_image) ? (row.main_image as string) : "";
    const savedCardUrls = ((row.card_image_urls as string[]) || []).filter(isUrl);
    const cardImages = savedCardUrls.length > 0 ? savedCardUrls.slice(0, 3) : (mainImg ? [mainImg] : []);

    return {
      id: row.id,
      title: row.title,
      shortDescription: row.short_description,
      fullDescription: "",
      location: row.location,
      bedrooms: row.bedrooms,
      bathrooms: row.bathrooms,
      parking: row.parking_spots,
      area: row.floor_area,
      priceRange: row.price || undefined,
      status: row.status as "active" | "inactive",
      mainImage: mainImg,
      cardImages,
      galleryImages: [],
      floorPlanImage: undefined,
      simulationButtonLabel: undefined,
      simulationButtonUrl: undefined,
      installmentValue: (row.installment_value as string) || undefined,
      installmentEnabled: row.installment_enabled === true,
    };
  });
}

/**
 * Fetch a single published property by ID.
 * Uses published_data when available, falls back to direct columns so newly
 * created (not yet published) active properties are still visible.
 */
export async function getPublishedPropertyById(id: string): Promise<PublishedProperty | null> {
  const { data, error } = await supabase
    .from("properties")
    .select("id, title, short_description, full_description, location, bedrooms, bathrooms, parking_spots, floor_area, price, status, main_image, gallery_images, floor_plan_image, simulation_label, simulation_url, installment_value, installment_enabled, published_data")
    .eq("id", id)
    .maybeSingle();

  if (error || !data) {
    console.error("Error fetching published property:", error);
    return null;
  }

  const pd = data.published_data as unknown as PublishedDataJson | null;

  // If published_data exists, use it (canonical published snapshot)
  if (pd) {
    if (pd.status !== "active") return null;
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
      installmentValue: pd.installment_value || undefined,
      installmentEnabled: pd.installment_enabled === true,
    };
  }

  // Fallback: use direct columns for properties not yet published
  if (data.status !== "active") return null;
  return {
    id: data.id,
    title: data.title,
    shortDescription: data.short_description,
    fullDescription: data.full_description,
    location: data.location,
    bedrooms: data.bedrooms,
    bathrooms: data.bathrooms,
    parking: data.parking_spots,
    area: data.floor_area,
    priceRange: data.price || undefined,
    status: data.status as "active" | "inactive",
    mainImage: data.main_image || "",
    galleryImages: (data.gallery_images as string[]) || [],
    floorPlanImage: (data.floor_plan_image as string) || undefined,
    simulationButtonLabel: (data.simulation_label as string) || undefined,
    simulationButtonUrl: (data.simulation_url as string) || undefined,
    installmentValue: (data.installment_value as string) || undefined,
    installmentEnabled: data.installment_enabled === true,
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
    // 1. Fetch all properties and update published_data for each
    const { data: properties, error: fetchError } = await supabase
      .from("properties")
      .select("id, title, short_description, full_description, location, bedrooms, bathrooms, parking_spots, floor_area, price, status, main_image, gallery_images, floor_plan_image, simulation_label, simulation_url, installment_value, installment_enabled");

    if (fetchError) throw fetchError;

    for (const prop of properties || []) {
      const { error: updateError } = await supabase
        .from("properties")
        .update({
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
            installment_value: prop.installment_value,
            installment_enabled: prop.installment_enabled,
          },
        })
        .eq("id", prop.id);

      if (updateError) throw updateError;
    }

    // 2. Publish settings
    const { data: settings, error: settingsError } = await supabase
      .from("app_settings")
      .select("id, value");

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
      error: error instanceof Error ? error.message : "Erro desconhecido ao publicar",
    };
  }
}

