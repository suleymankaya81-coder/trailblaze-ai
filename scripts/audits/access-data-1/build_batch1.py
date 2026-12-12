import json,re,os,urllib.request,datetime
from bs4 import BeautifulSoup
UA={"User-Agent":"WildParkRoutes/1.0 (info@wildparkroutes.com)"}
texts=json.load(open("texts1.json")); status=json.load(open("status1.json"))
# extra badlands attempts
for p in ["eatingsleeping","campgrounds","backcountry-camping","cedar-pass-campground","things2do"]:
    u=f"https://www.nps.gov/badl/planyourvisit/{p}.htm"
    if u in status: continue
    try:
        b=urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=30).read()
        s=BeautifulSoup(b,'html.parser'); m=s.find(id='main') or s
        for t in m(['script','style']): t.decompose()
        texts[u]=m.get_text('\n'); status[u]=[200,"mem"]
    except Exception as e: status[u]=[getattr(e,'code',str(e)),None]
json.dump(texts,open("texts1.json","w")); json.dump(status,open("status1.json","w"),indent=1)
def norm(s): return re.sub(r'\s+([.,;:)])',r'\1',' '.join(s.replace('\xa0',' ').split()))
N={u:norm(t) for u,t in texts.items()}
SLUG=dict(acad="acadia",arch="arches-national-park",badl="badlands-national-park",bibe="big-bend-national-park",bisc="biscayne-national-park",blca="black-canyon-of-the-gunnison",brca="bryce-canyon",cany="canyonlands-national-park",care="capitol-reef-national-park",cave="carlsbad-caverns-national-park",chis="channel-islands-national-park",cong="congaree-national-park",crla="crater-lake-national-park",cuva="cuyahoga-valley-national-park",deva="death-valley-national-park",dena="denali-national-park",drto="dry-tortugas-national-park",ever="everglades-national-park",gaar="gates-of-the-arctic-national-park",jeff="gateway-arch-national-park",glac="glacier")
NY="Page gives no year for this rule."
R=[ # code,type,applies,season,quote,page,notes
("acad","vehicle_reservation","Cadillac Summit Road","from Wed May 20 through Sun Oct 25, 2026","Vehicle reservations are required for Cadillac Summit Road from Wed May 20 through Sun Oct 25, 2026.","vehicle_reservations",'Booking page linked from nps.gov: https://www.recreation.gov/timed-entry/400000 (not read). fees.htm still carries an older sentence: "Vehicle reservations are required to drive Cadillac Summit Road May 24-Oct 22, 2023."'),
("acad","advance_booking_campground","Park campgrounds",None,"All campsite reservations must be made online in advance.","index",NY),
("arch","permit","Fiery Furnace (self-guided or ranger-guided)",None,"To enter the Fiery Furnace, you must accompany a ranger-guided hike or obtain a Self-Guided Exploration permit before your visit.","fiery-furnace-permit",NY),
("arch","tour_ticket","Ranger-guided Fiery Furnace hikes",None,"Tickets for these hikes are in high demand, and reservations are required.","fiery-furnace-hike",NY),
("arch","advance_booking_campground","Devils Garden Campground",None,"Reservations continue to be required for Devils Garden Campground and self-guided and ranger-led Fiery Furnace hikes.","index",'Same page states: "In 2026, advanced timed-entry reservations will not be required at Arches." camping.htm: "You can reserve campsites for nights between March 1 and October 31." (no year).'),
("arch","permit","Canyoneering",None,"Permits are required for canyoneering and are advised for rock climbing.","permitsandreservations",NY),
("bibe","advance_booking_campground","All park campgrounds",None,"All park campgrounds REQUIRE reservations.","permitsandreservations",NY+' Same page: "Reservations are not needed to enter Big Bend National Park, but normal entrance fees will be collected at all park entrance stations."'),
("bibe","permit","Overnight backpacking, primitive camping, horse/stock use, river use",None,"A Backcountry Permit must be obtained before participating in overnight backpacking, primitive camping, horse/stock use, and river use.","permitsandreservations",NY),
("blca","permit","Inner canyon wilderness (day and overnight)",None,"Permits are required for all inner canyon wilderness use - both day and overnight trips.","innercanyon",NY+' Same page: "Must be obtained on the day of your activity (no reservations)". fees.htm: "Although an entrance pass is required to enter Black Canyon of the Gunnison National Park, vehicle reservations are not needed."'),
("blca","advance_booking_campground","Some campgrounds (not named in this sentence)",None,"Some campgrounds require reservations; others are first come, first served.","index",NY),
("brca","advance_booking_campground","The park's two campgrounds","year round","The park's two campgrounds require reservations year round.","permitsandreservations",NY+' Same page: "No reservations are required to enter the park." shuttle.htm: "The shuttle is not mandatory, but highly recommended due to traffic congestion and limited parking at viewpoints."'),
("brca","permit","Overnight backcountry stays",None,"Permits are required for all overnight backcountry stays.","backcountryinfo",'Same page: "Permits for peak season trips occurring March through November will be available online up to three months in advance." No year for the rule.'),
("cany","permit","Day use on White Rim, Elephant Hill, Lavender Canyon, Peekaboo / Horse Canyon roads",None,"You must have a permit for all bicycle, motorcycle, and four-wheel-drive day-use trips on White Rim, Elephant Hill, Lavender Canyon, and Peekaboo / Horse Canyon roads.","backcountry-camping",NY+' Booking pages linked from nps.gov: https://www.recreation.gov/permits/4251904 , https://www.recreation.gov/permits/4675315 (not read).'),
("cany","permit","Overnight backcountry trips",None,"All overnight trips in the park backcountry require an overnight backcountry permit.","permitsandreservations",NY+' Same page: "Timed entry reservations are not required to enter Canyonlands National Park."'),
("cany","permit","River trips (day and overnight)",None,"All day and overnight trips on the rivers require a river permit.","permitsandreservations",NY),
("care","permit","Overnight backpacking",None,"A free backpacking permit is required before starting your overnight adventure.","permitsandreservations",NY+' Same page: "There is no reservation or timed-entry ticket needed to enter Capitol Reef National Park." fees.htm: "Campsites at the Fruita Campground are reservable through www.recreation.gov."'),
("care","permit","Canyoneering, rock climbing, bouldering groups",None,"All canyoneering, rock climbing, and bouldering groups are required to obtain a free day-use permit in person at the visitor center, or online via email.","fees",NY),
("cave","timed_entry","Carlsbad Cavern","Jan 1–Dec 31","A timed entry reservation must be purchased to access Carlsbad Cavern.","fees",NY+' Booking page linked from nps.gov: https://www.recreation.gov/ticket/234637/ticket/10086811 (not read). basicinfo.htm on ranger-guided tours: "All tours remain temporarily suspended until further notice."'),
("cave","permit","Backcountry use",None,"All backcountry users are required to obtain a free backcountry use permit at the visitor center on the day of arrival (no advanced reservations issued).","permitsandreservations",NY),
("chis","tour_ticket","Boat transportation to the islands",None,"Advanced reservations for boat transportation to the islands are required.","permitsandreservations",NY+" rule_type is the nearest available category (boat ticket, not a tour)."),
("chis","advance_booking_campground","All frontcountry campgrounds",None,"Advanced camping reservations are required for all frontcountry campgrounds.","permitsandreservations",NY+' Same page: "Advanced reservations are also required for backcountry camping."'),
("chis","permit","San Miguel Island",None,"A permit is also required for San Miguel Island.","permitsandreservations",NY+' Same page: "No reservations or permits are required to land on the islands administered by the National Park Service."'),
("chis","permit","The Nature Conservancy property on Santa Cruz Island",None,"However, a landing permit is required to land on The Nature Conservancy (TNC) property on Santa Cruz Island (western 76% of island).","permitsandreservations",NY),
("cong","advance_booking_campground","Longleaf Campground and Bluff Campground",None,"All campers are required to have a reservation to camp in either of the two frontcountry campgrounds (Longleaf Campground and Bluff Campground) or have a valid permit to camp in the backcountry.","camping",NY),
("cong","permit","Backcountry camping",None,"Camping in the backcountry requires a free permit.","camping",NY),
("crla","permit","Overnight backcountry trips","year-round","A backcountry camping permit is required year-round for all overnight trips in the park.","backcountry_camping",NY+' CONFLICT on entry reservations between NPS pages: permits.htm "Crater Lake National Park does NOT offer or require reservations to enter the park." vs permitsandreservations.htm "Crater Lake National Park does require reservations to enter the park."'),
("deva","tour_ticket","Special ticketed ranger tours",None,"We also have special ticketed tours requiring advance reservation which guide visitors to remote or closed areas of the park.","ranger-programs",NY+' fees.htm: "No reservation is required to enter the park."'),
("deva","advance_booking_campground","Furnace Creek Campground","October 15th - April 15th season","Furnace Creek Campground takes reservations for October 15th - April 15th season.","camping-in-death-valley",NY+' Wording says reservations are taken, not that they are required. Same page: "All other NPS campgrounds within Death Valley are first-come, first-served."'),
("dena","tour_ticket","Tour and transit buses",None,"Tour and transit buses require a reservation.","permits",NY+' visiting-denali.htm: "Advance reservations for bus trips aren\'t always necessary, but are strongly encouraged if you are only visiting for a short time (less than 2 full days)."'),
("dena","shuttle_required","Denali Park Road beyond the first 15 miles","In the summer","In the summer, the first 15 miles are open for public (non-commercial) vehicles to drive and buses provide transportation along the rest of the road.","basicinfo",NY),
("dena","permit","Overnight backcountry trips",None,"Backcountry permits are free and required for overnight trips in the Denali backcountry.","backcountry",NY),
("dena","permit","Climbing Mount McKinley and Mount Foraker",None,"Climbing permits are required for Mount McKinley and Mount Foraker.","backcountry",NY),
("drto","advance_booking_campground","Group campsite (parties of 10 or more)",None,"Parties of 10 or more wishing to reserve the group campsite are required to coordinate in advance by filling out this group campsite reservation form.","permitsandreservations",NY+' camping.htm: "Once you arrive at Garden Key, camping is first come, first served for all regular sites (up to 6 people)." directions.htm: "Visitors must travel by ferry, seaplane, private boat, or permitted charter."'),
("ever","permit","Overnight wilderness camping",None,"Wilderness permits are required for all overnight camping in the backcountry, except when sleeping aboard boats.","permitsandreservations",NY+' Booking page linked from nps.gov: https://www.recreation.gov/permits/4675314 (not read).'),
("jeff","tour_ticket","Tram Ride to the Top","Jan 2–Dec 31","This park has a timed entry system. You may need to make a reservation in advance.","fees",NY+' NPS lists this under "Reservations and timed entry" as "Tram Ride to the Top Reservation". Same page: "Getting tickets in advance is recommended." basicinfo.htm: "Tickets are available through our park partner, Bistate Development."'),
("glac","vehicle_reservation","Going-to-the-Sun Road corridor, North Fork, Many Glacier",None,"Glacier National Park requires a vehicle reservation for the Going-to-the-Sun Road corridor, the North Fork, and Many Glacier to reduce congestion, improve the visitor experience, and protect park resources during peak season.","basicinfo",'CONFLICT between NPS pages; this sentence gives no year. fees.htm: "No vehicle reservations are required in any areas of the park in 2026." vehicle-reservations.htm: "Vehicle reservations will not be required in 2026."'),
("glac","advance_booking_campground","Eight of 13 campgrounds",None,"Eight of Glacier National Park's 13 campgrounds are available by reservation only.","camping",NY),
("glac","permit","Backcountry (wilderness) camping",None,"A wilderness use permit is required for visitors wishing to camp in the backcountry.","permitsandreservations",NY),
("glac","permit","Launching watercraft",None,"A free launch permit is required to launch all watercraft in Glacier National Park.","boating",NY),
]
NONE={"badl":"","bisc":'camping.htm: "No reservations may be made in advance for these campgrounds; they are available on a first-come, first-served basis." guidedtours.htm: "Advance reservations are advised."',"cuva":'permitsandreservations.htm covers events only ("A permit is required for hosting an event in the National Park."). camping.htm: "No camping is permitted in the national park."',"gaar":'permits.htm: "Reservations are not required for any areas or activities within the park & preserve, except for organized groups." and "No permit is required to enter the park; however visitors should attend a backcountry orientation at any of the park\'s four visitor centers."'}
rows=[];bad=0
def mt(u):
    fn=status[u][1]
    t=os.path.getmtime(fn) if fn and fn!="mem" and os.path.exists(fn) else None
    return datetime.datetime.fromtimestamp(t,datetime.timezone.utc).isoformat() if t else datetime.datetime.now(datetime.timezone.utc).isoformat()
