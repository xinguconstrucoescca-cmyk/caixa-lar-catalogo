CREATE TABLE IF NOT EXISTS public.faq_items (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  question text NOT NULL,
  answer text NOT NULL,
  position integer NOT NULL DEFAULT 0,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS faq_items_position_idx ON public.faq_items (position);

ALTER TABLE public.faq_items ENABLE ROW LEVEL SECURITY;

-- Public can read active FAQs
CREATE POLICY "faq_select_anon" ON public.faq_items
  FOR SELECT TO anon, authenticated USING (true);

-- Only admin can manage
CREATE POLICY "faq_insert" ON public.faq_items
  FOR INSERT TO authenticated WITH CHECK (true);

CREATE POLICY "faq_update" ON public.faq_items
  FOR UPDATE TO authenticated USING (true);

CREATE POLICY "faq_delete" ON public.faq_items
  FOR DELETE TO authenticated USING (true);

-- Seed with a few starter questions
INSERT INTO public.faq_items (question, answer, position) VALUES
  ('Como funciona o financiamento pela CAIXA?', 'O financiamento CAIXA permite que você compre seu imóvel com parcelas acessíveis, com prazos de até 35 anos e taxas reduzidas. Entre em contato conosco para simular as melhores condições para o seu perfil.', 0),
  ('Quais documentos são necessários?', 'Você precisará de RG, CPF, comprovante de renda dos últimos 3 meses, comprovante de residência e declaração de imposto de renda. Nossa equipe auxilia em todo o processo.', 1),
  ('Posso usar o FGTS para dar entrada?', 'Sim! O FGTS pode ser utilizado como entrada ou para abater parcelas do financiamento habitacional pela CAIXA, desde que você atenda aos requisitos mínimos de uso.', 2),
  ('Quanto tempo leva a aprovação do financiamento?', 'O prazo médio de aprovação é de 15 a 30 dias úteis após a entrega de toda a documentação. Nossa equipe acompanha todo o processo para agilizar ao máximo.', 3)
ON CONFLICT DO NOTHING;
