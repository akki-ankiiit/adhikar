// Shared print rules plus one block per template. Templates differ in structure and type, not just colour.
export const base = `
@page{size:A4;margin:15mm 14mm 19mm}
*{box-sizing:border-box}
body{margin:0;color:var(--ink);font:13px/1.5 DM,Indic,sans-serif;overflow-wrap:anywhere;--ink:#19202b;--muted:#5b6472;--line:#dfe3e8;--tint:#f4f6f8}
h1,h2,h3,p,dl,dd,ol{margin:0}
p{white-space:pre-wrap;font-size:12px;margin-top:3px}
img{max-width:160px;object-fit:contain}
section{margin:18px 0;break-inside:avoid}
.hd{display:flex;gap:16px;align-items:center}
.hd .who{flex:1;min-width:0}
h1{font-size:25px;line-height:1.2;font-weight:700}
.tag{color:var(--muted)}
.docinfo{display:flex;align-items:flex-end;justify-content:space-between;gap:16px}
h2{font-size:20px;line-height:1.2;font-weight:700;letter-spacing:.08em}
.meta{display:flex;flex-wrap:wrap;gap:8px 20px;justify-content:flex-end}
.meta dt{font-size:10px;letter-spacing:.06em;text-transform:uppercase;color:var(--muted)}
.meta dd{font-size:13px;font-weight:700}
.parties{display:flex;gap:16px;align-items:stretch}
.party{flex:1;min-width:0}
.party small{display:block;margin-bottom:4px;font-size:10px;letter-spacing:.08em;text-transform:uppercase;color:var(--muted);font-weight:700}
.party b{font-size:14px}
table{border-collapse:collapse;table-layout:fixed;width:100%;font-size:12px}
thead{display:table-header-group}
th,td{padding:8px 6px;border-bottom:1px solid var(--line);text-align:right;vertical-align:top}
th{font-size:10.5px;letter-spacing:.04em;font-weight:700}
th:nth-child(-n+3),td:nth-child(-n+3){text-align:left}
tr{break-inside:avoid}
td p{color:var(--muted);font-size:11px}
td b{font-weight:700}
.group td{font-weight:700;background:var(--tint);break-after:avoid}
.totals{display:flex;flex-direction:column;align-items:flex-end;gap:8px;break-inside:avoid}
.tbox{width:62%;min-width:240px}
.tl{display:flex;justify-content:space-between;gap:16px;padding:5px 10px;font-size:12.5px}
.tl span{color:var(--muted)}
.grand{display:flex;justify-content:space-between;align-items:baseline;gap:16px;margin-top:6px;padding:10px;font-size:17px;font-weight:700}
.grand b{font-size:21px}
.words{font-size:11.5px;color:var(--muted);text-align:right}
.pay{display:grid;gap:3px;padding:12px;background:var(--tint)}
.pay small{font-size:10px;letter-spacing:.08em;text-transform:uppercase;color:var(--muted);font-weight:700}
h3{break-after:avoid;margin:16px 0 4px;font-size:13px}
ol{padding-left:18px}li{white-space:pre-wrap;break-inside:avoid;font-size:12px;margin-top:3px}
.sign{display:flex;gap:16px;align-items:flex-end;text-align:center;margin-top:36px}
.sign>div{flex:1;min-width:0}
.sign p{border-top:1px solid var(--ink);padding-top:6px}
`;

