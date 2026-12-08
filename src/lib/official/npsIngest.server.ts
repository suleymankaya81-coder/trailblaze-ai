import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Json } from "@/integrations/supabase/types";
import { npsCopyrightFlag } from "./npsCredit";

/**
 * NPS ingestion (server only). Reads parks, campgrounds, visitor centers, alerts and park images
 * for the reviewed rows of official_place_map and stores them in the official_* tables.
 * A park's rows are replaced only when every request covering it succeeded; anything not
 * fetched keeps its old rows and its old retrieved time. Logs counts and HTTP statuses only.
 */
export type NpsMode = "alerts" | "facts";
type Db = SupabaseClient<Database>;
type Rec = Record<string, unknown>;

const API = "https://developer.nps.gov/api/v1";
const SOURCE = "nps";
const BATCH = 20;
const PAGE = 100;
const MAX_REQUESTS = 60;

const str = (v: unknown): string | null => (typeof v === "string" && v.trim() ? v.trim() : null);
const pick = (o: Rec, keys: string[]): Rec => {
  const out: Rec = {};
  for (const k of keys) {
    const v = o[k];
    if (v !== undefined && v !== null && v !== "") out[k] = v;
  }
  return out;
};
const names = (v: unknown): string[] =>
  Array.isArray(v) ? v.map((x) => str((x as Rec)["name"])).filter((x): x is string => !!x) : [];
