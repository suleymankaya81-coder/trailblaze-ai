"""Build official_access_rules rows (batch 1 re-label, batches 2 and 3) from cache/pages.json.gz.
Every required_text, season_text, conflict_text and quoted note fragment must be an exact substring of a fetched nps.gov page
of the same park; a failing row is reported and not written. Output: batch1_relabel.json, batch2.json, batch3.json."""
import json,gzip,re,os,sys
HERE=os.path.dirname(os.path.abspath(__file__)); C=json.load(gzip.open(os.path.join(HERE,"cache","pages.json.gz"),'rt'))
SLUG=dict(l.split('|') for l in open(os.path.join(HERE,"parks.txt")).read().split())
SLUG['seki']='sequoia-national-park'
B2="glba grba grca grsa grsm grte gumo hale havo hosp indu isro jotr katm kefj lacl lavo maca meve mora neri".split()
B3="noca olym pais pefo pinn redw romo sagu seki shen thro voya whsa wica wrst yell yose zion".split()
def U(code,page): return f"https://www.nps.gov/{code}/planyourvisit/{page}.htm"
def T(code,page):
    r=C.get(U(code,page));  return ' '.join(r['text'].split('\n')) if r and r['status']==200 else None
def park_text(code): return ' ¶ '.join(' '.join(r['text'].split('\n')) for u,r in C.items() if f"/{code}/planyourvisit/" in u and r['status']==200)
def S(code,page,rx):
    for l in C[U(code,page)]['text'].split('\n'):
        for s in re.split(r'(?<=[.!?])\s+',l):
            if re.search(rx,s,re.I) and len(s)<=300: return s
    print(f"S() no match {code}/{page}/{rx}"); return "<<NO MATCH>>"