export const themes = {
  Modern: `
.hd{padding-top:14px;border-top:6px solid var(--accent)}
h2{color:var(--accent)}
.meta>div{padding:6px 10px;background:var(--tint);border-radius:6px}
.party{padding-left:10px;border-left:3px solid var(--accent)}
th{background:var(--tint);color:var(--muted);text-transform:uppercase}
.grand{background:var(--accent);color:var(--on-accent);border-radius:8px}
`,
  Corporate: `
.hd{padding:18px 22px;background:#14263d;color:#fff;border-bottom:5px solid var(--accent);border-radius:4px}
.hd .tag,.hd p{color:#c8d2de}
h2{color:#14263d}
.meta>div{padding:6px 10px;background:var(--tint);border-radius:3px}
.party{padding:12px;background:var(--tint);border-radius:3px}
th{background:#14263d;color:#fff}
.group td{background:#e3e9f1}
.grand{background:#14263d;color:#fff;border-radius:3px;border-bottom:4px solid var(--accent)}
`,
  Bold: `
.hd{padding:22px 24px;background:var(--accent);color:var(--on-accent);border-radius:14px}
.hd .tag,.hd p{color:inherit;opacity:.85}
h1{font-size:28px}
.docinfo{margin-top:22px;align-items:flex-start;flex-direction:column;gap:10px}
h2{font-size:36px;letter-spacing:-.01em;line-height:1}
.meta{justify-content:flex-start;gap:8px 26px}
.meta dd{font-size:14px}
.party small{color:var(--accent)}
th{border-bottom:2px solid var(--accent);color:var(--accent);padding-bottom:6px}
.grand{background:var(--accent);color:var(--on-accent);margin-top:10px;font-size:18px;padding:12px}
.grand b{font-size:24px}
`,
  Elegant: `
body{--tint:#faf8f4}
h1,h2,h3,.grand b{font-family:Display,Indic,Georgia,serif;font-weight:400}
.hd{flex-direction:column;text-align:center;padding-bottom:14px;border-bottom:1px solid var(--accent)}
.hd::after{content:'';width:8px;height:8px;background:var(--accent);transform:rotate(45deg);margin:-4px auto -18px;position:relative;top:18px}
h1{font-size:30px;letter-spacing:.02em}
.docinfo{flex-direction:column;align-items:center;margin-top:26px;text-align:center}
h2{font-size:15px;letter-spacing:.32em;color:var(--accent);font-weight:400}
.meta{justify-content:center;gap:8px 26px}
.party small,.meta dt{letter-spacing:.18em}
.party{padding:0 4px}
th{border-block:1px solid var(--accent);font-weight:400;letter-spacing:.14em;text-transform:uppercase;color:var(--accent);padding-block:7px}
td{border-bottom-color:#e8e2d8}
.tl span{font-style:italic}
.grand{border-block:1px solid var(--accent);padding-inline:0;font-size:15px;font-weight:400;letter-spacing:.06em}
.grand b{font-size:26px;letter-spacing:0}
.pay{background:var(--tint);border:1px solid #e8e2d8}
`,
  Classic: `
h1,h2,h3{font-family:Display,Indic,Georgia,serif;font-weight:400}
.hd{flex-direction:column;text-align:center;padding:14px;border:3px double #222}
h1{font-size:29px;letter-spacing:.04em;text-transform:uppercase}
.docinfo{justify-content:center;flex-direction:column;align-items:center;margin-top:16px}
h2{font-size:20px;border-bottom:1px solid #222;padding:0 18px 3px;letter-spacing:.2em}
.meta{justify-content:center;gap:4px 24px}
.party{padding:10px;border:1px solid #222}
table{border:1px solid #222}
th,td{border:1px solid #888}
th{background:#ece9e2;text-transform:uppercase;letter-spacing:.08em;font-weight:700}
.tbox{border:1px solid #222}
.tl{border-bottom:1px solid #ddd}
.grand{border-top:3px double #222;margin-top:0;font-size:16px}
.pay{border:1px solid #222;background:transparent}
`,
  Marble: `
body{--tint:#f3f3ef;--line:#e5e5df}
.hd{padding:16px 18px;border-radius:14px;background:linear-gradient(120deg,#fafaf8 0%,#ecece6 55%,#f6f6f2 100%);border:1px solid var(--line);border-left:8px solid var(--accent)}
.meta>div{padding:8px 12px;border:1px solid var(--line);border-radius:10px;background:#fff}
h2{color:var(--ink)}
.party{padding:12px 14px;border:1px solid var(--line);border-radius:12px;background:#fff}
table{border-collapse:separate;border-spacing:0 4px}
th{color:var(--muted);text-transform:uppercase;border:0;padding-block:4px}
td{border:0;background:var(--tint)}
td:first-child{border-radius:10px 0 0 10px}td:last-child{border-radius:0 10px 10px 0}
.group td{background:transparent;color:var(--accent);padding-top:12px}
.tbox{padding:6px;border-radius:14px;background:var(--tint)}
.grand{background:color-mix(in srgb,var(--accent) 14%,#fff);color:var(--ink);border-radius:10px;border:1px solid color-mix(in srgb,var(--accent) 40%,#fff)}
.grand b{color:var(--accent)}
.pay{border-radius:12px}
`,
  Compact: `
body{font-size:11.5px;line-height:1.4}
p{font-size:11px}
h1{font-size:20px}
.hd{padding-bottom:8px;border-bottom:2px solid var(--accent)}
img{max-width:120px}
section{margin:12px 0}
.docinfo{align-items:center}
h2{font-size:16px;color:var(--accent)}
.meta dd{font-size:12px}
.parties{gap:10px}
.party{padding:8px 10px;border:1px solid var(--line)}
table{font-size:11px;border:1px solid var(--line)}
th,td{padding:4px 5px;border:1px solid var(--line)}
th{background:var(--tint)}
.tbox{width:55%}
.tl{padding:3px 8px;font-size:11.5px}
.grand{padding:7px 8px;font-size:14px;background:var(--tint);border-top:2px solid var(--accent)}
.grand b{font-size:17px}
.sign{margin-top:24px}
`,
  Minimal: `
body{--tint:#fff;--ink:#000;--muted:#444;--line:#bbb}
.hd{padding-bottom:14px;border-bottom:1px solid #000}
h1{font-size:23px}
h2{font-size:16px}
th{border-block:1px solid #000;text-transform:uppercase}
td{border-bottom-color:#ddd}
.group td{background:#fff;border-bottom:1px solid #000}
.tbox{border-top:1px solid #000}
.grand{border-block:1px solid #000;padding-inline:10px}
.pay{background:#fff;border:1px solid #bbb}
`,
  Studio: `
.hd{padding-bottom:12px;border-bottom:3px solid var(--ink)}
h1{font-size:22px}
.docinfo{flex-direction:column;align-items:flex-start;gap:12px;margin-top:22px}
h2{font-size:44px;line-height:1;letter-spacing:-.02em}
.meta{justify-content:flex-start;gap:8px 28px}
.meta dd{font-size:14px}
.party small{color:var(--accent)}
.party{padding-top:8px;border-top:1px solid var(--ink)}
th{border-bottom:2px solid var(--ink);text-transform:uppercase;padding-bottom:6px}
td{border-bottom-color:#e4e4e4}
.group td{background:transparent;color:var(--accent);border-bottom:1px solid var(--ink)}
.tbox{width:58%}
.grand{padding:12px 0;margin-top:8px;border-top:3px solid var(--ink);font-size:16px}
.grand b{font-size:30px;letter-spacing:-.02em;color:var(--accent)}
.pay{background:#fff;border:1px solid var(--ink)}
`,
  Sidebar: `
body{border-left:7px solid var(--accent);padding-left:14px;min-height:262mm}
.hd{padding-bottom:14px;border-bottom:1px solid var(--line)}
h2{color:var(--accent)}
.meta>div{padding-left:10px;border-left:3px solid var(--accent)}
.party{padding:12px;background:var(--tint);border-radius:6px}
th{border-bottom:2px solid var(--accent);color:var(--accent);text-transform:uppercase}
.grand{border-radius:6px;background:var(--tint);border-left:6px solid var(--accent);padding-left:12px}
.grand b{color:var(--accent)}
`,
  Ribbon: `
.hd{padding-bottom:14px}
.docinfo{flex-direction:column;align-items:stretch;gap:12px}
h2{align-self:flex-start;padding:8px 26px;background:var(--accent);color:var(--on-accent);border-radius:999px;font-size:17px;letter-spacing:.18em}
.meta{justify-content:flex-start;gap:8px 28px}
.party{padding:12px 14px;border:1px solid var(--line);border-top:4px solid var(--accent);border-radius:6px}
th{background:var(--accent);color:var(--on-accent);text-transform:uppercase}
th:first-child{border-radius:6px 0 0 6px}th:last-child{border-radius:0 6px 6px 0}
.grand{background:var(--accent);color:var(--on-accent);border-radius:999px;padding:12px 22px}
.pay{border-radius:8px}
`,
  Luxe: `
body{--gold:#c8a35a;--tint:#faf7f0;--line:#e9e1cf}
h1,h2,h3,.grand b{font-family:Display,Indic,Georgia,serif;font-weight:400}
.hd{padding:22px 24px;background:#141414;color:#f3ead7;border-bottom:3px solid var(--gold);border-radius:2px}
.hd .tag,.hd p{color:#b8ad95}
h1{font-size:30px;letter-spacing:.04em;color:var(--gold)}
h2{font-size:18px;letter-spacing:.3em;color:#141414}
.meta>div{padding:6px 10px;border:1px solid var(--gold)}
.party small{color:#9a7b35}
.party{padding:12px;border:1px solid var(--line);background:var(--tint)}
th{background:#141414;color:var(--gold);font-weight:400;letter-spacing:.14em;text-transform:uppercase}
.group td{background:#f3ecdb;color:#6f5620}
.grand{background:#141414;color:var(--gold);border-radius:2px;border-bottom:3px solid var(--gold);font-weight:400;letter-spacing:.08em}
.grand b{font-size:26px}
.pay{border:1px solid var(--gold);background:var(--tint)}
`,
};
