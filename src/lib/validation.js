export function normaliseMobile(value = "") {
  let d = String(value).replace(/\D/g, "");
  if (d.length > 10 && d.startsWith("91")) d = d.slice(2);
  if (d.length > 10 && d.startsWith("0")) d = d.slice(1);
  return d.slice(0, 10);
}

export function validateMobile(value) {
  const d = normaliseMobile(value);
  if (!d) return "Enter your mobile number";
  if (d.length < 10) return "Enter all 10 digits";
  if (!/^[6-9]/.test(d)) return "Indian mobile numbers start with 6, 7, 8 or 9";
  return null;
}

export function validateOtp(value, length = 6) {
  const d = String(value).replace(/\D/g, "");
  if (d.length !== length) return `Enter the ${length}-digit code`;
  return null;
}

export const IFSC_PATTERN = /^[A-Z]{4}0[A-Z0-9]{6}$/;

export function validateIfsc(value = "") {
  const v = value.trim().toUpperCase();
  if (!v) return "Enter the IFSC code";
  if (!IFSC_PATTERN.test(v)) return "IFSC has 11 characters, like HDFC0001234";
  return null;
}

export function validateAccountNumber(value = "") {
  const d = value.replace(/\s/g, "");
  if (!d) return "Enter the account number";
  if (!/^\d+$/.test(d)) return "Use digits only";
  if (d.length < 9 || d.length > 18) return "Account numbers have 9 to 18 digits";
  return null;
}

export function validateAccountHolder(value = "") {
  const v = value.trim();
  if (!v) return "Enter the name on the account";
  if (v.length < 3) return "Enter the full name";
  if (!/^[A-Za-z .'-]+$/.test(v)) return "Use letters only";
  return null;
}

export const UPI_PATTERN = /^[a-zA-Z0-9._-]{2,256}@[a-zA-Z][a-zA-Z0-9]{1,63}$/;

export function validateUpi(value = "") {
  const v = value.trim();
  if (!v) return "Enter your UPI ID";
  if (!UPI_PATTERN.test(v)) return "UPI IDs look like name@bank";
  return null;
}

export function validateRedeemAmount(amount, { available, min = 0, max = Infinity }) {
  const n = Number(amount);
  if (!amount || !Number.isFinite(n) || n <= 0) return "Enter points to redeem";
  if (!Number.isInteger(n)) return "Use whole points";
  if (n > available) return "That is more than your available points";
  if (n < min) return `Minimum redemption is ${min.toLocaleString("en-IN")} points`;
  if (n > max) return `Maximum per request is ${max.toLocaleString("en-IN")} points`;
  return null;
}
