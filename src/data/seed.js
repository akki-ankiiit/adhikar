/**
 * Demo seed for the development mock server.
 * Every record here is illustrative sample content. Replace with real
 * campaign, product and account data when the backend is connected.
 */

const IST = "+05:30";
const at = (date, time = "23:59:59") => `${date}T${time}${IST}`;

export const RM = {
  id: "rm-1",
  name: "Vikram Mehta",
  photo: "owner",
  title: "Relationship manager, West region",
  phone: "+91 98200 41123",
  hours: "Mon–Sat, 10 am – 7 pm",
};

export const DEMO_ACCOUNTS = [
  { mobile: "9876500001", role: "contractor", label: "Contractor" },
  { mobile: "9876500002", role: "architect", label: "Architect / engineer" },
  { mobile: "9876500003", role: "mason", label: "Mason" },
];

export const DEV_OTP = "123456";

export const CASH_RULES = { rate: 1, min: 100, max: 25000 };

export const TOURS = [
  {
    id: "tour-thailand",
    type: "tour",
    name: "Escape to Thailand",
    destination: "Thailand",
    cities: ["Phuket", "Bangkok"],
    country: "Thailand",
    duration: "5 days, 4 nights",
    nights: 4,
    image: "thailand",
    gallery: ["thailand", "island", "temple", "bangkok"],
    requiredPoints: 60000,
    pointBasis: "qualifying",
    deduction: "none",
    qualificationStart: at("2026-10-01", "00:00:00"),
    qualificationDeadline: at("2027-01-04"),
    claimDeadline: at("2027-01-20"),
    travelStart: at("2027-03-10", "06:00:00"),
    travelEnd: at("2027-03-14", "22:00:00"),
    availableQuantity: 40,
    summary:
      "Four nights between the Andaman coast and Bangkok. Long-tail boats to the islands, a temple morning in the old city and a group dinner on the river.",
    inclusions: ["flights", "hotel", "transfers", "sightseeing", "meals", "guide", "assistance"],
    exclusions: ["Visa on arrival fees", "Personal expenses and shopping", "Optional activities not listed in the itinerary"],
    accommodation: [
      {
        city: "Phuket",
        name: "Kata Shore Resort",
        confirmed: true,
        location: "Kata Beach, Phuket",
        roomType: "Deluxe room, twin sharing",
        nights: 2,
        images: ["resort", "hotel", "room"],
        facilities: ["Outdoor pool", "Breakfast included", "Wi-Fi", "Beach access"],
        checkIn: "2 pm",
        checkOut: "12 pm",
        mapQuery: "Kata Beach Phuket",
      },
      { city: "Bangkok", name: null, confirmed: false, nights: 2 },
    ],
    itinerary: [
      { day: 1, title: "Arrival in Phuket", place: "Phuket", image: "resort", activities: "Airport transfer, hotel check-in and a welcome dinner by the beach.", meals: ["Dinner"], stay: "Kata Shore Resort", travel: "Flight to Phuket, airport transfer" },
      { day: 2, title: "Island exploration", place: "Phi Phi Islands", image: "island", activities: "Guided long-tail boat tour of the islands with time to swim.", meals: ["Breakfast", "Lunch"], stay: "Kata Shore Resort" },
      { day: 3, title: "Local experiences", place: "Phuket Old Town", image: "thailand", activities: "Old town walk, cultural sights and a free evening.", meals: ["Breakfast"], stay: "Kata Shore Resort" },
      { day: 4, title: "Bangkok exploration", place: "Bangkok", image: "temple", activities: "Morning flight to Bangkok, temple visit, shopping time and group dinner.", meals: ["Breakfast", "Dinner"], stay: "Bangkok hotel to be announced", travel: "Domestic flight to Bangkok" },
      { day: 5, title: "Departure", place: "Bangkok", image: "bangkok", activities: "Breakfast, hotel checkout and airport transfer.", meals: ["Breakfast"], travel: "Airport transfer, return flight" },
    ],
    activities: [
      { name: "Island boat tour", image: "island", included: true },
      { name: "Temple visit", image: "temple", included: true },
      { name: "Old town walk", image: "thailand", included: true },
      { name: "Bangkok by night", image: "bangkok", included: false },
    ],
    dining: {
      summary: "Breakfast every day, two lunches and two group dinners are included.",
      images: ["thaifood", "dinner", "food"],
      dietary: "Vegetarian meals can be requested when you claim. Other dietary needs are confirmed by your relationship manager.",
    },
    mapQuery: "Phuket Bangkok Thailand",
    important: [
      { title: "Eligibility", body: "Earn 60,000 qualifying points between 1 Oct 2026 and 4 Jan 2027. Qualifying points are counted from verified purchases in this period and are not deducted when you claim." },
      { title: "Claim conditions", body: "Claim by 20 Jan 2027. One seat per eligible account. Seats are confirmed in the order claims are approved." },
      { title: "Documents and passport", body: "A passport valid for at least six months from the travel date is required. Your relationship manager will request a copy only after your claim is approved." },
      { title: "Cancellation", body: "Seats cannot be exchanged for points or cash. If you cannot travel, tell your relationship manager before 10 Feb 2027." },
      { title: "Additional costs", body: "Visa fees, personal expenses and optional activities are paid by the traveller." },
    ],
  },
  {
    id: "tour-goa",
    type: "tour",
    name: "Goa by the sea",
    destination: "Goa",
    cities: ["Candolim", "Panaji"],
    country: "India",
    duration: "3 days, 2 nights",
    nights: 2,
    image: "goa",
    gallery: ["goa", "beach", "fort", "sea"],
    requiredPoints: 50000,
    pointBasis: "qualifying",
    deduction: "none",
    qualificationStart: at("2026-10-01", "00:00:00"),
    qualificationDeadline: at("2027-01-31"),
    claimDeadline: at("2027-02-10"),
    travelStart: null,
    travelEnd: null,
    availableQuantity: 60,
    summary: "A slow weekend on the North Goa coast with a fort walk at sunset and a seafood evening in Panaji.",
    inclusions: ["flights", "hotel", "transfers", "meals"],
    exclusions: ["Personal expenses", "Water sports"],
    accommodation: [{ city: "Candolim", name: null, confirmed: false, nights: 2 }],
    itinerary: [
      { day: 1, title: "Arrival in Goa", place: "Candolim", image: "goa", activities: "Airport transfer, check-in and an evening by the pool.", meals: ["Dinner"] },
      { day: 2, title: "Coast and fort", place: "Aguada", image: "fort", activities: "Morning on the beach, afternoon visit to Aguada Fort.", meals: ["Breakfast", "Dinner"] },
      { day: 3, title: "Departure", place: "Panaji", image: "sea", activities: "Breakfast and airport transfer.", meals: ["Breakfast"] },
    ],
    activities: [
      { name: "Aguada Fort", image: "fort", included: true },
      { name: "Beach morning", image: "beach", included: true },
    ],
    dining: { summary: "Breakfast daily and two dinners are included.", images: ["food"], dietary: "Dietary options are confirmed after your claim is approved." },
    mapQuery: "Candolim Goa",
    important: [
      { title: "Eligibility", body: "Earn 50,000 qualifying points by 31 Jan 2027." },
      { title: "Travel dates", body: "Group departures will be announced in February 2027." },
    ],
  },
  {
    id: "tour-kerala",
    type: "tour",
    name: "Kerala backwaters",
    destination: "Kerala",
    cities: ["Kochi", "Alleppey"],
    country: "India",
    duration: "4 days, 3 nights",
    nights: 3,
    image: "kerala",
    gallery: ["kerala"],
    requiredPoints: 40000,
    pointBasis: "qualifying",
    deduction: "none",
    qualificationStart: at("2026-09-01", "00:00:00"),
    qualificationDeadline: at("2027-02-15"),
    claimDeadline: at("2027-02-28"),
    travelStart: at("2027-04-08", "08:00:00"),
    travelEnd: at("2027-04-11", "20:00:00"),
    availableQuantity: 30,
    summary: "A night on a houseboat in Alleppey and two days in Fort Kochi.",
    inclusions: ["flights", "hotel", "transfers", "meals", "sightseeing"],
    exclusions: ["Personal expenses"],
    accommodation: [{ city: "Alleppey", name: null, confirmed: false, nights: 1 }, { city: "Kochi", name: null, confirmed: false, nights: 2 }],
    itinerary: [
      { day: 1, title: "Arrival in Kochi", place: "Kochi", image: "kerala", activities: "Transfer and an evening walk in Fort Kochi.", meals: ["Dinner"] },
      { day: 2, title: "Houseboat", place: "Alleppey", image: "kerala", activities: "Board the houseboat for a day on the backwaters.", meals: ["Breakfast", "Lunch", "Dinner"] },
      { day: 3, title: "Kochi", place: "Kochi", image: "kerala", activities: "Free day.", meals: ["Breakfast"] },
      { day: 4, title: "Departure", place: "Kochi", image: "kerala", activities: "Airport transfer.", meals: ["Breakfast"] },
    ],
    activities: [{ name: "Houseboat day", image: "kerala", included: true }],
    dining: { summary: "Kerala meals on the houseboat and breakfast daily.", images: ["food"], dietary: "Vegetarian meals available on request." },
    mapQuery: "Alleppey Kerala",
    important: [{ title: "Eligibility", body: "Earn 40,000 qualifying points by 15 Feb 2027." }],
  },
  {
    id: "tour-paris",
    type: "tour",
    name: "Paris in spring",
    destination: "Paris",
    cities: ["Paris"],
    country: "France",
    duration: "6 days, 5 nights",
    nights: 5,
    image: "paris",
    gallery: ["paris"],
    requiredPoints: 150000,
    pointBasis: "qualifying",
    deduction: "none",
    qualificationStart: at("2026-10-01", "00:00:00"),
    qualificationDeadline: at("2027-03-31"),
    claimDeadline: at("2027-04-10"),
    travelStart: null,
    travelEnd: null,
    availableQuantity: 15,
    summary: "Five nights in Paris for the year's top partners.",
    inclusions: ["flights", "hotel", "transfers", "sightseeing"],
    exclusions: ["Schengen visa fees", "Personal expenses"],
    accommodation: [{ city: "Paris", name: null, confirmed: false, nights: 5 }],
    itinerary: [],
    activities: [],
    dining: null,
    mapQuery: "Paris France",
    important: [{ title: "Eligibility", body: "Earn 1,50,000 qualifying points by 31 Mar 2027." }],
  },
  {
    id: "tour-dubai",
    type: "tour",
    name: "Dubai skyline",
    destination: "Dubai",
    cities: ["Dubai"],
    country: "United Arab Emirates",
    duration: "4 days, 3 nights",
    nights: 3,
    image: "burj",
    gallery: ["burj", "dubai", "camels"],
    requiredPoints: 90000,
    pointBasis: "qualifying",
    deduction: "none",
    qualificationStart: at("2026-06-01", "00:00:00"),
    qualificationDeadline: at("2026-11-30"),
    claimDeadline: at("2026-12-10"),
    travelStart: at("2027-01-20", "06:00:00"),
    travelEnd: at("2027-01-23", "22:00:00"),
    availableQuantity: 25,
    summary: "Desert evening, the marina and the old souks.",
    inclusions: ["flights", "hotel", "transfers"],
    exclusions: ["Visa fees"],
    accommodation: [{ city: "Dubai", name: null, confirmed: false, nights: 3 }],
    itinerary: [],
    activities: [{ name: "Desert safari", image: "camels", included: true }],
    dining: null,
    mapQuery: "Dubai",
    important: [{ title: "Eligibility", body: "This campaign closed on 30 Nov 2026." }],
  },
  {
    id: "tour-bali",
    type: "tour",
    name: "Bali retreat",
    destination: "Bali",
    cities: ["Ubud"],
    country: "Indonesia",
    duration: "5 days, 4 nights",
    nights: 4,
    image: "bali",
    gallery: ["bali"],
    requiredPoints: 80000,
    pointBasis: "qualifying",
    deduction: "none",
    qualificationStart: at("2027-01-15", "00:00:00"),
    qualificationDeadline: at("2027-06-30"),
    claimDeadline: at("2027-07-15"),
    travelStart: null,
    travelEnd: null,
    availableQuantity: 30,
    summary: "Temples, rice terraces and a quiet stay in Ubud. Qualification opens on 15 Jan 2027.",
    inclusions: ["flights", "hotel", "transfers"],
    exclusions: ["Visa on arrival fees"],
    accommodation: [{ city: "Ubud", name: null, confirmed: false, nights: 4 }],
    itinerary: [],
    activities: [],
    dining: null,
    mapQuery: "Ubud Bali",
    important: [{ title: "Qualification window", body: "Points earned from 15 Jan 2027 count towards this tour." }],
  },
];

