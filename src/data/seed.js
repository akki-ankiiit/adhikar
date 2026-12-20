/**
 * Demo seed for the development mock server.
 * Every record here is illustrative sample content. Replace with real
 * campaign, product and account data when the backend is connected.
 */

const IST = "+05:30";
const at = (date, time = "23:59:59") => `${date}T${time}${IST}`;

export const RM = {
  id: "rm-1",
  name: "Manpreet Singh",
  photo: "owner",
  title: "Relationship manager, Raipur region",
  phone: "+91 98200 41123",
  hours: "Mon–Sat, 10 am – 7 pm",
};

export const DEMO_ACCOUNTS = [
  { mobile: "9876500001", role: "contractor", label: "Contractor" },
  { mobile: "9876500002", role: "architect", label: "Architect / engineer" },
  { mobile: "9876500003", role: "mason", label: "Mistri" },
  { mobile: "9876500004", role: "contractor", label: "Second contractor" },
  { mobile: "9811100001", role: "mason", label: "Mistri without a team" },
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
    duration: "5 days 4 nights",
    nights: 4,
    image: "thailand",
    gallery: ["thailand", "/assets/media/tours/phi-phi.webp", "/assets/media/tours/palace.webp", "bangkok"],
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
      "Islands, temples and a river dinner in Bangkok.",
    inclusions: ["flights", "hotel", "transfers", "sightseeing", "meals", "guide", "assistance", "visa", "optional"],
    exclusions: [],
    accommodation: [
      {
        city: "Phuket",
        name: "Kata Shore Resort",
        confirmed: true,
        stars: 5,
        rating: 4.6,
        reviews: 2184,
        location: "Kata Beach, Phuket",
        distance: "3 min walk to Kata Beach",
        about: "A beachfront resort with a lagoon pool, a spa and sea-view rooms. Breakfast is served by the water, and the old town is a 25 minute drive away.",
        roomType: "Deluxe room, twin sharing",
        roomSize: "42 sq m",
        meals: "Breakfast included",
        nights: 2,
        images: ["resort", "room", "bedroom", "hotel", "beach", "living"],
        facilities: ["Lagoon pool", "Beach access", "Spa", "Free Wi-Fi", "Air conditioning", "Airport pickup", "Breakfast included", "Fitness centre"],
        checkIn: "2 pm",
        checkOut: "12 pm",
        mapQuery: "Kata Beach Phuket",
      },
      {
        city: "Bangkok",
        name: "Riverside Palace Bangkok",
        confirmed: true,
        stars: 5,
        rating: 4.7,
        reviews: 3120,
        location: "Chao Phraya Riverfront, Bangkok",
        distance: "Hotel boat to the temples, 10 min",
        about: "A tall riverside hotel with a rooftop pool. Most rooms face the Chao Phraya, and the evening group dinner is held on the terrace.",
        roomType: "Superior river view, twin sharing",
        roomSize: "38 sq m",
        meals: "Breakfast included",
        nights: 2,
        images: ["bangkok", "bedroom", "room", "temple", "dinner"],
        facilities: ["Rooftop pool", "River view", "Spa", "Free Wi-Fi", "Air conditioning", "Airport pickup", "Breakfast included", "Fitness centre"],
        checkIn: "3 pm",
        checkOut: "12 pm",
        mapQuery: "Chao Phraya riverside hotel Bangkok",
      },
    ],
    itinerary: [
      { day: 1, title: "Arrival in Phuket", place: "Phuket", image: "resort", activities: "Check in, then welcome dinner by the beach.", meals: ["Dinner"], stay: "Kata Shore Resort", travel: "Flight to Phuket, airport transfer" },
      { day: 2, title: "Island exploration", place: "Phi Phi Islands", image: "island", activities: "Boat tour of the islands.", meals: ["Breakfast", "Lunch"], stay: "Kata Shore Resort" },
      { day: 3, title: "Local experiences", place: "Phuket Old Town", image: "thailand", activities: "Old town walk. Free evening.", meals: ["Breakfast"], stay: "Kata Shore Resort" },
      { day: 4, title: "Bangkok exploration", place: "Bangkok", image: "temple", activities: "Fly to Bangkok. Temples and group dinner.", meals: ["Breakfast", "Dinner"], stay: "Riverside Palace Bangkok", travel: "Domestic flight to Bangkok" },
      { day: 5, title: "Departure", place: "Bangkok", image: "bangkok", activities: "Breakfast and airport drop.", meals: ["Breakfast"], travel: "Airport transfer, return flight" },
    ],
    activities: [
      { name: "Phi Phi island boat tour", image: "/assets/media/tours/phi-phi.webp", included: true, duration: "Full day", description: "A speedboat to Maya Bay and Pileh Lagoon, with a swim stop and a beach lunch." },
      { name: "Phuket Old Town walk", image: "/assets/media/tours/phuket.webp", included: true, duration: "2 hours", description: "Painted shophouses, street art and a coffee stop with a local guide." },
      { name: "Big Buddha viewpoint", image: "/assets/media/tours/buddha.webp", included: true, duration: "1.5 hours", description: "A short drive up the hill for views over Chalong Bay at sunset." },
      { name: "Grand Palace and temples", image: "/assets/media/tours/palace.webp", included: true, duration: "Half day", description: "The Grand Palace and Wat Pho, with a guide who explains what you see." },
      { name: "Floating market visit", image: "/assets/media/tours/market.webp", included: false, duration: "3 hours", description: "Early boat ride through the canals." },
      { name: "Thai cooking class", image: "thaifood", included: false, duration: "3 hours", description: "Cook pad thai and green curry, then eat it. Book through your guide." },
    ],
    dining: {
      summary: "Daily breakfast, 2 lunches and 2 dinners are included, and the rest of the time you're free to explore.",
      meals: [
        { label: "Breakfast", count: "Every day", where: "At your hotel" },
        { label: "Lunch", count: "2 meals", where: "Beach lunch on the island tour, and in Old Town" },
        { label: "Dinner", count: "2 meals", where: "Welcome dinner on the beach, group dinner in Bangkok" },
      ],
      dishes: [
        { name: "Pad Thai", image: "/assets/media/dishes/pad-thai.webp", note: "Rice noodles with tamarind and peanuts", veg: true },
        { name: "Green curry", image: "/assets/media/dishes/green-curry.webp", note: "Coconut curry with Thai basil", veg: true },
        { name: "Tom yum soup", image: "/assets/media/dishes/tom-yum.webp", note: "Hot and sour, with lemongrass", veg: false },
        { name: "Mango sticky rice", image: "/assets/media/dishes/mango-sticky-rice.webp", note: "The classic Thai dessert", veg: true },
        { name: "Grilled seafood", image: "/assets/media/dishes/grilled-seafood.webp", note: "Fresh catch at the beach dinner", veg: false },
        { name: "Som tam", image: "/assets/media/dishes/som-tam.webp", note: "Green papaya salad with lime", veg: true },
      ],
      dietary: "Veg and Jain meals on request. Tell your manager when you claim.",
    },
    location: {
      airport: "Phuket International (HKT)",
      flightTime: "About 4 hours from Pune",
      timezone: "1 hr 30 min behind India",
      currency: "Thai baht (THB)",
      language: "Thai, English in hotels",
      season: "November to February",
      areas: [
        { name: "Kata Beach, Phuket", note: "Your resort and the beach" },
        { name: "Phi Phi Islands", note: "Boat tour, 1 hour offshore" },
        { name: "Phuket Old Town", note: "Shophouses and cafés" },
        { name: "Bangkok riverside", note: "Temples, palace and dinner" },
      ],
    },
    mapQuery: "Phuket Bangkok Thailand",
    important: [
      { title: "Eligibility", body: "Earn 60,000 points from 1 Oct 2026 to 4 Jan 2027. Points aren't deducted." },
      { title: "Claiming", body: "Claim by 20 Jan 2027. One seat per account." },
      { title: "Passport", body: "Valid 6 months past travel. Shared only after approval." },
      { title: "Cancellation", body: "No cash or points instead. Tell your manager by 10 Feb 2027." },
      { title: "Extra costs", body: "Visa and personal expenses are yours." },
    ],
  },
  {
    id: "tour-jaipur",
    type: "tour",
    name: "Jaipur heritage weekend",
    destination: "Jaipur",
    cities: ["Jaipur"],
    country: "India",
    duration: "3 days 2 nights",
    nights: 2,
    image: "/assets/media/tours/jaipur.webp",
    gallery: ["/assets/media/tours/jaipur.webp", "/assets/media/tours/amber.webp"],
    requiredPoints: 30000,
    pointBasis: "qualifying",
    deduction: "none",
    qualificationStart: at("2026-10-01", "00:00:00"),
    qualificationDeadline: at("2027-02-20"),
    claimDeadline: at("2027-03-05"),
    travelStart: at("2027-04-17"),
    travelEnd: at("2027-04-19"),
    availableQuantity: 40,
    summary: "Forts, palaces and bazaars in the Pink City.",
    inclusions: ["flights", "hotel", "transfers", "sightseeing"],
    exclusions: [],
    accommodation: [{ city: "Jaipur", name: null, confirmed: false, nights: 2 }],
    itinerary: [],
    activities: [],
    dining: null,
    mapQuery: "Jaipur Rajasthan",
    important: [],
  },
  {
    id: "tour-udaipur",
    type: "tour",
    name: "Udaipur lakeside",
    destination: "Udaipur",
    cities: ["Udaipur"],
    country: "India",
    duration: "3 days 2 nights",
    nights: 2,
    image: "/assets/media/tours/udaipur.webp",
    gallery: ["/assets/media/tours/udaipur.webp", "/assets/media/tours/pichola.webp"],
    requiredPoints: 25000,
    pointBasis: "qualifying",
    deduction: "none",
    qualificationStart: at("2026-08-01", "00:00:00"),
    qualificationDeadline: at("2027-02-28"),
    claimDeadline: at("2027-03-10"),
    travelStart: at("2027-05-08"),
    travelEnd: at("2027-05-10"),
    availableQuantity: 40,
    summary: "Palaces and boat rides on the lakes of Udaipur.",
    inclusions: ["flights", "hotel", "transfers"],
    exclusions: [],
    accommodation: [{ city: "Udaipur", name: null, confirmed: false, nights: 2 }],
    itinerary: [],
    activities: [],
    dining: null,
    mapQuery: "Udaipur Rajasthan",
    important: [],
  },
  {
    id: "tour-goa",
    type: "tour",
    name: "Goa by the sea",
    destination: "Goa",
    cities: ["Candolim", "Panaji"],
    country: "India",
    duration: "3 days 2 nights",
    nights: 2,
    image: "goa",
    gallery: ["goa", "beach", "/assets/media/tours/aguada.webp", "sea"],
    requiredPoints: 50000,
    pointBasis: "qualifying",
    deduction: "none",
    qualificationStart: at("2026-10-01", "00:00:00"),
    qualificationDeadline: at("2027-01-31"),
    claimDeadline: at("2027-02-10"),
    travelStart: null,
    travelEnd: null,
    availableQuantity: 60,
    summary: "Beaches, a sunset fort walk and seafood in Panaji.",
    inclusions: ["flights", "hotel", "transfers", "meals"],
    exclusions: ["Water sports"],
    accommodation: [
      {
        city: "Candolim",
        name: "Sunset Bay Resort",
        confirmed: true,
        stars: 4,
        rating: 4.4,
        reviews: 1460,
        location: "Candolim Beach Road, Goa",
        distance: "5 min walk to Candolim Beach",
        about: "A relaxed beach resort with a large pool, a beach shack for lunch and rooms that open onto palm gardens.",
        roomType: "Garden view room, twin sharing",
        roomSize: "32 sq m",
        meals: "Breakfast included",
        nights: 2,
        images: ["goa", "resort", "beach", "room", "sea"],
        facilities: ["Swimming pool", "Beach access", "Free Wi-Fi", "Air conditioning", "Breakfast included", "Airport pickup"],
        checkIn: "2 pm",
        checkOut: "11 am",
        mapQuery: "Candolim Beach Goa",
      },
    ],
    itinerary: [
      { day: 1, title: "Arrival in Goa", place: "Candolim", image: "goa", activities: "Check in. Evening by the pool.", meals: ["Dinner"], stay: "Sunset Bay Resort" },
      { day: 2, title: "Coast and fort", place: "Aguada", image: "fort", activities: "Beach, then Aguada Fort.", meals: ["Breakfast", "Dinner"] },
      { day: 3, title: "Departure", place: "Panaji", image: "sea", activities: "Breakfast and airport drop.", meals: ["Breakfast"] },
    ],
    activities: [
      { name: "Aguada Fort at sunset", image: "/assets/media/tours/aguada.webp", included: true, duration: "2 hours", description: "Walk the 17th century fort and the lighthouse as the sun goes down." },
      { name: "Beach morning", image: "beach", included: true, duration: "Half day", description: "Free time on Candolim Beach with sun beds set up for the group." },
      { name: "Panaji Latin Quarter walk", image: "/assets/media/tours/panaji.webp", included: true, duration: "2 hours", description: "Colourful Portuguese houses, small bakeries and a river-front stroll." },
      { name: "Sunset river cruise", image: "/assets/media/tours/mandovi.webp", included: false, duration: "1 hour", description: "Music and snacks on the Mandovi river. Pay on the day, about ₹800." },
      { name: "Water sports", image: "/assets/media/tours/water.webp", included: false, duration: "1 hour", description: "Jet ski and parasailing at the beach. Pay on the day." },
    ],
    dining: {
      summary: "Daily breakfast and 2 dinners are included. Lunch is yours, so try the beach shacks.",
      meals: [
        { label: "Breakfast", count: "Every day", where: "At your resort" },
        { label: "Dinner", count: "2 meals", where: "Seafood dinner in Panaji, and a beach dinner" },
      ],
      dishes: [
        { name: "Goan fish curry", image: "/assets/media/dishes/goan-fish-curry.webp", note: "Coconut and kokum, with rice", veg: false },
        { name: "Prawn rechado", image: "/assets/media/dishes/prawn-rechado.webp", note: "Spicy red masala prawns", veg: false },
        { name: "Bebinca", image: "/assets/media/dishes/bebinca.webp", note: "Layered coconut dessert", veg: true },
        { name: "Vegetable xacuti", image: "/assets/media/dishes/xacuti.webp", note: "Roasted coconut and spices", veg: true },
      ],
      dietary: "Veg meals on request. Confirmed after approval.",
    },
    location: {
      airport: "Dabolim (GOI) or Mopa (GOX)",
      flightTime: "About 1 hr 15 min from Pune",
      timezone: "Same as India",
      currency: "Indian rupee (INR)",
      language: "Konkani, Hindi, English",
      season: "November to March",
      areas: [
        { name: "Candolim Beach", note: "Your resort and the beach" },
        { name: "Aguada Fort", note: "Sunset walk, 10 min away" },
        { name: "Panaji", note: "Latin Quarter and seafood dinner" },
      ],
    },
    mapQuery: "Candolim Goa",
    important: [
      { title: "Eligibility", body: "Earn 50,000 points by 31 Jan 2027." },
      { title: "Dates", body: "Announced in Feb 2027." },
    ],
  },
  {
    id: "tour-kerala",
    type: "tour",
    name: "Kerala backwaters",
    destination: "Kerala",
    cities: ["Kochi", "Alleppey"],
    country: "India",
    duration: "4 days 3 nights",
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
    summary: "A houseboat night and two days in Fort Kochi.",
    inclusions: ["flights", "hotel", "transfers", "meals", "sightseeing"],
    exclusions: [],
    accommodation: [
      {
        city: "Alleppey",
        name: "Kettuvallam Houseboat",
        confirmed: true,
        stars: 4,
        rating: 4.5,
        reviews: 860,
        location: "Alleppey backwaters, Kerala",
        distance: "Boards from Punnamada jetty",
        about: "A traditional rice barge turned into a floating suite, with a private deck, an on-board cook and a sunset anchor spot.",
        roomType: "Premium houseboat cabin, twin sharing",
        roomSize: "28 sq m",
        meals: "All meals on board",
        nights: 1,
        images: ["kerala", "room", "food", "beach"],
        facilities: ["Private deck", "On-board chef", "Air conditioning", "All meals included", "Sunset cruise"],
        checkIn: "12 pm",
        checkOut: "9 am",
        mapQuery: "Punnamada Alleppey",
      },
      {
        city: "Kochi",
        name: "Harbour View Hotel",
        confirmed: true,
        stars: 4,
        rating: 4.3,
        reviews: 1210,
        location: "Fort Kochi waterfront",
        distance: "8 min walk to the Chinese fishing nets",
        about: "A heritage-style hotel by the harbour, with a courtyard café and rooms in warm wood.",
        roomType: "Heritage room, twin sharing",
        roomSize: "30 sq m",
        meals: "Breakfast included",
        nights: 2,
        images: ["hotel", "bedroom", "room", "sea"],
        facilities: ["Courtyard café", "Free Wi-Fi", "Air conditioning", "Breakfast included", "Airport pickup"],
        checkIn: "2 pm",
        checkOut: "11 am",
        mapQuery: "Fort Kochi waterfront hotel",
      },
    ],
    itinerary: [
      { day: 1, title: "Arrival in Kochi", place: "Kochi", image: "hotel", activities: "Evening walk in Fort Kochi.", meals: ["Dinner"] },
      { day: 2, title: "Houseboat", place: "Alleppey", image: "kerala", activities: "A day on the backwaters.", meals: ["Breakfast", "Lunch", "Dinner"] },
      { day: 3, title: "Kochi", place: "Kochi", image: "beach", activities: "Free day.", meals: ["Breakfast"] },
      { day: 4, title: "Departure", place: "Kochi", image: "room", activities: "Airport transfer.", meals: ["Breakfast"] },
    ],
    activities: [
      { name: "Houseboat day", image: "kerala", included: true, duration: "Full day", description: "Drift through canals and coconut groves, with lunch cooked on board." },
      { name: "Fort Kochi walk", image: "/assets/media/tours/kochi.webp", included: true, duration: "2 hours", description: "Chinese fishing nets, spice lanes and the old synagogue." },
      { name: "Kathakali show", image: "/assets/media/tours/kathakali.webp", included: false, duration: "1.5 hours", description: "Watch the make-up and the performance. Tickets about ₹400." },
      { name: "Sunset beach", image: "beach", included: true, duration: "1 hour", description: "Free evening on Cherai Beach." },
    ],
    dining: {
      summary: "Daily breakfast, and all meals on the houseboat.",
      meals: [
        { label: "Breakfast", count: "Every day", where: "At your hotel and on board" },
        { label: "Lunch and dinner", count: "On the houseboat", where: "Cooked fresh on board" },
      ],
      dishes: [
        { name: "Karimeen pollichathu", image: "/assets/media/dishes/karimeen.webp", note: "Pearl spot fish in banana leaf", veg: false },
        { name: "Appam and stew", image: "/assets/media/dishes/appam.webp", note: "Lacy rice pancakes with coconut stew", veg: true },
        { name: "Kerala sadya", image: "/assets/media/dishes/sadya.webp", note: "A vegetarian feast on a banana leaf", veg: true },
        { name: "Payasam", image: "/assets/media/dishes/payasam.webp", note: "Sweet milk and jaggery pudding", veg: true },
      ],
      dietary: "Veg meals on request.",
    },
    location: {
      airport: "Cochin International (COK)",
      flightTime: "About 2 hours from Pune",
      timezone: "Same as India",
      currency: "Indian rupee (INR)",
      language: "Malayalam, English",
      season: "September to March",
      areas: [
        { name: "Alleppey backwaters", note: "Houseboat night" },
        { name: "Fort Kochi", note: "Heritage walk and harbour" },
      ],
    },
    mapQuery: "Alleppey Kerala",
    important: [{ title: "Eligibility", body: "Earn 40,000 points by 15 Feb 2027." }],
  },
  {
    id: "tour-paris",
    type: "tour",
    name: "Paris in spring",
    destination: "Paris",
    cities: ["Paris"],
    country: "France",
    duration: "6 days 5 nights",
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
    summary: "Five nights in Paris.",
    inclusions: ["flights", "hotel", "transfers", "sightseeing"],
    exclusions: ["Schengen visa fees"],
    accommodation: [{ city: "Paris", name: null, confirmed: false, nights: 5 }],
    itinerary: [],
    activities: [],
    dining: null,
    mapQuery: "Paris France",
    important: [{ title: "Eligibility", body: "Earn 1,50,000 points by 31 Mar 2027." }],
  },
  {
    id: "tour-dubai",
    type: "tour",
    name: "Dubai skyline",
    destination: "Dubai",
    cities: ["Dubai"],
    country: "United Arab Emirates",
    duration: "4 days 3 nights",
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
    accommodation: [
      {
        city: "Dubai",
        name: "Marina Skyline Hotel",
        confirmed: true,
        stars: 5,
        rating: 4.6,
        reviews: 4020,
        location: "Dubai Marina",
        distance: "2 min walk to the marina promenade",
        about: "A tower hotel in the marina with an infinity pool on the 30th floor, and rooms with a skyline view.",
        roomType: "Skyline view room, twin sharing",
        roomSize: "40 sq m",
        meals: "Breakfast included",
        nights: 3,
        images: ["skyline", "dubai", "bedroom", "living", "burj"],
        facilities: ["Infinity pool", "Skyline view", "Spa", "Free Wi-Fi", "Air conditioning", "Breakfast included", "Fitness centre", "Airport pickup"],
        checkIn: "3 pm",
        checkOut: "12 pm",
        mapQuery: "Dubai Marina hotel",
      },
    ],
    itinerary: [],
    activities: [
      { name: "Desert safari", image: "camels", included: true, duration: "5 hours", description: "Dune drive, camel ride and a barbecue dinner under the stars." },
      { name: "Burj Khalifa observation deck", image: "burj", included: true, duration: "1.5 hours", description: "Fast lift to the 124th floor for city views." },
      { name: "Dubai Marina dhow dinner", image: "skyline", included: false, duration: "2 hours", description: "Dinner cruise on a wooden dhow. Pay on the day, about ₹3,500." },
      { name: "Old Dubai and souks", image: "market", included: true, duration: "3 hours", description: "Abra ride across the creek, gold and spice souks." },
    ],
    dining: {
      summary: "Daily breakfast, and a barbecue dinner in the desert.",
      meals: [
        { label: "Breakfast", count: "Every day", where: "At your hotel" },
        { label: "Dinner", count: "1 meal", where: "Desert camp barbecue" },
      ],
      dishes: [
        { name: "Shawarma", image: "/assets/media/dishes/shawarma.webp", note: "Wrapped, grilled and street style", veg: false },
        { name: "Hummus and falafel", image: "/assets/media/dishes/falafel.webp", note: "Chickpea dips and crisp falafel", veg: true },
        { name: "Mixed grill", image: "/assets/media/dishes/mixed-grill.webp", note: "Served at the desert camp", veg: false },
        { name: "Kunafa", image: "/assets/media/dishes/kunafa.webp", note: "Warm cheese pastry with syrup", veg: true },
      ],
      dietary: "Halal meals. Veg options on request.",
    },
    location: {
      airport: "Dubai International (DXB)",
      flightTime: "About 3 hr 30 min from Mumbai",
      timezone: "1 hr 30 min behind India",
      currency: "UAE dirham (AED)",
      language: "Arabic, English widely spoken",
      season: "November to March",
      areas: [
        { name: "Dubai Marina", note: "Your hotel and the promenade" },
        { name: "Downtown", note: "Burj Khalifa and the fountains" },
        { name: "Old Dubai", note: "Creek and souks" },
      ],
    },
    mapQuery: "Dubai",
    important: [{ title: "Eligibility", body: "Closed 30 Nov 2026." }],
  },
  {
    id: "tour-bali",
    type: "tour",
    name: "Bali retreat",
    destination: "Bali",
    cities: ["Ubud"],
    country: "Indonesia",
    duration: "5 days 4 nights",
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
    summary: "Temples and rice terraces in Ubud.",
    inclusions: ["flights", "hotel", "transfers"],
    exclusions: ["Visa on arrival fees"],
    accommodation: [{ city: "Ubud", name: null, confirmed: false, nights: 4 }],
    itinerary: [],
    activities: [],
    dining: null,
    mapQuery: "Ubud Bali",
    important: [{ title: "Eligibility", body: "Points count from 15 Jan 2027." }],
  },
];

