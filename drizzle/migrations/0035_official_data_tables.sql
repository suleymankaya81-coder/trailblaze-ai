CREATE TABLE public.official_sources (
  id text PRIMARY KEY,
  name text NOT NULL,
  licence text,
  attribution text,
  terms_url text,
  verified_on date
);
GRANT SELECT ON public.official_sources TO anon, authenticated;
GRANT ALL ON public.official_sources TO service_role;
ALTER TABLE public.official_sources ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Official sources are public" ON public.official_sources FOR SELECT TO anon, authenticated USING (true);

INSERT INTO public.official_sources (id, name, licence, attribution, terms_url, verified_on) VALUES
 ('nps', 'US National Park Service API', 'U.S. Government work: public domain unless otherwise indicated', 'National Park Service', 'https://www.nps.gov/aboutus/disclaimer.htm', '2026-12-08'),
 ('doc', 'New Zealand Department of Conservation API', 'CC BY 3.0 NZ', 'Crown Copyright: Department of Conservation Te Papa Atawhai [year]', 'https://www.doc.govt.nz/footer-links/copyright/', NULL),
 ('parks-canada', 'Parks Canada open GIS layers', 'Open Government Licence - Canada', 'Parks Canada', 'https://open.canada.ca/en/open-government-licence-canada', '2026-12-08'),
 ('natural-england', 'Natural England: National Parks (England)', NULL, '© Natural England copyright. Contains Ordnance Survey data © Crown copyright and database right [year]', NULL, NULL),
 ('capad', 'Collaborative Australian Protected Areas Database (CAPAD) 2024 - Terrestrial', 'CC BY', 'Collaborative Australian Protected Areas Database (CAPAD) 2024, Commonwealth of Australia 2025', NULL, '2026-12-08'),
 ('eea', 'EEA nationally designated areas (NatDA / CDDA)', NULL, NULL, NULL, NULL);

CREATE TABLE public.official_place_map (
  place_slug text NOT NULL,
  source_id text NOT NULL REFERENCES public.official_sources(id),
  external_id text NOT NULL,
  confidence text NOT NULL CHECK (confidence IN ('high','medium','low')),
  matched_by text NOT NULL,
  reviewed boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (place_slug, source_id, external_id)
);
CREATE INDEX official_place_map_source_idx ON public.official_place_map (source_id, external_id);
GRANT ALL ON public.official_place_map TO service_role;
ALTER TABLE public.official_place_map ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.official_facts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  place_slug text NOT NULL,
  source_id text NOT NULL REFERENCES public.official_sources(id),
  kind text NOT NULL CHECK (kind IN ('park','campground','visitor_center','fee')),
  external_id text NOT NULL,
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  source_url text,
  retrieved_on date NOT NULL,
  UNIQUE (place_slug, source_id, kind, external_id)
);
CREATE INDEX official_facts_source_idx ON public.official_facts (source_id);
GRANT ALL ON public.official_facts TO service_role;
ALTER TABLE public.official_facts ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.official_alerts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  place_slug text NOT NULL,
  source_id text NOT NULL REFERENCES public.official_sources(id),
  external_id text NOT NULL,
  category text,
  title text NOT NULL,
  description text,
  url text,
  published_at timestamptz,
  retrieved_at timestamptz NOT NULL,
  UNIQUE (place_slug, source_id, external_id)
);
CREATE INDEX official_alerts_source_idx ON public.official_alerts (source_id);
CREATE INDEX official_alerts_retrieved_idx ON public.official_alerts (retrieved_at);
GRANT SELECT ON public.official_alerts TO anon, authenticated;
GRANT ALL ON public.official_alerts TO service_role;
ALTER TABLE public.official_alerts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Only alerts retrieved in the last 24 hours are public" ON public.official_alerts
  FOR SELECT TO anon, authenticated USING (retrieved_at > now() - interval '24 hours');

CREATE TABLE public.official_media (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  place_slug text NOT NULL,
  source_id text NOT NULL REFERENCES public.official_sources(id),
  url text NOT NULL,
  credit text,
  caption text,
  alt text,
  copyright_flag boolean NOT NULL DEFAULT true,
  retrieved_on date NOT NULL,
  UNIQUE (place_slug, source_id, url)
);
CREATE INDEX official_media_source_idx ON public.official_media (source_id);
GRANT SELECT ON public.official_media TO anon, authenticated;
GRANT ALL ON public.official_media TO service_role;
ALTER TABLE public.official_media ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Only media without a copyright flag is public" ON public.official_media
  FOR SELECT TO anon, authenticated USING (copyright_flag = false);

