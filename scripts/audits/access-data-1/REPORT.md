# access-data-1 — resmi giriş/rezervasyon kuralları (hazırlık tablosu)

Toplam 134 satır, 61 yer (60 park kodu; Sequoia ve Kings Canyon ortak). Hepsi incelenmemiş (reviewed = false); hiçbir sayfa bu tabloyu okumuyor.

## Grup 1 — 44 satır, 21 yer

**Kural türüne göre:** permit 20, advance_booking_campground 10, tour_ticket 5, none_listed 4, vehicle_reservation 2, timed_entry 2, shuttle_required 1

**Kapsama göre:** backcountry 16, camping 10, specific_feature 8, transport 4, yok (none_listed) 4, park_entry 2

### Önce park girişi satırları (park_entry)

- **glacier** · vehicle_reservation · park_entry · Going-to-the-Sun Road corridor, North Fork, Many Glacier · yıl: belirtilmemiş
  - “Glacier National Park requires a vehicle reservation for the Going-to-the-Sun Road corridor, the North Fork, and Many Glacier to reduce congestion, improve the visitor experience, and protect park resources during peak season.”
  - https://www.nps.gov/glac/planyourvisit/basicinfo.htm
  - ÇELİŞKİ: “No vehicle reservations are required in any areas of the park in 2026.”
  - https://www.nps.gov/glac/planyourvisit/fees.htm
- **crater-lake-national-park** · timed_entry · park_entry · Park entry · yıl: belirtilmemiş
  - “Crater Lake National Park does require reservations to enter the park.”
  - https://www.nps.gov/crla/planyourvisit/permitsandreservations.htm
  - ÇELİŞKİ: “Crater Lake National Park does NOT offer or require reservations to enter the park.”
  - https://www.nps.gov/crla/planyourvisit/permits.htm

### Çelişki satırları (conflict = true)

- **glacier** · vehicle_reservation · park_entry · Going-to-the-Sun Road corridor, North Fork, Many Glacier · yıl: belirtilmemiş
  - “Glacier National Park requires a vehicle reservation for the Going-to-the-Sun Road corridor, the North Fork, and Many Glacier to reduce congestion, improve the visitor experience, and protect park resources during peak season.”
  - https://www.nps.gov/glac/planyourvisit/basicinfo.htm
  - ÇELİŞKİ: “No vehicle reservations are required in any areas of the park in 2026.”
  - https://www.nps.gov/glac/planyourvisit/fees.htm
- **crater-lake-national-park** · timed_entry · park_entry · Park entry · yıl: belirtilmemiş
  - “Crater Lake National Park does require reservations to enter the park.”
  - https://www.nps.gov/crla/planyourvisit/permitsandreservations.htm
  - ÇELİŞKİ: “Crater Lake National Park does NOT offer or require reservations to enter the park.”
  - https://www.nps.gov/crla/planyourvisit/permits.htm

### Yılı 2027'den eski olan satırlar (1)

- **acadia** · vehicle_reservation · specific_feature · Cadillac Summit Road · sezon: “from Wed May 20 through Sun Oct 25, 2026” · yıl: 2026
  - “Vehicle reservations are required for Cadillac Summit Road from Wed May 20 through Sun Oct 25, 2026.”
  - https://www.nps.gov/acad/planyourvisit/vehicle_reservations.htm

### Yılı belirtilmemiş satırlar (43)

- acadia · advance_booking_campground · camping · Park campgrounds
- arches-national-park · permit · specific_feature · Fiery Furnace (self-guided or ranger-guided)
- arches-national-park · tour_ticket · specific_feature · Ranger-guided Fiery Furnace hikes
- arches-national-park · advance_booking_campground · camping · Devils Garden Campground
- arches-national-park · permit · backcountry · Canyoneering
- big-bend-national-park · advance_booking_campground · camping · All park campgrounds
- big-bend-national-park · permit · backcountry · Overnight backpacking, primitive camping, horse/stock use, river use
- black-canyon-of-the-gunnison · permit · backcountry · Inner canyon wilderness (day and overnight)
- black-canyon-of-the-gunnison · advance_booking_campground · camping · Some campgrounds (not named in this sentence)
- bryce-canyon · advance_booking_campground · camping · The park's two campgrounds
- bryce-canyon · permit · backcountry · Overnight backcountry stays
- canyonlands-national-park · permit · specific_feature · Day use on White Rim, Elephant Hill, Lavender Canyon, Peekaboo / Horse Canyon roads
- canyonlands-national-park · permit · backcountry · Overnight backcountry trips
- canyonlands-national-park · permit · backcountry · River trips (day and overnight)
- capitol-reef-national-park · permit · backcountry · Overnight backpacking
- capitol-reef-national-park · permit · backcountry · Canyoneering, rock climbing, bouldering groups
- carlsbad-caverns-national-park · timed_entry · specific_feature · Carlsbad Cavern
- carlsbad-caverns-national-park · permit · backcountry · Backcountry use
- channel-islands-national-park · tour_ticket · transport · Boat transportation to the islands
- channel-islands-national-park · advance_booking_campground · camping · All frontcountry campgrounds
- channel-islands-national-park · permit · specific_feature · San Miguel Island
- channel-islands-national-park · permit · specific_feature · The Nature Conservancy property on Santa Cruz Island
- congaree-national-park · advance_booking_campground · camping · Longleaf Campground and Bluff Campground
- congaree-national-park · permit · backcountry · Backcountry camping
- crater-lake-national-park · permit · backcountry · Overnight backcountry trips
- death-valley-national-park · tour_ticket · specific_feature · Special ticketed ranger tours
- death-valley-national-park · advance_booking_campground · camping · Furnace Creek Campground
- denali-national-park · tour_ticket · transport · Tour and transit buses
- denali-national-park · shuttle_required · transport · Denali Park Road beyond the first 15 miles
- denali-national-park · permit · backcountry · Overnight backcountry trips
- denali-national-park · permit · backcountry · Climbing Mount McKinley and Mount Foraker
- dry-tortugas-national-park · advance_booking_campground · camping · Group campsite (parties of 10 or more)
- everglades-national-park · permit · backcountry · Overnight wilderness camping
- gateway-arch-national-park · tour_ticket · transport · Tram Ride to the Top
- glacier · vehicle_reservation · park_entry · Going-to-the-Sun Road corridor, North Fork, Many Glacier
- glacier · advance_booking_campground · camping · Eight of 13 campgrounds
- glacier · permit · backcountry · Backcountry (wilderness) camping
- glacier · permit · backcountry · Launching watercraft
- badlands-national-park · none_listed · — · —
- biscayne-national-park · none_listed · — · —
- cuyahoga-valley-national-park · none_listed · — · —
- gates-of-the-arctic-national-park · none_listed · — · —
- crater-lake-national-park · timed_entry · park_entry · Park entry

### 5 örnek satır

