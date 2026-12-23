/** Ícone do WhatsApp (SVG, sem dependência). */
export function IconeWhatsApp({ className = "w-6 h-6" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={`${className} fill-current`} aria-hidden="true">
      <path d="M17.5 14.4c-.3-.1-1.7-.8-2-.9-.3-.1-.5-.1-.7.1-.2.3-.8.9-.9 1.1-.2.2-.3.2-.6.1-.3-.1-1.2-.5-2.3-1.4-.9-.8-1.4-1.7-1.6-2-.2-.3 0-.5.1-.6l.4-.5c.1-.2.2-.3.3-.5.1-.2 0-.4 0-.5l-.9-2.2c-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.5s1.1 2.9 1.2 3.1c.1.2 2.1 3.2 5.1 4.5.7.3 1.3.5 1.7.6.7.2 1.4.2 1.9.1.6-.1 1.7-.7 2-1.4.2-.7.2-1.2.2-1.4-.1-.1-.3-.2-.6-.3zM12 21.8c-1.8 0-3.5-.5-5-1.4l-.4-.2-3.7 1 1-3.6-.2-.4c-1-1.6-1.5-3.4-1.5-5.2 0-5.4 4.4-9.8 9.8-9.8 2.6 0 5.1 1 6.9 2.9 1.9 1.9 2.9 4.3 2.9 6.9 0 5.4-4.4 9.8-9.8 9.8zm8.4-18.2C18.1 1.3 15.2.1 12 .1 5.5.1.2 5.4.2 11.9c0 2.1.5 4.1 1.6 5.9L.1 24l6.3-1.7c1.7.9 3.7 1.4 5.6 1.4 6.5 0 11.8-5.3 11.8-11.8 0-3.2-1.2-6.1-3.4-8.3z" />
    </svg>
  );
}

interface Props {
  simularUrl?: string;
  rotulo?: string;
  linkZap?: string;
  rotuloZap?: string;
}

/** Barra fixa no rodapé do celular: Simular + WhatsApp (some no computador). */
export function BarraFixaCelular({ simularUrl, rotulo = "Simular financiamento", linkZap, rotuloZap = "Falar no WhatsApp" }: Props) {
  if (!simularUrl && !linkZap) return null;
  return (
    <div className="floating-cta flex lg:hidden gap-2.5 items-stretch">
      {simularUrl && (
        <a
          href={simularUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex-1 min-w-0 flex items-center justify-center text-center bg-accent text-accent-foreground rounded-xl px-3 py-3.5 font-bold text-base shadow-md truncate"
        >
          {rotulo}
        </a>
      )}
      {linkZap && (
        <a
          href={linkZap}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={rotuloZap}
          className={`${simularUrl ? "w-14 shrink-0" : "flex-1 gap-2 font-semibold"} flex items-center justify-center rounded-xl bg-[#1F7A45] text-white`}
        >
          <IconeWhatsApp />
          {!simularUrl && <span>{rotuloZap}</span>}
        </a>
      )}
    </div>
  );
}