NY="year not stated"
PE,SF,CA,TR,BC="park_entry","specific_feature","camping","transport","backcountry"
def ent(code,page,q): return f'NPS entry statement ({page}.htm): "{q}"'
# code,type,scope,applies,season,year,quote,page,notes[,conflict_text,conflict_page]
R=[
("glba","permit",PE,"Private boats entering Glacier Bay waters","From June 1 through August 31",None,"From June 1 through August 31, private boaters are required to obtain a permit to enter Glacier Bay park waters north of Point Gustavus and Point Carolus.","boating","Applies to private vessels only, not to visitors arriving another way."),
("glba","permit",CA,"Bartlett Cove Campground and wilderness backcountry","from May 1 through September 30",None,"Camping permits are required for both the Bartlett Cove Campground and the Glacier Bay wilderness backcountry from May 1 through September 30.","permitsandreservations",""),
("glba","permit",BC,"Overnight campers / kayakers",None,None,"A free backcountry permit is required for overnight campers/kayakers.","fees",""),
("glba","permit",BC,"Private trips on the Tatshenshini / Alsek",None,None,"Permits are required for private trips on the Tatshenshini/Alsek.","basicinfo","Activity permit."),
("grba","tour_ticket",SF,"Lehman Caves",None,None,"All visitors, including children/toddlers/infants, are required to have a ticket to visit the cave.","lehman-caves-tours",'Same page: "Reservations on Recreation.gov are highly recommended."'),
("grba","advance_booking_campground",CA,"Many campgrounds (not named in this sentence)","throughout the year",None,"All cave tour reservations and many campgrounds are reservation only throughout the year and are handled by Recreation.gov.","permits-reservations",""),
("grba","permit",BC,"Camping near Baker or Johnson Lakes",None,None,"Backcountry permits are required for camping near Baker or Johnson Lakes, and are available for free at either visitor center with no quota.","permits-reservations",""),
("grca","shuttle_required",TR,"Hermit Road","from March 1 to November 30",None,"Access to Hermit Road is by shuttle bus only from March 1 to November 30, or you can take a motorcoach tour.","sunrise_set_moon",ent("grca","fees","Grand Canyon National Park does not require reservations for entry at this time")),
("grca","advance_booking_campground",CA,"Desert View Campground (South Rim)","Open April 10 through October 15, 2027",2027,"Reservations are Required.","camping",'Sentence stands under the South Rim / Desert View heading. fees.htm still carries an older sentence: "Reservations are required for the Desert View Campground (April 12 through October 12, 2025)."'),
("grca","advance_booking_campground",CA,"North Rim Campground","May 15 through October 15, 2025",2025,"Reservations are required for the North Rim Campground (May 15 through October 15, 2025).","fees","Year on the page is 2025 (past)."),
("grca","permit",BC,"Camping outside developed campgrounds",None,None,("S","backcountry-permit",r"you must obtain a permit from the Backcountry"),"backcountry-permit",""),
("grsa","advance_booking_campground",CA,"Campground",None,None,"Campground and Backcountry reservations are required in Great Sand Dunes National Park.","index",ent("grsa","index","Great Sand Dunes does not use any timed entry or other reservation system at the Entrance Station.")+' pinonflatscampground.htm: "All sites are by reservation on recreation.gov or call 1-877-444-6777."'),
("grsa","permit",BC,"Backcountry (backpacking)",None,None,"Campground and Backcountry reservations are required in Great Sand Dunes National Park.","index",'backpacking.htm: "No Permits are required for backpacking in the Great Sand Dunes National Preserve."'),
("grsm","permit",PE,"Parking anywhere in the park (parking tag)",None,None,"A parking tag is required to park anywhere within the boundaries of the Smokies.","fees",'rule_type is the nearest available category: a paid parking tag, not a reservation. Same page: "Parking tags are required for all vehicles parking for longer than 15 minutes."'),
("grsm","advance_booking_campground",CA,"Frontcountry campgrounds",None,None,"Reservations are required and can be made up to six months in advance on Recreation.gov.","permitsandreservations",'Sentence follows: "Frontcountry campgrounds are busy in peak season."'),
("grsm","permit",BC,"All backcountry camping",None,None,"Great Smoky Mountains National Park requires a permit and advance reservations for all backcountry camping in the park.","backcountry-camping",""),
("grte","advance_booking_campground",CA,"Park campgrounds",None,None,"Campgrounds are by Reservation Only","camping",ent("grte","permitsandreservations","Grand Teton does not offer entrance reservations or timed entry, so you are welcome to enter the park at anytime.")),
("grte","permit",BC,"Overnight backcountry stays",None,None,"A permit is not required for climbing in Grand Teton National Park; however, you must obtain a permit when staying overnight in the backcountry or bivouac at the Jenny Lake Ranger Station.","permitsandreservations",""),
("grte","permit",BC,"All watercraft (boat permit)",None,None,"All watercraft —motorized and non-motorized, including SUPs and windsurfing boards—must have a valid Grand Teton Boat Permit.","boat","Activity permit."),
("gumo","permit",BC,"Overnight stays in the Wilderness","year-round",None,"A permit is required year-round for all overnight stays in the Wilderness and must be obtained before backpacking overnight.","backcountry-use-permits",'camping.htm: "All campsites in the Pine Springs and Dog Canyon Campgrounds are reservable up to six months in advance through recreation.gov."'),
("hale","vehicle_reservation",PE,"Sunrise: vehicles entering the park 3:00–7:00 a.m.","Jan 1–Dec 31",None,"A reservation is required for each vehicle entering the park from 3:00 a.m. to 7:00 a.m.","fees",'Applies only to the sunrise hours. permitsandreservations.htm: "Anyone entering the park for sunrise must have an advance reservation." Booking page linked from nps.gov: https://www.recreation.gov/ticket/facility/253731 (not read).'),
("hale","advance_booking_campground",CA,"Campgrounds and cabins",None,None,"Visitors planning to watch the sunrise at Haleakalā National Park or stay overnight in campgrounds or cabins must make reservations in advance through recreation.gov.","permitsandreservations",""),
("havo","advance_booking_campground",CA,"Nāmakanipaio camper cabins",None,None,"Reservations are required.","camp",'Sentence closes the paragraph that begins: "The cabins sleep 4 (1 double bed and 2 bunk-style twin beds)." permitsandreservations.htm returned 404.'),
("hosp","advance_booking_campground",CA,"Gulpha Gorge Campground",None,None,"Reservations are required at Gulpha Gorge Campground.","index",ent("hosp","permitsandreservations","No reservations are required to visit the park.")),
("isro","permit",CA,"Overnight stays in campgrounds (parties of 1-6)",None,None,"A small-party (1-6 people) permit is required for all who stay overnight in campgrounds.","permits",'index.htm: "It is only accessible by ferry, seaplane, or private watercraft." permitsandreservations.htm could not be fetched (timeout).'),
("isro","advance_booking_campground",CA,"Group camping (7 or more people)",None,None,"Advance group camping reservations are required for groups of seven or more individuals, including leaders.","group-camping-7-or-more-people",""),
("jotr","tour_ticket",SF,"Keys Ranch tours",None,None,"Reservations are required for Keys Ranch tours and can be made on recreation.gov.","permitsandreservations",ent("jotr","permitsandreservations","No advance reservations are needed to enter Joshua Tree National Park.")),
("jotr","advance_booking_campground",CA,"Indian Cove, Black Rock, Jumbo Rocks, Ryan, Cottonwood and three group campgrounds",None,None,"Reservations are required at the following campgrounds: Indian Cove, Black Rock, Jumbo Rocks, Ryan, Cottonwood, Sheep Pass Group Campground, Cottonwood Group Campground, and Indian Cove Group Campground.","campgrounds",""),
("jotr","permit",BC,"Overnight backcountry stays",None,None,"Backpacking Permits are required for all overnight stays in the backcountry.","permitsandreservations",""),
("katm","permit",SF,"Brooks River Corridor",None,None,"A permit is needed for any activities within in the Brooks River Corridor, with the exception of redfish fishery subsistence activities.","brooks-camp",'Not flagged as a conflict: backcountry-hiking-and-camping.htm speaks about a different area ("No permits are necessary to camp in Katmai\'s backcountry, but careful planning is necessary in order to have a safe and enjoyable visit."). fees.htm: "An entrance pass is not required to access Katmai National Park & Preserve." permitsandreservations.htm could not be fetched (timeout).'),
("katm","advance_booking_campground",CA,"Brooks Camp Campground",None,None,"Inside the red circle, campers must have a reservation in the Brooks Camp Campground.","plyovicamp",""),
("kefj","advance_booking_campground",CA,"Public Use Cabins",None,None,"Reservations are required for the park's Public Use Cabins.","fees",'Cabins, not a campground (nearest category). '+ent("kefj","permits","No permits or reservations are required to access the park, camp in campgrounds, or stay in the backcountry.")),
("lacl","advance_booking_campground",CA,"Two Public Use Cabins",None,None,"However, reservations are required for staying at the two Public Use Cabins and can be obtained at Recreation.gov","permitsandreservations","Cabins, not a campground (nearest category)."),
("lavo","advance_booking_campground",CA,"Park campgrounds",None,None,"Reservations are required for all campgrounds except Juniper Lake and Southwest Walk-in.","camping-in-campgrounds","CONFLICT between NPS pages on which campgrounds are excepted. "+ent("lavo","permits","Lassen Volcanic National Park does not require a reservation for park entry."),"Reservations are required for all park campground except Juniper Lake, Warner Valley, and Southwest campgrounds, including group campsites and stock corrals.","permits"),
("lavo","permit",BC,"Backcountry camping",None,None,"A wilderness permit is required to camp in park's backcountry (outside of park campgrounds).","wilderness-permit-information",""),
("maca","tour_ticket",SF,"Mammoth Cave (cave tours)",None,None,"To go into the cave, you must purchase a tour ticket.","cave-tours",'fees.htm: "Tickets are required for cave tours."'),
("maca","permit",CA,"All camping in the park",None,None,"All camping in the park requires a permit and most sites are available by reservation.","camping",""),
("maca","permit",BC,"Backcountry and riverside camping",None,None,"All camping in the backcountry and along the rivers in Mammoth Cave National Park requires a permit.","backctrycamping",""),
("meve","tour_ticket",SF,"Cliff dwellings (ranger-led tours)",None,None,"To enter all cliff dwellings, you must have a reservation on a ranger-led tour, with the exception of Step House on Wetherill Mesa.","cliff_dwelling_tours",'index.htm: "Cliff dwelling tours are not year round and require an advance reservation."'),
("mora","permit",BC,"Overnight backcountry stays","year-round",None,"A permit is required year-round for all overnight stays in the backcountry.","wilderness-permit",ent("mora","fees","Mount Rainier National Park will not implement a timed entry reservation for any portion of the park in 2026 (News Release, 2/25/26).")),
("mora","permit",BC,"Travel above 10,000 feet or on glaciers (climbing)",None,None,"A climbing permit is required for travel above 10,000 feet or on glaciers.","basicinfo","Activity permit."),
("mora","advance_booking_campground",CA,"Group sites at Cougar Rock Campground",None,None,"If you plan to use the group sites at Cougar Rock Campground, you must make reservations.","campgrounds",'Same page: "Reserve a campsite at Recreation.gov. First-come, first-served campsites also available."'),
("havo","permit",BC,"Eight backcountry campsites",None,None,"All eight backcountry campsites (Ka‘aha, Halapē, Keauhou, ‘Āpua Point, Nāpau, Pepeiao Cabin, Red Hill Cabin and Mauna Loa Cabin) require a permit, with a stay limit of three consecutive nights at one site.","hike_bc",""),
# ---- batch 3
("redw","permit",SF,"Tall Trees Trailhead (access and parking)","year-round",None,"Tall Trees Trailhead reservations are required year-round to access and park at the Tall Trees Trailhead.","talltreespermits",'permits.htm: "Tall Trees Trailhead and the Gold Bluffs Beach Day-use Area (including the Fern Canyon Trailhead) require free permits." Booking page linked from nps.gov: https://redwoodparksconservancy.org/permits/tall-trees (not read).'),
("redw","permit",SF,"Gold Bluffs Beach Day-use Area / Fern Canyon","from May 15 through September 15",None,"Reservations are required from May 15 through September 15.","ferncanyonpermits",'Sentence answers the page question "When will reservations be required?". things2do.htm: "Reservations are required for Fern Canyon and Gold Bluffs Beach Day-Use Area from May 15th to September 15th."'),
("olym","advance_booking_campground",CA,"Fairholme Campground","May 18 - September 30, 2027",2027,"Reservations required May 18 - September 30, 2027","camping","Campground name is the heading above this line on the page."),
("olym","advance_booking_campground",CA,"Hoh Rain Forest Campground","June 26 - September 7, 2027",2027,"Reservations required June 26 - September 7, 2027","camping","Campground name is the heading above this line on the page."),
("olym","advance_booking_campground",CA,"Kalaloch Campground","May 18 - September 21, 2027",2027,"Reservations required May 18 - September 21, 2027","camping","Campground name is the heading above this line on the page."),
("olym","advance_booking_campground",CA,"Mora Campground","May 21 - September 21, 2027",2027,"Reservations required May 21 - September 21, 2027","camping","Campground name is the heading above this line on the page."),
("olym","advance_booking_campground",CA,"Staircase Campground","May 21 - September 6, 2027",2027,"Reservations required May 21 - September 6, 2027","camping","Campground name is the heading above this line on the page."),
("olym","advance_booking_campground",CA,"Sol Duc Hot Springs RV Park & Campground","March 20, 2026 – Sunday November 1, 2026",2026,"Reservations required March 20, 2026 – Sunday November 1, 2026","camping","Campground name is the heading above this line on the page."),

("noca","permit",BC,"Overnight backcountry stays","year round",None,"Permits are required year round for all overnight stays in the backcountry within the North Cascades National Park Service Complex (North Cascades National Park, Ross Lake and Lake Chelan National Recreation Areas).","permitsandreservations",""),
("noca","advance_booking_campground",CA,"Drive-in campgrounds along State Route 20",None,None,"All drive-in campgrounds along State Route 20 are on a reservation system through recreation.gov.","camping",'Same page: "Reservations are not required starting September 7, 2026 and all sites are first-come, first-served as long as they remain open."'),
("noca","permit",BC,"Docks in Lake Chelan National Recreation Area (boaters)","Between May 1 and October 31 each year",None,"Between May 1 and October 31 each year, boaters must have a Dock Fee Permit in order to use the docks in Lake Chelan National Recreation Area.","fees","Activity permit."),
("olym","permit",BC,"Overnight wilderness trips",None,None,"Wilderness Camping Permits are required for all overnight trips into the Olympic National Park backcountry.","fees",ent("olym","index","No reservations are required for entrance to the park.")+" permitsandreservations.htm returned 404."),
("olym","advance_booking_campground",CA,"Group campsites",None,None,"Reservations are required for group campsites.","camping",'Same page lists per-campground lines such as "Reservations: Reservations required May 18 - September 30, 2027" (campground names stand in the headings above each line).'),
("pefo","permit",BC,"Overnight wilderness backpacking",None,None,"To enjoy the park after dark, you can backpack into the wilderness overnight (requires a free permit).","darkskyviewpermit",'backpacking.htm: "Each vehicle must have a permit."'),
("redw","permit",BC,"All backcountry camping",None,None,"All backcountry camping requires a permit and is done so by online reservation only.","backcountry",'developedcampgrounds.htm: "Reservations are strongly recommended, especially during the busy summer months." permitsandreservations.htm returned 404.'),
("romo","timed_entry",PE,"Park entry, 9 a.m. to 2 p.m.","beginning on Friday, May 22 through Monday, October 12, 2026",2026,"Timed Entry reservations are needed to enter Rocky Mountain National Park between the hours of 9 a.m. to 2 p.m. daily beginning on Friday, May 22 through Monday, October 12, 2026.","timed-entry-permit-system","Year on the page is 2026 (season already past); no 2027 dates on the page."),
("romo","timed_entry",SF,"Bear Lake Road Corridor, 5 a.m. to 6 p.m.","beginning on Friday, May 22 through Sunday, October 18, 2026",2026,"Timed Entry+ Bear Lake Road Reservations are needed to enter the Bear Lake Road Corridor between the hours of 5 a.m. to 6 p.m. daily beginning on Friday, May 22 through Sunday, October 18, 2026.","timed-entry-permit-system","Year on the page is 2026 (season already past)."),
("romo","advance_booking_campground",CA,"Aspenglen, Glacier Basin, Moraine Park and Timber Creek Campgrounds",None,None,"To camp at Aspenglen, Glacier Basin, Moraine Park and Timber Creek Campgrounds, reservations are required.","camping",""),
("romo","permit",BC,"Overnight wilderness backpacking",None,None,"Overnight wilderness backpacking requires a physical permit & an overnight dashtag for your vehicle.","wilderness-overnight-backpacking",""),
("sagu","permit",BC,"Backcountry camping",None,None,"Reservations for backcountry camping are required, and permits are available on Recreation.gov.","camping",""),
("seki","tour_ticket",SF,"Crystal Cave tours (and other services)",None,None,"Reservations are required for other services, such a lodging, camping, and cave tours.","permits",'crystal-cave.htm: "Tickets are not available at the cave." '+ent("seki","basicinfo","No reservation is required to enter Sequoia and Kings Canyon National Parks.")+" permitsandreservations.htm returned 404."),
("seki","advance_booking_campground",CA,"Nearly all campgrounds",None,None,"Nearly all campgrounds require advance reservations; sites fill quickly.","campgrounds",""),
("seki","permit",BC,"Overnight wilderness trips",None,None,"Information about wilderness permits that are required for overnight hiking trips","permits",""),
("shen","tour_ticket",SF,"Old Rag Mountain (day-use ticket)","From March 1 - November 30",None,"From March 1 - November 30, visitors to Old Rag Mountain need to obtain an Old Rag day-use ticket in advance, in addition to a Park entrance pass.","faqs-oldrag",'A day-use ticket, not a tour (nearest category). Same page: "Day-use tickets are still required from March 1 through November 30 in addition to a park entrance fee."'),
("shen","permit",BC,"Overnight backcountry stays",None,None,("S","backcountry-camping",r"must purchase a permit through Recreation.gov"),"backcountry-camping",""),
("thro","advance_booking_campground",CA,"Park campgrounds",None,None,"All sites are by reservation at recreation.gov.","camping",ent("thro","basicinfo","The park does not issue timed entry permits.")),
("thro","permit",BC,"Overnight backcountry camping",None,None,"Anyone planning to camp overnight in the backcountry obtain a free backcountry permit.","backcountry-camping","Quoted as written on the page."),
("voya","advance_booking_campground",CA,"All camping types",None,None,"All camping types require a reservation/permit","camping",""),
("voya","permit",CA,"Houseboats, sailboats and cabin cruisers (overnight)",None,None,("S","fees",r"All houseboats, sailboats, and cabin cruisers"),"fees",""),
("whsa","tour_ticket",SF,"Some interpretive programs",None,None,"Reservations are not needed to enter the park; however, some of our interpretive programs require advance reservations.","basicinfo",'The same sentence carries the NPS entry statement. backpackingpr.htm: "Currently, overnight stays are not permitted within White Sands National Park."'),
("wica","tour_ticket",SF,"Wind Cave (cave tours)",None,None,"To go into the cave, you must purchase a ticket.","guidedtours",'permitsandreservations.htm: "Two cave tours, the Candlelight and Wild Cave tours, require reservations."'),
("wica","permit",BC,"Backcountry camping",None,None,"All backcountry campers must have a backcountry use permit in their possession.","permitsandreservations",""),
("wrst","permit",BC,"Recreational off-road vehicle (ORV) use",None,None,"ORV permits are required for all recreational users.","permitsandreservations","Activity permit."),
("wrst","advance_booking_campground",CA,"Four public-use cabins",None,None,"However, there are currently four cabins that require a reservation.","permitsandreservations","Cabins, not a campground (nearest category)."),
("yell","advance_booking_campground",CA,"Lodging and campgrounds",None,None,"Visiting Yellowstone does not require a reservation to enter, but planning ahead is essential for overnight accommodations, as lodging and campground reservations are required and often fill months in advance due to high demand.","permitsandreservations","The same sentence carries the NPS entry statement."),
("yell","permit",BC,"Overnight backcountry stays","year-round",None,"A backcountry permit is required year-round for all overnight stays in Yellowstone’s backcountry.","backcountryhiking",""),
("yose","permit",SF,"Half Dome cables","when the cables are up",None,"Permits to hike to the top of Half Dome are required seven days per week when the cables are up","hdpermits","Opening words of a longer sentence. "+ent("yose","permitsandreservations","A reservation is not required to enter Yosemite in 2026.")),
("yose","advance_booking_campground",CA,"Park campgrounds",None,None,("S","camping",r"reservations? (is|are) required"),"camping",""),
("yose","permit",BC,"Overnight stays in the Yosemite Wilderness","year-round",None,"A wilderness permit is required year-round for backpacking, overnight climbing, or any other overnight stay in the Yosemite Wilderness.","wildpermits",""),
("zion","permit",SF,"Angels Landing (chains section)",None,None,"Permits are required to hike the chains section from Scout Lookout to Angels Landing.","angels-landing-hiking-permits",ent("zion","index","You do not need a permit or reservation to enter the park.")),
("zion","permit",SF,"Left Fork of North Creek (The Subway)",None,None,"The Left Fork of North Creek (The Subway) is a strenuous off-trail hike that requires permits to access a popular destination.","permitsandreservations",""),
("zion","permit",BC,"Overnight trips, Narrows through-hikes, technical canyons",None,None,"Wilderness Permits are required for all overnight backpacking trips, overnight climbing bivouacs, all through-hikes of The Virgin River Narrows and its tributaries, all canyons requiring the use of descending gear or ropes, and all trips into Left Fork of North Creek (The Subway).","wildernesspermitinfo",""),
("zion","advance_booking_campground",CA,"Park campgrounds",None,None,"Reservations are required to stay at park campgrounds.","campgrounds-in-zion",""),
]
NONE={ # code: extra note
"indu":'campgrounds.htm: "All camp sites are reservable in advance at www.recreation.gov starting six months in before the check-in date."',
"neri":'permitsandreservations.htm: "Reservations are only accepted for group sites."',
"pais":'fees.htm: "Vehicle and/or trailer parking reservations are not accepted, and parking spots are available on a first come, first served basis only."',
"pinn":ent("pinn","permitsandreservations","No advance reservations are required to enter Pinnacles National Park.")+' Same page: "Reservations for the Pinnacles Campground can be made at recreation.gov."',
}
bad=[]; out={2:[],3:[]}
def chk(q,code,page,what):
    t=T(code,page)
    if t is None or q not in t: bad.append((code,page,what,q[:90])); return False
    return True
