import { useQuery } from "@tanstack/react-query";
import { getConfigsPublicas } from "@/services/publicSettingsService";
import { lerDepoimentos } from "@/services/depoimentosService";
import { fotoProps } from "@/lib/imagem";

const PASSOS = [
  { titulo: "Escolha o modelo", texto: "Veja fotos, planta e os detalhes de cada casa." },
  { titulo: "Faça a simulação", texto: "Responda algumas perguntas pelo celular, sem sair de casa." },
  { titulo: "Receba o retorno", texto: "Um correspondente analisa e fala com você pelo WhatsApp." },
  { titulo: "Pegue as chaves", texto: "Aprovado o financiamento, a obra começa no seu lote." },
];

export function ComoFunciona() {
  return (
    <section id="como-funciona" className="container mx-auto px-4 py-10 md:py-16">
      <h2 className="text-2xl md:text-[34px] font-bold text-foreground mb-5 md:mb-7">Como funciona</h2>
      <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 md:gap-5">
        {PASSOS.map((p, i) => (
          <li key={p.titulo} className="bg-card rounded-[20px] p-5 md:p-6 flex sm:flex-col gap-3 shadow-sm">
            <span className="shrink-0 w-10 h-10 rounded-xl bg-accent text-accent-foreground font-display font-bold flex items-center justify-center">
              {i + 1}
            </span>
            <div className="space-y-1">
              <h3 className="text-lg font-bold">{p.titulo}</h3>
              <p className="text-[15px] leading-relaxed text-muted-foreground">{p.texto}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

const ENTRADAS = [
  { titulo: "FGTS", texto: "Reduz ou quita a entrada" },
  { titulo: "Boleto", texto: "Em até 6 vezes" },
  { titulo: "Cartão de crédito", texto: "Em até 12 vezes" },
  { titulo: "Moto ou carro", texto: "Como parte da entrada" },
  { titulo: "Seu lote", texto: "Mediante avaliação" },
  { titulo: "Dinheiro", texto: "Aquela reserva guardada" },
];

export function EntradaFacilitada() {
  return (
    <section id="entrada" className="bg-primary text-primary-foreground py-10 md:py-16">
      <div className="container mx-auto px-4 grid grid-cols-1 lg:grid-cols-[1fr_2fr] gap-6 lg:gap-10 items-center">
        <div className="space-y-3">
          <h2 className="text-2xl md:text-[34px] font-bold text-white">Entrada do seu jeito</h2>
          <p className="text-base md:text-lg text-[#D8E5DB]">
            Junte as formas que funcionam para você e reduza o valor da entrada.
          </p>
        </div>
        <ul className="grid grid-cols-2 md:grid-cols-3 gap-2.5 md:gap-3">
          {ENTRADAS.map((e) => (
            <li key={e.titulo} className="bg-white/10 rounded-2xl p-4">
              <strong className="block text-white text-[15px] md:text-base">{e.titulo}</strong>
              <span className="text-sm text-[#D8E5DB]">{e.texto}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** Depoimentos configurados em Admin → Configurações. Sem depoimento ativo, a seção some. */
export function Depoimentos() {
  const { data: lista = [] } = useQuery({
    queryKey: ["depoimentos-publicos"],
    queryFn: async () => lerDepoimentos((await getConfigsPublicas()).depoimentos).filter((d) => d.ativo),
    staleTime: 10 * 60 * 1000,
  });

  if (lista.length === 0) return null;

  return (
    <section id="depoimentos" className="container mx-auto px-4 py-10 md:py-16">
      <h2 className="text-2xl md:text-[34px] font-bold text-foreground mb-5 md:mb-7">Quem já mora em casa nova</h2>
      <div className="flex gap-4 overflow-x-auto snap-x snap-mandatory scrollbar-hide -mx-4 px-4 pb-2 md:grid md:grid-cols-2 lg:grid-cols-3 md:overflow-visible md:mx-0 md:px-0">
        {lista.map((d) => (
          <figure
            key={d.id}
            className="snap-start shrink-0 w-[85%] sm:w-[60%] md:w-auto bg-card rounded-[22px] overflow-hidden shadow-sm flex flex-col m-0"
          >
            {d.foto && (
              <img
                {...fotoProps(d.foto, [400, 640, 960], "(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 85vw")}
                alt={`Foto de ${d.nome}`}
                className="w-full aspect-[4/3] object-cover"
                width={640}
                height={480}
                loading="lazy"
                decoding="async"
              />
            )}
            <div className="p-5 flex flex-col gap-3 flex-1">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="hsl(var(--accent))" aria-hidden="true">
                <path d="M7.2 6C4.9 7.2 3.5 9.4 3.5 12v6h6.2v-6H6.6c0-1.6.9-2.9 2.4-3.6L7.2 6zm10 0c-2.3 1.2-3.7 3.4-3.7 6v6h6.2v-6h-3.1c0-1.6.9-2.9 2.4-3.6L17.2 6z" />
              </svg>
              <blockquote className="text-base md:text-lg leading-relaxed text-foreground m-0">“{d.frase}”</blockquote>
              <figcaption className="mt-auto text-sm">
                <span className="font-semibold text-foreground">{d.nome}</span>
                {d.detalhe && <span className="text-muted-foreground"> · {d.detalhe}</span>}
              </figcaption>
            </div>
          </figure>
        ))}
      </div>
    </section>
  );
}

export function FaixaSimular({ linkZap }: { linkZap?: string }) {
  return (
    <section className="container mx-auto px-4 py-10 md:py-16">
      <div className="bg-accent text-accent-foreground rounded-[28px] p-6 md:p-12 flex flex-col md:flex-row md:items-center md:justify-between gap-5">
        <div className="space-y-2">
          <h2 className="text-2xl md:text-[34px] font-bold">Descubra hoje se a casa cabe no seu bolso</h2>
          <p className="text-base md:text-lg">A simulação é gratuita e leva poucos minutos.</p>
        </div>
        <div className="flex flex-wrap gap-3 shrink-0">
          <a
            href="/simulacao"
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 md:flex-none text-center bg-marca-noite text-white rounded-xl px-6 py-3.5 font-bold"
          >
            Simular agora
          </a>
          {linkZap && (
            <a
              href={linkZap}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 md:flex-none text-center bg-white text-marca-noite rounded-xl px-6 py-3.5 font-semibold"
            >
              Falar no WhatsApp
            </a>
          )}
        </div>
      </div>
    </section>
  );
}
