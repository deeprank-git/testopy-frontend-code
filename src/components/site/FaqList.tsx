// The FAQ accordion of Contact Us, also used by the home-page FAQ block.
// Answers are CMS rich text: bold words and links keep the original styling.
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { RichText } from "@/components/site/RichText";
import { cn } from "@/lib/utils";

export type FaqItem = { question: string; answerHtml: string; slot: number };

const ANSWER =
  "[&_a]:font-medium [&_a]:text-primary [&_a]:underline-offset-4 [&_a:hover]:underline [&_b]:font-semibold [&_b]:text-foreground [&_strong]:font-semibold [&_strong]:text-foreground [&_p+p]:mt-3";

export function FaqList({ items, className }: { items: FaqItem[]; className?: string }) {
  return (
    <Accordion
      type="single"
      collapsible
      className={cn(
        "overflow-hidden rounded-[22px] border border-border bg-card shadow-card",
        className,
      )}
    >
      {items.map(({ question, answerHtml, slot }) => (
        <AccordionItem
          key={slot}
          value={`faq-${slot}`}
          className="border-b border-border/80 last:border-b-0"
        >
          <AccordionTrigger className="gap-4 px-5 py-5 text-[15px] font-semibold text-foreground transition-colors hover:text-primary hover:no-underline data-[state=open]:text-primary sm:px-7 [&>svg]:text-muted-foreground">
            {question}
          </AccordionTrigger>
          <AccordionContent className="px-5 pb-6 text-[15px] leading-relaxed text-muted-foreground sm:px-7">
            <RichText html={answerHtml} className={ANSWER} />
          </AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  );
}