for r in R:
    code,typ,scope,app,season,year,q,page,notes=r[:9]
    if isinstance(q,tuple): q=S(code,q[1],q[2]); print("S>",code,page,"|",q)
    ok=chk(q,code,page,"quote") and len(q)<=300
    if season: ok&=chk(season,code,page,"season")
    if code=="olym" and q.startswith("Reservations required "):
        L=C[U(code,page)]['text'].split('\n'); i=L.index(app); nxt=next(l for l in L[i+1:] if l.startswith("Reservations:"))
        if q not in nxt: bad.append((code,page,"heading",app)); ok=False
    if year and str(year) not in (season or '')+q: bad.append((code,page,"year",year)); ok=False
    pt=park_text(code)
    for frag in re.findall(r'"([^"]{25,})"',notes):
        if frag not in pt: bad.append((code,page,"note",frag[:90])); ok=False
    row=dict(place_slug=SLUG[code],park_code=code,rule_type=typ,scope=scope,applies_to=app,season_text=season,season_year=year,required_text=q,source_url=U(code,page),fetched_at=C[U(code,page)]['fetched_at'],reviewed=False,conflict=False,conflict_text=None,conflict_source_url=None,designation="national_park",shared_place_slugs=["kings-canyon-national-park"] if code=="seki" else None)
    if len(r)>9:
        ok&=chk(r[9],code,r[10],"conflict"); row.update(conflict=True,conflict_text=r[9],conflict_source_url=U(code,r[10]))
    if year is None: notes=(notes+" " if notes else "")+NY+"."
    row['notes']=notes.strip()
    if ok: out[2 if code in B2 else 3].append(row)