- **acadia** · vehicle_reservation · specific_feature · Cadillac Summit Road · sezon: “from Wed May 20 through Sun Oct 25, 2026” · yıl: 2026
  - “Vehicle reservations are required for Cadillac Summit Road from Wed May 20 through Sun Oct 25, 2026.”
  - https://www.nps.gov/acad/planyourvisit/vehicle_reservations.htm
- **arches-national-park** · permit · specific_feature · Fiery Furnace (self-guided or ranger-guided) · yıl: belirtilmemiş
  - “To enter the Fiery Furnace, you must accompany a ranger-guided hike or obtain a Self-Guided Exploration permit before your visit.”
  - https://www.nps.gov/arch/planyourvisit/fiery-furnace-permit.htm
- **arches-national-park** · tour_ticket · specific_feature · Ranger-guided Fiery Furnace hikes · yıl: belirtilmemiş
  - “Tickets for these hikes are in high demand, and reservations are required.”
  - https://www.nps.gov/arch/planyourvisit/fiery-furnace-hike.htm
- **acadia** · advance_booking_campground · camping · Park campgrounds · yıl: belirtilmemiş
  - “All campsite reservations must be made online in advance.”
  - https://www.nps.gov/acad/planyourvisit/index.htm
- **badlands-national-park** · none_listed · — · — · yıl: belirtilmemiş
  - “(alıntı yok)”
  - https://www.nps.gov/badl/planyourvisit/index.htm

### Geri kalan satırlar

- **arches-national-park** · advance_booking_campground · camping · Devils Garden Campground · yıl: belirtilmemiş
  - “Reservations continue to be required for Devils Garden Campground and self-guided and ranger-led Fiery Furnace hikes.”
  - https://www.nps.gov/arch/planyourvisit/index.htm
- **arches-national-park** · permit · backcountry · Canyoneering · yıl: belirtilmemiş
  - “Permits are required for canyoneering and are advised for rock climbing.”
  - https://www.nps.gov/arch/planyourvisit/permitsandreservations.htm
- **big-bend-national-park** · advance_booking_campground · camping · All park campgrounds · yıl: belirtilmemiş
  - “All park campgrounds REQUIRE reservations.”
  - https://www.nps.gov/bibe/planyourvisit/permitsandreservations.htm
- **big-bend-national-park** · permit · backcountry · Overnight backpacking, primitive camping, horse/stock use, river use · yıl: belirtilmemiş
  - “A Backcountry Permit must be obtained before participating in overnight backpacking, primitive camping, horse/stock use, and river use.”
  - https://www.nps.gov/bibe/planyourvisit/permitsandreservations.htm
- **black-canyon-of-the-gunnison** · permit · backcountry · Inner canyon wilderness (day and overnight) · yıl: belirtilmemiş
  - “Permits are required for all inner canyon wilderness use - both day and overnight trips.”
  - https://www.nps.gov/blca/planyourvisit/innercanyon.htm
- **black-canyon-of-the-gunnison** · advance_booking_campground · camping · Some campgrounds (not named in this sentence) · yıl: belirtilmemiş
  - “Some campgrounds require reservations; others are first come, first served.”
  - https://www.nps.gov/blca/planyourvisit/index.htm
- **bryce-canyon** · advance_booking_campground · camping · The park's two campgrounds · sezon: “year round” · yıl: belirtilmemiş
  - “The park's two campgrounds require reservations year round.”
  - https://www.nps.gov/brca/planyourvisit/permitsandreservations.htm
- **bryce-canyon** · permit · backcountry · Overnight backcountry stays · yıl: belirtilmemiş
  - “Permits are required for all overnight backcountry stays.”
  - https://www.nps.gov/brca/planyourvisit/backcountryinfo.htm
- **canyonlands-national-park** · permit · specific_feature · Day use on White Rim, Elephant Hill, Lavender Canyon, Peekaboo / Horse Canyon roads · yıl: belirtilmemiş
  - “You must have a permit for all bicycle, motorcycle, and four-wheel-drive day-use trips on White Rim, Elephant Hill, Lavender Canyon, and Peekaboo / Horse Canyon roads.”
  - https://www.nps.gov/cany/planyourvisit/backcountry-camping.htm
- **canyonlands-national-park** · permit · backcountry · Overnight backcountry trips · yıl: belirtilmemiş
  - “All overnight trips in the park backcountry require an overnight backcountry permit.”
  - https://www.nps.gov/cany/planyourvisit/permitsandreservations.htm
- **canyonlands-national-park** · permit · backcountry · River trips (day and overnight) · yıl: belirtilmemiş
  - “All day and overnight trips on the rivers require a river permit.”
  - https://www.nps.gov/cany/planyourvisit/permitsandreservations.htm
- **capitol-reef-national-park** · permit · backcountry · Overnight backpacking · yıl: belirtilmemiş
  - “A free backpacking permit is required before starting your overnight adventure.”
  - https://www.nps.gov/care/planyourvisit/permitsandreservations.htm
- **capitol-reef-national-park** · permit · backcountry · Canyoneering, rock climbing, bouldering groups · yıl: belirtilmemiş
  - “All canyoneering, rock climbing, and bouldering groups are required to obtain a free day-use permit in person at the visitor center, or online via email.”
  - https://www.nps.gov/care/planyourvisit/fees.htm
- **carlsbad-caverns-national-park** · timed_entry · specific_feature · Carlsbad Cavern · sezon: “Jan 1–Dec 31” · yıl: belirtilmemiş
  - “A timed entry reservation must be purchased to access Carlsbad Cavern.”
  - https://www.nps.gov/cave/planyourvisit/fees.htm
- **carlsbad-caverns-national-park** · permit · backcountry · Backcountry use · yıl: belirtilmemiş
  - “All backcountry users are required to obtain a free backcountry use permit at the visitor center on the day of arrival (no advanced reservations issued).”
  - https://www.nps.gov/cave/planyourvisit/permitsandreservations.htm
- **channel-islands-national-park** · tour_ticket · transport · Boat transportation to the islands · yıl: belirtilmemiş
  - “Advanced reservations for boat transportation to the islands are required.”
  - https://www.nps.gov/chis/planyourvisit/permitsandreservations.htm
- **channel-islands-national-park** · advance_booking_campground · camping · All frontcountry campgrounds · yıl: belirtilmemiş
  - “Advanced camping reservations are required for all frontcountry campgrounds.”
  - https://www.nps.gov/chis/planyourvisit/permitsandreservations.htm
- **channel-islands-national-park** · permit · specific_feature · San Miguel Island · yıl: belirtilmemiş
  - “A permit is also required for San Miguel Island.”
  - https://www.nps.gov/chis/planyourvisit/permitsandreservations.htm
- **channel-islands-national-park** · permit · specific_feature · The Nature Conservancy property on Santa Cruz Island · yıl: belirtilmemiş
  - “However, a landing permit is required to land on The Nature Conservancy (TNC) property on Santa Cruz Island (western 76% of island).”
  - https://www.nps.gov/chis/planyourvisit/permitsandreservations.htm
