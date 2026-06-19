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
    <section className="w-full px-4 py-8 md:py-12">
      <div className="mx-auto max-w-2xl">
        <h2 className="text-lg md:text-2xl font-bold text-center text-foreground mb-5 md:mb-7">
          Perguntas Frequentes
        </h2>
        <Accordion type="single" collapsible className="w-full divide-y divide-border border-t border-b">
          {faqs.map((faq) => (
            <AccordionItem key={faq.id} value={faq.id} className="border-none">
              <AccordionTrigger
                className={[
                  /* 44px+ touch target on mobile */
                  "py-4 md:py-5",
                  "text-sm md:text-base font-semibold text-left",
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