for code,extra in NONE.items():
    pages={u:r for u,r in C.items() if f"/{code}/planyourvisit/" in u}
    okp=sorted(u for u,r in pages.items() if r['status']==200); badp=sorted(f"{u} ({r['status']})" for u,r in pages.items() if r['status']!=200)
    pt=park_text(code)
    for frag in re.findall(r'"([^"]{25,})"',extra):
        if frag not in pt: bad.append((code,'-',"note",frag[:90]))
    notes="No rule sentence found on the pages checked: "+", ".join(okp)+"."+(" Not fetched: "+", ".join(badp)+"." if badp else "")+" "+extra+" "+NY+"."
    out[2 if code in B2 else 3].append(dict(place_slug=SLUG[code],park_code=code,rule_type="none_listed",scope=None,applies_to=None,season_text=None,season_year=None,required_text=None,source_url=U(code,"index"),fetched_at=C[U(code,"index")]['fetched_at'],reviewed=False,conflict=False,conflict_text=None,conflict_source_url=None,designation="national_seashore" if code=="pais" else "national_park",shared_place_slugs=None,notes=notes))
print("BAD",len(bad)); [print(" ",b) for b in bad]
for n in (2,3):
    json.dump(out[n],open(os.path.join(HERE,f"batch{n}.json"),"w"),indent=1,ensure_ascii=False)
    codes={r['park_code'] for r in out[n]}; want=set(B2 if n==2 else B3)
    print(f"batch{n}: {len(out[n])} rows, parks {len(codes)}/{len(want)}, missing {sorted(want-codes)}")

