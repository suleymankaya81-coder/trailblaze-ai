ALTER TABLE public.official_access_rules
  ADD COLUMN scope text CHECK (scope IS NULL OR scope IN ('park_entry','specific_feature','camping','transport','backcountry')),
  ADD COLUMN season_year integer,
  ADD COLUMN conflict boolean NOT NULL DEFAULT false,
  ADD COLUMN conflict_text text CHECK (conflict_text IS NULL OR char_length(conflict_text) <= 300),
  ADD COLUMN conflict_source_url text,
  ADD COLUMN designation text NOT NULL DEFAULT 'national_park' CHECK (designation IN ('national_park','national_seashore')),
  ADD COLUMN park_code text,
  ADD COLUMN shared_place_slugs text[];

COMMENT ON COLUMN public.official_access_rules.scope IS 'Only park_entry and specific_feature count as entry rules; none_listed / not_checked rows have no scope.';
COMMENT ON COLUMN public.official_access_rules.conflict IS 'true when two official nps.gov pages disagree: required_text/source_url and conflict_text/conflict_source_url hold both quotes; no single required/not required value.';
COMMENT ON COLUMN public.official_access_rules.shared_place_slugs IS 'Other place pages covered by the same rule set (Sequoia and Kings Canyon share NPS code seki).';

CREATE INDEX official_access_rules_scope_idx ON public.official_access_rules (scope);