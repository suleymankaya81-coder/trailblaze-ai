import { AffiliateNote } from "@/components/shared/AffiliateNote";

/** Answer-first paragraph right under a page hero (text composed from stored facts by the caller).
 *  disclosure: family pages with partner blocks show the existing disclosure sentence directly under the answer,
 *  above the first partner block (the booking strip). */
export function AnswerLead({ lines, disclosure = false }: { lines: string[]; disclosure?: boolean }) {
  if (!lines.length) return disclosure ? <div className="container-page pt-6"><AffiliateNote /></div> : null;
  return (
    <section aria-label="Short answer" className="container-page pt-8">
      <p id="answer" className="max-w-3xl text-lg leading-relaxed text-foreground">{lines.join(" ")}</p>
      {disclosure && <AffiliateNote className="mt-3 max-w-3xl" />}
    </section>
  );
}