export const GIFTS = [
  {
    id: "gift-phone", type: "gift", name: "Premium smartphone", category: "Smartphones", image: "phone", gallery: ["phone"],
    requiredPoints: 75000, pointBasis: "available", deduction: "on_claim",
    qualificationStart: at("2026-11-01", "00:00:00"), qualificationDeadline: at("2027-01-25"), claimDeadline: at("2027-01-25"),
    availableQuantity: 20,
    description: "A flagship phone. Model confirmed on approval.",
    specs: [], included: ["Phone", "Charging cable"], warranty: "Manufacturer warranty, 1 year",
    fulfilment: "Within 21 working days", variants: ["Black", "Silver"],
  },
  {
    id: "gift-drill", type: "gift", name: "Cordless drill kit", category: "Professional equipment", image: "drill", gallery: ["drill"],
    requiredPoints: 18000, pointBasis: "available", deduction: "on_claim",
    qualificationStart: null, qualificationDeadline: null, availableQuantity: 50,
    description: "Cordless drill for site work.",
    specs: [], included: ["Drill driver", "Battery", "Charger"], warranty: "Manufacturer warranty", fulfilment: "Delivery or dealer pickup", variants: [],
  },
  {
    id: "gift-headphones", type: "gift", name: "Wireless headphones", category: "Accessories", image: "headphones", gallery: ["headphones"],
    requiredPoints: 30000, pointBasis: "available", deduction: "on_claim",
    qualificationStart: null, qualificationDeadline: null, availableQuantity: 40,
    description: "Noise-cancelling headphones.", specs: [], included: ["Headphones", "Carry case", "Cable"],
    warranty: "Manufacturer warranty, 1 year", fulfilment: "Delivered within 14 working days of approval.", variants: ["Black"],
  },
  {
    id: "gift-watch", type: "gift", name: "Smartwatch", category: "Lifestyle", image: "watch", gallery: ["watch"],
    requiredPoints: 45000, pointBasis: "available", deduction: "on_claim",
    qualificationStart: null, qualificationDeadline: null, availableQuantity: 25,
    description: "Calls, fitness and alerts.", specs: [], included: ["Watch", "Charger"],
    warranty: "Manufacturer warranty, 1 year", fulfilment: "Delivered within 14 working days of approval.", variants: ["White", "Black"],
  },
  {
    id: "gift-speaker", type: "gift", name: "Portable speaker", category: "Electronics", image: "speaker", gallery: ["speaker"],
    requiredPoints: 12000, pointBasis: "available", deduction: "on_claim",
    qualificationStart: null, qualificationDeadline: null, availableQuantity: 80,
    description: "Rugged Bluetooth speaker.", specs: [], included: ["Speaker", "Charging cable"],
    warranty: "Manufacturer warranty", fulfilment: "Delivered within 14 working days of approval.", variants: [],
  },
  {
    id: "gift-coffee", type: "gift", name: "Coffee machine", category: "Home appliances", image: "mixer", gallery: ["mixer"],
    requiredPoints: 40000, pointBasis: "available", deduction: "on_claim",
    qualificationStart: null, qualificationDeadline: null, availableQuantity: 15,
    description: "Drip coffee with grinder.", specs: [], included: ["Coffee machine", "Grinder"],
    warranty: "Manufacturer warranty", fulfilment: "Delivered within 21 working days of approval.", variants: [],
  },
  {
    id: "gift-laptop", type: "gift", name: "Laptop", category: "Electronics", image: "laptop", gallery: ["laptop"],
    requiredPoints: 95000, pointBasis: "available", deduction: "on_claim",
    qualificationStart: at("2026-11-01", "00:00:00"), qualificationDeadline: at("2027-03-31"), claimDeadline: at("2027-03-31"),
    availableQuantity: 10,
    description: "Thin and light laptop.", specs: [], included: ["Laptop", "Charger"],
    warranty: "Manufacturer warranty, 1 year", fulfilment: "Delivered within 21 working days of approval.", variants: [],
  },
  {
    id: "gift-tv", type: "gift", name: "55-inch smart TV", category: "Home appliances", image: "tv", gallery: ["tv"],
    requiredPoints: 120000, pointBasis: "available", deduction: "on_claim",
    qualificationStart: null, qualificationDeadline: null, availableQuantity: 0,
    description: "55-inch 4K smart TV.", specs: [], included: ["TV", "Remote", "Wall mount"],
    warranty: "Manufacturer warranty", fulfilment: "Installed within 21 working days", variants: [],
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
    id: "infinity", name: "INFINIA Epoxy Grout", fullName: "Kamdhenu INFINIA Epoxy Grout", category: "Epoxy products", image: "bucket",
    short: "Premium tile joint filler", standard: "",
    description: "Premium epoxy tile joint filler.", applications: ["Tile joints"], benefits: [],
    packSizes: ["1 kg", "5 kg"], coverage: null, steps: [],
  },
  {
    id: "grout", name: "Tile Grout", fullName: "Kamdhenu Tile Grout", category: "Tile grouts", image: "grout1kg",
    short: "Tile and stone joint filling", standard: "",
    description: "Cement-based grout for filling joints between tiles and stone.", applications: ["Tile joints", "Stone joints"], benefits: ["Neat, even joints", "Easy to apply with a rubber float"],
    packSizes: ["1 kg"], coverage: null, steps: [],
  },
];