- **congaree-national-park** · advance_booking_campground · camping · Longleaf Campground and Bluff Campground · yıl: belirtilmemiş
  - “All campers are required to have a reservation to camp in either of the two frontcountry campgrounds (Longleaf Campground and Bluff Campground) or have a valid permit to camp in the backcountry.”
  - https://www.nps.gov/cong/planyourvisit/camping.htm
- **congaree-national-park** · permit · backcountry · Backcountry camping · yıl: belirtilmemiş
  - “Camping in the backcountry requires a free permit.”
  - https://www.nps.gov/cong/planyourvisit/camping.htm
- **crater-lake-national-park** · permit · backcountry · Overnight backcountry trips · sezon: “year-round” · yıl: belirtilmemiş
  - “A backcountry camping permit is required year-round for all overnight trips in the park.”
  - https://www.nps.gov/crla/planyourvisit/backcountry_camping.htm
- **death-valley-national-park** · tour_ticket · specific_feature · Special ticketed ranger tours · yıl: belirtilmemiş
  - “We also have special ticketed tours requiring advance reservation which guide visitors to remote or closed areas of the park.”
  - https://www.nps.gov/deva/planyourvisit/ranger-programs.htm
- **death-valley-national-park** · advance_booking_campground · camping · Furnace Creek Campground · sezon: “October 15th - April 15th season” · yıl: belirtilmemiş
  - “Furnace Creek Campground takes reservations for October 15th - April 15th season.”
  - https://www.nps.gov/deva/planyourvisit/camping-in-death-valley.htm
- **denali-national-park** · tour_ticket · transport · Tour and transit buses · yıl: belirtilmemiş
  - “Tour and transit buses require a reservation.”
  - https://www.nps.gov/dena/planyourvisit/permits.htm
- **denali-national-park** · shuttle_required · transport · Denali Park Road beyond the first 15 miles · sezon: “In the summer” · yıl: belirtilmemiş
  - “In the summer, the first 15 miles are open for public (non-commercial) vehicles to drive and buses provide transportation along the rest of the road.”
  - https://www.nps.gov/dena/planyourvisit/basicinfo.htm
- **denali-national-park** · permit · backcountry · Overnight backcountry trips · yıl: belirtilmemiş
  - “Backcountry permits are free and required for overnight trips in the Denali backcountry.”
  - https://www.nps.gov/dena/planyourvisit/backcountry.htm
- **denali-national-park** · permit · backcountry · Climbing Mount McKinley and Mount Foraker · yıl: belirtilmemiş
  - “Climbing permits are required for Mount McKinley and Mount Foraker.”
  - https://www.nps.gov/dena/planyourvisit/backcountry.htm
- **dry-tortugas-national-park** · advance_booking_campground · camping · Group campsite (parties of 10 or more) · yıl: belirtilmemiş
  - “Parties of 10 or more wishing to reserve the group campsite are required to coordinate in advance by filling out this group campsite reservation form.”
  - https://www.nps.gov/drto/planyourvisit/permitsandreservations.htm
- **everglades-national-park** · permit · backcountry · Overnight wilderness camping · yıl: belirtilmemiş
  - “Wilderness permits are required for all overnight camping in the backcountry, except when sleeping aboard boats.”
  - https://www.nps.gov/ever/planyourvisit/permitsandreservations.htm
- **gateway-arch-national-park** · tour_ticket · transport · Tram Ride to the Top · sezon: “Jan 2–Dec 31” · yıl: belirtilmemiş
  - “This park has a timed entry system. You may need to make a reservation in advance.”
  - https://www.nps.gov/jeff/planyourvisit/fees.htm
- **glacier** · advance_booking_campground · camping · Eight of 13 campgrounds · yıl: belirtilmemiş
  - “Eight of Glacier National Park's 13 campgrounds are available by reservation only.”
  - https://www.nps.gov/glac/planyourvisit/camping.htm
- **glacier** · permit · backcountry · Backcountry (wilderness) camping · yıl: belirtilmemiş
  - “A wilderness use permit is required for visitors wishing to camp in the backcountry.”
  - https://www.nps.gov/glac/planyourvisit/permitsandreservations.htm
- **glacier** · permit · backcountry · Launching watercraft · yıl: belirtilmemiş
  - “A free launch permit is required to launch all watercraft in Glacier National Park.”
  - https://www.nps.gov/glac/planyourvisit/boating.htm
- **biscayne-national-park** · none_listed · — · — · yıl: belirtilmemiş
  - “(alıntı yok)”
  - https://www.nps.gov/bisc/planyourvisit/index.htm
- **cuyahoga-valley-national-park** · none_listed · — · — · yıl: belirtilmemiş
  - “(alıntı yok)”
  - https://www.nps.gov/cuva/planyourvisit/index.htm
- **gates-of-the-arctic-national-park** · none_listed · — · — · yıl: belirtilmemiş
  - “(alıntı yok)”
  - https://www.nps.gov/gaar/planyourvisit/index.htm

## Grup 2 — 45 satır, 21 yer

**Kural türüne göre:** permit 21, advance_booking_campground 16, tour_ticket 4, none_listed 2, shuttle_required 1, vehicle_reservation 1

**Kapsama göre:** camping 19, backcountry 15, specific_feature 5, park_entry 3, yok (none_listed) 2, transport 1

### Önce park girişi satırları (park_entry)

- **glacier-bay-national-park** · permit · park_entry · Private boats entering Glacier Bay waters · sezon: “From June 1 through August 31” · yıl: belirtilmemiş
  - “From June 1 through August 31, private boaters are required to obtain a permit to enter Glacier Bay park waters north of Point Gustavus and Point Carolus.”
  - https://www.nps.gov/glba/planyourvisit/boating.htm
- **great-smoky-mountains** · permit · park_entry · Parking anywhere in the park (parking tag) · yıl: belirtilmemiş
  - “A parking tag is required to park anywhere within the boundaries of the Smokies.”
  - https://www.nps.gov/grsm/planyourvisit/fees.htm
- **haleakala-national-park** · vehicle_reservation · park_entry · Sunrise: vehicles entering the park 3:00–7:00 a.m. · sezon: “Jan 1–Dec 31” · yıl: belirtilmemiş
  - “A reservation is required for each vehicle entering the park from 3:00 a.m. to 7:00 a.m.”
  - https://www.nps.gov/hale/planyourvisit/fees.htm

### Çelişki satırları (conflict = true)

- **lassen-volcanic-national-park** · advance_booking_campground · camping · Park campgrounds · yıl: belirtilmemiş
  - “Reservations are required for all campgrounds except Juniper Lake and Southwest Walk-in.”
  - https://www.nps.gov/lavo/planyourvisit/camping-in-campgrounds.htm
  - ÇELİŞKİ: “Reservations are required for all park campground except Juniper Lake, Warner Valley, and Southwest campgrounds, including group campsites and stock corrals.”
  - https://www.nps.gov/lavo/planyourvisit/permits.htm

### Yılı 2027'den eski olan satırlar (1)

