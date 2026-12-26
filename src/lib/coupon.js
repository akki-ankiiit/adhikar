// Printed codes may be grouped when typed or copied from a message.
export function couponCode(value) {
  const text = value.trim().toUpperCase();
  const compact = text.replace(/[\s\u200b\u2010-\u2015-]/g, "");
  if (/^ADH-[A-Z0-9]{3}-[A-Z0-9]{4}$/.test(text)) return text;
  if (/^ADHK\d0[A-Z0-9]{4}$/.test(compact)) return `ADH-${compact.slice(3, 6)}-${compact.slice(6)}`;
  return /^[A-Z0-9]{10}$/.test(compact) ? compact : text;
}
