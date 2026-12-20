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
];
export const TEMPLATE_IDS = TEMPLATES.map((t) => t.id);
