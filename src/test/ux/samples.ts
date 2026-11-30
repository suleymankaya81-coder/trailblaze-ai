// Captured live loader data for the reviewed sample pages (road, ferry, fly-in; en/de/fr).
import capri from "../fixtures/ux/capri.json";
import capriDe from "../fixtures/ux/capri-de.json";
import dularcha from "../fixtures/ux/dularcha.json";
import fundy from "../fixtures/ux/fundy.json";
import fundyFr from "../fixtures/ux/fundy-fr.json";
import auyuittuq from "../fixtures/ux/auyuittuq.json";

export const SAMPLE_PAGES = [
  { id: "dularcha-en", access: "road", locale: "en", path: "/destinations/au/queensland/dularcha-national-park-qld", fixture: dularcha },
  { id: "fundy-en", access: "road", locale: "en", path: "/destinations/ca/nova-scotia/bay-of-fundy", fixture: fundy },
  { id: "capri-en", access: "ferry", locale: "en", path: "/destinations/it/campania/capri-and-the-blue-grotto", fixture: capri },
  { id: "auyuittuq-en", access: "fly-in", locale: "en", path: "/destinations/ca/nunavut/auyuittuq-national-park", fixture: auyuittuq },
  { id: "capri-de", access: "ferry", locale: "de", path: "/de/destinations/it/campania/capri-and-the-blue-grotto", fixture: capriDe },
  { id: "fundy-fr", access: "road", locale: "fr", path: "/fr/destinations/ca/nova-scotia/bay-of-fundy", fixture: fundyFr },
] as const;