export const GIFTS = [
  {
    id: "gift-phone", type: "gift", name: "Premium smartphone", category: "Smartphones", image: "phone", gallery: ["phone"],
    requiredPoints: 75000, pointBasis: "available", deduction: "on_claim",
    qualificationStart: at("2026-11-01", "00:00:00"), qualificationDeadline: at("2027-01-25"), claimDeadline: at("2027-01-25"),
    availableQuantity: 20,
    description: "A current flagship smartphone. The exact model and colour are confirmed when your claim is approved.",
    specs: [], included: ["Phone", "Charging cable"], warranty: "Manufacturer warranty, 1 year",
    fulfilment: "Delivered to your registered address within 21 working days of approval.", variants: ["Black", "Silver"],
  },
  {
    id: "gift-drill", type: "gift", name: "Cordless drill kit", category: "Professional equipment", image: "drill", gallery: ["drill"],
    requiredPoints: 18000, pointBasis: "available", deduction: "on_claim",
    qualificationStart: null, qualificationDeadline: null, availableQuantity: 50,
    description: "A cordless drill driver with battery and charger for daily site work.",
    specs: [], included: ["Drill driver", "Battery", "Charger"], warranty: "Manufacturer warranty", fulfilment: "Collect from your nearest Adhikar dealer or get it delivered.", variants: [],
  },
  {
    id: "gift-headphones", type: "gift", name: "Wireless headphones", category: "Accessories", image: "headphones", gallery: ["headphones"],
    requiredPoints: 30000, pointBasis: "available", deduction: "on_claim",
    qualificationStart: null, qualificationDeadline: null, availableQuantity: 40,
    description: "Over-ear wireless headphones with noise cancellation.", specs: [], included: ["Headphones", "Carry case", "Cable"],
    warranty: "Manufacturer warranty, 1 year", fulfilment: "Delivered within 14 working days of approval.", variants: ["Black"],
  },
  {
    id: "gift-watch", type: "gift", name: "Smartwatch", category: "Lifestyle", image: "watch", gallery: ["watch"],
    requiredPoints: 45000, pointBasis: "available", deduction: "on_claim",
    qualificationStart: null, qualificationDeadline: null, availableQuantity: 25,
    description: "A smartwatch for calls, fitness and notifications.", specs: [], included: ["Watch", "Charger"],
    warranty: "Manufacturer warranty, 1 year", fulfilment: "Delivered within 14 working days of approval.", variants: ["White", "Black"],
  },
  {
    id: "gift-speaker", type: "gift", name: "Portable speaker", category: "Electronics", image: "speaker", gallery: ["speaker"],
    requiredPoints: 12000, pointBasis: "available", deduction: "on_claim",
    qualificationStart: null, qualificationDeadline: null, availableQuantity: 80,
    description: "A rugged portable Bluetooth speaker.", specs: [], included: ["Speaker", "Charging cable"],
    warranty: "Manufacturer warranty", fulfilment: "Delivered within 14 working days of approval.", variants: [],
  },
  {
    id: "gift-coffee", type: "gift", name: "Coffee machine", category: "Home appliances", image: "mixer", gallery: ["mixer"],
    requiredPoints: 40000, pointBasis: "available", deduction: "on_claim",
    qualificationStart: null, qualificationDeadline: null, availableQuantity: 15,
    description: "A drip coffee machine with grinder.", specs: [], included: ["Coffee machine", "Grinder"],
    warranty: "Manufacturer warranty", fulfilment: "Delivered within 21 working days of approval.", variants: [],
  },
  {
    id: "gift-laptop", type: "gift", name: "Laptop", category: "Electronics", image: "laptop", gallery: ["laptop"],
    requiredPoints: 95000, pointBasis: "available", deduction: "on_claim",
    qualificationStart: at("2026-11-01", "00:00:00"), qualificationDeadline: at("2027-03-31"), claimDeadline: at("2027-03-31"),
    availableQuantity: 10,
    description: "A thin and light laptop for estimates, drawings and email.", specs: [], included: ["Laptop", "Charger"],
    warranty: "Manufacturer warranty, 1 year", fulfilment: "Delivered within 21 working days of approval.", variants: [],
  },
  {
    id: "gift-tv", type: "gift", name: "55-inch smart TV", category: "Home appliances", image: "tv", gallery: ["tv"],
    requiredPoints: 120000, pointBasis: "available", deduction: "on_claim",
    qualificationStart: null, qualificationDeadline: null, availableQuantity: 0,
    description: "A 55-inch 4K smart TV.", specs: [], included: ["TV", "Remote", "Wall mount"],
    warranty: "Manufacturer warranty", fulfilment: "Delivered and installed within 21 working days of approval.", variants: [],
  },
];

