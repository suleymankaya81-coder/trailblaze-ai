import { T } from "@/lib/i18n";
import { AFFILIATE_DISCLOSURE } from "@/components/shared/AffiliateNote";
import { Link } from "@/components/site/LocalLink";
import { StaticPageLayout } from "@/components/site/StaticPageLayout";
import { OPERATOR } from "@/lib/legal/operator";

export function LegalNoticeDe() {
  return (
    <StaticPageLayout
      eyebrow={<>Rechtliches</>}
      title={<>Rechtliche Hinweise</>}
      lede={<>Wer WildParkRoutes betreibt, wie Sie uns erreichen und wofür wir verantwortlich sind – und wofür nicht.</>}
      updated={<>Zuletzt aktualisiert: 16. Dezember 2026</>}
    >
      <section>
        <h2>Betreiber dieser Website</h2>
        <p>
          {OPERATOR.domain} wird von {OPERATOR.name} betrieben, einer unabhängigen Reiseführer-Website
          über Nationalparks und Outdoor-Reiseziele. Der Betreiber hat seinen Sitz in der {OPERATOR.country.de}.
        </p>
        {OPERATOR.address && <p>{OPERATOR.address.join(", ")}</p>}
      </section>

      <section>
        <h2>Kontakt</h2>
        <p>
          E-Mail: <a href={`mailto:${OPERATOR.email}`}>{OPERATOR.email}</a>
          <br />
          Kontaktformular: <Link to="/contact">Kontaktseite</Link> (auf Englisch)
        </p>
        <p>Wir antworten auf Deutsch oder Englisch.</p>
      </section>

      <section>
        <h2>Art des Angebots</h2>
        <p>
          {OPERATOR.name} veröffentlicht Reiseinformationen und Empfehlungen. Wir verkaufen keine
          Produkte, nehmen keine Buchungen entgegen und wickeln keine Zahlungen ab. Wenn Sie einem
          Link folgen und dort buchen oder kaufen, kommt der Vertrag immer zwischen Ihnen und dem
          jeweiligen Anbieter zustande – zu dessen eigenen Bedingungen.
        </p>
      </section>

      <section>
        <h2>Affiliate-Offenlegung</h2>
        <p>
          <T>{AFFILIATE_DISCLOSURE}</T> Einzelheiten und die Liste der Partner finden Sie im{" "}
          <Link to="/affiliate-disclosure">Affiliate-Hinweis</Link>.
        </p>
      </section>

      <section>
        <h2>Haftung für Inhalte</h2>
        <p>
          Wir erstellen die Inhalte dieser Website mit Sorgfalt. Wir können jedoch nicht
          gewährleisten, dass sie jederzeit vollständig, richtig und aktuell sind. Parkregeln,
          Gebühren, Reservierungspflichten, Straßenverhältnisse und Sperrungen ändern sich;
          maßgeblich sind die Angaben der jeweiligen Parkverwaltung. Bitte prüfen Sie diese vor
          Ihrer Reise.
        </p>
      </section>

      <section>
        <h2>Haftung für Links</h2>
        <p>
          Diese Website enthält Links zu externen Websites Dritter. Auf deren Inhalte haben wir
          keinen Einfluss; für die Inhalte der verlinkten Seiten ist der jeweilige Betreiber
          verantwortlich. Erfahren wir, dass eine verlinkte Seite gegen geltendes Recht verstößt,
          entfernen wir den Link.
        </p>
      </section>

      <section>
        <h2>Preise und Verfügbarkeit</h2>
        <p>
          Die auf dieser Website genannten Preise sind Schätzungen oder typische Werte und als
          solche gekennzeichnet (zum Beispiel „Geschätzt ab“). Es gelten der aktuelle Preis, die
          Verfügbarkeit und die Stornobedingungen auf der Website des jeweiligen Anbieters.
        </p>
      </section>

      <section>
        <h2>Offizielle Daten und Sicherheitshinweise</h2>
        <p>
          Wo wir Angaben aus offiziellen Quellen wie dem U.S. National Park Service zeigen, nennen
          wir die Quelle und den Zeitpunkt des Abrufs. Sicherheitsrelevante Hinweise geben wir im
          Wortlaut der Quelle wieder, in der Regel auf Englisch. Unsere Quellen sind unter{" "}
          <Link to="/data-sources">Offizielle Datenquellen</Link> aufgeführt (auf Englisch).
        </p>
      </section>

      <section>
        <h2>Klimadaten</h2>
        <p>
          Die Klimawerte auf dieser Website sind langjährige Durchschnittswerte aus NASA POWER.
          Sie beschreiben typische Bedingungen und sind weder eine Vorhersage noch eine Aussage
          über die beste Reisezeit.
        </p>
      </section>

      <section>
        <h2>Urheberrecht und Bildnachweise</h2>
        <p>
          Die Texte und die Gestaltung dieser Website gehören {OPERATOR.name} oder den jeweiligen
          Lizenzgebern. Fotos werden unter Lizenz verwendet; der Bildnachweis steht beim
          jeweiligen Bild. Kartendaten © OpenStreetMap-Mitwirkende. Sie dürfen Seiten für den
          privaten Gebrauch ansehen und teilen; jede weitere Verwendung bedarf unserer Zustimmung
          oder der des jeweiligen Rechteinhabers.
        </p>
      </section>

      <section>
        <h2>Marken</h2>
        <p>
          Namen und Logos von Partnern und anderen auf dieser Website genannten Unternehmen
          gehören ihren jeweiligen Inhabern. Ihre Nennung bedeutet nicht, dass sie diese Website
          unterstützen.
        </p>
      </section>

      <section>
        <h2>Hinweise auf Rechtsverstöße</h2>
        <p>
          Wenn Sie der Ansicht sind, dass Inhalte dieser Website Ihre Rechte verletzen, etwa ein
          Urheberrecht, schreiben Sie bitte an{" "}
          <a href={`mailto:${OPERATOR.email}`}>{OPERATOR.email}</a> und nennen Sie die betroffene
          Seite. Wir prüfen den Hinweis und entfernen Inhalte, die sich als rechtswidrig erweisen.
          Bitte wenden Sie sich zuerst an uns, bevor Sie einen Anwalt einschalten.
        </p>
      </section>

      <section>
        <h2>Verbraucherstreitbeilegung</h2>
        <p>
          Wir sind weder verpflichtet noch bereit, an Streitbeilegungsverfahren vor einer
          Verbraucherschlichtungsstelle teilzunehmen.
        </p>
      </section>

      <section>
        <h2>Sprachfassungen</h2>
        <p>
          Diese Hinweise liegen auf Deutsch und Englisch vor. Weichen die beiden Fassungen
          voneinander ab, gilt die englische Fassung.
        </p>
      </section>
    </StaticPageLayout>
  );
}
