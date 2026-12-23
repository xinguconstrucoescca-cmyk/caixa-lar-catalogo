import { useQuery } from "@tanstack/react-query";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { getPublicFaqs } from "@/services/faqService";

const FaqSection = () => {
  const { data: faqs = [] } = useQuery({
    queryKey: ["public-faqs"],
    queryFn: getPublicFaqs,
    staleTime: 10 * 60 * 1000,
  });

  if (faqs.length === 0) return null;

  return (
    <section id="duvidas" className="w-full bg-card px-4 py-10 md:py-16">
      <div className="mx-auto max-w-3xl">
        <h2 className="text-2xl md:text-[30px] font-bold text-foreground mb-4 md:mb-6">
          Perguntas Frequentes
        </h2>
        <Accordion type="single" collapsible className="w-full divide-y divide-border border-t border-b">
          {faqs.map((faq) => (
            <AccordionItem key={faq.id} value={faq.id} className="border-none">
              <AccordionTrigger
                className={[
                  /* 44px+ touch target on mobile */
                  "py-4 md:py-5",
                  "text-[15px] md:text-[17px] font-semibold text-left",
                  "hover:no-underline hover:text-primary",
                  "[&[data-state=open]]:text-primary",
                  /* Remove default underline on icon */
                  "[&>svg]:shrink-0",
                ].join(" ")}
              >
                {faq.question}
              </AccordionTrigger>
              <AccordionContent className="text-sm md:text-base text-muted-foreground pb-4 leading-relaxed">
                {faq.answer}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </section>
  );
};

export default FaqSection;
