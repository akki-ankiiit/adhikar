import { tr } from "./i18n.js";

export function normaliseMobile(value = "") {
  let d = String(value).replace(/\D/g, "");
  if (d.length > 10 && d.startsWith("91")) d = d.slice(2);
  if (d.length > 10 && d.startsWith("0")) d = d.slice(1);
  return d.slice(0, 10);
}

export function validateMobile(value) {
  const d = normaliseMobile(value);
  if (!d) return tr("Enter your mobile number");
  if (d.length < 10) return tr("Enter all 10 digits");
  if (!/^[6-9]/.test(d)) return tr("Indian mobile numbers start with 6, 7, 8 or 9");
  return null;
}

export function validateOtp(value, length = 6) {
  const d = String(value).replace(/\D/g, "");
  if (d.length !== length) return tr("Enter the {length}-digit code", { length });
  return null;
}

export const IFSC_PATTERN = /^[A-Z]{4}0[A-Z0-9]{6}$/;

export function validateIfsc(value = "") {
  const v = value.trim().toUpperCase();
  if (!v) return tr("Enter the IFSC code");
  if (!IFSC_PATTERN.test(v)) return tr("IFSC has 11 characters, like HDFC0001234");
  return null;
}

export function validateAccountNumber(value = "") {
  const d = value.replace(/\s/g, "");
  if (!d) return tr("Enter the account number");
  if (!/^\d+$/.test(d)) return tr("Use digits only");
  if (d.length < 9 || d.length > 18) return tr("Account numbers have 9 to 18 digits");
  return null;
}

export function validateAccountHolder(value = "") {
  const v = value.trim();
  if (!v) return tr("Enter the name on the account");
  if (v.length < 3) return tr("Enter the full name");
  if (!/^[A-Za-z .'-]+$/.test(v)) return tr("Use letters only");
  return null;
}

export const UPI_PATTERN = /^[a-zA-Z0-9._-]{2,256}@[a-zA-Z][a-zA-Z0-9]{1,63}$/;

export function validateUpi(value = "") {
  const v = value.trim();
  if (!v) return tr("Enter your UPI ID");
  if (!UPI_PATTERN.test(v)) return tr("UPI IDs look like name@bank");
  return null;
}

export function validateRedeemAmount(amount, { available, min = 0, max = Infinity }) {
  const n = Number(amount);
  if (!amount || !Number.isFinite(n) || n <= 0) return tr("Enter points to redeem");
  if (!Number.isInteger(n)) return tr("Use whole points");
  if (n > available) return tr("That is more than your available points");
  if (n < min) return tr("Minimum redemption is {min} points", { min: min.toLocaleString("en-IN") });
  if (n > max) return tr("Maximum per request is {max} points", { max: max.toLocaleString("en-IN") });
  return null;
}
