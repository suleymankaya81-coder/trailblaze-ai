import os
import sys
import unittest

sys.path.insert(0, os.path.dirname(__file__))
import build_scheduled_airports as b  # noqa: E402

CSV = """id,ident,type,name,latitude_deg,longitude_deg,elevation_ft,continent,iso_country,iso_region,municipality,scheduled_service,icao_code,iata_code,gps_code,local_code,home_link,wikipedia_link,keywords
1,KBHB,small_airport,Hancock County-Bar Harbor Airport,44.45,-68.3615,83,NA,US,US-ME,Bar Harbor,yes,KBHB,BHB,KBHB,BHB,,,
2,KBJC,medium_airport,Rocky Mountain Metropolitan Airport,39.9088,-105.117,5673,NA,US,US-CO,Denver,no,KBJC,BJC,KBJC,BJC,,,
3,XXXX,heliport,Some Heliport,1,1,0,NA,US,US-CO,X,no,,HHH,,,,,
4,EGLL,large_airport,London Heathrow,51.47,-0.4543,83,EU,GB,GB-ENG,London,yes,EGLL,LHR,EGLL,,,,
5,ZZZZ,small_airport,No IATA,1,1,0,NA,US,US-CO,X,no,,,,,,,
"""


class Build(unittest.TestCase):
    def test_rows_scheduled_flag_and_country_filter(self):
        d = b.build(CSV, {"US"}, "2026-11-30")
        self.assertEqual(d["retrieved"], "2026-11-30")
        self.assertEqual(d["airports"], [["BHB", "Hancock County-Bar Harbor Airport", 44.45, -68.3615, 1], ["BJC", "Rocky Mountain Metropolitan Airport", 39.9088, -105.117, 0]])
        self.assertIn("ourairports", d["source"])


if __name__ == "__main__":
    unittest.main()