- **grand-canyon** · advance_booking_campground · camping · North Rim Campground · sezon: “May 15 through October 15, 2025” · yıl: 2025
  - “Reservations are required for the North Rim Campground (May 15 through October 15, 2025).”
  - https://www.nps.gov/grca/planyourvisit/fees.htm

### Yılı belirtilmemiş satırlar (43)

- glacier-bay-national-park · permit · park_entry · Private boats entering Glacier Bay waters
- glacier-bay-national-park · permit · camping · Bartlett Cove Campground and wilderness backcountry
- glacier-bay-national-park · permit · backcountry · Overnight campers / kayakers
- glacier-bay-national-park · permit · backcountry · Private trips on the Tatshenshini / Alsek
- great-basin-national-park · tour_ticket · specific_feature · Lehman Caves
- great-basin-national-park · advance_booking_campground · camping · Many campgrounds (not named in this sentence)
- great-basin-national-park · permit · backcountry · Camping near Baker or Johnson Lakes
- grand-canyon · shuttle_required · transport · Hermit Road
- grand-canyon · permit · backcountry · Camping outside developed campgrounds
- great-sand-dunes-national-park · advance_booking_campground · camping · Campground
- great-sand-dunes-national-park · permit · backcountry · Backcountry (backpacking)
- great-smoky-mountains · permit · park_entry · Parking anywhere in the park (parking tag)
- great-smoky-mountains · advance_booking_campground · camping · Frontcountry campgrounds
- great-smoky-mountains · permit · backcountry · All backcountry camping
- grand-teton · advance_booking_campground · camping · Park campgrounds
- grand-teton · permit · backcountry · Overnight backcountry stays
- grand-teton · permit · backcountry · All watercraft (boat permit)
- guadalupe-mountains-national-park · permit · backcountry · Overnight stays in the Wilderness
- haleakala-national-park · vehicle_reservation · park_entry · Sunrise: vehicles entering the park 3:00–7:00 a.m.
- haleakala-national-park · advance_booking_campground · camping · Campgrounds and cabins
- hawaii-volcanoes-national-park · advance_booking_campground · camping · Nāmakanipaio camper cabins
- hot-springs-national-park · advance_booking_campground · camping · Gulpha Gorge Campground
- isle-royale-national-park · permit · camping · Overnight stays in campgrounds (parties of 1-6)
- isle-royale-national-park · advance_booking_campground · camping · Group camping (7 or more people)
- joshua-tree · tour_ticket · specific_feature · Keys Ranch tours
- joshua-tree · advance_booking_campground · camping · Indian Cove, Black Rock, Jumbo Rocks, Ryan, Cottonwood and three group campgrounds
- joshua-tree · permit · backcountry · Overnight backcountry stays
- katmai-national-park · permit · specific_feature · Brooks River Corridor
- katmai-national-park · advance_booking_campground · camping · Brooks Camp Campground
- kenai-fjords-national-park · advance_booking_campground · camping · Public Use Cabins
- lake-clark-national-park · advance_booking_campground · camping · Two Public Use Cabins
- lassen-volcanic-national-park · advance_booking_campground · camping · Park campgrounds
- lassen-volcanic-national-park · permit · backcountry · Backcountry camping
- mammoth-cave-national-park · tour_ticket · specific_feature · Mammoth Cave (cave tours)
- mammoth-cave-national-park · permit · camping · All camping in the park
- mammoth-cave-national-park · permit · backcountry · Backcountry and riverside camping
- mesa-verde-national-park · tour_ticket · specific_feature · Cliff dwellings (ranger-led tours)
- mount-rainier · permit · backcountry · Overnight backcountry stays
- mount-rainier · permit · backcountry · Travel above 10,000 feet or on glaciers (climbing)
- mount-rainier · advance_booking_campground · camping · Group sites at Cougar Rock Campground
- hawaii-volcanoes-national-park · permit · backcountry · Eight backcountry campsites
- indiana-dunes-national-park · none_listed · — · —
- new-river-gorge-national-park · none_listed · — · —

### 5 örnek satır

- **great-basin-national-park** · tour_ticket · specific_feature · Lehman Caves · yıl: belirtilmemiş
  - “All visitors, including children/toddlers/infants, are required to have a ticket to visit the cave.”
  - https://www.nps.gov/grba/planyourvisit/lehman-caves-tours.htm
- **joshua-tree** · tour_ticket · specific_feature · Keys Ranch tours · yıl: belirtilmemiş
  - “Reservations are required for Keys Ranch tours and can be made on recreation.gov.”
  - https://www.nps.gov/jotr/planyourvisit/permitsandreservations.htm
- **katmai-national-park** · permit · specific_feature · Brooks River Corridor · yıl: belirtilmemiş
  - “A permit is needed for any activities within in the Brooks River Corridor, with the exception of redfish fishery subsistence activities.”
  - https://www.nps.gov/katm/planyourvisit/brooks-camp.htm
- **glacier-bay-national-park** · permit · camping · Bartlett Cove Campground and wilderness backcountry · sezon: “from May 1 through September 30” · yıl: belirtilmemiş
  - “Camping permits are required for both the Bartlett Cove Campground and the Glacier Bay wilderness backcountry from May 1 through September 30.”
  - https://www.nps.gov/glba/planyourvisit/permitsandreservations.htm
- **indiana-dunes-national-park** · none_listed · — · — · yıl: belirtilmemiş
  - “(alıntı yok)”
  - https://www.nps.gov/indu/planyourvisit/index.htm

### Geri kalan satırlar

- **glacier-bay-national-park** · permit · backcountry · Overnight campers / kayakers · yıl: belirtilmemiş
  - “A free backcountry permit is required for overnight campers/kayakers.”
  - https://www.nps.gov/glba/planyourvisit/fees.htm
- **glacier-bay-national-park** · permit · backcountry · Private trips on the Tatshenshini / Alsek · yıl: belirtilmemiş
  - “Permits are required for private trips on the Tatshenshini/Alsek.”
  - https://www.nps.gov/glba/planyourvisit/basicinfo.htm
- **great-basin-national-park** · advance_booking_campground · camping · Many campgrounds (not named in this sentence) · sezon: “throughout the year” · yıl: belirtilmemiş
  - “All cave tour reservations and many campgrounds are reservation only throughout the year and are handled by Recreation.gov.”
  - https://www.nps.gov/grba/planyourvisit/permits-reservations.htm
- **great-basin-national-park** · permit · backcountry · Camping near Baker or Johnson Lakes · yıl: belirtilmemiş
  - “Backcountry permits are required for camping near Baker or Johnson Lakes, and are available for free at either visitor center with no quota.”
  - https://www.nps.gov/grba/planyourvisit/permits-reservations.htm
- **grand-canyon** · shuttle_required · transport · Hermit Road · sezon: “from March 1 to November 30” · yıl: belirtilmemiş
  - “Access to Hermit Road is by shuttle bus only from March 1 to November 30, or you can take a motorcoach tour.”
  - https://www.nps.gov/grca/planyourvisit/sunrise_set_moon.htm
