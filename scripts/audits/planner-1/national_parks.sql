-- planner-1 Part A1 (read-only). Run against the production database with a read-only role.
-- 1) Published national parks per country
SELECT country_code, count(*) AS parks
FROM destinations
WHERE status = 'published' AND destination_type = 'national_park'
GROUP BY country_code
ORDER BY parks DESC, country_code;

-- 2) Rows to review: name lacks a national-park designation, or hero image / coordinates are missing
SELECT slug, name, country_code, region,
       (name !~* '(national park|nationalpark|parc national|parco nazionale|parque nacional|nationaal park|kansallispuisto|nasjonalpark|nationalpark|park narodowy|národný park|národní park|nemzeti park|parcul național|nacionalni park|národný|εθνικό πάρκο)') AS name_without_designation,
       (hero_image IS NULL OR hero_image = '') AS missing_hero,
       (lat IS NULL OR lng IS NULL) AS missing_coordinates
FROM destinations
WHERE status = 'published' AND destination_type = 'national_park'
ORDER BY country_code, name;
