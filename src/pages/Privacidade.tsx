import { useEffect } from "react";
import { EMPRESA } from "@/lib/empresa";

/**
 * Política de Privacidade (LGPD). Linkada no rodapé e no formulário de
 * simulação, onde os dados pessoais são coletados.
 */
const Privacidade = () => {
  useEffect(() => {
    document.title = `Política de Privacidade | ${EMPRESA.nome}`;
  }, []);

  return (
    <div className="container mx-auto px-4 py-10 max-w-3xl">
      <h1 className="text-2xl md:text-3xl font-bold mb-6">Política de Privacidade</h1>

      <div className="space-y-5 text-sm md:text-base leading-relaxed text-foreground/90">
        <section>
          <h2 className="font-semibold text-lg mb-1">Quem somos</h2>
          <p>
            Este site é mantido por <strong>{EMPRESA.razaoSocial}</strong>, CNPJ {EMPRESA.cnpj},{" "}
            {EMPRESA.selo}, em {EMPRESA.cidade}. Somos os responsáveis (controladores) pelos dados
            pessoais enviados por aqui.
          </p>
        </section>

        <section>
          <h2 className="font-semibold text-lg mb-1">Quais dados coletamos</h2>
          <p>
            No formulário de simulação: nome, e-mail, telefone, data de nascimento, CPF (e o do
            cônjuge, se informado), renda e tipo de renda, situação cadastral (restrição no CPF) e o
            comprovante de renda enviado. Na navegação do catálogo, registramos apenas dados de
            acesso (páginas visitadas), sem identificar a pessoa.
          </p>
        </section>

        <section>
          <h2 className="font-semibold text-lg mb-1">Para que usamos</h2>
          <p>
            Somente para fazer a sua simulação de financiamento habitacional, analisar o
            enquadramento e entrar em contato com você, inclusive pelo WhatsApp. Não vendemos nem
            compartilhamos seus dados para outras finalidades.
          </p>
        </section>

        <section>
          <h2 className="font-semibold text-lg mb-1">Com quem compartilhamos</h2>
          <p>
            Os dados ficam com o Correspondente de {EMPRESA.cidade}. Eles só são encaminhados à
            instituição financeira se você decidir seguir com o financiamento, para a análise de
            crédito. Usamos serviços de armazenamento em nuvem para guardar as respostas e os
            comprovantes com segurança.
          </p>
        </section>

        <section>
          <h2 className="font-semibold text-lg mb-1">Por quanto tempo guardamos</h2>
          <p>
            Pelo tempo necessário para concluir a simulação e o atendimento, ou enquanto houver
            obrigação legal de guarda. Depois disso, os dados são excluídos.
          </p>
        </section>

        <section>
          <h2 className="font-semibold text-lg mb-1">Seus direitos</h2>
          <p>
            Pela Lei Geral de Proteção de Dados (Lei 13.709/2018) você pode pedir, a qualquer
            momento, para ver, corrigir ou excluir seus dados, ou retirar o seu consentimento. Basta
            falar com o nosso atendimento pelos canais de contato do Correspondente.
          </p>
        </section>

        <p className="text-xs text-muted-foreground pt-4">
          {EMPRESA.razaoSocial} · CNPJ {EMPRESA.cnpj} · {EMPRESA.cidade}
        </p>
      </div>
    </div>
  );
};

export default Privacidade;
