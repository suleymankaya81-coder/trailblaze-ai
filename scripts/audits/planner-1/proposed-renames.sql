-- planner-1: PROPOSAL ONLY — NOT APPLIED. Review before running; renames change page titles and search snippets.
-- Only rows where the stored slug or an official source states the designation are proposed. Everything else in
-- report.md "Questionable rows" needs an owner decision (keep / rename / change destination_type).
BEGIN;

-- Queensland parks: the stored slug carries the full official name; the stored name was cut short.
UPDATE destinations SET name = 'Clump Mountain National Park'   WHERE slug = 'clump-mountain-national-park-qld'   AND name = 'Clump';
UPDATE destinations SET name = 'Forty Mile Scrub National Park' WHERE slug = 'forty-mile-scrub-national-park-qld' AND name = 'Forty Mile Scrub';
UPDATE destinations SET name = 'Hasties Swamp National Park'    WHERE slug = 'hasties-swamp-national-park-qld'    AND name = 'Hasties Swamp';
UPDATE destinations SET name = 'Lake Bindegolly National Park'  WHERE slug = 'lake-bindegolly-national-park-qld'  AND name = 'Lake Bindegolly';

-- Grand Canyon: the official page title is "Grand Canyon National Park" (nps.gov/grca, read 2026-11-30 for park facts).
UPDATE destinations SET name = 'Grand Canyon National Park' WHERE slug = 'grand-canyon' AND name = 'Grand Canyon';

-- Verify the affected rows before COMMIT:
-- SELECT slug, name FROM destinations WHERE slug IN ('clump-mountain-national-park-qld','forty-mile-scrub-national-park-qld','hasties-swamp-national-park-qld','lake-bindegolly-national-park-qld','grand-canyon');
ROLLBACK; -- replace with COMMIT only after owner approval