for c,ty,ap,se,q,p,no in R:
    u=f"https://www.nps.gov/{c}/planyourvisit/{p}.htm"
    ok = u in N and norm(q) in N[u] and (se is None or norm(se) in N[u]) and len(q)<=300
    # verify every quoted fragment in notes
    for pg,frag in re.findall(r'(?:([\w-]+\.htm)[^"]{0,40})?"([^"]{25,})"',no):
        if not any(norm(frag) in N[x] for x in N if f'/{c}/' in x): print("NOTE QUOTE NOT FOUND",c,frag[:70]); bad+=1
    if not ok: print("FAIL",c,p,q[:60],u in N); bad+=1
    rows.append(dict(place_slug=SLUG[c],rule_type=ty,applies_to=ap,season_text=se,required_text=q,source_url=u,fetched_at=mt(u),reviewed=False,notes=no))
for c,no in NONE.items():
    for frag in re.findall(r'"([^"]{25,})"',no):
        if not any(norm(frag) in N[x] for x in N if f'/{c}/' in x): print("NOTE QUOTE NOT FOUND",c,frag[:70]); bad+=1
    ok_u=[u for u,(s,f) in status.items() if f'/{c}/' in u and s==200]
    ko_u=[u for u,(s,f) in status.items() if f'/{c}/' in u and s!=200]
    n="No rule sentence found on the pages checked: "+", ".join(sorted(ok_u))+"."
    if ko_u: n+=" Not found (404): "+", ".join(sorted(ko_u))+"."
    if no: n+=" "+no
    rows.append(dict(place_slug=SLUG[c],rule_type="none_listed",applies_to=None,season_text=None,required_text=None,source_url=f"https://www.nps.gov/{c}/planyourvisit/index.htm",fetched_at=mt(f"https://www.nps.gov/{c}/planyourvisit/index.htm"),reviewed=False,notes=n))
print("rows",len(rows),"bad",bad, "parks",len({r['place_slug'] for r in rows}))
json.dump(rows,open("/dev-server/scripts/audits/access-data-1/batch1.json","w"),indent=1,ensure_ascii=False)
def q(v): return "NULL" if v is None else "'"+str(v).replace("'","''")+"'"
sql="INSERT INTO public.official_access_rules (place_slug,rule_type,applies_to,season_text,required_text,source_url,fetched_at,reviewed,notes) VALUES\n"+",\n".join("("+",".join([q(r[k]) for k in ["place_slug","rule_type","applies_to","season_text","required_text","source_url","fetched_at"]]+["false",q(r["notes"])])+")" for r in rows)+";"
open("batch1.sql","w").write(sql); print(len(sql))
print([ (u.split('/')[-1],s[0]) for u,s in status.items() if '/badl/' in u])
