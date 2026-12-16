import { Link } from "@/components/site/LocalLink";
import { StaticPageLayout } from "@/components/site/StaticPageLayout";
import { PartnerList } from "./PartnerList";

export function AffiliateDe() {
  return (
    <StaticPageLayout
      eyebrow={<>Transparenz</>}
      title={<>Affiliate-Hinweis</>}
      lede={<>WildParkRoutes erhält möglicherweise eine Provision, wenn Sie über Links auf dieser Website buchen oder kaufen – ohne Mehrkosten für Sie.</>}
      updated={<>Zuletzt aktualisiert: 16. Dezember 2026</>}
    >
      <section>
        <h2>So funktioniert es</h2>
        <p>
          WildParkRoutes erhält derzeit Provisionen über die folgenden Partner und Programme. Wenn
          Sie auf einen dieser Partnerlinks klicken und anschließend buchen oder kaufen, erhalten
          wir möglicherweise eine kleine Provision. Affiliate-Links werden vom jeweiligen Netzwerk
          im Auftrag des Partners erfasst.
        </p>
        <PartnerList locale="de" />
        <p>
          Manche Schaltflächen – zum Beispiel für Ausrüstung von REI – sind gewöhnliche
          Direktlinks zu Marken, von denen wir nicht bezahlt werden. Daran verdienen wir nichts.
        </p>
        <p>
          Die Provision zahlt der Partner aus seinem eigenen Marketingbudget. Sie ändert den Preis
          nicht, den Sie zahlen, und wird nie auf ein Angebot aufgeschlagen.
        </p>
      </section>

      <section>
        <h2>Wo Sie diesen Hinweis finden</h2>
        <p>
          Der Link „Affiliate-Hinweis“ in der Fußzeile öffnet diese Erklärung unserer
          Partnerschaften. Schaltflächen zum Buchen und Kaufen nennen den Anbieter, zu dem sie
          führen. Externe Links öffnen sich in einem neuen Tab; beim Klick kann das
          Affiliate-Tracking eine Empfehlung erfassen.
        </p>
        <p>
          Preise und Verfügbarkeiten auf WildParkRoutes sind Schätzungen zum Zeitpunkt unserer
          Recherche. Maßgeblich für aktuelle Preise, Verfügbarkeit und Stornobedingungen ist
          immer die Website des Partners.
        </p>
        <p>
          Eine allgemein verständliche Übersicht (auf Englisch) darüber, was bezahlte Werbung auf
          Websites bedeutet, finden Sie auf{" "}
          <a href="https://paidforadvertising.com/" target="_blank" rel="noopener noreferrer">
            paidforadvertising.com
          </a>
          .
        </p>
      </section>

      <section>
        <h2>Warum wir das tun</h2>
        <p>
          Durch Affiliate-Provisionen bleibt WildParkRoutes kostenlos. Sie ermöglichen es uns,
          weiter Reiseziele zu recherchieren, Reisemöglichkeiten zu vergleichen und Routenführer
          zu schreiben – ohne Abonnement und ohne Bezahlschranke.
        </p>
      </section>

      <section>
        <h2>Unsere redaktionellen Grundsätze</h2>
        <p>
          Empfehlungen auf WildParkRoutes beruhen auf unserer eigenen Recherche zu Lage,
          Bewertungen und Eignung für die jeweilige Reiseart – nicht darauf, welcher Partner die
          höchste Provision zahlt. Ob wir an einer Unterkunft, einem Mietfahrzeug oder einer
          Aktivität verdienen, hat keinen Einfluss darauf, ob sie auf der Website erscheint oder
          wie sie beschrieben wird. Ist ein Link noch nicht buchbar, steht das auf der
          Schaltfläche, statt Sie auf eine fehlerhafte Seite zu schicken.
        </p>
      </section>

      <section>
        <h2>Wo Affiliate-Links erscheinen</h2>
        <p>
          Affiliate-Links stehen auf Reiseseiten bei Flügen, Mietfahrzeugen, Unterkünften, Touren
          und ausgewählter Reiseausrüstung. Externe Links öffnen sich in einem neuen Tab, damit
          Sie Ihre Stelle auf WildParkRoutes nicht verlieren.
        </p>
      </section>

      <section>
        <h2>Fragen</h2>
        <p>
          Bei Fragen zu einem bestimmten Link oder einer Partnerschaft schreiben Sie uns über die{" "}
          <Link to="/contact">Kontaktseite</Link> (auf Englisch). Wer die Website betreibt, steht
          in den <Link to="/legal-notice">Rechtlichen Hinweisen</Link>.
        </p>
      </section>
    </StaticPageLayout>
  );
}