# ---------- batch 1 re-label (rows already in the table, matched by place_slug + rule_type + applies_to)
B1=json.load(open(os.path.join(HERE,"batch1.json"))); CODE={v:k for k,v in SLUG.items()}
SC=[SF,CA,SF,SF,CA,BC,CA,BC,BC,CA,CA,BC,SF,BC,BC,BC,BC,SF,BC,TR,CA,SF,SF,CA,BC,BC,SF,CA,TR,TR,BC,BC,CA,BC,TR,PE,CA,BC,BC,None,None,None,None]
assert len(SC)==len(B1)==43
rel=[]
for r,sc in zip(B1,SC):
    n=(r['notes'] or '').replace("Page gives no year for this rule.","").replace("No year for the rule.","")
    year=2026 if r['place_slug']=="acadia" and r['rule_type']=="vehicle_reservation" else None
    d=dict(place_slug=r['place_slug'],rule_type=r['rule_type'],applies_to=r['applies_to'],scope=sc,season_year=year,conflict=False,conflict_text=None,conflict_source_url=None,designation="national_park",park_code=CODE[r['place_slug']])
    if r['place_slug']=="crater-lake-national-park": n=n.split("CONFLICT")[0]+"The entry-reservation conflict between NPS pages is stored as a separate park_entry row."
    if r['place_slug']=="glacier" and r['rule_type']=="vehicle_reservation":
        ct="No vehicle reservations are required in any areas of the park in 2026."; assert ct in T("glac","fees")
        n='CONFLICT between NPS pages: no single required / not required value. This sentence gives no year. Third page, vehicle-reservations.htm: "Vehicle reservations will not be required in 2026."'; assert "Vehicle reservations will not be required in 2026." in T("glac","vehicle-reservations")
        d.update(conflict=True,conflict_text=ct,conflict_source_url=U("glac","fees"))
    if sc==TR and r['rule_type']=="tour_ticket" and "nearest" not in n: n+=" rule_type is the nearest available category; scope is transport."
    if r['place_slug']=="death-valley-national-park" and sc==CA: n+=" Not an entry rule."
    if year is None: n+=" "+NY+"."
    d['notes']=' '.join(n.split()); rel.append(d)