export const PRODUCTS = [
  {
    id: "k50", name: "K50", fullName: "K50 Floor and Wall Tile Adhesive", category: "Tile adhesives", image: "k50",
    short: "Ceramic tiles on floors and internal walls", standard: "Type 1, IS 15477:2019",
    description: "Cement-based adhesive for fixing ceramic tiles on floors and internal walls.",
    applications: ["Ceramic floor tiles", "Internal wall tiles", "Dry areas"],
    benefits: ["No soaking of tiles needed", "Thin-bed application", "Ready to mix with water"],
    packSizes: ["20 kg"], coverage: { kgPerSqmPerMm: 1.5, verified: false },
    steps: ["Clean the surface of dust and loose material", "Mix with clean water to a lump-free paste", "Apply with a notched trowel and fix tiles within open time"],
  },
  {
    id: "k60", name: "K60", fullName: "K60 Superior Floor and Wall Tile Adhesive", category: "Tile adhesives", image: "k60",
    short: "Vitrified and ceramic tiles, internal and external", standard: "Type 2T, IS 15477:2019",
    description: "Polymer-modified adhesive for vitrified and ceramic tiles on floors and walls.",
    applications: ["Vitrified tiles", "External walls", "Wet areas"],
    benefits: ["Improved slip resistance", "Suitable for wet areas"],
    packSizes: ["20 kg"], coverage: { kgPerSqmPerMm: 1.5, verified: false },
    steps: ["Clean the surface", "Mix with clean water", "Apply with a notched trowel"],
  },
  {
    id: "k80", name: "K80", fullName: "K80 Superior Tile and Stone Adhesive", category: "Tile adhesives", image: "k80",
    short: "Large format tiles and natural stone", standard: "Type 3, IS 15477:2019",
    description: "High-performance adhesive for large format tiles and natural stone.",
    applications: ["Large format tiles", "Natural stone", "Tile on tile"],
    benefits: ["High bond strength", "Suitable for tile-on-tile"],
    packSizes: ["20 kg"], coverage: { kgPerSqmPerMm: 1.6, verified: false },
    steps: ["Clean the surface", "Mix with clean water", "Back-butter large tiles"],
  },
  {
    id: "k90", name: "K90", fullName: "K90 Paramount Tile and Stone Adhesive", category: "Tile adhesives", image: "k90",
    short: "Heavy stone and facades", standard: "Type 3TS1, IS 15477:2019",
    description: "Deformable adhesive for heavy stone, facades and demanding substrates.",
    applications: ["Facades", "Heavy natural stone", "Swimming pools"],
    benefits: ["Deformable", "For external facades"],
    packSizes: ["20 kg"], coverage: { kgPerSqmPerMm: 1.6, verified: false },
    steps: ["Clean the surface", "Mix with clean water", "Apply with a notched trowel"],
  },
  {
    id: "infinity", name: "Infinity", fullName: "Infinity Stone and Tile Adhesive", category: "Epoxy products", image: "grout",
    short: "Stone and tile fixing", standard: "",
    description: "Adhesive for stone and tile fixing.", applications: ["Stone", "Tiles"], benefits: [],
    packSizes: ["20 kg"], coverage: { kgPerSqmPerMm: 1.7, verified: false }, steps: [],
  },
  {
    id: "grout", name: "Tile Grout", fullName: "Ready to use Tile Grout", category: "Tile grouts", image: "bucket",
    short: "Water resistant joint filling", standard: "",
    description: "Ready-to-use grout for filling tile joints.", applications: ["Tile joints"], benefits: ["Water resistant"],
    packSizes: ["1 kg"], coverage: null, steps: [],
  },
];

