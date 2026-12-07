/**
 * Identificação de quem opera o site (exibida no rodapé, no formulário de
 * simulação e na política de privacidade). O site deve se apresentar sempre
 * como o correspondente — nunca com a marca/logo da CAIXA.
 */
export const EMPRESA = {
  razaoSocial: "L N MAGALHÃES NEGÓCIOS FINANCEIROS",
  nome: "L N Magalhães Negócios Financeiros",
  cnpj: "46.885.409/0001-33",
  cidade: "São Félix do Xingu - PA",
  selo: "Correspondente CAIXA AQUI Autorizado",
  /** Logo do site: ícone + "Catálogo de Imóveis" (sem nome de empresa). */
  logo: "/logo-catalogo-480.webp",
} as const;

/** Aviso exibido onde dados pessoais são coletados. */
export const AVISO_DADOS =
  `Seus dados serão enviados ao Correspondente de ${EMPRESA.cidade} ` +
  `(${EMPRESA.nome}, CNPJ ${EMPRESA.cnpj} — ${EMPRESA.selo}) ` +
  "e usados somente para a sua simulação de financiamento.";

/** Versão curta do aviso, para o rodapé das perguntas do formulário. */
export const AVISO_DADOS_CURTO =
  `Seus dados vão somente para o Correspondente de ${EMPRESA.cidade}, para a sua simulação.`;