a,b="Crater Lake National Park does require reservations to enter the park.","Crater Lake National Park does NOT offer or require reservations to enter the park."
assert a in T("crla","permitsandreservations") and b in T("crla","permits")
crla=dict(place_slug="crater-lake-national-park",park_code="crla",rule_type="timed_entry",scope=PE,applies_to="Park entry",season_text=None,season_year=None,required_text=a,source_url=U("crla","permitsandreservations"),fetched_at=C[U("crla","permitsandreservations")]['fetched_at'],reviewed=False,conflict=True,conflict_text=b,conflict_source_url=U("crla","permits"),designation="national_park",shared_place_slugs=None,notes="CONFLICT between NPS pages: no single required / not required value. rule_type is the nearest available category for an entry reservation; neither page names a system, a season or a year. "+NY+".")
json.dump(dict(updates=rel,added=[crla]),open(os.path.join(HERE,"batch1_relabel.json"),"w"),indent=1,ensure_ascii=False)
# ---------- SQL
def q(v):
    if v is None: return "NULL"
    if isinstance(v,bool): return "true" if v else "false"
    if isinstance(v,int): return str(v)
    if isinstance(v,list): return "ARRAY["+",".join(q(x) for x in v)+"]::text[]"
    return "'"+v.replace("'","''")+"'"
