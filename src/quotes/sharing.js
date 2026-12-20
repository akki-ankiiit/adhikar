import { money } from "./pricing.js";
export function documentFile(blob, q, number) {
  const stem = [q.profile.business, q.customer.name, number || "Rates"]
    .filter(Boolean)
    .map((x) => x.replace(/[^\p{L}\p{M}\d-]+/gu, "").slice(0, 32))
    .join("_");
  return new File([blob], stem + ".pdf", { type: "application/pdf" });
}
export function download(file) {
  const url = URL.createObjectURL(file);
  const a = document.createElement("a");
  a.href = url;
  a.download = file.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
export function message(q, number, total) {
  return [
    number
      ? `Hello ${q.customer.name}, here is quotation ${number}${q.site.name ? " for " + q.site.name : ""}. Total: ${money(total)}. Valid until ${q.valid}.`
      : "Service rate card",
    q.profile.business,
    q.profile.mobile,
    q.profile.email,
  ]
    .filter(Boolean)
    .join("\n");
}
export async function sendFile(file, text, phone, whatsapp) {
  if (navigator.share && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], text, title: file.name });
      return true;
    } catch (e) {
      if (e.name === "AbortError") return false;
    }
  }
  if (whatsapp) {
    const digits = phone?.replace(/\D/g, "") || "";
    window.open(
      `https://wa.me/${digits.length === 10 ? "91" : ""}${digits}?text=${encodeURIComponent(text)}`,
      "_blank",
      "noopener",
    );
  }
  download(file);
  return null;
}
export function printPDF(file) {
  const frame = document.createElement("iframe");
  frame.src = URL.createObjectURL(file);
  frame.style.cssText = "width:0;height:0;position:fixed;border:0";
  frame.onload = () => {
    try {
      frame.contentWindow.print();
    } catch {
      download(file);
    }
  };
  document.body.append(frame);
  setTimeout(() => {
    URL.revokeObjectURL(frame.src);
    frame.remove();
  }, 120000);
}