- **grand-canyon** · advance_booking_campground · camping · Desert View Campground (South Rim) · sezon: “Open April 10 through October 15, 2027” · yıl: 2027
  - “Reservations are Required.”
  - https://www.nps.gov/grca/planyourvisit/camping.htm
- **grand-canyon** · advance_booking_campground · camping · North Rim Campground · sezon: “May 15 through October 15, 2025” · yıl: 2025
  - “Reservations are required for the North Rim Campground (May 15 through October 15, 2025).”
  - https://www.nps.gov/grca/planyourvisit/fees.htm
- **grand-canyon** · permit · backcountry · Camping outside developed campgrounds · yıl: belirtilmemiş
  - “If you wish to camp anywhere in the park, other than in developed campgrounds on the North Rim or the South Rim, you must obtain a permit from the Backcountry Information Center.”
  - https://www.nps.gov/grca/planyourvisit/backcountry-permit.htm
- **great-sand-dunes-national-park** · advance_booking_campground · camping · Campground · yıl: belirtilmemiş
  - “Campground and Backcountry reservations are required in Great Sand Dunes National Park.”
  - https://www.nps.gov/grsa/planyourvisit/index.htm
- **great-sand-dunes-national-park** · permit · backcountry · Backcountry (backpacking) · yıl: belirtilmemiş
  - “Campground and Backcountry reservations are required in Great Sand Dunes National Park.”
  - https://www.nps.gov/grsa/planyourvisit/index.htm
- **great-smoky-mountains** · advance_booking_campground · camping · Frontcountry campgrounds · yıl: belirtilmemiş
  - “Reservations are required and can be made up to six months in advance on Recreation.gov.”
  - https://www.nps.gov/grsm/planyourvisit/permitsandreservations.htm
- **great-smoky-mountains** · permit · backcountry · All backcountry camping · yıl: belirtilmemiş
  - “Great Smoky Mountains National Park requires a permit and advance reservations for all backcountry camping in the park.”
  - https://www.nps.gov/grsm/planyourvisit/backcountry-camping.htm
- **grand-teton** · advance_booking_campground · camping · Park campgrounds · yıl: belirtilmemiş
  - “Campgrounds are by Reservation Only”
  - https://www.nps.gov/grte/planyourvisit/camping.htm
- **grand-teton** · permit · backcountry · Overnight backcountry stays · yıl: belirtilmemiş
  - “A permit is not required for climbing in Grand Teton National Park; however, you must obtain a permit when staying overnight in the backcountry or bivouac at the Jenny Lake Ranger Station.”
  - https://www.nps.gov/grte/planyourvisit/permitsandreservations.htm
- **grand-teton** · permit · backcountry · All watercraft (boat permit) · yıl: belirtilmemiş
  - “All watercraft —motorized and non-motorized, including SUPs and windsurfing boards—must have a valid Grand Teton Boat Permit.”
  - https://www.nps.gov/grte/planyourvisit/boat.htm
- **guadalupe-mountains-national-park** · permit · backcountry · Overnight stays in the Wilderness · sezon: “year-round” · yıl: belirtilmemiş
  - “A permit is required year-round for all overnight stays in the Wilderness and must be obtained before backpacking overnight.”
  - https://www.nps.gov/gumo/planyourvisit/backcountry-use-permits.htm
- **haleakala-national-park** · advance_booking_campground · camping · Campgrounds and cabins · yıl: belirtilmemiş
  - “Visitors planning to watch the sunrise at Haleakalā National Park or stay overnight in campgrounds or cabins must make reservations in advance through recreation.gov.”
  - https://www.nps.gov/hale/planyourvisit/permitsandreservations.htm
- **hawaii-volcanoes-national-park** · advance_booking_campground · camping · Nāmakanipaio camper cabins · yıl: belirtilmemiş
  - “Reservations are required.”
  - https://www.nps.gov/havo/planyourvisit/camp.htm
- **hot-springs-national-park** · advance_booking_campground · camping · Gulpha Gorge Campground · yıl: belirtilmemiş
  - “Reservations are required at Gulpha Gorge Campground.”
  - https://www.nps.gov/hosp/planyourvisit/index.htm
- **isle-royale-national-park** · permit · camping · Overnight stays in campgrounds (parties of 1-6) · yıl: belirtilmemiş
  - “A small-party (1-6 people) permit is required for all who stay overnight in campgrounds.”
  - https://www.nps.gov/isro/planyourvisit/permits.htm
- **isle-royale-national-park** · advance_booking_campground · camping · Group camping (7 or more people) · yıl: belirtilmemiş
  - “Advance group camping reservations are required for groups of seven or more individuals, including leaders.”
  - https://www.nps.gov/isro/planyourvisit/group-camping-7-or-more-people.htm
- **joshua-tree** · advance_booking_campground · camping · Indian Cove, Black Rock, Jumbo Rocks, Ryan, Cottonwood and three group campgrounds · yıl: belirtilmemiş
  - “Reservations are required at the following campgrounds: Indian Cove, Black Rock, Jumbo Rocks, Ryan, Cottonwood, Sheep Pass Group Campground, Cottonwood Group Campground, and Indian Cove Group Campground.”
  - https://www.nps.gov/jotr/planyourvisit/campgrounds.htm
- **joshua-tree** · permit · backcountry · Overnight backcountry stays · yıl: belirtilmemiş
  - “Backpacking Permits are required for all overnight stays in the backcountry.”
  - https://www.nps.gov/jotr/planyourvisit/permitsandreservations.htm
- **katmai-national-park** · advance_booking_campground · camping · Brooks Camp Campground · yıl: belirtilmemiş
  - “Inside the red circle, campers must have a reservation in the Brooks Camp Campground.”
  - https://www.nps.gov/katm/planyourvisit/plyovicamp.htm
- **kenai-fjords-national-park** · advance_booking_campground · camping · Public Use Cabins · yıl: belirtilmemiş
  - “Reservations are required for the park's Public Use Cabins.”
  - https://www.nps.gov/kefj/planyourvisit/fees.htm
- **lake-clark-national-park** · advance_booking_campground · camping · Two Public Use Cabins · yıl: belirtilmemiş
  - “However, reservations are required for staying at the two Public Use Cabins and can be obtained at Recreation.gov”
  - https://www.nps.gov/lacl/planyourvisit/permitsandreservations.htm
- **lassen-volcanic-national-park** · permit · backcountry · Backcountry camping · yıl: belirtilmemiş
  - “A wilderness permit is required to camp in park's backcountry (outside of park campgrounds).”
  - https://www.nps.gov/lavo/planyourvisit/wilderness-permit-information.htm
- **mammoth-cave-national-park** · tour_ticket · specific_feature · Mammoth Cave (cave tours) · yıl: belirtilmemiş
  - “To go into the cave, you must purchase a tour ticket.”
  - https://www.nps.gov/maca/planyourvisit/cave-tours.htm
