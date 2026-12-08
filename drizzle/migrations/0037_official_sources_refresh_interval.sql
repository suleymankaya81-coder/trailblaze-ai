ALTER TABLE public.official_sources ADD COLUMN IF NOT EXISTS refresh_interval text;

UPDATE public.official_sources SET refresh_interval = 'Alerts: every 3 hours. Facts (fees, campgrounds, visitor centers, photos): weekly.' WHERE id = 'nps';
UPDATE public.official_sources SET refresh_interval = 'Not yet scheduled (no ingestion job for this source exists)' WHERE id IN ('doc', 'parks-canada', 'natural-england', 'capad', 'eea');
