/** Ícone da marca: casinha em fundo verde (sem logo de banco). */
export function MarcaIcone({ tamanho = 40 }: { tamanho?: number }) {
  return (
    <span
      className="shrink-0 rounded-xl bg-primary flex items-center justify-center"
      style={{ width: tamanho, height: tamanho }}
      aria-hidden="true"
    >
      <svg width={tamanho * 0.55} height={tamanho * 0.55} viewBox="0 0 24 24" fill="none" stroke="hsl(var(--background))" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 11l9-7 9 7" />
        <path d="M5 10v10h14V10" />
        <path d="M10 20v-6h4v6" />
      </svg>
    </span>
  );
}