export const ASSETS = [
  { id: "a1", title: "K50 technical data sheet", category: "Data sheets", type: "PDF", size: "1.2 MB", image: "k50", date: at("2026-08-12", "10:00:00"), roles: ["contractor", "architect", "mason"] },
  { id: "a2", title: "K80 technical data sheet", category: "Data sheets", type: "PDF", size: "1.4 MB", image: "k80", date: at("2026-08-12", "10:00:00"), roles: ["contractor", "architect", "mason"] },
  { id: "a3", title: "Tile adhesive range brochure", category: "Brochures", type: "PDF", size: "6.8 MB", image: "adhesive", date: at("2026-09-02", "10:00:00"), roles: ["contractor", "architect", "mason"] },
  { id: "a4", title: "Large format tile application guide", category: "Guides", type: "PDF", size: "3.1 MB", image: "construction", date: at("2026-07-18", "10:00:00"), roles: ["contractor", "architect", "mason"] },
  { id: "a5", title: "Monsoon offer poster", category: "Posters", type: "PNG", size: "2.4 MB", image: "building", date: at("2026-06-01", "10:00:00"), roles: ["contractor", "architect"] },
  { id: "a6", title: "How to apply K60", category: "Videos", type: "MP4", size: "48 MB", image: "k60", date: at("2026-05-20", "10:00:00"), roles: ["contractor", "architect", "mason"] },
  { id: "a7", title: "Instagram post set, K90", category: "Social", type: "ZIP", size: "12 MB", image: "k90", date: at("2026-10-04", "10:00:00"), roles: ["contractor", "architect"] },
  { id: "a8", title: "IS 15477 compliance certificate", category: "Certificates", type: "PDF", size: "0.6 MB", image: "award", date: at("2026-03-15", "10:00:00"), roles: ["contractor", "architect"] },
];

