import { Link } from "@/components/site/LocalLink";
import { StaticPageLayout } from "@/components/site/StaticPageLayout";
import { CONTACT_EMAIL } from "@/config/site";
import { PartnerList } from "./PartnerList";

export function PrivacyDe() {
  return (
    <StaticPageLayout
      eyebrow={<>Rechtliches</>}
      title={<>Datenschutzerklärung</>}
      lede={<>Diese Erklärung beschreibt, welche Daten WildParkRoutes bei der Nutzung der Website erhebt, wofür wir sie verwenden und welche Wahlmöglichkeiten Sie haben.</>}
      updated={<>Zuletzt aktualisiert: 16. Dezember 2026</>}
    >
      <section>
        <h2>Verantwortlicher</h2>
        <p>
          WildParkRoutes („wir“, „uns“) betreibt wildparkroutes.com und die zugehörigen Seiten (die
          „Website“). Diese Erklärung gilt für Besucherinnen und Besucher der Website. Wer die
          Website betreibt, steht in den <Link to="/legal-notice">Rechtlichen Hinweisen</Link>; Sie
          erreichen uns unter <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
        </p>
      </section>

      <section>
        <h2>Welche Daten wir erheben</h2>
        <p>
          Wir erheben so wenig Daten wie möglich. Für die Nutzung der Website ist kein Konto
          nötig; Ihren Namen und Ihre E-Mail-Adresse erfassen wir nur, wenn Sie uns schreiben. Wir
          erheben keine Postanschriften und keine Zahlungsdaten – Buchungen und Käufe finden
          vollständig auf den Websites unserer Partner statt, nicht auf WildParkRoutes.
        </p>
        <ul>
          <li>
            <strong>Besuchsstatistik.</strong> Zwei Werkzeuge zählen, wie die Website genutzt wird:
            die Besucherstatistik unseres Hosting-Anbieters und Google Analytics. Beide sind unten
            beschrieben.
          </li>
          <li>
            <strong>Klick-Erfassung bei externen Links.</strong> Wenn Sie auf einen Link zu einem
            unserer Partner klicken (etwa „Verfügbarkeit prüfen“, „Reservieren“ oder „Kaufen“),
            speichern wir, welches Angebot angeklickt wurde, auf welcher Reiseziel-Seite es stand,
            eine zufällig erzeugte Sitzungskennung, den Zeitpunkt und die Seite, von der aus Sie
            geklickt haben. So erkennen wir, welche Empfehlungen nützlich sind, und unsere Partner
            können uns die Empfehlung zuordnen.
          </li>
          <li>
            <strong>Lokaler Speicher.</strong> Wir legen eine zufällig erzeugte Sitzungskennung im
            lokalen Speicher (Local Storage) Ihres Browsers ab, damit mehrere Klicks während eines
            Besuchs zusammengefasst werden können. Diese Kennung ist nicht mit Ihrem Namen, Ihrer
            E-Mail-Adresse oder anderen persönlichen Angaben verknüpft.
          </li>
          <li>
            <strong>Kontaktformular.</strong> Wenn Sie das Formular auf der{" "}
            <Link to="/contact">Kontaktseite</Link> absenden, speichern wir Ihren Namen, Ihre
            E-Mail-Adresse und Ihre Nachricht in der Datenbank der Website, um Ihre Anfrage zu
            prüfen und zu beantworten. Der separate E-Mail-Link öffnet Ihr eigenes
            E-Mail-Programm; wenn Sie diese E-Mail senden, erhalten wir sie unter {CONTACT_EMAIL}.
          </li>
        </ul>
      </section>

      <section>
        <h2>Hosting</h2>
        <p>
          Die Website wird bei Lovable gehostet. Wie bei jeder Website erhalten die Server des
          Hosting-Anbieters Ihre IP-Adresse und die Adresse der aufgerufenen Seite, um die Seite
          auszuliefern.
        </p>
        <p>
          Unser Hosting-Anbieter setzt ein einziges, unbedingt erforderliches Cookie. Es stellt
          sicher, dass alle Seiten, die Sie laden, aus derselben Version der Website stammen. Es
          enthält keine Informationen über Sie und läuft innerhalb von 7 Tagen ab.
        </p>
      </section>

      <section>
        <h2>Besucherstatistik von Lovable</h2>
        <p>
          Die Besucherstatistik von Lovable verwendet keine Cookies, speichert nichts auf Ihrem
          Gerät, bewahrt keine IP-Adressen auf und identifiziert keine Besucher. Lovable erhebt
          diese Daten für uns. Die{" "}
          <a href="https://lovable.dev/privacy" target="_blank" rel="noopener noreferrer">Datenschutzerklärung von Lovable</a>{" "}
          erläutert, wie Lovable damit umgeht.
        </p>
        <p>
          Erfasst werden die besuchten Seiten, die Herkunft der Besucher, ihr Land, Browser,
          Betriebssystem und Gerätetyp, die Verweildauer, die Ladegeschwindigkeit der Seiten,
          Fehler sowie angeklickte Schaltflächen und Links. Detaillierte Daten werden 90 Tage
          aufbewahrt, Tageszusammenfassungen ein Jahr.
        </p>
        <p>
          Klicks erfassen wir bei allen Besuchern, es sei denn, Ihr Browser sendet das Signal
          „Global Privacy Control“. Grundlegende Besuchsstatistiken zählen wir bei allen
          Besuchern: besuchte Seiten, Verweildauer, Seitengeschwindigkeit und Fehler. Dafür
          werden keine Cookies verwendet, und Sie werden nicht identifiziert.
        </p>
      </section>

      <section>
        <h2>Google Analytics</h2>
        <p>
          Auf wildparkroutes.com nutzen wir außerdem Google Analytics 4, einen Dienst von Google.
          Google erhält die aufgerufenen Seiten, Klicks auf Partnerlinks (welcher Partner und von
          welcher Seite), Ihre IP-Adresse sowie Angaben zu Browser und Gerät und setzt eigene
          Cookies (zum Beispiel „_ga“) in Ihrem Browser, um Besuche zu unterscheiden. Google
          verarbeitet diese Daten auf eigenen Servern, auch in den USA. Eine Cookie-Einwilligung
          fragen wir derzeit nicht ab. Sie können diese Cookies in den Einstellungen Ihres
          Browsers blockieren oder das{" "}
          <a href="https://tools.google.com/dlpage/gaoptout?hl=de" target="_blank" rel="noopener noreferrer">Browser-Add-on zur Deaktivierung von Google Analytics</a>{" "}
          installieren; die Website funktioniert auch ohne sie.
        </p>
      </section>

      <section>
        <h2>Wofür wir die Daten verwenden</h2>
        <ul>
          <li>Um die Website und ihre Empfehlungen zu betreiben, zu pflegen und zu verbessern.</li>
          <li>Um zu messen, welche Reiseziele, Unterkünfte und Mietangebote Besucher nützlich finden.</li>
          <li>Um Buchungen und Käufe für Affiliate-Provisionen WildParkRoutes zuzuordnen – siehe unseren <Link to="/affiliate-disclosure">Affiliate-Hinweis</Link>.</li>
          <li>Um Nachrichten zu beantworten, die über die Kontaktseite gesendet wurden.</li>
        </ul>
      </section>

      <section>
        <h2>Wir verkaufen Ihre Daten nicht</h2>
        <p>
          WildParkRoutes verkauft, vermietet oder tauscht keine personenbezogenen Daten mit
          Dritten für deren eigene Werbezwecke. Informationen über Klicks auf externe Links
          erhält nur der Partner, zu dem Sie weitergeleitet wurden, und nur soweit er sie braucht,
          um die Empfehlung zuzuordnen und gegebenenfalls Ihre Buchung oder Bestellung
          auszuführen.
        </p>
      </section>

      <section>
        <h2>Partnernetzwerke und externe Links</h2>
        <p>Die Website verlinkt auf diese Buchungs- und Handelspartner:</p>
        <PartnerList locale="de" />
        <p>
          Einige dieser Links laufen über Affiliate-Netzwerke, darunter Awin und Travelpayouts.
          Diese können die oben beschriebenen Klick- und Empfehlungsdaten erhalten, um eine
          Empfehlung zuzuordnen und eine Provision zu zahlen. Ein kleines Skript von
          Travelpayouts, das diese Links vorbereitet, wird erst geladen, wenn ein Partnerlink in
          die Nähe des sichtbaren Seitenbereichs kommt oder Sie zum ersten Mal scrollen oder
          tippen. Andere Links auf der Website – etwa zu offiziellen Parkseiten, Karten,
          Bildnachweisen und Quellen – führen ohne Affiliate-Tracking zu Websites Dritter. Sobald
          Sie WildParkRoutes verlassen, gilt die Datenschutzerklärung des jeweiligen Anbieters.
          Wir empfehlen, sie vor einer Buchung oder einem Kauf zu lesen.
        </p>
      </section>

      <section>
        <h2>Eingebettete Inhalte</h2>
        <p>
          Einige Teile einer Seite werden direkt von anderen Anbietern geladen. Um sie
          auszuliefern, erhalten deren Server Ihre IP-Adresse und Angaben zu Ihrem Browser:
        </p>
        <ul>
          <li><strong>Tourenangebote:</strong> Angebote von Viator und, wo eine Seite sie zeigt, Widgets von GetYourGuide.</li>
          <li><strong>Karten:</strong> Kartenkacheln von OpenFreeMap und OpenStreetMap.</li>
          <li><strong>Schriften:</strong> Google Fonts.</li>
          <li><strong>Fotos:</strong> einige Fotos werden von Wikimedia Commons und anderen genannten Bildquellen geladen.</li>
        </ul>
      </section>

      <section>
        <h2>Cookies und ähnliche Techniken</h2>
        <p>
          Für die Zuordnung von Klicks nutzen wir den lokalen Speicher Ihres Browsers (keine
          Werbe-Cookies von Dritten), um eine Sitzungskennung vorzuhalten. Sie können ihn
          jederzeit in den Einstellungen Ihres Browsers löschen; beim nächsten Klick auf einen
          externen Link beginnt dann einfach eine neue Sitzung. Auf der Website gesetzte Cookies
          sind das Hosting-Cookie und die Cookies von Google Analytics, die oben beschrieben sind.
        </p>
      </section>

      <section>
        <h2>Empfänger und Verarbeitung außerhalb der EU</h2>
        <p>
          WildParkRoutes wird aus der Türkei betrieben, und die meisten der auf dieser Seite
          genannten Anbieter verarbeiten Daten außerhalb der Europäischen Union, insbesondere in
          den USA. Die Datenschutzregeln dort können von denen an Ihrem Wohnort abweichen.
        </p>
      </section>

      <section>
        <h2>Speicherdauer</h2>
        <p>
          Klickdaten bewahren wir nur so lange auf, wie es nötig ist, um den Nutzen unserer
          Empfehlungen zu messen und Affiliate-Provisionen abzugleichen; danach werden sie
          gelöscht oder zusammengefasst. Kontaktnachrichten bewahren wir so lange auf, wie es für
          die Bearbeitung Ihrer Anfrage nötig ist; Sie können jederzeit die Löschung Ihrer
          Nachricht verlangen.
        </p>
      </section>

      <section>
        <h2>Kinder</h2>
        <p>
          Die Website richtet sich nicht an Kinder unter 16 Jahren, und wir erheben wissentlich
          keine Daten von Kindern unter 16 Jahren. Unsere Inhalte und Partnerlinks sind für
          Erwachsene gedacht, die ihre eigene Reise planen.
        </p>
      </section>

      <section>
        <h2>Ihre Wahlmöglichkeiten und Rechte</h2>
        <p>
          Sie können den größten Teil der Website nutzen, ohne persönliche Angaben zu machen. Der
          Zuordnung von Klicks können Sie sich jederzeit entziehen, indem Sie den lokalen Speicher
          Ihres Browsers löschen oder uns bitten, die zu Ihrer Sitzungskennung gespeicherten Daten
          zu löschen. Wenn Sie uns geschrieben haben und Ihre Nachricht oder Ihre Angaben
          entfernen lassen möchten, melden Sie sich über die{" "}
          <Link to="/contact">Kontaktseite</Link>; wir kümmern uns darum.
        </p>
        <p>
          Je nach Wohnort haben Sie das Recht, Auskunft über die zu Ihnen gespeicherten Daten zu
          verlangen, sie berichtigen oder löschen zu lassen, ihrer Verwendung zu widersprechen und
          sich bei Ihrer Datenschutzaufsichtsbehörde zu beschweren. Schreiben Sie an{" "}
          {CONTACT_EMAIL}; wir antworten Ihnen.
        </p>
      </section>

      <section>
        <h2>Änderungen dieser Erklärung</h2>
        <p>
          Wir können diese Erklärung anpassen, wenn sich die Website ändert. Das Datum „Zuletzt
          aktualisiert“ oben auf dieser Seite nennt die jüngste Fassung.
        </p>
      </section>

      <section>
        <h2>Kontakt</h2>
        <p>
          Fragen zu dieser Erklärung? Schreiben Sie uns über die{" "}
          <Link to="/contact">Kontaktseite</Link> (auf Englisch).
        </p>
      </section>
    </StaticPageLayout>
  );
}
