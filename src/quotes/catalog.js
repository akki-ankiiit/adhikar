export const units = [
  "sq. ft.",
  "r. ft.",
  "sq. m",
  "r. m",
  "per piece",
  "per hole",
  "per day",
  "per job",
  "lump sum",
];
const groups = {
  "Installation and Fixing": [
    ["Italian Marble Floor Fixing", 130],
    ["Italian Marble Skirting/Border 1–11 inches", 110, 1],
    ["Italian Marble Wall Fixing", 160],
    ["Italian Marble Wall Border 1–11 inches", 190, 1],
    ["Indian Marble Floor Fixing", 70],
    ["Indian Marble Skirting/Border 1–11 inches", 70, 1],
    ["Wash Basin Counter Fixing", 1000, 1],
    ["Granite Kitchen Platform", 900],
    ["Ceramic Tile Wall Fixing", 45],
    ["Vitrified Tile Floor Fixing 2×2", 40],
    ["Vitrified Tile Floor Fixing 32×32", 45],
    ["Vitrified Tile Wall Fixing 2×4", 60],
    ["Tile Floor Fixing 2×4", 50],
    ["Special Imported Tile Fixing", 80],
    ["Granite Floor Fixing", 80],
    ["Granite Wall Fixing", 100],
    ["Composite Window/Door Frame Fixing", 160, 1],
    ["Electrical and Shower Point Hole Cutting", 60, 5],
    ["Floor Tile Fixing 2.6×5", 45],
    ["Floor Tile Fixing 6×4", 60],
    ["Floor Tile Fixing 4×8", 80],
    ["Wall Tile Fixing 6×4", 80],
    ["Wall Tile Fixing 8×4", 100],
    ["Brick Wall Jaali", 150],
    ["Brick Wall Tiles", 120],
    ["Wooden Flooring Tiles 200×1200mm", 60, 1],
    ["Wooden Wall Tiles 200×1200mm", 80, 1],
    ["Epoxy Grouting", 20],
    ["Hard Base Flooring", 25],
    ["Tile V-Groove", 30, 1],
    ["Tile 45-Degree Cutting", 60, 1],
  ],
  Moulding: [
    ["Italian Full-Round Moulding", 50, 1],
    ["Italian Half-Round Moulding", 40, 1],
    ["Single-Step Half-Round Moulding", 40, 1],
    ["Two-Step Moulding", 50, 1],
    ["Double Patti", 80, 1],
    ["Double Patti Full-Round", 80, 1],
    ["Gola/Galta", 350, 1],
    ["V-Groove Moulding", 50, 1],
    ["Chamfering", 40, 1],
  ],
  Polishing: [
    ["Italian Marble Diamond Floor Polishing", 60],
    ["Italian Marble Skirting Polishing", 60, 1],
    ["Indian Marble Floor Polishing", 30],
    ["Italian Marble Wall Polishing", 90],
    ["Indian Marble Wall Polishing", 40],
    ["Half/Full Moulding Polishing", 40],
    ["Galta Polishing", 150, 1],
    ["Granite Moulding Polishing", 30, 1],
    ["Granite Double Patti Polishing", 50, 1],
    ["V-Groove Polishing", 30, 1],
  ],
};
export const services = Object.entries(groups)
  .flatMap(([category, rows]) =>
    rows.map(([name, price, index = 0]) => ({
      category,
      name,
      rate: String(price),
      unit: units[index],
      active: true,
      labour: true,
    })),
  )
  .map((s, i) => ({ ...s, id: `ref-${i + 1}` }));
export const presets = [
  "All base rates apply to ground-floor work.",
  "Extra labour for higher floors is charged at agreed rates.",
  "25% advance is due before work begins.",
  "Weekly payment of ₹_____ is due every Friday.",
  "Rates are valid until the validity date shown above.",
  "The customer will supply materials.",
  "The customer will arrange electricity and water.",
  "The site must be ready before work begins.",
  "The customer will arrange transportation.",
  "Timeline: _____ days from site handover.",
  "Additional work requires written approval.",
  "Final billing is based on actual agreed measurements.",
];
export const extras = [
  "Transportation",
  "Loading and unloading",
  "Materials",
  "Scaffolding",
  "Surface preparation",
  "Site visit",
  "Custom",
];
export const today = (days = 0) => new Date(Date.now() + 19800000 + days * 86400000).toISOString().slice(0, 10);
export const sampleCustomers = [
  { id: "cust-sample-1", name: "Rajesh Sharma", mobile: "9812345601", address: "B-14, Sector 21, Noida, Uttar Pradesh" },
  { id: "cust-sample-2", name: "Priya Mehta", mobile: "9823456702", address: "12 Shanti Nagar, Andheri East, Mumbai" },
  { id: "cust-sample-3", name: "Amit Verma", mobile: "9934567803", address: "Plot 45, Vijay Nagar, Indore, Madhya Pradesh" },
  { id: "cust-sample-4", name: "Sunita Reddy", mobile: "9845678904", address: "8-2-120, Banjara Hills, Hyderabad" },
];
export function initial(user) {
  return {
    services,
    customers: [],
    confirmed: false,
    profile: {
      owner: user.name || "",
      mobile: user.mobile || "",
      template: "Modern",
      accent: "#f34312",
      terms: presets.map((text) => ({ text, selected: false })),
    },
    settings: { prefix: "QT", days: "30", step: "10", basement: "0", floors: false },
  };
}
export function newQuote(book) {
  return {
    customer: {},
    site: {},
    date: today(),
    valid: today(Number(book.settings.days)),
    items: [],
    charges: [],
    profile: book.profile,
    settings: book.settings,
    discountType: "%",
    discount: "0",
    tax: "Off",
    gst: "0",
    round: "0",
  };
}
const sampleJobs = [
  ["cust-sample-1", { name: "Sharma Residence", address: "B-14, Sector 21", city: "Noida", pin: "201301", type: "Villa flooring" },
    [["Italian Marble Floor Fixing", 1800], ["Italian Marble Skirting/Border 1–11 inches", 600], ["Italian Marble Diamond Floor Polishing", 1800]], "5"],
  ["cust-sample-2", { name: "Mehta Apartment 402", address: "12 Shanti Nagar, Andheri East", city: "Mumbai", pin: "400069", type: "Apartment tiling" },
    [["Vitrified Tile Floor Fixing 32×32", 2200], ["Wall Tile Fixing 6×4", 900]], "0"],
  ["cust-sample-3", { name: "Verma Farmhouse", address: "Plot 45, Vijay Nagar", city: "Indore", pin: "452010", type: "Granite work" },
    [["Granite Floor Fixing", 1500], ["Granite Kitchen Platform", 120], ["Granite Moulding Polishing", 400]], "0"],
  ["cust-sample-4", { name: "Reddy Villa", address: "8-2-120, Banjara Hills", city: "Hyderabad", pin: "500034", type: "Wall cladding" },
    [["Italian Marble Wall Fixing", 800], ["Italian Marble Wall Border 1–11 inches", 300]], "3"],
];
export function sampleQuotes(book) {
  return sampleJobs.map(([customerId, site, lines, discount]) => ({
    ...newQuote(book),
    customer: { ...book.customers.find((c) => c.id === customerId) },
    site,
    items: lines.map(([name, qty]) => ({ ...book.services.find((s) => s.name === name), qty: String(qty) })),
    discount,
  }));
}