export const ASSETS = [
  { id: "a1", title: "K50 technical data sheet", category: "Data sheets", type: "PDF", size: "1.2 MB", image: "k50", date: at("2026-08-12", "10:00:00"), roles: ["contractor", "architect", "mason"] },
  { id: "a2", title: "K80 technical data sheet", category: "Data sheets", type: "PDF", size: "1.4 MB", image: "k80", date: at("2026-08-12", "10:00:00"), roles: ["contractor", "architect", "mason"] },
  { id: "a3", title: "Tile adhesive range brochure", category: "Brochures", type: "PDF", size: "6.8 MB", image: "k60", date: at("2026-09-02", "10:00:00"), roles: ["contractor", "architect", "mason"] },
  { id: "a4", title: "Large format tile application guide", category: "Guides", type: "PDF", size: "3.1 MB", image: "k80", date: at("2026-07-18", "10:00:00"), roles: ["contractor", "architect", "mason"] },
  { id: "a5", title: "Monsoon offer poster", category: "Posters", type: "PNG", size: "2.4 MB", image: "k50", date: at("2026-06-01", "10:00:00"), roles: ["contractor", "architect"] },
  { id: "a6", title: "How to apply K60", category: "Videos", type: "MP4", size: "48 MB", image: "k60", date: at("2026-05-20", "10:00:00"), roles: ["contractor", "architect", "mason"] },
  { id: "a7", title: "Instagram post set, K90", category: "Social", type: "ZIP", size: "12 MB", image: "k90", date: at("2026-10-04", "10:00:00"), roles: ["contractor", "architect"] },
  { id: "a8", title: "IS 15477 compliance certificate", category: "Certificates", type: "PDF", size: "0.6 MB", image: "k90", date: at("2026-03-15", "10:00:00"), roles: ["contractor", "architect"] },
];

