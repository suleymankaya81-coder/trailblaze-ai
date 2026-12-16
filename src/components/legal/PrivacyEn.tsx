import { Link } from "@tanstack/react-router";

import { StaticPageLayout } from "@/components/site/StaticPageLayout";
import { CONTACT_EMAIL } from "@/config/site";
import { PartnerList } from "./PartnerList";

export function PrivacyEn() {
  return (
    <StaticPageLayout
      eyebrow="Legal"
      title="Privacy Policy"
      lede="This policy explains what information WildParkRoutes collects when you use the site, how we use it, and the choices you have."
      updated="December 16, 2026"
    >
      <section>
        <h2>Overview</h2>
        <p>
          WildParkRoutes ("we," "us," or "our") operates wildparkroutes.com and related pages (the "Site").
          This policy applies to visitors of the Site. By using the Site, you agree to the
          collection and use of information as described here. Who operates the Site is set out in
          our <Link to="/legal-notice">Legal Notice</Link>; you can reach us at {CONTACT_EMAIL}.
        </p>
      </section>

      <section>
        <h2>Information we collect</h2>
        <p>We keep data collection minimal. The Site does not require an account to use, and we
          collect your name and email only when you contact us. We do not collect mailing addresses or payment details — bookings and purchases
          happen entirely on our partners' sites, not on WildParkRoutes.</p>
        <ul>
          <li>
            <strong>Visit statistics.</strong> Two tools count how the Site is used: our hosting
            provider's visitor analytics and Google Analytics. Both are described below.
          </li>
          <li>
            <strong>Click tracking on outbound links.</strong> When you click a "Check
            availability," "Reserve," or "Buy" link to one of our partners, we record which offer
            was clicked, the destination page it appeared on, a randomly generated session
            identifier, a timestamp, and the page you clicked from. This tells us which
            recommendations are useful and lets our partners credit us for the referral.
          </li>
          <li>
            <strong>Local storage.</strong> We store a randomly generated session identifier in
            your browser's local storage so repeat clicks during a visit can be grouped together.
            This identifier is not tied to your name, email, or any other personal information.
          </li>
          <li>
            <strong>Contact form.</strong> If you use the <Link to="/contact">Contact</Link> page,
            submitting the form stores your name, email address and message in our site's database
            so we can review your enquiry and respond. Form submissions are not automatically
            emailed to our Google Workspace inbox. The separate email link opens your own email
            app; if you send that email, we receive it at {CONTACT_EMAIL}.
          </li>
        </ul>
      </section>

      <section>
        <h2>Hosting</h2>
        <p>
          The Site is hosted by Lovable. As with any website, the hosting servers receive your IP
          address and the address of the page you request in order to deliver it.
        </p>
        <p>
          Our hosting provider sets one strictly necessary cookie. It makes sure every page you load
          comes from the same version of the site. It holds no information about you and expires
          within 7 days.
        </p>
      </section>

      <section>
        <h2>Visitor analytics by Lovable</h2>
        <p>
          Lovable's visitor analytics uses no cookies, stores nothing on your device, doesn't keep IP
          addresses and doesn't identify visitors. Lovable collects this data for us.{" "}
          <a href="https://lovable.dev/privacy" target="_blank" rel="noopener noreferrer">Lovable's privacy policy</a>{" "}
          explains how it handles it.
        </p>
        <p>
          It records the pages visited, where visitors came from, their country, browser, operating
          system and device type, how long they stay, how fast pages load, errors, and which buttons
          and links are clicked. Detailed data is kept for 90 days and daily summaries for a year.
        </p>
        <p>
          We record clicks for every visitor, unless your browser sends a Global Privacy Control
          signal. We count basic visit statistics for every visitor: pages visited, time on page,
          page speed and errors. This uses no cookies and doesn't identify you.
        </p>
      </section>

      <section>
        <h2>Google Analytics</h2>
        <p>
          On wildparkroutes.com we also use Google Analytics 4, a service of Google. It receives the
          pages you view, clicks on partner links (which partner and from which page), your IP
          address, and browser and device information, and it sets its own cookies (such as
          "_ga") in your browser to tell visits apart. Google processes this data on its own
          servers, including in the United States. We do not currently show a cookie consent
          prompt. You can block these cookies in your browser settings or install Google's{" "}
          <a href="https://tools.google.com/dlpage/gaoptout" target="_blank" rel="noopener noreferrer">Analytics opt-out browser add-on</a>;
          the Site works the same without them.
        </p>
      </section>

      <section>
        <h2>How we use information</h2>
        <ul>
          <li>To operate, maintain, and improve the Site and its recommendations.</li>
          <li>To measure which destinations, stays, and rentals visitors find useful.</li>
          <li>To attribute bookings and purchases to WildParkRoutes for affiliate commission purposes — see our <Link to="/affiliate-disclosure">Affiliate Disclosure</Link>.</li>
          <li>To respond to messages sent through the Contact page.</li>
        </ul>
      </section>

      <section>
        <h2>We do not sell your data</h2>
        <p>
          WildParkRoutes does not sell, rent, or trade personal information to third parties for their
          own marketing purposes. Information about outbound clicks is shared only with the
          specific partner you clicked through to, and only as needed for them to credit the
          referral and, where applicable, fulfill your booking or order.
        </p>
      </section>

      <section>
        <h2>Third-party links and partners</h2>
        <p>The Site links to these third-party booking and retail partners:</p>
        <PartnerList locale="en" />
        <p>
          Some of these links are managed through affiliate networks, including Awin and
          Travelpayouts, which may receive the click and referral information described above in
          order to attribute a referral and pay a commission. A small Travelpayouts script that
          prepares these links is loaded only once a partner link comes near the visible part of
          the page or you first scroll or tap. Other links on
          the Site, such as official park pages, maps, photo credits and sources, are links to third-party
          sites without affiliate tracking. Once you leave WildParkRoutes, that partner's
          own privacy policy governs how they handle your information. We encourage you to review
          it before booking or purchasing.
        </p>
      </section>

      <section>
        <h2>Embedded content</h2>
        <p>
          Some parts of a page are loaded directly from other providers. To deliver them, their
          servers receive your IP address and browser information:
        </p>
        <ul>
          <li><strong>Tour listings:</strong> Viator listings and, where a page shows them, GetYourGuide widgets.</li>
          <li><strong>Maps:</strong> map tiles from OpenFreeMap and OpenStreetMap.</li>
          <li><strong>Fonts:</strong> Google Fonts.</li>
          <li><strong>Photos:</strong> some photographs are loaded from Wikimedia Commons and other credited image sources.</li>
        </ul>
      </section>

      <section>
        <h2>Cookies and similar technologies</h2>
        <p>
          We use local storage (not third-party advertising cookies) to maintain a session
          identifier for click attribution. You can clear this at any time through your browser's
          settings; doing so simply starts a new session the next time you click an outbound link.
          The cookies set on the Site are the hosting cookie and the Google Analytics cookies
          described above.
        </p>
      </section>

      <section>
        <h2>Where your data is processed</h2>
        <p>
          WildParkRoutes is operated from Türkiye, and most of the providers named on this page
          process data outside the European Union, in particular in the United States. Data
          protection rules there can differ from those where you live.
        </p>
      </section>

      <section>
        <h2>Data retention</h2>
        <p>
          Click-tracking records are retained only as long as needed to measure recommendation
          performance and reconcile affiliate commissions, after which they are deleted or
          aggregated. Contact messages are kept as long as needed to handle your enquiry; you can
          ask us to delete yours at any time.
        </p>
      </section>

      <section>
        <h2>Children's privacy</h2>
        <p>
          The Site is not directed at children under 16, and we do not knowingly collect
          information from children under 16. Our content and partner links are intended for
          adults planning their own travel.
        </p>
      </section>

      <section>
        <h2>Your choices</h2>
        <p>
          You can use most of the Site without providing any personal information. You can opt out
          of click attribution at any time by clearing your browser's local storage or by contacting
          us to request deletion of records tied to your session identifier. If you've
          contacted us and want your message or details removed, reach out through the{" "}
          <Link to="/contact">Contact</Link> page and we'll take care of it.
        </p>
        <p>
          Depending on where you live, you may have the right to ask what data we hold about you,
          to have it corrected or deleted, to object to its use, and to complain to your data
          protection authority. Write to {CONTACT_EMAIL} and we will answer.
        </p>
      </section>

      <section>
        <h2>Changes to this policy</h2>
        <p>
          We may update this policy as the Site changes. The "Last updated" date at the top of
          this page reflects the most recent revision.
        </p>
      </section>

      <section>
        <h2>Contact us</h2>
        <p>
          Questions about this policy? Visit our <Link to="/contact">Contact</Link> page.
        </p>
      </section>
    </StaticPageLayout>
  );
}
