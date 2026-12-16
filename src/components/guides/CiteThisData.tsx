/**
 * link-magnet-1: "Cite this data" box under a reference table -- a ready citation, a ready HTML link and
 * a CSV download of exactly the rows shown above. The citation text is server-rendered (readable without
 * JS); the three buttons act in the visitor's browser only, nothing is sent anywhere.
 */
import { useState } from "react";
import { Check, Copy, Download } from "lucide-react";

const TEXT = {
  en: {
    heading: "Cite this data",
    intro: "You may quote or reuse this table. Please link to this page as the source.",
    download: "Download CSV",
    copyText: "Copy citation",
    copyHtml: "Copy HTML link",
    copied: "Copied",
  },
  de: {
    heading: "Diese Daten zitieren",
    intro: "Diese Tabelle darf zitiert und weiterverwendet werden. Bitte diese Seite als Quelle verlinken.",
    download: "CSV herunterladen",
    copyText: "Quellenangabe kopieren",
    copyHtml: "HTML-Link kopieren",
    copied: "Kopiert",
  },
} as const;

const escapeHtml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function citationText(title: string, detail: string, url: string): string {
  return `WildParkRoutes. "${title}." ${detail} ${url}`;
}

export function citationHtml(title: string, url: string): string {
  return `<a href="${escapeHtml(url)}">${escapeHtml(title)}</a> (WildParkRoutes)`;
}

function downloadCsv(csv: string, filename: string) {
  // The BOM makes spreadsheet apps read the file as UTF-8 (park names and German text carry accents).
  const url = URL.createObjectURL(new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

const btn = "inline-flex min-h-10 items-center gap-1.5 rounded-md border border-border bg-background px-3 text-sm font-semibold text-foreground hover:bg-muted";

export function CiteThisData({ locale, title, url, detail, csvName, csv }: { locale: "en" | "de"; title: string; url: string; detail: string; csvName: string; csv: string }) {
  const t = TEXT[locale];
  const [copied, setCopied] = useState<"text" | "html" | null>(null);
  const text = citationText(title, detail, url);
  const copy = (kind: "text" | "html") => {
    void navigator.clipboard.writeText(kind === "text" ? text : citationHtml(title, url)).then(() => {
      setCopied(kind);
      setTimeout(() => setCopied(null), 2000);
    });
  };
  const icon = (kind: "text" | "html") => (copied === kind ? <Check className="h-4 w-4" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />);
  return (
    <aside data-cite-box className="mt-8 max-w-3xl rounded-lg border border-border bg-card p-4" aria-labelledby={`cite-${csvName}`}>
      <h3 id={`cite-${csvName}`} className="text-base font-semibold text-foreground">{t.heading}</h3>
      <p className="mt-1 text-sm text-muted-foreground">{t.intro}</p>
      <p className="mt-3 break-words rounded-md bg-muted px-3 py-2 text-sm text-foreground">{text}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" className={btn} onClick={() => downloadCsv(csv, csvName)}><Download className="h-4 w-4" aria-hidden />{t.download}</button>
        <button type="button" className={btn} onClick={() => copy("text")}>{icon("text")}{copied === "text" ? t.copied : t.copyText}</button>
        <button type="button" className={btn} onClick={() => copy("html")}>{icon("html")}{copied === "html" ? t.copied : t.copyHtml}</button>
      </div>
    </aside>
  );
}