export const MEMORIES = [
  { id: "m1", title: "Dubai 2025", place: "Dubai, UAE", date: at("2025-03-14", "10:00:00"), cover: "burj", photos: ["burj", "dubai", "camels", "skyline"], kind: "Tour" },
  { id: "m2", title: "Partner awards night", place: "Mumbai", date: at("2025-11-22", "19:00:00"), cover: "award", photos: ["award"], kind: "Event" },
  { id: "m3", title: "Thailand 2024", place: "Phuket, Thailand", date: at("2024-12-05", "10:00:00"), cover: "thailand", photos: ["thailand", "island", "temple"], kind: "Tour" },
  { id: "m4", title: "Goa partner meet", place: "Goa", date: at("2024-09-18", "10:00:00"), cover: "goa", photos: ["goa", "beach", "fort"], kind: "Event" },
  { id: "m5", title: "Paris 2024", place: "Paris, France", date: at("2024-05-10", "10:00:00"), cover: "paris", photos: ["paris"], kind: "Tour" },
];

export const LEADS = [
  { id: "l1", name: "Riverside Heights, Tower B", location: "Hyderabad, Telangana", city: "Hyderabad", type: "Residential", need: "Vitrified tile fixing, 18,000 sq ft", status: "new", assigned: at("2026-12-09", "11:00:00"), image: "riverside", products: ["k60", "grout"], contact: { name: "Site office", phone: "+91 40 4012 7788" }, summary: "Fourteen-floor residential tower. Flooring contract opens in January." },
  { id: "l2", name: "Greenfield Residency", location: "Chennai, Tamil Nadu", city: "Chennai", type: "Residential", need: "Large format tiles in lobbies", status: "contacted", assigned: at("2026-12-02", "11:00:00"), image: "greenfield", products: ["k80"], contact: { name: "Project manager", phone: "+91 44 4210 3344" }, summary: "Lobby and clubhouse finishing work." },
  { id: "l3", name: "Maplewood Commercial", location: "Pune, Maharashtra", city: "Pune", type: "Commercial", need: "Stone facade, 6,500 sq ft", status: "in_progress", assigned: at("2026-11-21", "11:00:00"), image: "maple", products: ["k90"], contact: { name: "Contractor desk", phone: "+91 20 6610 2201" }, summary: "Granite facade for a four-floor office building." },
  { id: "l4", name: "Sunset Villas, Phase 2", location: "Bangalore, Karnataka", city: "Bangalore", type: "Villa", need: "Bathroom and kitchen tiling", status: "won", assigned: at("2026-10-30", "11:00:00"), image: "sunset", products: ["k60", "k50"], contact: { name: "Site office", phone: "+91 80 4120 9900" }, summary: "Twenty-four villas, wet area tiling." },
];