CREATE VIEW public.official_alerts_live WITH (security_invoker = on) AS
  SELECT a.place_slug, a.source_id, s.name AS source_name, s.attribution, a.external_id, a.category,
         a.title, a.description, a.url, a.published_at, a.retrieved_at
  FROM public.official_alerts a JOIN public.official_sources s ON s.id = a.source_id
  WHERE a.retrieved_at > now() - interval '24 hours';
CREATE VIEW public.official_media_public WITH (security_invoker = on) AS
  SELECT m.place_slug, m.source_id, s.name AS source_name, s.licence, m.url, m.credit, m.caption, m.alt, m.retrieved_on
  FROM public.official_media m JOIN public.official_sources s ON s.id = m.source_id
  WHERE m.copyright_flag = false;
GRANT SELECT ON public.official_alerts_live, public.official_media_public TO anon, authenticated, service_role;

INSERT INTO public.official_place_map (place_slug, source_id, external_id, confidence, matched_by, reviewed) VALUES
('acadia','nps','acad','high','exact name',true),('apostle-islands','nps','apis','medium','exact name',false),('arches-national-park','nps','arch','high','exact name',true),('asheville','nps','blri','low','partial name (7 km)',false),('assateague-island','nps','asis','medium','exact name',false),('badlands-national-park','nps','badl','high','exact name',true),('bandelier-national-monument','nps','band','medium','exact name',false),('big-bend-national-park','nps','bibe','high','exact name',true),('big-south-fork','nps','biso','medium','exact name',false),('big-thicket-national-preserve','nps','bith','medium','exact name',false),('bighorn-canyon','nps','bica','medium','exact name',false),('biscayne-national-park','nps','bisc','high','exact name',true),('black-canyon-of-the-gunnison','nps','blca','high','exact name',true),('blue-ridge-mountains','nps','blri','low','partial name (30 km)',false),('blue-ridge-parkway','nps','blri','low','exact name (97 km)',false),('boston','nps','bost','medium','exact name',false),('boston-harbor-islands','nps','boha','medium','exact name',false),('bryce-canyon','nps','brca','high','exact name',true),('bryce-canyon-region','nps','brca','low','partial name (6 km)',false),('buffalo-national-river','nps','buff','low','exact name (46 km)',false),('canyonlands-national-park','nps','cany','high','exact name',true),('cape-cod','nps','caco','low','exact name (30 km)',false),('cape-cod-national-seashore','nps','caco','medium','exact name',false),('cape-hatteras','nps','caha','medium','exact name',false),('capitol-reef-national-park','nps','care','high','exact name',true),('carlsbad-caverns-national-park','nps','cave','high','exact name',true),('catoctin-mountain','nps','cato','medium','exact name',false),('chaco-culture','nps','chcu','medium','exact name',false),('channel-islands-national-park','nps','chis','high','exact name',true),('chattahoochee-national-forest','nps','chat','low','exact name (87 km)',false),('chattanooga','nps','chch','low','partial name (14 km)',false),('chesapeake-bay','nps','cbpo','low','exact name (134 km)',false),('chickasaw-national-recreation-area','nps','chic','medium','exact name',false),('colorado-national-monument','nps','colm','medium','exact name',false),('congaree-national-park','nps','cong','high','exact name',true),('crater-lake-national-park','nps','crla','high','exact name',true),('craters-of-the-moon','nps','crmo','low','exact name (30 km)',false),('cumberland-island','nps','cuis','medium','exact name',false),('cuyahoga-valley-national-park','nps','cuva','high','exact name',true),('death-valley-national-park','nps','deva','high','exact name',true),('delaware-water-gap','nps','dewa','medium','exact name',false),('denali-national-park','nps','dena','high','exact name',true),('devils-tower','nps','deto','medium','exact name',false),('dry-tortugas-national-park','nps','drto','high','exact name',true),('everglades-national-park','nps','ever','high','exact name',true),('fire-island','nps','fiis','medium','exact name',false),('gates-of-the-arctic-national-park','nps','gaar','high','exact name',true),('gateway-arch-national-park','nps','jeff','high','exact name',true),('george-washington-national-forest','nps','gwmp','low','exact name (169 km)',false),('gettysburg','nps','gett','low','partial name (1 km)',false),('glacier','nps','glac','high','exact name',true),('glacier-bay-national-park','nps','glba','high','exact name',true),('grand-canyon','nps','grca','high','exact name',true),('grand-teton','nps','grte','high','exact name',true),('grand-teton-region','nps','grte','low','partial name (2 km)',false),('great-basin-national-park','nps','grba','high','exact name',true),('great-sand-dunes-national-park','nps','grsa','high','exact name',true),('great-smoky-mountains','nps','grsm','medium','exact name',false),('great-smoky-mountains-national-park','nps','grsm','high','exact name',true),('guadalupe-mountains-national-park','nps','gumo','high','exact name',true),('gulf-islands-national-seashore','nps','guis','low','exact name (26 km)',false),('haleakala-national-park','nps','hale','high','exact name',true),('harpers-ferry','nps','hafe','medium','exact name',false),('hawaii-volcanoes-national-park','nps','havo','high','exact name',true),('hot-springs-national-park','nps','hosp','high','exact name',true),('indiana-dunes-national-park','nps','indu','high','exact name',true),('isle-royale-national-park','nps','isro','high','exact name',true),('joshua-tree','nps','jotr','high','exact name',true),('katmai-national-park','nps','katm','high','exact name',true),('kenai-fjords-national-park','nps','kefj','high','exact name',true),('kings-canyon-national-park','nps','seki','high','partial name; combined unit confirmed by hand',true),('lake-clark-national-park','nps','lacl','high','exact name',true),('lake-mead','nps','lake','low','exact name (32 km)',false),('lassen-volcanic-national-park','nps','lavo','high','exact name',true),('little-river-canyon','nps','liri','medium','exact name',false),('mammoth-cave-national-park','nps','maca','high','exact name',true),('mesa-verde-national-park','nps','meve','high','exact name',true),('montgomery','nps','semo','low','partial name (42 km)',false),('mount-rainier','nps','mora','high','exact name',true),('mount-rushmore','nps','moru','medium','exact name',false),('natchez','nps','natc','medium','exact name',false),('natchez-trace','nps','natr','low','exact name (157 km)',false),('new-orleans','nps','jazz','low','partial name (2 km)',false),('new-river-gorge-national-park','nps','neri','high','exact name',true),('niobrara-river','nps','niob','low','exact name (153 km)',false),('north-cascades-national-park','nps','noca','high','exact name',true),('olympic','nps','olym','high','exact name',true),('olympic-peninsula','nps','olym','low','partial name (4 km)',false),('organ-pipe-cactus-national-monument','nps','orpi','medium','exact name',false),('ozark-national-scenic-riverways','nps','ozar','medium','exact name',false),('padre-island-national-seashore','nps','pais','high','exact name',true),('petrified-forest-national-park','nps','pefo','high','exact name',true),('pictured-rocks','nps','piro','medium','exact name',false),('pinnacles-national-park','nps','pinn','high','exact name',true),('point-reyes','nps','pore','medium','exact name',false),('redwood-national-and-state-parks','nps','redw','high','exact name',true),('rock-creek-park','nps','rocr','medium','exact name',false),('rocky-mountain','nps','romo','high','exact name',true),('saguaro-national-park','nps','sagu','high','exact name',true),('salem','nps','sama','low','partial name (1 km)',false),('san-antonio','nps','saan','low','partial name (14 km)',false),('san-francisco','nps','safr','low','partial name (4 km)',false),('scotts-bluff','nps','scbl','medium','exact name',false),('seattle','nps','klse','low','partial name (0 km)',false),('selma','nps','semo','low','partial name (32 km)',false),('sequoia-national-park','nps','seki','high','partial name; combined unit confirmed by hand',true),('shenandoah','nps','shen','high','exact name',true),('shenandoah-valley','nps','shen','low','partial name (33 km)',false),('sleeping-bear-dunes','nps','slbe','medium','exact name',false),('tallgrass-prairie-national-preserve','nps','tapr','medium','exact name',false),('theodore-roosevelt-national-park','nps','thro','high','exact name',true),('vicksburg','nps','vick','low','partial name (3 km)',false),('voyageurs-national-park','nps','voya','high','exact name',true),('washington-dc','nps','wamo','low','partial name (2 km)',false),('white-sands-national-park','nps','whsa','high','exact name',true),('wind-cave-national-park','nps','wica','high','exact name',true),('wrangell-st-elias-national-park','nps','wrst','high','exact name',true),('yellowstone','nps','yell','high','exact name',true),('yellowstone-montana-gateway','nps','yell','low','partial name (45 km)',false),('yosemite','nps','yose','high','exact name',true),('yosemite-valley','nps','yose','low','partial name (16 km)',false),('zion','nps','zion','high','exact name',true);