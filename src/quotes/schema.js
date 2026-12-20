import { z } from "zod";
import { TEMPLATE_IDS } from "./templates.js";
import { decimal, price, requireValue } from "./pricing.js";
const text = z.string().max(240),
  note = z.string().max(1400),
  flag = z.boolean(),
  id = z.string().regex(/^[\w-]{1,80}$/);
const fields = (keys) => Object.fromEntries(keys.split(" ").map((k) => [k, text]));
const flags = (keys) => Object.fromEntries(keys.split(" ").map((k) => [k, flag]));
const image = z
  .string()
  .max(1400000)
  .regex(/^(?:data:image\/(?:webp|png|jpeg);base64,[A-Za-z0-9+/]+=*)?$/);
const customer = z
  .object({ id, ...fields("name mobile whatsapp email address"), archived: flag, internal: note })
  .partial();
const service = z
  .object({
    id,
    ...fields("name category unit rate updated recent"),
    description: note,
    ...flags("labour favourite active"),
  })
  .partial();
const profile = z
  .object({
    ...fields(
      "business owner tagline mobile alternate whatsapp email address website gstin registration bank account ifsc upi payment advance footer logoPosition logoSize header table group",
    ),
    ...flags("hideBusiness hidePayment hideGST hideSignature hideTerms customerSign architectSign"),
    logo: image,
    signature: image,
    stamp: image,
    accent: z.string().regex(/^#[0-9a-f]{6}$/i),
    template: z.enum(TEMPLATE_IDS),
    terms: z.array(z.object({ text: note, selected: flag })).max(100),
  })
  .partial()
  .required({ terms: true, template: true, accent: true });
const settings = z
  .object({ prefix: text, days: text, step: text, basement: text, floors: flag, fixed: flag.optional() })
  .catchall(text);
const measurement = z
  .object(fields("room system length lengthPart width widthPart count doors windows kind"))
  .partial();
const item = service
  .extend({
    ...fields("key qty room area floor override waste"),
    notes: note,
    ...flags("taxable exclude"),
    rows: z.array(measurement).max(150).optional(),
  })
  .partial();
export const quoteSchema = z.object({
  customer,
  site: z.object({ ...fields("name address city pin type architect"), notes: note }).partial(),
  date: text,
  valid: text,
  pending: z.array(id).max(3000).optional(),
  items: z.array(item).max(500),
  charges: z.array(z.object({ name: text, amount: text, taxable: flag })).max(100),
  profile,
  settings,
  discountType: z.enum(["%", "₹"]),
  discount: text,
  tax: z.enum(["Off", "Inclusive", "Exclusive"]),
  gst: text,
  round: text,
  revision: z.number().int().min(0).optional(),
  parent: text.optional(),
});
export const bookSchema = z.object({
  services: z.array(service.required({ id: true, name: true, unit: true, category: true, rate: true })).max(3000),
  customers: z.array(customer.required({ id: true, name: true })).max(10000),
  settings,
  profile,
  confirmed: flag,
});
function contact(c) {
  if (c.email) requireValue(z.email().safeParse(c.email).success, "Enter a valid email address.");
  for (const k of ["mobile", "whatsapp", "alternate"])
    if (c[k])
      requireValue(/^(?:\+?91)?[6-9]\d{9}$/.test(c[k].replace(/[ -]/g, "")), `Enter a valid Indian ${k} number.`);
}
export function checkBook(b) {
  requireValue(/^[a-z\d]{1,12}$/i.test(b.settings.prefix), "Use 1–12 letters or digits for the prefix.");
  requireValue(/^\d{1,3}$/.test(b.settings.days), "Enter validity in days.");
  contact(b.profile);
  requireValue(
    b.profile.terms.every((x) => !x.selected || x.text.trim()),
    "Enter a condition or uncheck it.",
  );
  for (const [k, v] of Object.entries(b.settings))
    if (/^(step|basement|floor\d+)$/.test(k)) decimal(v, "Floor charge");
  decimal(b.profile.advance ?? 0, "Advance", 2, 100);
  for (const list of [b.services, b.customers])
    requireValue(new Set(list.map((x) => x.id)).size === list.length, "Duplicate record.");
  for (const s of b.services) {
    requireValue(s.name.trim() && s.unit.trim() && s.category.trim(), "Enter service, category and unit.");
    decimal(s.rate, "Rate");
  }
  for (const c of b.customers) {
    requireValue(c.name.trim(), "Enter customer name.");
    contact(c);
  }
}
export function validate(q, rateCard = false) {
  requireValue(q.profile.business?.trim(), "Enter your business name under Branding.");
  contact(q.profile);
  requireValue(q.items.length, "Select at least one service.");
  for (const i of q.items) {
    requireValue(i.name?.trim() && i.unit?.trim(), "Enter service names and units.");
    decimal(i.rate, "Rate");
  }
  requireValue(
    q.profile.terms.every((x) => !x.selected || x.text.trim()),
    "Enter a condition or uncheck it.",
  );
  if (rateCard) {
    requireValue(z.iso.date().safeParse(q.date).success, "Invalid rate card date.");
    return;
  }
  customerCheck(q);
  requireValue(
    q.charges.every((c) => c.name.trim()),
    "Name each additional charge.",
  );
  return price(q);
}
export function customerCheck(q) {
  requireValue(q.customer.name?.trim(), "Enter the customer name.");
  contact(q.customer);
  requireValue(!q.site.pin || /^[1-9]\d{5}$/.test(q.site.pin), "Enter a six-digit PIN code.");
  requireValue(
    z.iso.date().safeParse(q.date).success && z.iso.date().safeParse(q.valid).success && q.valid >= q.date,
    "Check quotation and validity dates.",
  );
}
