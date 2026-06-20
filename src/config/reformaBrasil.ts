// Configuração do portal "Reforma Brasil".
//
// O número do convênio abaixo é vinculado automaticamente na etapa em que o
// simulador oficial pergunta se o cliente foi atendido por um Correspondente
// CAIXA AQUI. O cliente não precisa digitar nada — já vai preenchido.
//
// Para trocar o convênio, basta alterar o valor abaixo.
export const CONVENIO_REFORMA_BRASIL = "073865";

// Nome do correspondente exibido ao cliente.
export const CORRESPONDENTE_NOME = "Correspondente CAIXA AQUI";

// URL do simulador oficial da CAIXA (passo seguro / SMS é concluído lá).
export const SIMULADOR_OFICIAL_URL = "https://reformacasabrasil.caixa.gov.br/simulacao";

// Serviços de reforma oferecidos pelo programa (o cliente escolhe até 3).
export const SERVICOS_REFORMA = [
  "Elétrica",
  "Hidráulica / Encanamento",
  "Pintura",
  "Acessibilidade",
  "Telhado / Cobertura",
  "Pisos e revestimentos",
  "Esquadrias (portas e janelas)",
  "Banheiro",
  "Cozinha",
  "Ampliação de cômodo",
] as const;

export const MAX_SERVICOS = 3;
