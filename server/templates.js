import { money, summary, amount } from "../src/quotes/pricing.js";
import { base, themes } from "./themes.js";
const escape = (s) =>
  String(s ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const join = (...values) => values.filter(Boolean).map(escape).join(" · ");
const small =
  "Zero One Two Three Four Five Six Seven Eight Nine Ten Eleven Twelve Thirteen Fourteen Fifteen Sixteen Seventeen Eighteen Nineteen".split(
    " ",
  );
function words(n) {
  if (n < 20) return small[n];
  for (const [size, unit] of [
    [1e7, "Crore"],
    [1e5, "Lakh"],
    [1000, "Thousand"],
    [100, "Hundred"],
    [10, ""],
  ])
    if (n >= size) {
      const first =
        size === 10
          ? "__ Twenty Thirty Forty Fifty Sixty Seventy Eighty Ninety".split(" ")[Math.floor(n / 10) - 1]
          : `${words(Math.floor(n / size))} ${unit}`;
      return first + (n % size ? " " + words(n % size) : "");
    }
}
const date = (value) => value.split("-").reverse().join("/");
const img = (src, h) => (src ? `<img src="${escape(src)}" style="height:${h}px">` : "");
const paragraph = (s) => (s ? `<p>${escape(s)}</p>` : "");
export function documentHTML(q, number, p, fonts) {
  const b = q.profile,
    c = q.customer,
    s = q.site,
    rate = !number;
  const contact = join(b.mobile, b.alternate, b.whatsapp, b.email, b.website);
  const groups = new Map();
  q.items.forEach((i, n) => {
    const key =
      b.group === "floor"
        ? `Floor ${i.floor || 0}`
        : ["category", "room", "area"].includes(b.group)
          ? i[b.group] || "Other"
          : "";
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push({ i, n });
  });
  let serial = 0;
  const rows = Array.from(
    groups,
    ([label, items]) =>
      (label ? `<tr class="group"><td colspan="${rate ? 4 : 6}">${escape(label)}</td></tr>` : "") +
      items
        .map(({ i, n }) => {
          const l = p?.lines[n];
          const details = rate
            ? ""
            : join(
                i.room,
                i.area,
                i.floor && `Floor ${i.floor}`,
                l.extra && `Base ${money(l.base)} + floor labour ${money(l.extra)}`,
              );
          return `<tr><td>${++serial}</td><td><b>${escape(i.name)}</b>${paragraph(i.description)}${paragraph(details)}${rate ? "" : paragraph(i.notes)}</td><td>${escape(i.unit)}</td>${rate ? "" : `<td>${escape(i.qty)}</td>`}<td>${money(+amount(i.rate))}</td>${rate ? "" : `<td>${money(l.total)}</td>`}</tr>`;
        })
        .join(""),
  ).join("");
  const footer = [b.footer, !b.hideBusiness && b.mobile, !b.hideBusiness && b.email]
    .filter(Boolean)
    .join(" · ")
    .slice(0, 100);
  const footerContent = Array.from(footer, (x) => "\\" + x.codePointAt(0).toString(16) + " ").join("");
  const logo = img(b.logo, { Small: 42, Large: 96 }[b.logoSize] || 66);
  const lum = (hex) => {
    const [r, g, bl] = [1, 3, 5]
      .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
      .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const onAccent = lum(b.accent) > 0.4 ? "#111" : "#fff";
  const tableStyle =
    b.table === "Grid"
      ? "td,th{border:1px solid #aaa}"
      : b.table === "Striped"
        ? "tbody tr:nth-child(even) td{background:#f5f5f5}"
        : "";
  const template = themes[b.template] ? b.template : "Modern";
  const lines = summary(p || { base: 0 }, q);
  const totals = rate
    ? ""
    : lines
        .filter(
          ([k, v]) =>
            v || ["Grand total", "Service subtotal"].includes(k) || (k === "Remaining balance" && p.advance),
        )
        .flatMap(([k, v]) =>
          k === "Additional charges" && q.charges.length
            ? q.charges.map((a, i) => ["tl", a.name, p.additions[i]])
            : [[k === "Grand total" ? "grand" : "tl", k, v]],
        )
        .map(([kind, k, v]) =>
          kind === "grand"
            ? `<div class="grand"><span>${escape(k)}</span><b>${money(v)}</b></div>`
            : `<div class="tl"><span>${escape(k)}</span><b>${money(v)}</b></div>`,
        )
        .join("");
  const words_ = rate
    ? ""
    : `Rupees ${words(Math.floor(p.total / 100))}${p.total % 100 ? " and " + words(p.total % 100) + " Paise" : ""} Only`;
  const meta = rate
    ? `<dl class="meta"><div><dt>Date</dt><dd>${date(q.date)}</dd></div></dl>`
    : `<dl class="meta"><div><dt>Quotation no.</dt><dd>${escape(number)}</dd></div>${q.revision ? `<div><dt>Revision</dt><dd>${q.revision}</dd></div>` : ""}<div><dt>Date</dt><dd>${date(q.date)}</dd></div><div><dt>Valid until</dt><dd>${date(q.valid)}</dd></div></dl>`;
  const payment = [b.bank, b.account, b.ifsc, b.upi].filter(Boolean);
  return `<!doctype html><meta charset="utf-8"><style>${fonts}${base}
 @page{@bottom-left{content:'${footerContent}';font:10px DM,Indic;color:#555}@bottom-right{content:'Page ' counter(page) ' / ' counter(pages);font:10px DM;color:#555}}
 body{--accent:${b.accent};--on-accent:${onAccent}}
 .hd{flex-direction:${b.header === "Stacked" ? "column" : b.logoPosition === "Right" ? "row-reverse" : "row"};text-align:${b.header === "Stacked" ? "center" : "left"}}
 ${themes[template]}${tableStyle}</style>
 <body class="t-${template.toLowerCase()}">
 <header class="hd">${logo}<div class="who"><h1>${escape(b.business)}</h1>${b.tagline ? `<p class="tag">${escape(b.tagline)}</p>` : ""}${b.hideBusiness ? "" : paragraph(b.owner) + paragraph(b.address) + paragraph(contact) + paragraph(b.registration)}${!b.hideGST && b.gstin ? paragraph("GSTIN: " + b.gstin) : ""}</div></header>
 <section class="docinfo"><h2>${rate ? "SERVICE RATE CARD" : "QUOTATION"}</h2>${meta}</section>
 ${rate ? "" : `<section class="parties"><div class="party"><small>Prepared for</small><b>${escape(c.name)}</b>${paragraph(c.address)}<p>${join(c.mobile, c.whatsapp, c.email)}</p></div><div class="party"><small>Project</small><b>${escape(s.name)}</b><p>${join(s.type, s.address, s.city, s.pin)}</p>${s.architect ? paragraph("Designer: " + s.architect) : ""}</div></section>${paragraph(s.notes)}`}
 <table><thead><tr><th width="5%">#</th><th>Service description</th><th width="11%">Unit</th>${rate ? "" : '<th width="11%">Qty</th>'}<th width="17%">Rate</th>${rate ? "" : '<th width="19%">Amount</th>'}</tr></thead><tbody>${rows}</tbody></table>
 ${rate ? "" : `<section class="totals"><div class="tbox">${totals}</div><p class="words">${words_}</p></section>`}
 ${b.hidePayment || (!b.payment && !payment.length) ? "" : `<section class="pay"><small>Payment</small>${b.payment ? paragraph(b.payment) : ""}${payment.length ? `<p>${join(...payment)}</p>` : ""}</section>`}
 ${
   !b.hideTerms && b.terms.some((x) => x.selected)
     ? `<h3>Terms and conditions</h3><ol>${b.terms
         .filter((x) => x.selected)
         .map((x) => `<li>${escape(x.text)}</li>`)
         .join("")}</ol>`
     : ""
 }
 <section class="sign">${!rate && b.customerSign ? "<div><p>Customer</p></div>" : ""}${!rate && b.architectSign ? "<div><p>Architect / Designer</p></div>" : ""}${b.hideSignature ? "" : `<div>${img(b.signature, 60)}${img(b.stamp, 60)}<p>${escape(b.owner || b.business)} · Authorised signatory</p></div>`}</section>`;
}
