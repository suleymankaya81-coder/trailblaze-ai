import { Link } from "@tanstack/react-router";

import { AFFILIATE_DISCLOSURE } from "@/components/shared/AffiliateNote";
import { StaticPageLayout } from "@/components/site/StaticPageLayout";
import { OPERATOR } from "@/lib/legal/operator";

export function LegalNoticeEn() {
  return (
    <StaticPageLayout
      eyebrow="Legal"
      title="Legal Notice"
      lede="Who operates WildParkRoutes, how to reach us, and what we are and are not responsible for."
      updated="December 16, 2026"
    >
      <section>
        <h2>Operator of this website</h2>
        <p>
          {OPERATOR.domain} is operated by {OPERATOR.name}, an independent travel-guide website
          about national parks and outdoor destinations. The operator is based in {OPERATOR.country.en}.
        </p>
        {OPERATOR.address && <p>{OPERATOR.address.join(", ")}</p>}
      </section>

      <section>
        <h2>Contact</h2>
        <p>
          Email: <a href={`mailto:${OPERATOR.email}`}>{OPERATOR.email}</a>
          <br />
          Contact form: <Link to="/contact">Contact page</Link>
        </p>
        <p>We answer in English or German.</p>
      </section>

      <section>
        <h2>What this website offers</h2>
        <p>
          {OPERATOR.name} publishes travel information and recommendations. We do not sell products,
          take bookings or accept payments. When you follow a link and book or buy something, the
          contract is always between you and that provider, under the provider's own terms.
        </p>
      </section>

      <section>
        <h2>Affiliate disclosure</h2>
        <p>
          {AFFILIATE_DISCLOSURE} Details and the list of partners are in our{" "}
          <Link to="/affiliate-disclosure">Affiliate Disclosure</Link>.
        </p>
      </section>

      <section>
        <h2>Liability for content</h2>
        <p>
          We prepare the content of this website with care. We cannot guarantee that it is complete,
          correct and up to date at every moment. Park rules, fees, reservation requirements, road
          conditions and closures change; the park authority's own information is what counts.
          Please check it before you travel.
        </p>
      </section>

      <section>
        <h2>Liability for links</h2>
        <p>
          This website links to external websites of third parties. We have no influence on their
          content; the operator of each linked site is responsible for it. If we learn that a linked
          page breaks the law, we will remove the link.
        </p>
      </section>

      <section>
        <h2>Prices and availability</h2>
        <p>
          Prices shown on this website are estimates or typical values and are labelled as such
          (for example "Est. from"). The current price, availability and cancellation terms are
          those shown on the provider's own website.
        </p>
      </section>

      <section>
        <h2>Official data and safety information</h2>
        <p>
          Where we show information from official sources such as the U.S. National Park Service,
          we name the source and when we retrieved it. Safety-relevant notices are shown in the
          source's own words. Our sources are listed under{" "}
          <Link to="/data-sources">Official Data Sources</Link>.
        </p>
      </section>

      <section>
        <h2>Climate data</h2>
        <p>
          Climate figures on this website are long-term averages from NASA POWER. They describe
          typical conditions and are not a forecast or a statement about the best time to travel.
        </p>
      </section>

      <section>
        <h2>Copyright and photo credits</h2>
        <p>
          The texts and the design of this website belong to {OPERATOR.name} or its licensors.
          Photographs are used under licence; the credit is shown with each image. Map data
          © OpenStreetMap contributors. You may view and share pages for personal use; any other
          reuse needs our permission or that of the respective rights holder.
        </p>
      </section>

      <section>
        <h2>Trademarks</h2>
        <p>
          Names and logos of partners and other companies mentioned on this website belong to
          their respective owners. Naming them does not mean they endorse this website.
        </p>
      </section>

      <section>
        <h2>Reporting a legal problem</h2>
        <p>
          If you believe that content on this website infringes your rights, for example a
          copyright, please write to <a href={`mailto:${OPERATOR.email}`}>{OPERATOR.email}</a>{" "}
          and tell us the page concerned. We will look into it and remove content that proves to
          be unlawful. Please contact us first, before involving a lawyer.
        </p>
      </section>

      <section>
        <h2>Consumer dispute resolution</h2>
        <p>
          We are neither obliged nor willing to take part in dispute resolution proceedings before
          a consumer arbitration board.
        </p>
      </section>

      <section>
        <h2>Language versions</h2>
        <p>
          This notice is available in English and German. If the two versions differ, the English
          version applies.
        </p>
      </section>
    </StaticPageLayout>
  );
}