- **mammoth-cave-national-park** · permit · camping · All camping in the park · yıl: belirtilmemiş
  - “All camping in the park requires a permit and most sites are available by reservation.”
  - https://www.nps.gov/maca/planyourvisit/camping.htm
- **mammoth-cave-national-park** · permit · backcountry · Backcountry and riverside camping · yıl: belirtilmemiş
  - “All camping in the backcountry and along the rivers in Mammoth Cave National Park requires a permit.”
  - https://www.nps.gov/maca/planyourvisit/backctrycamping.htm
- **mesa-verde-national-park** · tour_ticket · specific_feature · Cliff dwellings (ranger-led tours) · yıl: belirtilmemiş
  - “To enter all cliff dwellings, you must have a reservation on a ranger-led tour, with the exception of Step House on Wetherill Mesa.”
  - https://www.nps.gov/meve/planyourvisit/cliff_dwelling_tours.htm
- **mount-rainier** · permit · backcountry · Overnight backcountry stays · sezon: “year-round” · yıl: belirtilmemiş
  - “A permit is required year-round for all overnight stays in the backcountry.”
  - https://www.nps.gov/mora/planyourvisit/wilderness-permit.htm
- **mount-rainier** · permit · backcountry · Travel above 10,000 feet or on glaciers (climbing) · yıl: belirtilmemiş
  - “A climbing permit is required for travel above 10,000 feet or on glaciers.”
  - https://www.nps.gov/mora/planyourvisit/basicinfo.htm
- **mount-rainier** · advance_booking_campground · camping · Group sites at Cougar Rock Campground · yıl: belirtilmemiş
  - “If you plan to use the group sites at Cougar Rock Campground, you must make reservations.”
  - https://www.nps.gov/mora/planyourvisit/campgrounds.htm
- **hawaii-volcanoes-national-park** · permit · backcountry · Eight backcountry campsites · yıl: belirtilmemiş
  - “All eight backcountry campsites (Ka‘aha, Halapē, Keauhou, ‘Āpua Point, Nāpau, Pepeiao Cabin, Red Hill Cabin and Mauna Loa Cabin) require a permit, with a stay limit of three consecutive nights at one site.”
  - https://www.nps.gov/havo/planyourvisit/hike_bc.htm
- **new-river-gorge-national-park** · none_listed · — · — · yıl: belirtilmemiş
  - “(alıntı yok)”
  - https://www.nps.gov/neri/planyourvisit/index.htm

## Grup 3 — 45 satır, 18 yer

**Kural türüne göre:** permit 21, advance_booking_campground 16, tour_ticket 4, timed_entry 2, none_listed 2

**Kapsama göre:** camping 17, backcountry 15, specific_feature 10, yok (none_listed) 2, park_entry 1

### Önce park girişi satırları (park_entry)

- **rocky-mountain** · timed_entry · park_entry · Park entry, 9 a.m. to 2 p.m. · sezon: “beginning on Friday, May 22 through Monday, October 12, 2026” · yıl: 2026
  - “Timed Entry reservations are needed to enter Rocky Mountain National Park between the hours of 9 a.m. to 2 p.m. daily beginning on Friday, May 22 through Monday, October 12, 2026.”
  - https://www.nps.gov/romo/planyourvisit/timed-entry-permit-system.htm

### Çelişki satırları (conflict = true)

- Yok.

### Yılı 2027'den eski olan satırlar (3)

- **olympic** · advance_booking_campground · camping · Sol Duc Hot Springs RV Park & Campground · sezon: “March 20, 2026 – Sunday November 1, 2026” · yıl: 2026
  - “Reservations required March 20, 2026 – Sunday November 1, 2026”
  - https://www.nps.gov/olym/planyourvisit/camping.htm
- **rocky-mountain** · timed_entry · park_entry · Park entry, 9 a.m. to 2 p.m. · sezon: “beginning on Friday, May 22 through Monday, October 12, 2026” · yıl: 2026
  - “Timed Entry reservations are needed to enter Rocky Mountain National Park between the hours of 9 a.m. to 2 p.m. daily beginning on Friday, May 22 through Monday, October 12, 2026.”
  - https://www.nps.gov/romo/planyourvisit/timed-entry-permit-system.htm
- **rocky-mountain** · timed_entry · specific_feature · Bear Lake Road Corridor, 5 a.m. to 6 p.m. · sezon: “beginning on Friday, May 22 through Sunday, October 18, 2026” · yıl: 2026
  - “Timed Entry+ Bear Lake Road Reservations are needed to enter the Bear Lake Road Corridor between the hours of 5 a.m. to 6 p.m. daily beginning on Friday, May 22 through Sunday, October 18, 2026.”
  - https://www.nps.gov/romo/planyourvisit/timed-entry-permit-system.htm

### Yılı belirtilmemiş satırlar (37)

- redwood-national-and-state-parks · permit · specific_feature · Tall Trees Trailhead (access and parking)
- redwood-national-and-state-parks · permit · specific_feature · Gold Bluffs Beach Day-use Area / Fern Canyon
- north-cascades-national-park · permit · backcountry · Overnight backcountry stays
- north-cascades-national-park · advance_booking_campground · camping · Drive-in campgrounds along State Route 20
- north-cascades-national-park · permit · backcountry · Docks in Lake Chelan National Recreation Area (boaters)
- olympic · permit · backcountry · Overnight wilderness trips
- olympic · advance_booking_campground · camping · Group campsites
- petrified-forest-national-park · permit · backcountry · Overnight wilderness backpacking
- redwood-national-and-state-parks · permit · backcountry · All backcountry camping
- rocky-mountain · advance_booking_campground · camping · Aspenglen, Glacier Basin, Moraine Park and Timber Creek Campgrounds
- rocky-mountain · permit · backcountry · Overnight wilderness backpacking
- saguaro-national-park · permit · backcountry · Backcountry camping
- sequoia-national-park · tour_ticket · specific_feature · Crystal Cave tours (and other services)
- sequoia-national-park · advance_booking_campground · camping · Nearly all campgrounds
- sequoia-national-park · permit · backcountry · Overnight wilderness trips
- shenandoah · tour_ticket · specific_feature · Old Rag Mountain (day-use ticket)
- shenandoah · permit · backcountry · Overnight backcountry stays
- theodore-roosevelt-national-park · advance_booking_campground · camping · Park campgrounds
- theodore-roosevelt-national-park · permit · backcountry · Overnight backcountry camping
- voyageurs-national-park · advance_booking_campground · camping · All camping types
- voyageurs-national-park · permit · camping · Houseboats, sailboats and cabin cruisers (overnight)
- white-sands-national-park · tour_ticket · specific_feature · Some interpretive programs
- wind-cave-national-park · tour_ticket · specific_feature · Wind Cave (cave tours)
- wind-cave-national-park · permit · backcountry · Backcountry camping
- wrangell-st-elias-national-park · permit · backcountry · Recreational off-road vehicle (ORV) use
- wrangell-st-elias-national-park · advance_booking_campground · camping · Four public-use cabins
- yellowstone · advance_booking_campground · camping · Lodging and campgrounds
- yellowstone · permit · backcountry · Overnight backcountry stays
- yosemite · permit · specific_feature · Half Dome cables
- yosemite · advance_booking_campground · camping · Park campgrounds
- yosemite · permit · backcountry · Overnight stays in the Yosemite Wilderness
- zion · permit · specific_feature · Angels Landing (chains section)
- zion · permit · specific_feature · Left Fork of North Creek (The Subway)
- zion · permit · backcountry · Overnight trips, Narrows through-hikes, technical canyons
- zion · advance_booking_campground · camping · Park campgrounds
- padre-island-national-seashore · none_listed · — · —
- pinnacles-national-park · none_listed · — · —