export const QR_CODES = {
  "ADH-K80-7Q2M": { product: "k80", points: 150 },
  "ADH-K60-4D8P": { product: "k60", points: 120 },
  "ADH-K50-9X1L": { product: "k50", points: 100 },
  "ADH-K90-2B6T": { product: "k90", points: 180 },
  "ADH-K80-5R3N": { product: "k80", points: 150 },
  "ADH-GRT-8H4C": { product: "grout", points: 40 },
  "ADH-K50-EXP1": { product: "k50", points: 100, expired: true },
};

const MASON_NAMES = [
  "Rajiv Singh", "Paramjit Gill", "Ravi Verma", "Suresh Kumar", "Mahesh Patil", "Imran Shaikh", "Gopal Yadav", "Dinesh Rathod",
  "Anil Chauhan", "Prakash Jadhav", "Santosh Pawar", "Vijay Thakur", "Ramesh Gupta", "Arjun Nair", "Babu Lal", "Kishore Das",
  "Mohan Sharma", "Ganesh More", "Harish Rawat", "Ajay Bhosale", "Naveen Reddy", "Sanjay Mishra", "Raju Prasad", "Deepak Joshi",
  "Ashok Kale", "Manoj Tiwari", "Sunil Shinde", "Pankaj Soni", "Rakesh Meena", "Kamal Hussain", "Lakhan Singh", "Jitendra Pal",
  "Om Prakash", "Shankar Gowda", "Tukaram Mane", "Rafiq Khan", "Bharat Solanki", "Yogesh Kadam", "Hemant Bisht", "Mukesh Saini",
  "Satish Naik", "Kailash Bairwa", "Ramdas Lokhande", "Firoz Ansari", "Chetan Parmar", "Vinod Kumar", "Ishwar Dhakad", "Nitin Gaikwad",
  "Balwant Rana", "Sachin Wagh",
];

