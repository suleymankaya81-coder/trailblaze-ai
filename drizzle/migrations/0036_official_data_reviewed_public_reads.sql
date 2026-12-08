GRANT SELECT ON public.official_place_map TO anon, authenticated;
GRANT SELECT ON public.official_facts TO anon, authenticated;

CREATE POLICY "Reviewed official place mappings are public"
ON public.official_place_map
FOR SELECT
TO anon, authenticated
USING (reviewed = true);

CREATE POLICY "Facts with reviewed place mappings are public"
ON public.official_facts
FOR SELECT
TO anon, authenticated
USING (
  EXISTS (
    SELECT 1
    FROM public.official_place_map AS mapping
    WHERE mapping.place_slug = official_facts.place_slug
      AND mapping.reviewed = true
  )
);

UPDATE public.official_sources
SET licence = 'CC BY (3.0 NZ or 4.0 International, as stated on each data item)'
WHERE id = 'doc';

UPDATE public.official_sources
SET
  attribution = '© Natural England copyright. Contains Ordnance Survey data © Crown copyright and database right [year]',
  licence = 'Open Government Licence',
  verified_on = CURRENT_DATE
WHERE id = 'natural-england';