COLS="place_slug park_code rule_type scope applies_to season_text season_year required_text source_url fetched_at reviewed conflict conflict_text conflict_source_url designation shared_place_slugs notes".split()
sql=["DELETE FROM public.official_access_rules WHERE park_code IN ("+",".join(q(c) for c in B2+B3)+") OR (place_slug='crater-lake-national-park' AND scope='park_entry');"]
for d in rel:
    sql.append("UPDATE public.official_access_rules SET "+", ".join(f"{k}={q(d[k])}" for k in "scope season_year conflict conflict_text conflict_source_url designation park_code notes".split())+f" WHERE place_slug={q(d['place_slug'])} AND rule_type={q(d['rule_type'])} AND applies_to IS NOT DISTINCT FROM {q(d['applies_to'])};")
allrows=[crla]+out[2]+out[3]
if not bad:
    sql.append("INSERT INTO public.official_access_rules ("+",".join(COLS)+") VALUES\n"+",\n".join("("+",".join(q(r[c]) for c in COLS)+")" for r in allrows)+";")
    open("/tmp/access.sql","w").write("\n".join(sql)); print("sql bytes",sum(map(len,sql)),"inserts",len(allrows),"max quote",max(len(r['required_text'] or '') for r in allrows))
# ---------- compact INSERT statements (run through the data-change tool): /tmp/ins_a.sql (crla + batch 2), /tmp/ins_b.sql (batch 3)
def compact(rows):
    def pg(u): return u.rsplit('/',1)[1][:-4] if u else None
    vals=",\n".join("("+",".join(q(x) for x in (r['park_code'],r['place_slug'],r['rule_type'],r['scope'],r['applies_to'],r['season_text'],str(r['season_year']) if r['season_year'] else None,r['required_text'],pg(r['source_url']),r['fetched_at'][:19]+"Z",r['conflict_text'],pg(r['conflict_source_url']),r['notes']))+")" for r in rows)
    return ("INSERT INTO public.official_access_rules (park_code,place_slug,rule_type,scope,applies_to,season_text,season_year,required_text,source_url,fetched_at,reviewed,conflict,conflict_text,conflict_source_url,designation,shared_place_slugs,notes)\n"
     "SELECT code,slug,rt,sc,app,se,yr::int,qt,'https://www.nps.gov/'||code||'/planyourvisit/'||pg||'.htm',fa::timestamptz,false,ct IS NOT NULL,ct,CASE WHEN cp IS NOT NULL THEN 'https://www.nps.gov/'||code||'/planyourvisit/'||cp||'.htm' END,CASE WHEN code='pais' THEN 'national_seashore' ELSE 'national_park' END,CASE WHEN code='seki' THEN ARRAY['kings-canyon-national-park'] END,nt\n"
     "FROM (VALUES\n"+vals+"\n) v(code,slug,rt,sc,app,se,yr,qt,pg,fa,ct,cp,nt);")
if not bad:
    for name,rows in (("a",[crla]+out[2]),("b",out[3])):
        for r in rows: assert r['source_url']==U(r['park_code'],r['source_url'].rsplit('/',1)[1][:-4])
        open(f"/tmp/ins_{name}.sql","w").write(compact(rows))
