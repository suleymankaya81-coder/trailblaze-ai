import { BRAND_NAME, CONTACT_EMAIL, SITE_DOMAIN } from "@/config/site";

/**
 * Who operates the site, as shown on every legal page (owner decision 2026-12-16):
 * brand name and public email only. No personal name, street address or phone number.
 * If a postal (c/o) address is ever supplied, add it to `address`; the legal notice prints it.
 */
export const OPERATOR = {
  name: BRAND_NAME,
  email: CONTACT_EMAIL,
  domain: SITE_DOMAIN,
  country: { en: "Türkiye", de: "Türkei" },
  address: null as string[] | null,
} as const;