function prng(seed) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

/** Builds the full mutable database. Timestamps are relative to `now` so "today" data exists. */
export function buildDatabase(now = Date.now()) {
  const rand = prng(42);
  const day = 86400000;
  const iso = (offset) => new Date(now - offset).toISOString();
  const users = {
    "u-contractor": {
      id: "u-contractor", mobile: "9876500001", role: "contractor", name: "Atul Yadav", photo: "avatar", city: "Pune",
      rmId: RM.id, memberSince: "2021-04-12", language: "en", appearance: "system",
      prefs: { rewards: true, claims: true, leads: true, team: true },
    },
    "u-architect": {
      id: "u-architect", mobile: "9876500002", role: "architect", name: "Kabir Malhotra", photo: "architect", city: "Mumbai",
      rmId: RM.id, memberSince: "2022-08-03", language: "en", appearance: "system",
      prefs: { rewards: true, claims: true, leads: true },
    },
    "u-mason": {
      id: "u-mason", mobile: "9876500003", role: "mason", name: "Suresh Kumar", photo: null, city: "Pune",
      rmId: null, memberSince: "2023-02-19", language: "en", appearance: "system", contractorId: "u-contractor",
      prefs: { rewards: true, redemptions: true },
    },
  };

  const ledger = [];
  let seq = 1;
  const add = (userId, entry) => ledger.push({ id: `t-${seq++}`, userId, status: "completed", ...entry });

  // Contractor: 50,000 available
  add("u-contractor", { kind: "earn", points: 32000, title: "Project purchases, Oct", date: iso(60 * day) });
  add("u-contractor", { kind: "earn", points: 14500, title: "Project purchases, Nov", date: iso(25 * day) });
  add("u-contractor", { kind: "earn", points: 6000, title: "Team bonus, Nov", date: iso(12 * day) });
  add("u-contractor", { kind: "redeem", points: -4000, title: "Gift voucher redeemed", date: iso(9 * day) });
  add("u-contractor", { kind: "earn", points: 1500, title: "Project purchases, Dec", date: iso(2 * day) });

  // Architect: 38,250 available
  add("u-architect", { kind: "earn", points: 24000, title: "Specified projects, Oct", date: iso(55 * day) });
  add("u-architect", { kind: "earn", points: 14250, title: "Specified projects, Nov", date: iso(20 * day) });

  // Mason: 5,000 available after a completed ₹4,000 redemption
  add("u-mason", { kind: "earn", points: 6200, title: "Product scans, Oct", date: iso(50 * day) });
  add("u-mason", { kind: "earn", points: 2650, title: "Product scans, Nov", date: iso(30 * day) });
  add("u-mason", { kind: "redeem", points: -4000, title: "Cash redemption", date: iso(14 * day), cash: 4000, methodId: "pm-1", reference: "RDM-26-1148" });
  add("u-mason", { kind: "earn", points: 150, title: "K80 scanned", date: iso(3 * day), product: "k80", reference: "SCN-26-5521" });

  // 50 linked masons with earning and redemption activity
  const masons = MASON_NAMES.map((name, i) => {
    const id = i === 3 ? "u-mason" : `ms-${i + 1}`;
    return {
      id, name, contractorId: "u-contractor", city: ["Pune", "Pimpri", "Hadapsar", "Wakad", "Kothrud"][i % 5],
      linkedSince: iso((200 + Math.floor(rand() * 400)) * day), lastActive: null,
    };
  });
  const masonActivity = [];
  const act = (masonId, kind, points, offset, note) =>
    masonActivity.push({ id: `ma-${masonActivity.length + 1}`, masonId, kind, points, date: iso(offset), note });
  // Spec example: Rajiv 156 redeemed (150 today), Paramjit 70, Ravi 50
  act("ms-1", "redeem", 6, 20 * day, "Cash redemption");
  act("ms-1", "redeem", 150, 2 * 3600000, "Cash redemption");
  act("ms-2", "redeem", 70, 6 * day, "Cash redemption");
  act("ms-3", "redeem", 50, 11 * day, "Cash redemption");
  masons.forEach((m, i) => {
    const scans = 3 + Math.floor(rand() * 14);
    for (let s = 0; s < scans; s++) {
      const offset = Math.floor(rand() * 40 * day) + (i < 6 && s === 0 ? 0 : day / 2);
      act(m.id, "earn", [40, 100, 120, 150, 180][Math.floor(rand() * 5)], i < 6 && s === 0 ? Math.floor(rand() * 6) * 3600000 : offset, "Product scan");
    }
    if (i > 3 && i < 30 && rand() > 0.55) act(m.id, "redeem", 10 + Math.floor(rand() * 4) * 10, Math.floor(5 + rand() * 30) * day, "Cash redemption");
  });

  return {
    version: 3,
    createdAt: now,
    users,
    otp: {},
    sessions: {},
    ledger,
    masons,
    masonActivity,
    campaignQualifying: {
      "u-contractor": { default: 50000 },
      "u-architect": { default: 38250 },
      "u-mason": { default: 0 },
    },
    campaigns: [...TOURS, ...GIFTS].map((c) => ({ ...c })),
    claims: [],
    rmNotifications: [],
    notifications: [
      { id: "n1", userId: "u-contractor", kind: "reward", title: "You're getting closer", body: "Earn 10,000 more points to qualify for your Thailand tour.", date: iso(4 * 3600000), read: false, link: "/tours/tour-thailand" },
      { id: "n2", userId: "u-contractor", kind: "reward", title: "You're eligible for Goa by the sea", body: "You've reached 50,000 qualifying points. View the tour and submit a claim.", date: iso(1 * day), read: false, link: "/tours/tour-goa" },
      { id: "n3", userId: "u-contractor", kind: "lead", title: "New lead in Hyderabad", body: "Riverside Heights, Tower B needs vitrified tile fixing.", date: iso(2 * day), read: true, link: "/business/leads/l1" },
      { id: "n4", userId: "u-contractor", kind: "points", title: "1,500 points added", body: "Project purchases for December were credited.", date: iso(2 * day), read: true, link: "/wallet" },
      { id: "n5", userId: "u-architect", kind: "reward", title: "Kerala backwaters is within reach", body: "Earn 1,750 more qualifying points to unlock it.", date: iso(5 * 3600000), read: false, link: "/tours/tour-kerala" },
      { id: "n6", userId: "u-architect", kind: "lead", title: "New lead in Chennai", body: "Greenfield Residency is planning large format tiles in its lobbies.", date: iso(3 * day), read: true, link: "/business/leads/l2" },
      { id: "n7", userId: "u-mason", kind: "points", title: "150 points added", body: "K80 scanned.", date: iso(3 * day), read: false, link: "/wallet" },
      { id: "n8", userId: "u-mason", kind: "redemption", title: "₹4,000 sent to your bank", body: "Your redemption RDM-26-1148 is complete.", date: iso(13 * day), read: true, link: "/wallet" },
    ],
    paymentMethods: [
      { id: "pm-1", userId: "u-mason", kind: "bank", holder: "Suresh Kumar", account: "50100234418832", ifsc: "HDFC0001234", bank: "HDFC Bank", branch: "Kothrud, Pune", verified: true, addedAt: iso(120 * day) },
    ],
    redemptions: [
      { id: "r-1", userId: "u-mason", points: 4000, cash: 4000, methodId: "pm-1", status: "completed", reference: "RDM-26-1148", createdAt: iso(14 * day), updatedAt: iso(13 * day), ledgerId: "t-10" },
    ],
    usedQr: { "ADH-K60-USED": { userId: "ms-9", date: iso(4 * day) } },
    idempotency: {},
  };
}

export const IFSC_DIRECTORY = {
  HDFC: "HDFC Bank",
  SBIN: "State Bank of India",
  ICIC: "ICICI Bank",
  UTIB: "Axis Bank",
  KKBK: "Kotak Mahindra Bank",
  PUNB: "Punjab National Bank",
  BARB: "Bank of Baroda",
};
