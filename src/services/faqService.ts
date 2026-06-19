import { supabase } from "@/integrations/supabase/client";

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
  position: number;
  active: boolean;
}

export async function getPublicFaqs(): Promise<FaqItem[]> {
  const { data, error } = await supabase
    .from("faq_items")
    .select("id, question, answer, position, active")
    .eq("active", true)
    .order("position");
  if (error) return [];
  return (data || []) as FaqItem[];
}

export async function getAllFaqs(): Promise<FaqItem[]> {
  const { data, error } = await supabase
    .from("faq_items")
    .select("id, question, answer, position, active")
    .order("position");
  if (error) return [];
  return (data || []) as FaqItem[];
}

export async function createFaq(question: string, answer: string, position: number): Promise<FaqItem | null> {
  const { data, error } = await supabase
    .from("faq_items")
    .insert({ question, answer, position, active: true })
    .select()
    .single();
  if (error) { console.error(error); return null; }
  return data as FaqItem;
}

export async function updateFaq(id: string, fields: Partial<Pick<FaqItem, "question" | "answer" | "position" | "active">>): Promise<boolean> {
  const { error } = await supabase.from("faq_items").update(fields).eq("id", id);
  return !error;
}

export async function deleteFaq(id: string): Promise<boolean> {
  const { error } = await supabase.from("faq_items").delete().eq("id", id);
  return !error;
}

export async function reorderFaqs(items: { id: string; position: number }[]): Promise<void> {
  await Promise.all(items.map(({ id, position }) =>
    supabase.from("faq_items").update({ position }).eq("id", id)
  ));
}
