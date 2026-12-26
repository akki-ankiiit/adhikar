// One list shared by the picker, validation and the PDF renderer.
export const TEMPLATES = [
  { id: "Modern", note: "Clean with an accent bar" },
  { id: "Corporate", note: "Dark header band" },
  { id: "Bold", note: "Full colour header" },
  { id: "Elegant", note: "Serif and fine lines" },
  { id: "Classic", note: "Traditional ruled table" },
  { id: "Marble", note: "Soft cards and tints" },
  { id: "Compact", note: "Dense, for long lists" },
  { id: "Minimal", note: "Black and white" },
  { id: "Studio", note: "Big type, Swiss grid" },
  { id: "Sidebar", note: "Accent edge on every page" },
  { id: "Ribbon", note: "Colour tag and pill total" },
  { id: "Luxe", note: "Black and gold, serif" },
];
export const TEMPLATE_IDS = TEMPLATES.map((t) => t.id);