const chunk = <T,>(a: T[], n: number): T[][] => {
  const out: T[][] = [];
  for (let i = 0; i < a.length; i += n) out.push(a.slice(i, i + n));
  return out;
};
const keyOf = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 80) || "item";
function parseNpsDate(v: unknown): string | null {
  const s = str(v);
  if (!s) return null;
  const d = new Date(s.replace(" ", "T").replace(/\.\d+$/, "") + (/[zZ]|[+-]\d\d:?\d\d$/.test(s) ? "" : "Z"));
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

export type NpsRunSummary = {
  mode: NpsMode;
  parks: number;
  places: number;
  requests: number;
  statuses: Record<string, number>;
  failedParks: string[];
  rows: Record<string, { upserted: number; deleted: number }>;
};

export async function runNpsIngest(db: Db, apiKey: string, mode: NpsMode): Promise<NpsRunSummary> {
  const summary: NpsRunSummary = { mode, parks: 0, places: 0, requests: 0, statuses: {}, failedParks: [], rows: {} };
  const failed = new Set<string>();

  const { data: map, error: mapErr } = await db
    .from("official_place_map")
    .select("place_slug, external_id")
    .eq("source_id", SOURCE)
    .eq("reviewed", true);
  if (mapErr) throw new Error("place map read failed");
  const slugsByCode = new Map<string, string[]>();
  for (const m of map ?? []) {
    const list = slugsByCode.get(m.external_id) ?? [];
    list.push(m.place_slug);
    slugsByCode.set(m.external_id, list);
  }
  const codes = [...slugsByCode.keys()].sort();
  summary.parks = codes.length;
  summary.places = map?.length ?? 0;

  /** One endpoint for a batch of park codes, all pages. null = at least one request failed. */
  async function fetchAll(endpoint: string, batch: string[]): Promise<Rec[] | null> {
    const rows: Rec[] = [];
    for (let start = 0; ; start += PAGE) {
      if (summary.requests >= MAX_REQUESTS) return null;
      summary.requests++;
      let status = 0;
      let body: Rec | null = null;
      try {
        const res = await fetch(`${API}/${endpoint}?parkCode=${batch.join(",")}&limit=${PAGE}&start=${start}`, {
          headers: { "X-Api-Key": apiKey, Accept: "application/json" },
        });
        status = res.status;
        if (res.ok) body = (await res.json()) as Rec;
      } catch {
        status = 0;
      }
      const sk = `${endpoint}:${status}`;
      summary.statuses[sk] = (summary.statuses[sk] ?? 0) + 1;
      const data = body?.["data"];
      if (!body || !Array.isArray(data)) return null;
      rows.push(...(data as Rec[]));
      const total = Number(body["total"]);
      if (!Number.isFinite(total) || start + PAGE >= total || data.length === 0) return rows;
    }
  }

  async function collect(endpoint: string): Promise<{ rows: Rec[]; okCodes: Set<string> }> {
    const rows: Rec[] = [];
    const okCodes = new Set<string>();
    for (const batch of chunk(codes, BATCH)) {
      const got = await fetchAll(endpoint, batch);
      if (got) {
        rows.push(...got);
        for (const c of batch) okCodes.add(c);
      } else for (const c of batch) failed.add(c);
    }
    return { rows, okCodes };
  }

  const slugsOf = (okCodes: Set<string>) => [...okCodes].flatMap((c) => slugsByCode.get(c) ?? []);
  const count = (k: string, up: number, del: number) => {
    const r = summary.rows[k] ?? { upserted: 0, deleted: 0 };
    r.upserted += up;
    r.deleted += del;
    summary.rows[k] = r;
  };
  const today = new Date().toISOString().slice(0, 10);

  if (mode === "alerts") {
    const now = new Date().toISOString();
    const { rows, okCodes } = await collect("alerts");
    const keep = new Set<string>();
    const out = [];
    for (const a of rows) {
      const code = str(a["parkCode"]);
      const id = str(a["id"]);
      const title = str(a["title"]);
      if (!code || !id || !title || !okCodes.has(code)) continue;
      for (const slug of slugsByCode.get(code) ?? []) {
        keep.add(`${slug}|${id}`);
        out.push({
          place_slug: slug, source_id: SOURCE, external_id: id, category: str(a["category"]), title,
          description: str(a["description"]), url: str(a["url"]), published_at: parseNpsDate(a["lastIndexedDate"]),
          retrieved_at: now,
        });
      }
    }
    for (const c of chunk(out, 200)) {
      const { error } = await db.from("official_alerts").upsert(c, { onConflict: "place_slug,source_id,external_id" });
      if (error) throw new Error("alert upsert failed");
    }
    let deleted = 0;
    for (const sl of chunk(slugsOf(okCodes), 50)) {
      const { data: ex } = await db.from("official_alerts").select("id, place_slug, external_id").eq("source_id", SOURCE).in("place_slug", sl);
      const stale = (ex ?? []).filter((r) => !keep.has(`${r.place_slug}|${r.external_id}`)).map((r) => r.id);
      for (const ids of chunk(stale, 100)) {
        const { error } = await db.from("official_alerts").delete().in("id", ids);
        if (error) throw new Error("alert delete failed");
        deleted += ids.length;
      }
    }
    count("official_alerts", out.length, deleted);
  } else {
    type Fact = { place_slug: string; source_id: string; kind: string; external_id: string; payload: NonNullable<Json>; source_url: string | null; retrieved_on: string };
    const facts: Fact[] = [];
    const media: { place_slug: string; source_id: string; url: string; credit: string | null; caption: string | null; alt: string | null; copyright_flag: boolean; retrieved_on: string }[] = [];
    const add = (code: string, kind: string, id: string, payload: Rec, url: string | null) => {
      for (const slug of slugsByCode.get(code) ?? [])
        facts.push({ place_slug: slug, source_id: SOURCE, kind, external_id: id, payload: payload as NonNullable<Json>, source_url: url, retrieved_on: today });
    };

    const parks = await collect("parks");
    for (const p of parks.rows) {
      const code = str(p["parkCode"]);
      if (!code || !parks.okCodes.has(code)) continue;
      const url = str(p["url"]);
      add(code, "park", code, {
        ...pick(p, ["fullName", "name", "designation", "states", "description", "latitude", "longitude", "directionsInfo", "directionsUrl", "weatherInfo", "operatingHours", "contacts", "addresses"]),
        activities: names(p["activities"]), topics: names(p["topics"]),
      }, url);
      const seen = new Set<string>();
      for (const [field, type] of [["entranceFees", "entrance_fee"], ["entrancePasses", "entrance_pass"]] as const) {
        const list = Array.isArray(p[field]) ? (p[field] as Rec[]) : [];
        list.forEach((f, i) => {
          let id = `${type}:${keyOf(str(f["title"]) ?? String(i))}`;
          if (seen.has(id)) id = `${id}:${i}`;
          seen.add(id);
          add(code, "fee", id, { type, ...pick(f, ["cost", "title", "description"]) }, url);
        });
      }
      const imgs = Array.isArray(p["images"]) ? (p["images"] as Rec[]) : [];
      const urls = new Set<string>();
      for (const im of imgs) {
        const u = str(im["url"]);
        if (!u || !/^https:\/\//.test(u) || urls.has(u)) continue;
        urls.add(u);
        const credit = str(im["credit"]);
        for (const slug of slugsByCode.get(code) ?? [])
          media.push({ place_slug: slug, source_id: SOURCE, url: u, credit, caption: str(im["caption"]) ?? str(im["title"]), alt: str(im["altText"]), copyright_flag: npsCopyrightFlag(credit), retrieved_on: today });
      }
    }
    const cg = await collect("campgrounds");
    for (const c of cg.rows) {
      const code = str(c["parkCode"]); const id = str(c["id"]);
      if (!code || !id || !cg.okCodes.has(code)) continue;
      add(code, "campground", id, pick(c, ["name", "description", "latitude", "longitude", "reservationInfo", "reservationUrl", "regulationsOverview", "regulationsurl", "fees", "amenities", "campsites", "numberOfSitesReservable", "numberOfSitesFirstComeFirstServe", "operatingHours", "directionsOverview", "accessibility", "weatherOverview", "addresses", "contacts"]), str(c["url"]));
    }
    const vc = await collect("visitorcenters");
    for (const v of vc.rows) {
      const code = str(v["parkCode"]); const id = str(v["id"]);
      if (!code || !id || !vc.okCodes.has(code)) continue;
      add(code, "visitor_center", id, pick(v, ["name", "description", "latitude", "longitude", "directionsInfo", "directionsUrl", "operatingHours", "amenities", "contacts", "addresses"]), str(v["url"]));
    }

    for (const c of chunk(facts, 100)) {
      const { error } = await db.from("official_facts").upsert(c, { onConflict: "place_slug,source_id,kind,external_id" });
      if (error) throw new Error("fact upsert failed");
    }
    for (const c of chunk(media, 200)) {
      const { error } = await db.from("official_media").upsert(c, { onConflict: "place_slug,source_id,url" });
      if (error) throw new Error("media upsert failed");
    }
    // remove rows the source no longer returns, only for parks whose requests all succeeded
    const keepFact = new Set(facts.map((f) => `${f.place_slug}|${f.kind}|${f.external_id}`));
    const okByKind: [string[], Set<string>][] = [[["park", "fee"], parks.okCodes], [["campground"], cg.okCodes], [["visitor_center"], vc.okCodes]];
    const delByKind: Record<string, number> = {};
    for (const [kinds, ok] of okByKind) {
      for (const sl of chunk(slugsOf(ok), 20)) {
        const { data: ex } = await db.from("official_facts").select("id, place_slug, kind, external_id").eq("source_id", SOURCE).in("kind", kinds).in("place_slug", sl).limit(5000);
        const stale = (ex ?? []).filter((r) => !keepFact.has(`${r.place_slug}|${r.kind}|${r.external_id}`));
        for (const part of chunk(stale, 100)) {
          const { error } = await db.from("official_facts").delete().in("id", part.map((r) => r.id));
          if (error) throw new Error("fact delete failed");
          for (const r of part) delByKind[r.kind] = (delByKind[r.kind] ?? 0) + 1;
        }
      }
    }
    for (const k of ["park", "fee", "campground", "visitor_center"])
      count(`official_facts:${k}`, facts.filter((f) => f.kind === k).length, delByKind[k] ?? 0);
    const keepMedia = new Set(media.map((m) => `${m.place_slug}|${m.url}`));
    let mdel = 0;
    for (const sl of chunk(slugsOf(parks.okCodes), 20)) {
      const { data: ex } = await db.from("official_media").select("id, place_slug, url").eq("source_id", SOURCE).in("place_slug", sl).limit(5000);
      const stale = (ex ?? []).filter((r) => !keepMedia.has(`${r.place_slug}|${r.url}`)).map((r) => r.id);
      for (const ids of chunk(stale, 100)) {
        const { error } = await db.from("official_media").delete().in("id", ids);
        if (error) throw new Error("media delete failed");
        mdel += ids.length;
      }
    }
    count("official_media", media.length, mdel);
  }

  summary.failedParks = [...failed].sort();
  console.log("[ingest-nps]", JSON.stringify(summary));
  return summary;
}
