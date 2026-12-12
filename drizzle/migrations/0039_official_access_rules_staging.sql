CREATE TABLE public.official_access_rules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  place_slug text NOT NULL,
  rule_type text NOT NULL CHECK (rule_type IN ('timed_entry','vehicle_reservation','permit','tour_ticket','shuttle_required','advance_booking_campground','none_listed','not_checked')),
  applies_to text,
  season_text text,
  required_text text CHECK (required_text IS NULL OR char_length(required_text) <= 300),
  source_url text,
  fetched_at timestamptz NOT NULL DEFAULT now(),
  reviewed boolean NOT NULL DEFAULT false,
  notes text
);

CREATE INDEX official_access_rules_place_slug_idx ON public.official_access_rules (place_slug);

GRANT SELECT ON public.official_access_rules TO anon, authenticated;
GRANT ALL ON public.official_access_rules TO service_role;

ALTER TABLE public.official_access_rules ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Reviewed access rules are public"
  ON public.official_access_rules
  FOR SELECT
  TO anon, authenticated
  USING (reviewed = true);