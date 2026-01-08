import { supabase } from "@/integrations/supabase/client";

let cachedBuilderLogoUrl: string | null = null;
let isFetching = false;
let fetchPromise: Promise<string | null> | null = null;

/**
 * Fetch builder logo URL with caching to avoid N+1 queries
 * Returns cached value if available, otherwise fetches once
 */
export async function getBuilderLogoUrl(): Promise<string | null> {
  // Return cached value if available
  if (cachedBuilderLogoUrl !== null) {
    return cachedBuilderLogoUrl;
  }

  // If already fetching, wait for the existing promise
  if (isFetching && fetchPromise) {
    return fetchPromise;
  }

  // Start fetching
  isFetching = true;
  fetchPromise = (async () => {
    try {
      const { data } = await supabase
        .from("app_settings")
        .select("value")
        .eq("key", "builder_logo_url")
        .maybeSingle();

      cachedBuilderLogoUrl = data?.value || null;
      return cachedBuilderLogoUrl;
    } catch (error) {
      console.error("Error fetching builder logo:", error);
      return null;
    } finally {
      isFetching = false;
    }
  })();

  return fetchPromise;
}

/**
 * Clear the cached builder logo (useful after admin updates)
 */
export function clearBuilderLogoCache(): void {
  cachedBuilderLogoUrl = null;
  fetchPromise = null;
}