### 5 örnek satır

- **redwood-national-and-state-parks** · permit · specific_feature · Tall Trees Trailhead (access and parking) · sezon: “year-round” · yıl: belirtilmemiş
  - “Tall Trees Trailhead reservations are required year-round to access and park at the Tall Trees Trailhead.”
  - https://www.nps.gov/redw/planyourvisit/talltreespermits.htm
- **redwood-national-and-state-parks** · permit · specific_feature · Gold Bluffs Beach Day-use Area / Fern Canyon · sezon: “from May 15 through September 15” · yıl: belirtilmemiş
  - “Reservations are required from May 15 through September 15.”
  - https://www.nps.gov/redw/planyourvisit/ferncanyonpermits.htm
- **rocky-mountain** · timed_entry · specific_feature · Bear Lake Road Corridor, 5 a.m. to 6 p.m. · sezon: “beginning on Friday, May 22 through Sunday, October 18, 2026” · yıl: 2026
  - “Timed Entry+ Bear Lake Road Reservations are needed to enter the Bear Lake Road Corridor between the hours of 5 a.m. to 6 p.m. daily beginning on Friday, May 22 through Sunday, October 18, 2026.”
  - https://www.nps.gov/romo/planyourvisit/timed-entry-permit-system.htm
- **olympic** · advance_booking_campground · camping · Fairholme Campground · sezon: “May 18 - September 30, 2027” · yıl: 2027
  - “Reservations required May 18 - September 30, 2027”
  - https://www.nps.gov/olym/planyourvisit/camping.htm
- **padre-island-national-seashore** · none_listed · — · — · yıl: belirtilmemiş
  - “(alıntı yok)”
  - https://www.nps.gov/pais/planyourvisit/index.htm

### Geri kalan satırlar

- **olympic** · advance_booking_campground · camping · Hoh Rain Forest Campground · sezon: “June 26 - September 7, 2027” · yıl: 2027
  - “Reservations required June 26 - September 7, 2027”
  - https://www.nps.gov/olym/planyourvisit/camping.htm
- **olympic** · advance_booking_campground · camping · Kalaloch Campground · sezon: “May 18 - September 21, 2027” · yıl: 2027
  - “Reservations required May 18 - September 21, 2027”
  - https://www.nps.gov/olym/planyourvisit/camping.htm
- **olympic** · advance_booking_campground · camping · Mora Campground · sezon: “May 21 - September 21, 2027” · yıl: 2027
  - “Reservations required May 21 - September 21, 2027”
  - https://www.nps.gov/olym/planyourvisit/camping.htm
- **olympic** · advance_booking_campground · camping · Staircase Campground · sezon: “May 21 - September 6, 2027” · yıl: 2027
  - “Reservations required May 21 - September 6, 2027”
  - https://www.nps.gov/olym/planyourvisit/camping.htm
- **olympic** · advance_booking_campground · camping · Sol Duc Hot Springs RV Park & Campground · sezon: “March 20, 2026 – Sunday November 1, 2026” · yıl: 2026
  - “Reservations required March 20, 2026 – Sunday November 1, 2026”
  - https://www.nps.gov/olym/planyourvisit/camping.htm
- **north-cascades-national-park** · permit · backcountry · Overnight backcountry stays · sezon: “year round” · yıl: belirtilmemiş
  - “Permits are required year round for all overnight stays in the backcountry within the North Cascades National Park Service Complex (North Cascades National Park, Ross Lake and Lake Chelan National Recreation Areas).”
  - https://www.nps.gov/noca/planyourvisit/permitsandreservations.htm
- **north-cascades-national-park** · advance_booking_campground · camping · Drive-in campgrounds along State Route 20 · yıl: belirtilmemiş
  - “All drive-in campgrounds along State Route 20 are on a reservation system through recreation.gov.”
  - https://www.nps.gov/noca/planyourvisit/camping.htm
- **north-cascades-national-park** · permit · backcountry · Docks in Lake Chelan National Recreation Area (boaters) · sezon: “Between May 1 and October 31 each year” · yıl: belirtilmemiş
  - “Between May 1 and October 31 each year, boaters must have a Dock Fee Permit in order to use the docks in Lake Chelan National Recreation Area.”
  - https://www.nps.gov/noca/planyourvisit/fees.htm
- **olympic** · permit · backcountry · Overnight wilderness trips · yıl: belirtilmemiş
  - “Wilderness Camping Permits are required for all overnight trips into the Olympic National Park backcountry.”
  - https://www.nps.gov/olym/planyourvisit/fees.htm
- **olympic** · advance_booking_campground · camping · Group campsites · yıl: belirtilmemiş
  - “Reservations are required for group campsites.”
  - https://www.nps.gov/olym/planyourvisit/camping.htm
- **petrified-forest-national-park** · permit · backcountry · Overnight wilderness backpacking · yıl: belirtilmemiş
  - “To enjoy the park after dark, you can backpack into the wilderness overnight (requires a free permit).”
  - https://www.nps.gov/pefo/planyourvisit/darkskyviewpermit.htm
- **redwood-national-and-state-parks** · permit · backcountry · All backcountry camping · yıl: belirtilmemiş
  - “All backcountry camping requires a permit and is done so by online reservation only.”
  - https://www.nps.gov/redw/planyourvisit/backcountry.htm
- **rocky-mountain** · advance_booking_campground · camping · Aspenglen, Glacier Basin, Moraine Park and Timber Creek Campgrounds · yıl: belirtilmemiş
  - “To camp at Aspenglen, Glacier Basin, Moraine Park and Timber Creek Campgrounds, reservations are required.”
  - https://www.nps.gov/romo/planyourvisit/camping.htm
- **rocky-mountain** · permit · backcountry · Overnight wilderness backpacking · yıl: belirtilmemiş
  - “Overnight wilderness backpacking requires a physical permit & an overnight dashtag for your vehicle.”
  - https://www.nps.gov/romo/planyourvisit/wilderness-overnight-backpacking.htm
- **saguaro-national-park** · permit · backcountry · Backcountry camping · yıl: belirtilmemiş
  - “Reservations for backcountry camping are required, and permits are available on Recreation.gov.”
  - https://www.nps.gov/sagu/planyourvisit/camping.htm
