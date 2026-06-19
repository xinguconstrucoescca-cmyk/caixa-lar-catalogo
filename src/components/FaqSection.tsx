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
    <section className="container mx-auto px-4 py-10 max-w-2xl">
      <h2 className="text-xl md:text-2xl font-bold text-center text-foreground mb-6">
        Perguntas Frequentes
      </h2>
      <Accordion type="single" collapsible className="w-full divide-y divide-border border-t border-b">
        {faqs.map((faq) => (
          <AccordionItem key={faq.id} value={faq.id} className="border-none">
            <AccordionTrigger className="py-3.5 text-sm font-semibold text-left hover:no-underline hover:text-primary [&[data-state=open]]:text-primary">
              {faq.question}
            </AccordionTrigger>
            <AccordionContent className="text-sm text-muted-foreground pb-4 leading-relaxed">
              {faq.answer}
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </section>
  );
};

export default FaqSection;
