export const TIME_ZONE = "Asia/Kolkata";

const intFormat = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });

export function formatNumber(value) {
  if (value == null || Number.isNaN(value)) return "—";
  return intFormat.format(Math.round(value));
}

export function formatPoints(value, { unit = false } = {}) {
  const n = formatNumber(value);
  return unit ? `${n} points` : n;
}

export function formatRupees(value) {
  if (value == null || Number.isNaN(value)) return "—";
  return `₹${intFormat.format(Math.round(value))}`;
}

export function formatSigned(value) {
  const sign = value > 0 ? "+" : value < 0 ? "−" : "";
  return `${sign}${formatNumber(Math.abs(value))}`;
}

const dateFormat = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: TIME_ZONE,
});
const shortDateFormat = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  timeZone: TIME_ZONE,
});
const timeFormat = new Intl.DateTimeFormat("en-IN", {
  hour: "numeric",
  minute: "2-digit",
  timeZone: TIME_ZONE,
});

export function formatDate(iso, { short = false } = {}) {
  if (!iso) return "—";
  return (short ? shortDateFormat : dateFormat).format(new Date(iso));
}

export function formatTime(iso) {
  return iso ? timeFormat.format(new Date(iso)) : "";
}

export function formatDateTime(iso) {
  return iso ? `${formatDate(iso)}, ${formatTime(iso)}` : "—";
}

export function formatDateRange(start, end) {
  if (!start || !end) return "To be announced";
  return `${formatDate(start, { short: true })} – ${formatDate(end)}`;
}

/** Calendar-day key in IST, used for "today" comparisons */
export function istDayKey(date) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE }).format(new Date(date));
}

export function relativeDay(iso, now = Date.now()) {
  const a = istDayKey(iso);
  const b = istDayKey(now);
  if (a === b) return "Today";
  const y = istDayKey(now - 86400000);
  if (a === y) return "Yesterday";
  return formatDate(iso);
}

export function maskAccount(number = "") {
  const digits = String(number).replace(/\s/g, "");
  return digits.length <= 4 ? digits : `•••• ${digits.slice(-4)}`;
}

export function maskUpi(id = "") {
  const [name, handle] = String(id).split("@");
  if (!handle) return id;
  const visible = name.slice(0, 2);
  return `${visible}${"•".repeat(Math.max(2, name.length - 2))}@${handle}`;
}

export function maskMobile(mobile = "") {
  const d = String(mobile).replace(/\D/g, "").slice(-10);
  return d.length === 10 ? `+91 ${d.slice(0, 2)}••• ••${d.slice(7)}` : mobile;
}

export function initials(name = "") {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join("");
}

export function greetingFor(date = new Date()) {
  const hour = Number(
    new Intl.DateTimeFormat("en-IN", { hour: "numeric", hour12: false, timeZone: TIME_ZONE }).format(date),
  );
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}