export const MEMORIES = [
  { id: "m1", title: "Dubai 2025", place: "Dubai, UAE", date: at("2025-03-14", "10:00:00"), cover: "burj", photos: ["burj", "dubai", "camels", "skyline"], kind: "Tour" },
  { id: "m2", title: "Partner awards night", place: "Mumbai", date: at("2025-11-22", "19:00:00"), cover: "award", photos: ["award"], kind: "Event" },
  { id: "m3", title: "Thailand 2024", place: "Phuket, Thailand", date: at("2024-12-05", "10:00:00"), cover: "thailand", photos: ["thailand", "island", "temple"], kind: "Tour" },
  { id: "m4", title: "Goa partner meet", place: "Goa", date: at("2024-09-18", "10:00:00"), cover: "goa", photos: ["goa", "beach", "fort"], kind: "Event" },
  { id: "m5", title: "Paris 2024", place: "Paris, France", date: at("2024-05-10", "10:00:00"), cover: "paris", photos: ["paris"], kind: "Tour" },
];

export const LEADS = [
  { id: "l1", name: "Riverside Heights, Tower B", location: "Hyderabad, Telangana", city: "Hyderabad", type: "Residential", need: "Vitrified tile fixing, 18,000 sq ft", status: "new", assigned: at("2026-12-09", "11:00:00"), image: "riverside", products: ["k60", "grout"], contact: { name: "Site office", phone: "+91 40 4012 7788" }, summary: "14-floor tower. Flooring starts Jan." },
  { id: "l2", name: "Greenfield Residency", location: "Chennai, Tamil Nadu", city: "Chennai", type: "Residential", need: "Large format tiles in lobbies", status: "contacted", assigned: at("2026-12-02", "11:00:00"), image: "greenfield", products: ["k80"], contact: { name: "Project manager", phone: "+91 44 4210 3344" }, summary: "Lobby and clubhouse finishing." },
  { id: "l3", name: "Maplewood Commercial", location: "Pune, Maharashtra", city: "Pune", type: "Commercial", need: "Stone facade, 6,500 sq ft", status: "in_progress", assigned: at("2026-11-21", "11:00:00"), image: "maple", products: ["k90"], contact: { name: "Contractor desk", phone: "+91 20 6610 2201" }, summary: "Granite facade, 4 floors." },
  { id: "l4", name: "Sunset Villas, Phase 2", location: "Bangalore, Karnataka", city: "Bangalore", type: "Villa", need: "Bathroom and kitchen tiling", status: "won", assigned: at("2026-10-30", "11:00:00"), image: "sunset", products: ["k60", "k50"], contact: { name: "Site office", phone: "+91 80 4120 9900" }, summary: "24 villas, wet areas." },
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
      id: "u-contractor", mobile: "9876500001", role: "contractor", name: "Manish Prajapati", photo: "avatar", city: "Raipur",
      rmId: RM.id, memberSince: "2021-04-12", language: "en", appearance: "light",
      prefs: { rewards: true, claims: true, leads: true, team: true },
    },
    "u-architect": {
      id: "u-architect", mobile: "9876500002", role: "architect", name: "Swapnil Jaggi", photo: "architect", city: "Raipur",
      rmId: RM.id, memberSince: "2022-08-03", language: "en", appearance: "light",
      prefs: { rewards: true, claims: true, leads: true },
    },
    "u-mason": {
      id: "u-mason", mobile: "9876500003", role: "mason", name: "Suresh Kumar", photo: "mason", city: "Raipur",
      rmId: null, memberSince: "2023-02-19", language: "en", appearance: "light", contractorId: "u-contractor",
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

  // Mistri: 17,590 earned, ₹12,785 redeemed, 4,805 available
  add("u-mason", { kind: "earn", points: 10790, title: "Product scans, Oct", date: iso(50 * day) });
  add("u-mason", { kind: "earn", points: 2650, title: "Product scans, Nov", date: iso(30 * day) });
  add("u-mason", { kind: "redeem", points: -12785, title: "Cash redemption", date: iso(14 * day), cash: 12785, methodId: "pm-1", reference: "RDM-26-1148" });
  add("u-mason", { kind: "earn", points: 150, title: "K80 scanned", date: iso(3 * day), product: "k80", reference: "SCN-26-5521" });
  add("u-mason", { id: "t-mason-bonus-4000", kind: "earn", points: 4000, title: "Bonus points", date: iso(1 * day) });

  // 50 linked mistris with earning and redemption activity
  const masons = MASON_NAMES.map((name, i) => {
    const id = i === 3 ? "u-mason" : `ms-${i + 1}`;
    return {
      id, name, photo: i === 3 ? "mason" : null, contractorId: "u-contractor", city: i === 3 ? "Raipur" : ["Pune", "Pimpri", "Hadapsar", "Wakad", "Kothrud"][i % 5],
      linkedSince: iso((200 + Math.floor(rand() * 400)) * day), lastActive: null,
      mobile: i === 3 ? "9876500003" : `98${String(11000000 + i * 4817).padStart(8, "0")}`,
    };
  });
  const masonActivity = [];
  // Keep "today" demo activity inside the current IST day, whatever the hour
  const istMidnight = Date.parse(`${new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(now)}T00:00:00+05:30`);
  const sinceMidnight = Math.max(60000, now - istMidnight);
  const todayOffset = (f) => Math.floor(sinceMidnight * f);
  const act = (masonId, kind, points, offset, note) =>
    masonActivity.push({ id: `ma-${masonActivity.length + 1}`, masonId, kind, points, date: iso(offset), note });
  // Spec example: Rajiv 156 redeemed (150 today), Paramjit 70, Ravi 50
  act("ms-1", "redeem", 6, 20 * day, "Cash redemption");
  act("ms-1", "redeem", 150, todayOffset(0.4), "Cash redemption");
  act("ms-2", "redeem", 70, 6 * day, "Cash redemption");
  act("ms-3", "redeem", 50, 11 * day, "Cash redemption");
  masons.forEach((m, i) => {
    const scans = 3 + Math.floor(rand() * 14);
    for (let s = 0; s < scans; s++) {
      const offset = Math.floor(rand() * 40 * day) + (i < 6 && s === 0 ? 0 : day / 2);
      act(m.id, "earn", [40, 100, 120, 150, 180][Math.floor(rand() * 5)], i < 6 && s === 0 ? todayOffset(rand() * 0.9) : offset, "Product scan");
    }
    if (i > 3 && i < 30 && rand() > 0.55) act(m.id, "redeem", 10 + Math.floor(rand() * 4) * 10, Math.floor(5 + rand() * 30) * day, "Cash redemption");
  });

  // Demo team: 10 active mistris. The other generated names are dropped after the random stream is used,
  // so the first ten keep their numbers.
  const TEAM_SIZE = 10;
  const keep = new Set(masons.slice(0, TEAM_SIZE).map((m) => m.id));
  masons.splice(TEAM_SIZE);
  for (let i = masonActivity.length - 1; i >= 0; i--) if (!keep.has(masonActivity[i].masonId)) masonActivity.splice(i, 1);

  // A second contractor and mistris around the demo: join requests, invitations, a team to switch from
  const extraMason = (id, mobile, name, city, contractorId = null) => {
    users[id] = {
      id, mobile, role: "mason", name, photo: null, city, rmId: null, memberSince: "2025-06-10", language: "en", appearance: "light",
      prefs: { rewards: true, redemptions: true, team: true },
    };
    masons.push({ id, name, photo: null, contractorId, city, linkedSince: contractorId ? iso(75 * day) : null, lastActive: null, mobile });
  };
  users["u-contractor-2"] = {
    id: "u-contractor-2", mobile: "9876500004", role: "contractor", name: "Anil Deshmukh", photo: null, city: "Nagpur",
    rmId: RM.id, memberSince: "2020-01-20", language: "en", appearance: "light", prefs: { rewards: true, claims: true, leads: true, team: true },
    teamLink: { code: "anil-team", status: "active", createdAt: iso(60 * day) }, oldCodes: [],
  };
  users["u-contractor"].teamLink = { code: "manish-team", status: "active", createdAt: iso(90 * day) };
  users["u-contractor"].oldCodes = ["manish-old"];
  extraMason("u-req-1", "9811100001", "Sanjay Patil", "Pune");
  extraMason("u-req-2", "9811100002", "Mohd Irfan", "Hadapsar");
  extraMason("u-req-3", "9811100003", "Kiran Jadhav", "Nagpur", "u-contractor-2");
  extraMason("u-inv-1", "9811100004", "Vikas Kamble", "Wakad");
  const MORE_REQUESTS = [
    ["Rahul Shinde", "Pune", 5 * 3600000],
    ["Deepak Gaikwad", "Kothrud", 9 * 3600000],
    ["Imran Shaikh", "Pimpri", 1.5 * day],
    ["Sunil Chavan", "Wakad", 3 * day],
    ["Nitin Pawar", "Hadapsar", 4 * day],
  ];
  MORE_REQUESTS.forEach(([name, city], i) => extraMason(`u-req-${i + 4}`, `981110001${i + 1}`, name, city));
  masons.push({ id: "ms-c2-1", name: "Lalit Bhoir", photo: null, contractorId: "u-contractor-2", city: "Nagpur", linkedSince: iso(140 * day), lastActive: null, mobile: "9822200001" });
  const extraQualifying = Object.fromEntries(["u-contractor-2", "u-req-1", "u-req-2", "u-req-3", "u-inv-1", ...MORE_REQUESTS.map((_, i) => `u-req-${i + 4}`)].map((id) => [id, { default: 0 }]));

  const joinRequests = [
    { id: "jr-1", contractorId: "u-contractor", masonId: "u-req-1", status: "pending", switchFrom: null, createdAt: iso(3 * 3600000), respondedAt: null },
    { id: "jr-2", contractorId: "u-contractor", masonId: "u-req-2", status: "pending", switchFrom: null, createdAt: iso(1 * day), respondedAt: null },
    { id: "jr-3", contractorId: "u-contractor", masonId: "u-req-3", status: "pending", switchFrom: "u-contractor-2", createdAt: iso(2 * day), respondedAt: null },
    ...MORE_REQUESTS.map(([, , age], i) => ({ id: `jr-${i + 4}`, contractorId: "u-contractor", masonId: `u-req-${i + 4}`, status: "pending", switchFrom: null, createdAt: iso(age), respondedAt: null })),
  ];
  const invitations = [
    { id: "inv-1", contractorId: "u-contractor", mobile: "9811100004", status: "pending", createdAt: iso(2 * day), respondedAt: null, lastSentAt: iso(2 * day), sentCount: 1 },
    { id: "inv-2", contractorId: "u-contractor", mobile: "9811122233", status: "pending", createdAt: iso(5 * day), respondedAt: null, lastSentAt: iso(5 * day), sentCount: 1 },
  ];
  const membershipHistory = [
    { id: "mh-1", masonId: "u-mason", masonName: "Suresh Kumar", contractorId: "u-old-1", contractorName: "Anil Deshmukh", contractorCity: "Nagpur", joinedAt: iso(900 * day), endedAt: iso(520 * day), reason: "switched" },
    { id: "mh-2", masonId: "u-mason", masonName: "Suresh Kumar", contractorId: "u-old-2", contractorName: "Rakesh Sahu", contractorCity: "Raipur", joinedAt: iso(520 * day), endedAt: iso(260 * day), reason: "left" },
    { id: "mh-3", masonId: "ms-gone-1", masonName: "Bhola Nath", contractorId: "u-contractor", contractorName: "Manish Prajapati", contractorCity: "Raipur", joinedAt: iso(400 * day), endedAt: iso(300 * day), reason: "removed" },
  ];

  return {
    version: 5,
    createdAt: now,
    users,
    otp: {},
    sessions: {},
    ledger,
    masons,
    invitations,
    joinRequests,
    membershipHistory,
    masonActivity,
    campaignQualifying: {
      "u-contractor": { default: 50000 },
      "u-architect": { default: 38250 },
      "u-mason": { default: 0 },
      ...extraQualifying,
    },
    campaigns: [...TOURS, ...GIFTS].map((c) => ({ ...c })),
    claims: [
      {
        id: "c-seed-udaipur", userId: "u-architect", rewardId: "tour-udaipur", rewardType: "tour", rewardName: "Udaipur lakeside", image: "hotel",
        reference: "TCL-26-3108", status: "submitted", qualifyingPoints: 38250, pointsDeducted: 0, details: {},
        createdAt: iso(6 * day), timeline: [{ status: "submitted", label: "Claim submitted", date: iso(6 * day) }], notes: [],
      },
    ],
    rmNotifications: [],
    notifications: [
      { id: "n1", userId: "u-contractor", kind: "reward", title: "10,000 to Thailand", body: "Keep going.", date: iso(4 * 3600000), read: false, link: "/tours/tour-thailand" },
      { id: "n2", userId: "u-contractor", kind: "reward", title: "Goa unlocked", body: "Tap to claim.", date: iso(1 * day), read: false, link: "/tours/tour-goa" },
      { id: "n3", userId: "u-contractor", kind: "lead", title: "New lead", body: "Riverside Heights, Hyderabad", date: iso(2 * day), read: true, link: "/business/leads/l1" },
      { id: "n4", userId: "u-contractor", kind: "points", title: "+1,500 points", body: "December purchases", date: iso(2 * day), read: true, link: "/wallet" },
      { id: "n5", userId: "u-architect", kind: "reward", title: "1,750 to Kerala", body: "Almost there.", date: iso(5 * 3600000), read: false, link: "/tours/tour-kerala" },
      { id: "n6", userId: "u-architect", kind: "lead", title: "New lead", body: "Greenfield Residency, Chennai", date: iso(3 * day), read: true, link: "/business/leads/l2" },
      { id: "n7", userId: "u-mason", kind: "points", title: "+150 points", body: "K80 scanned", date: iso(3 * day), read: false, link: "/wallet" },
      { id: "n8", userId: "u-mason", kind: "redemption", title: "₹12,785 sent", body: "To your bank", date: iso(13 * day), read: true, link: "/wallet" },
      { id: "n9", userId: "u-contractor", kind: "request_received", title: "Sanjay Patil wants to join your team", body: "Approve or decline", date: iso(3 * 3600000), read: false, link: "/team?tab=requests" },
      { id: "n10", userId: "u-contractor", kind: "request_received", title: "Kiran Jadhav wants to join your team", body: "Switching from another team", date: iso(2 * day), read: false, link: "/team?tab=requests" },
    ],
    paymentMethods: [
      { id: "pm-1", userId: "u-mason", kind: "bank", holder: "Suresh Kumar", account: "50100234418832", ifsc: "HDFC0001234", bank: "HDFC Bank", branch: "Civil Lines, Raipur", verified: true, addedAt: iso(120 * day) },
    ],
    redemptions: [
      { id: "r-1", userId: "u-mason", points: 12785, cash: 12785, methodId: "pm-1", status: "completed", reference: "RDM-26-1148", createdAt: iso(14 * day), updatedAt: iso(13 * day), ledgerId: "t-10" },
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
