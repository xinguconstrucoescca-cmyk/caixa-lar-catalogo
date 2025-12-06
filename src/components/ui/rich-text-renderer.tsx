import DOMPurify from "dompurify";
import { cn } from "@/lib/utils";

interface RichTextRendererProps {
  content: string;
  className?: string;
}

export function RichTextRenderer({ content, className }: RichTextRendererProps) {
  // Check if content contains HTML tags
  const isHtml = /<[^>]+>/.test(content);

  if (!isHtml) {
    // Plain text - convert line breaks to paragraphs for backward compatibility
    const paragraphs = content.split(/\n\n+/).filter(Boolean);
    return (
      <div className={cn("rich-text-content", className)}>
        {paragraphs.map((para, index) => (
          <p key={index} className="mb-3 last:mb-0">
            {para.split("\n").map((line, i, arr) => (
              <span key={i}>
                {line}
                {i < arr.length - 1 && <br />}
              </span>
            ))}
          </p>
        ))}
      </div>
    );
  }

  // Sanitize HTML content
  const sanitizedHtml = DOMPurify.sanitize(content, {
    ALLOWED_TAGS: [
      "p",
      "br",
      "strong",
      "b",
      "em",
      "i",
      "u",
      "ul",
      "ol",
      "li",
      "h1",
      "h2",
      "h3",
      "h4",
      "h5",
      "h6",
    ],
    ALLOWED_ATTR: ["style"],
  });

  return (
    <div
      className={cn(
        "rich-text-content",
        "[&_p]:mb-3 [&_p:last-child]:mb-0",
        "[&_ul]:list-disc [&_ul]:pl-5 [&_ul]:mb-3",
        "[&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:mb-3",
        "[&_li]:mb-1",
        "[&_strong]:font-bold [&_b]:font-bold",
        "[&_em]:italic [&_i]:italic",
        "[&_u]:underline",
        className
      )}
      dangerouslySetInnerHTML={{ __html: sanitizedHtml }}
    />
  );
}
