import Decimal from "decimal.js";
const D = Decimal.clone({ precision: 40 });
export function requireValue(ok, message) {
  if (!ok) throw new Error(message);
}
export function decimal(n, label = "Amount", places = 2, max = 999999999) {
  requireValue(
    new RegExp(`^\\d{1,9}(?:\\.\\d{1,${places}})?$`).test(String(n)) && Number(n) <= max,
    `${label}: enter a number from 0 to ${max} with up to ${places} decimal places.`,
  );
  return new D(n);
}
const percent = (n, label) => decimal(n, label, 2, 100);
const paise = (n) => n.times(100).round();
export const amount = (n, label) => paise(decimal(n, label));
const formatter = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 });
export const money = (p) => `₹${formatter.format(p / 100)}`;
export function floorRate(item, settings) {
  const floor = Number(item.floor || 0);
  requireValue(
    /^-?\d+$/.test(item.floor || 0) && Number.isInteger(floor) && floor >= -1 && floor <= 200,
    "Enter a floor between -1 and 200.",
  );
  if (!settings.floors || !item.labour || item.exclude) return "0";
  return (
    item.override ||
    (floor < 0
      ? settings.basement
      : (settings["floor" + floor] ?? decimal(settings.step, "Floor increment").times(floor).toString()))
  );
}
export function line(item, settings) {
  const qty = decimal(item.qty, "Quantity", 4);
  requireValue(qty.gt(0), "Enter a quantity greater than zero.");
  const base = amount(item.rate, "Unit rate").times(qty).round();
  const rate = decimal(floorRate(item, settings), "Floor charge");
  const extra = settings.fixed ? paise(rate) : base.times(rate).div(100).round();
  const total = base.plus(extra);
  requireValue(total.lte(9999999999999), "Item amount too large.");
  return { base: +base, extra: +extra, total: +total };
}
// Monetary outputs are integer paise. Allocate discounts pro rata before computing GST.
export function price(q) {
  let base = 0,
    extra = 0,
    charges = 0,
    taxable = 0;
  const lines = q.items.map((item, i) => {
    try {
      const l = line(item, q.settings);
      base += l.base;
      extra += l.extra;
      if (item.taxable !== false) taxable += l.total;
      return l;
    } catch (e) {
      throw new Error(`Item ${i + 1}: ${e.message}`);
    }
  });
  const additions = q.charges.map((c) => {
    const a = +amount(c.amount, "Additional charge");
    charges += a;
    if (c.taxable !== false) taxable += a;
    return a;
  });
  const gross = base + extra + charges;
  requireValue(gross <= 9999999999999, "Quotation amount too large.");
  const discount =
    q.discountType === "%"
      ? +percent(q.discount, "Discount").times(gross).div(100).round()
      : +amount(q.discount, "Discount");
  requireValue(discount <= gross, "Discount exceeds subtotal.");
  const net = gross - discount;
  const gst = q.tax === "Off" ? new D(0) : percent(q.gst, "GST");
  const tax = +gst
    .times(taxable)
    .times(net)
    .div(gross || 1)
    .div(q.tax === "Inclusive" ? gst.plus(100) : 100)
    .round();
  const round = 0;
  const total = net + (q.tax === "Exclusive" ? tax : 0) + round;
  const advance = +percent(q.profile.advance ?? "0", "Advance")
    .times(total)
    .div(100)
    .round();
  return {
    lines,
    additions,
    base,
    extra,
    charges,
    discount,
    tax,
    round,
    total,
    advance,
    balance: total - advance,
  };
}
export function summary(p, q) {
  return [
    ["Service subtotal", p.base],
    ["Floor labour", p.extra],
    ["Additional charges", p.charges],
    ["Discount", -p.discount],
    [q.tax === "Off" ? "GST" : `GST ${q.gst}% (${q.tax})`, p.tax],
    ["Round-off", p.round],
    ["Grand total", p.total],
    ["Advance payable", p.advance],
    ["Remaining balance", p.balance],
  ];
}