- **sequoia-national-park** · tour_ticket · specific_feature · Crystal Cave tours (and other services) · yıl: belirtilmemiş
  - “Reservations are required for other services, such a lodging, camping, and cave tours.”
  - https://www.nps.gov/seki/planyourvisit/permits.htm
- **sequoia-national-park** · advance_booking_campground · camping · Nearly all campgrounds · yıl: belirtilmemiş
  - “Nearly all campgrounds require advance reservations; sites fill quickly.”
  - https://www.nps.gov/seki/planyourvisit/campgrounds.htm
- **sequoia-national-park** · permit · backcountry · Overnight wilderness trips · yıl: belirtilmemiş
  - “Information about wilderness permits that are required for overnight hiking trips”
  - https://www.nps.gov/seki/planyourvisit/permits.htm
- **shenandoah** · tour_ticket · specific_feature · Old Rag Mountain (day-use ticket) · sezon: “From March 1 - November 30” · yıl: belirtilmemiş
  - “From March 1 - November 30, visitors to Old Rag Mountain need to obtain an Old Rag day-use ticket in advance, in addition to a Park entrance pass.”
  - https://www.nps.gov/shen/planyourvisit/faqs-oldrag.htm
- **shenandoah** · permit · backcountry · Overnight backcountry stays · yıl: belirtilmemiş
  - “Visitors who wish to overnight in Shenandoah’s backcountry must purchase a permit through Recreation.gov.”
  - https://www.nps.gov/shen/planyourvisit/backcountry-camping.htm
- **theodore-roosevelt-national-park** · advance_booking_campground · camping · Park campgrounds · yıl: belirtilmemiş
  - “All sites are by reservation at recreation.gov.”
  - https://www.nps.gov/thro/planyourvisit/camping.htm
- **theodore-roosevelt-national-park** · permit · backcountry · Overnight backcountry camping · yıl: belirtilmemiş
  - “Anyone planning to camp overnight in the backcountry obtain a free backcountry permit.”
  - https://www.nps.gov/thro/planyourvisit/backcountry-camping.htm
- **voyageurs-national-park** · advance_booking_campground · camping · All camping types · yıl: belirtilmemiş
  - “All camping types require a reservation/permit”
  - https://www.nps.gov/voya/planyourvisit/camping.htm
- **voyageurs-national-park** · permit · camping · Houseboats, sailboats and cabin cruisers (overnight) · yıl: belirtilmemiş
  - “All houseboats, sailboats, and cabin cruisers (defined as registered vessels that contain sleeping facilities, cooking and food storage facilities, and a no-discharge toilet) require a permit for overnights in Voyageurs National Park.”
  - https://www.nps.gov/voya/planyourvisit/fees.htm
- **white-sands-national-park** · tour_ticket · specific_feature · Some interpretive programs · yıl: belirtilmemiş
  - “Reservations are not needed to enter the park; however, some of our interpretive programs require advance reservations.”
  - https://www.nps.gov/whsa/planyourvisit/basicinfo.htm
- **wind-cave-national-park** · tour_ticket · specific_feature · Wind Cave (cave tours) · yıl: belirtilmemiş
  - “To go into the cave, you must purchase a ticket.”
  - https://www.nps.gov/wica/planyourvisit/guidedtours.htm
- **wind-cave-national-park** · permit · backcountry · Backcountry camping · yıl: belirtilmemiş
  - “All backcountry campers must have a backcountry use permit in their possession.”
  - https://www.nps.gov/wica/planyourvisit/permitsandreservations.htm
- **wrangell-st-elias-national-park** · permit · backcountry · Recreational off-road vehicle (ORV) use · yıl: belirtilmemiş
  - “ORV permits are required for all recreational users.”
  - https://www.nps.gov/wrst/planyourvisit/permitsandreservations.htm
- **wrangell-st-elias-national-park** · advance_booking_campground · camping · Four public-use cabins · yıl: belirtilmemiş
  - “However, there are currently four cabins that require a reservation.”
  - https://www.nps.gov/wrst/planyourvisit/permitsandreservations.htm
- **yellowstone** · advance_booking_campground · camping · Lodging and campgrounds · yıl: belirtilmemiş
  - “Visiting Yellowstone does not require a reservation to enter, but planning ahead is essential for overnight accommodations, as lodging and campground reservations are required and often fill months in advance due to high demand.”
  - https://www.nps.gov/yell/planyourvisit/permitsandreservations.htm
- **yellowstone** · permit · backcountry · Overnight backcountry stays · sezon: “year-round” · yıl: belirtilmemiş
  - “A backcountry permit is required year-round for all overnight stays in Yellowstone’s backcountry.”
  - https://www.nps.gov/yell/planyourvisit/backcountryhiking.htm
- **yosemite** · permit · specific_feature · Half Dome cables · sezon: “when the cables are up” · yıl: belirtilmemiş
  - “Permits to hike to the top of Half Dome are required seven days per week when the cables are up”
  - https://www.nps.gov/yose/planyourvisit/hdpermits.htm
- **yosemite** · advance_booking_campground · camping · Park campgrounds · yıl: belirtilmemiş
  - “The rest of the year, a reservation is required.”
  - https://www.nps.gov/yose/planyourvisit/camping.htm
- **yosemite** · permit · backcountry · Overnight stays in the Yosemite Wilderness · sezon: “year-round” · yıl: belirtilmemiş
  - “A wilderness permit is required year-round for backpacking, overnight climbing, or any other overnight stay in the Yosemite Wilderness.”
  - https://www.nps.gov/yose/planyourvisit/wildpermits.htm
- **zion** · permit · specific_feature · Angels Landing (chains section) · yıl: belirtilmemiş
  - “Permits are required to hike the chains section from Scout Lookout to Angels Landing.”
  - https://www.nps.gov/zion/planyourvisit/angels-landing-hiking-permits.htm
- **zion** · permit · specific_feature · Left Fork of North Creek (The Subway) · yıl: belirtilmemiş
  - “The Left Fork of North Creek (The Subway) is a strenuous off-trail hike that requires permits to access a popular destination.”
  - https://www.nps.gov/zion/planyourvisit/permitsandreservations.htm
- **zion** · permit · backcountry · Overnight trips, Narrows through-hikes, technical canyons · yıl: belirtilmemiş
  - “Wilderness Permits are required for all overnight backpacking trips, overnight climbing bivouacs, all through-hikes of The Virgin River Narrows and its tributaries, all canyons requiring the use of descending gear or ropes, and all trips into Left Fork of North Creek (The Subway).”
  - https://www.nps.gov/zion/planyourvisit/wildernesspermitinfo.htm
- **zion** · advance_booking_campground · camping · Park campgrounds · yıl: belirtilmemiş
  - “Reservations are required to stay at park campgrounds.”
  - https://www.nps.gov/zion/planyourvisit/campgrounds-in-zion.htm
- **pinnacles-national-park** · none_listed · — · — · yıl: belirtilmemiş
  - “(alıntı yok)”
  - https://www.nps.gov/pinn/planyourvisit/index.htm
