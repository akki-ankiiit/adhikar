import React, { useMemo, useState } from "react";
import {
  Target,
  FolderOpen,
  Calculator as CalcIcon,
  Package,
  MapPin,
  Phone,
  Search,
  FileText,
  FileVideo,
  FileImage,
  FileArchive,
  Download,
  Share2,
  Eye,
  Info,
  RotateCcw,
  ChevronRight,
  CalendarDays,
} from "lucide-react";
import { api } from "../../api/client.js";
import { useApi, useApp } from "../../app/context.js";
import { useRouter } from "../../app/router.js";
import {
  Async,
  Button,
  EmptyState,
  Field,
  Filters,
  Img,
  KeyValue,
  Row,
  Section,
  Sheet,
  TopBar,
  Skeleton,
  Notice,
  Segmented,
  cx,
} from "../../components/ui.jsx";
import { formatDate, formatNumber } from "../../lib/format.js";
import { DetailHero, RmCard } from "../rewards/TourDetail.jsx";

const LEAD_STATUS = {
  new: "New",
  contacted: "Contacted",
  in_progress: "In progress",
  won: "Won",
  lost: "Closed",
};

export function BusinessHub() {
  const { navigate } = useRouter();
  const { user } = useApp();
  const leads = useApi(() => api.leads(), []);
  const assets = useApi(() => api.assets(), []);
  const products = useApi(() => api.products(), []);
  const fresh = (leads.data || []).filter((l) => l.status === "new").length;
  return (
    <div className="screen">
      <div className="page-title">
        <div>
          <h1>Business</h1>
          <p>Leads, products and material to win more work.</p>
        </div>
      </div>
      <div className="list-card is-flush">
        <Row icon={Target} title="Hot leads" subtitle={leads.data ? (fresh ? `${fresh} new for you` : "No new leads") : "Loading…"} meta={leads.data ? leads.data.length : null} onClick={() => navigate("/business/leads")} />
        <Row icon={FolderOpen} title="Marketing assets" subtitle="Brochures, data sheets and posters" meta={assets.data?.length} onClick={() => navigate("/assets")} />
        <Row icon={CalcIcon} title="Coverage calculator" subtitle="Bags needed for an area" onClick={() => navigate("/coverage")} />
        <Row icon={Package} title="Products" subtitle="Adhesives, grouts and epoxy" meta={products.data?.length} onClick={() => navigate("/products")} />
      </div>
      <Section title="Your relationship manager" id="b-rm">
        <RmCard rm={user.rm} />
      </Section>
    </div>
  );
}

export function Leads() {
  const { navigate } = useRouter();
  const [status, setStatus] = useState("all");
  const [city, setCity] = useState("all");
  const state = useApi(() => api.leads(), []);
  const cities = useMemo(() => [...new Set((state.data || []).map((l) => l.city))], [state.data]);
  return (
    <div className="screen">
      <TopBar title="Hot leads" fallback="/business" />
      <Filters
        label="Status"
        value={status}
        onChange={setStatus}
        options={[{ value: "all", label: "All" }, ...["new", "contacted", "in_progress", "won"].map((s) => ({ value: s, label: LEAD_STATUS[s] }))]}
      />
      {cities.length > 1 ? (
        <div className="pad inline-select">
          <MapPin size={16} aria-hidden />
          <label className="sr-only" htmlFor="city">City</label>
          <select id="city" value={city} onChange={(e) => setCity(e.target.value)}>
            <option value="all">All cities</option>
            {cities.map((c) => <option key={c}>{c}</option>)}
          </select>
        </div>
      ) : null}
      <Async state={state}>
        {(leads) => {
          const items = leads.filter((l) => (status === "all" || l.status === status) && (city === "all" || l.city === city));
          return items.length ? (
            <div className="lead-list">
              {items.map((l) => (
                <button key={l.id} className="lead-card" onClick={() => navigate(`/business/leads/${l.id}`)}>
                  <Img src={l.image} className="lead-card-img" ratio="1 / 1" />
                  <span className="lead-card-body">
                    <span className="lead-card-top">
                      <span className={cx("lead-status", `is-${l.status}`)}>{LEAD_STATUS[l.status]}</span>
                      <span className="tnum">{formatDate(l.assigned, { short: true })}</span>
                    </span>
                    <strong>{l.name}</strong>
                    <span className="lead-card-loc"><MapPin size={14} aria-hidden /> {l.location}</span>
                    <span className="lead-card-need">{l.type} · {l.need}</span>
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <EmptyState icon={Target} title="No leads here" body="Leads assigned to you by Adhikar appear here." />
          );
        }}
      </Async>
    </div>
  );
}

export function LeadDetail({ params }) {
  const { navigate } = useRouter();
  const { invalidate, toast } = useApp();
  const state = useApi(() => api.lead(params.id), [params.id]);
  const [saving, setSaving] = useState(false);
  const update = async (status) => {
    setSaving(true);
    try {
      await api.updateLead(params.id, status);
      invalidate();
      toast(`Marked as ${LEAD_STATUS[status].toLowerCase()}`);
    } catch (e) {
      toast(e.message, "error");
    } finally {
      setSaving(false);
    }
  };
  return (
    <Async state={state} skeleton={<div><Skeleton h={300} r={0} /></div>}>
      {(l) => (
        <div className="screen detail">
          <DetailHero image={l.image} label={l.name} />
          <div className="detail-head">
            <p className="eyebrow">{l.type} · assigned {formatDate(l.assigned)}</p>
            <h1>{l.name}</h1>
            <p className="detail-cities"><MapPin size={16} aria-hidden /> {l.location}</p>
          </div>
          <Section title="Project" id="lp" className="detail-section">
            <p className="prose">{l.summary}</p>
            <KeyValue items={[["Requirement", l.need], ["Status", LEAD_STATUS[l.status]]]} />
          </Section>
          <Section title="Update status" id="ls" className="detail-section">
            <Segmented
              label="Lead status"
              size="sm"
              value={l.status}
              onChange={(v) => !saving && update(v)}
              options={["contacted", "in_progress", "won", "lost"].map((s) => ({ value: s, label: LEAD_STATUS[s] }))}
            />
          </Section>
          <Section title="Relevant products" id="lr" className="detail-section">
            <div className="list-card is-flush">
              {l.productDetails.map((p) => (
                <Row key={p.id} leading={<Img src={p.image} className="row-thumb is-product" />} title={p.fullName} subtitle={p.short} onClick={() => navigate(`/products/${p.id}`)} />
              ))}
            </div>
          </Section>
          <Section title="Contact" id="lc" className="detail-section">
            <a className="btn btn-primary btn-block" href={`tel:${l.contact.phone.replace(/\s/g, "")}`}>
              <Phone size={20} strokeWidth={1.75} aria-hidden />
              <span>Call {l.contact.name.toLowerCase()}</span>
            </a>
          </Section>
          <Section title="Assigned by" id="lrm" className="detail-section">
            <RmCard rm={l.rm} />
          </Section>
        </div>
      )}
    </Async>
  );
}

const FILE_ICON = { PDF: FileText, MP4: FileVideo, PNG: FileImage, ZIP: FileArchive };

export function Assets() {
  const { toast } = useApp();
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("all");
  const [preview, setPreview] = useState(null);
  const state = useApi(() => api.assets(), []);
  const categories = useMemo(() => [...new Set((state.data || []).map((a) => a.category))], [state.data]);

  const download = (a) => {
    // No source files exist in this build. A clearly labelled placeholder is produced instead.
    const body = `${a.title}\n${a.type} · ${a.size}\n\nPlaceholder generated by the Adhikar development build.\nThe approved file will be served by the asset library when it is connected.`;
    const url = URL.createObjectURL(new Blob([body], { type: "text/plain" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `${a.title.replace(/[^\w]+/g, "-")}.txt`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast("Placeholder downloaded");
  };
  const shareAsset = (a) => {
    if (navigator.share) navigator.share({ title: a.title, text: `${a.title} from Adhikar` }).catch(() => {});
    else toast("Sharing isn't supported on this device");
  };

  return (
    <div className="screen">
      <TopBar title="Marketing assets" fallback="/business" />
      <div className="pad">
        <Field type="search" placeholder="Search" aria-label="Search assets" value={q} onChange={(e) => setQ(e.target.value)} prefix={<Search size={18} aria-hidden />} />
      </div>
      <Filters label="Category" value={cat} onChange={setCat} options={[{ value: "all", label: "All" }, ...categories.map((c) => ({ value: c, label: c }))]} />
      <Async state={state}>
        {(assets) => {
          const items = assets.filter((a) => (cat === "all" || a.category === cat) && a.title.toLowerCase().includes(q.trim().toLowerCase()));
          return items.length ? (
            <div className="asset-list">
              {items.map((a) => {
                const Icon = FILE_ICON[a.type] || FileText;
                return (
                  <div className="asset" key={a.id}>
                    <button className="asset-main" onClick={() => setPreview(a)}>
                      <span className="asset-thumb">
                        <Img src={a.image} />
                        <span className="asset-type"><Icon size={12} aria-hidden /> {a.type}</span>
                      </span>
                      <span className="asset-body">
                        <strong>{a.title}</strong>
                        <span className="tnum">{a.category} · {a.size} · {formatDate(a.date, { short: true })}</span>
                      </span>
                    </button>
                    <button className="icon-btn" aria-label={`Download ${a.title}`} onClick={() => download(a)}>
                      <Download size={20} strokeWidth={1.75} aria-hidden />
                    </button>
                  </div>
                );
              })}
            </div>
          ) : (
            <EmptyState icon={Search} title="No matching assets" body="Try a different word or category." />
          );
        }}
      </Async>
      <Sheet open={!!preview} onClose={() => setPreview(null)} title={preview?.title}>
        {preview ? (
          <>
            <Img src={preview.image} className="asset-preview" ratio="4 / 3" />
            <KeyValue items={[["Type", preview.type], ["Size", preview.size], ["Category", preview.category], ["Updated", formatDate(preview.date)]]} />
            <div className="btn-row">
              <Button variant="secondary" icon={Share2} onClick={() => shareAsset(preview)}>Share</Button>
              <Button icon={Download} onClick={() => download(preview)}>Download</Button>
            </div>
          </>
        ) : null}
      </Sheet>
    </div>
  );
}

export function Products() {
  const { navigate } = useRouter();
  const { user } = useApp();
  const [cat, setCat] = useState("all");
  const state = useApi(() => api.products(), []);
  const categories = useMemo(() => [...new Set((state.data || []).map((p) => p.category))], [state.data]);
  return (
    <div className="screen">
      {user.role === "mason" ? null : <TopBar title="" fallback="/business" />}
      <div className="page-title">
        <div>
          <h1>Products</h1>
          <p>Tile adhesives, grouts and epoxy.</p>
        </div>
      </div>
      <Filters label="Category" value={cat} onChange={setCat} options={[{ value: "all", label: "All" }, ...categories.map((c) => ({ value: c, label: c }))]} />
      <Async state={state}>
        {(products) => (
          <div className="product-grid">
            {products.filter((p) => cat === "all" || p.category === cat).map((p) => (
              <button key={p.id} className="product-card" onClick={() => navigate(`/products/${p.id}`)}>
                <Img src={p.image} className="product-img" ratio="1 / 1" />
                <span className="product-cat">{p.category}</span>
                <strong>{p.name}</strong>
                <span className="product-short">{p.short}</span>
              </button>
            ))}
          </div>
        )}
      </Async>
    </div>
  );
}

export function ProductDetail({ params }) {
  const { navigate } = useRouter();
  const state = useApi(() => api.product(params.id), [params.id]);
  const assets = useApi(() => api.assets(), []);
  return (
    <Async state={state} skeleton={<Skeleton h={320} r={0} />}>
      {(p) => {
        const tds = (assets.data || []).find((a) => a.category === "Data sheets" && a.title.startsWith(p.name));
        return (
          <div className="screen detail">
            <div className="product-hero">
              <TopBar title="" fallback="/products" transparent />
              <Img src={p.image} className="product-hero-img" eager />
            </div>
            <div className="detail-head">
              <p className="eyebrow">{p.category}</p>
              <h1>{p.fullName}</h1>
              {p.standard ? <p className="detail-cities">{p.standard}</p> : null}
            </div>
            <Section title="Overview" id="po" className="detail-section">
              <p className="prose">{p.description}</p>
              <KeyValue items={[["Pack sizes", p.packSizes.join(", ")]]} />
            </Section>
            {p.applications?.length ? (
              <Section title="Where to use" id="pa" className="detail-section">
                <ul className="bullets">{p.applications.map((x) => <li key={x}>{x}</li>)}</ul>
              </Section>
            ) : null}
            {p.benefits?.length ? (
              <Section title="Benefits" id="pb" className="detail-section">
                <ul className="bullets">{p.benefits.map((x) => <li key={x}>{x}</li>)}</ul>
              </Section>
            ) : null}
            {p.steps?.length ? (
              <Section title="How to apply" id="ps" className="detail-section">
                <ol className="steps">{p.steps.map((x) => <li key={x}>{x}</li>)}</ol>
              </Section>
            ) : null}
            <Section title="Resources" id="pr" className="detail-section">
              <div className="list-card is-flush">
                {p.coverage ? <Row icon={CalcIcon} title="Material calculator" subtitle={`Estimate ${p.name} bags for an area`} onClick={() => navigate(`/calculator?product=${p.id}`)} /> : null}
                {tds ? <Row icon={FileText} title="Technical data sheet" subtitle={`${tds.type} · ${tds.size}`} onClick={() => navigate("/assets")} /> : null}
              </div>
              <p className="caption">Technical values shown come from product packaging. Refer to the approved data sheet for specifications.</p>
            </Section>
          </div>
        );
      }}
    </Async>
  );
}

const TILE_SIZES = [
  { value: "300x300", label: "300 × 300 mm", bed: 3 },
  { value: "600x600", label: "600 × 600 mm", bed: 4 },
  { value: "600x1200", label: "600 × 1200 mm", bed: 6 },
  { value: "800x1600", label: "800 × 1600 mm", bed: 6 },
  { value: "1200x1200", label: "1200 × 1200 mm", bed: 8 },
];

export function Calculator({ query }) {
  const { navigate } = useRouter();
  const { user } = useApp();
  const state = useApi(() => api.products(), []);
  const initial = { product: query.product || "k60", application: "Floor", area: "", unit: "sqft", tile: "600x600", thickness: "4", wastage: "5" };
  const [f, setF] = useState(initial);
  const [touched, setTouched] = useState(false);
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target ? e.target.value : e }));

  return (
    <div className="screen">
      <TopBar title={user.role === "mason" ? "Material calculator" : "Coverage calculator"} fallback={user.role === "mason" ? "/" : "/business"} actions={<button className="text-link" onClick={() => { setF(initial); setTouched(false); }}><RotateCcw size={16} aria-hidden /> Reset</button>} />
      <Async state={state}>
        {(products) => {
          const usable = products.filter((p) => p.coverage);
          const product = usable.find((p) => p.id === f.product) || usable[0];
          const areaNum = Number(f.area);
          const areaM2 = f.unit === "sqft" ? areaNum * 0.092903 : areaNum;
          const kg = areaM2 * Number(f.thickness) * product.coverage.kgPerSqmPerMm * (1 + Number(f.wastage) / 100);
          const bagKg = parseInt(product.packSizes[0], 10) || 20;
          const bags = Math.ceil(kg / bagKg);
          const areaError = touched && (!f.area || areaNum <= 0) ? "Enter the area to cover" : touched && areaNum > 1000000 ? "That area looks too large" : null;
          const valid = areaNum > 0 && areaNum <= 1000000;
          return (
            <div className="pad calc">
              <div className="field">
                <label htmlFor="cp">Product</label>
                <div className="field-control">
                  <select id="cp" value={product.id} onChange={set("product")}>
                    {usable.map((p) => <option key={p.id} value={p.id}>{p.fullName}</option>)}
                  </select>
                </div>
              </div>
              <div className="field">
                <span className="field-label" id="app-l">Application</span>
                <Segmented label="Application" value={f.application} onChange={set("application")} options={[{ value: "Floor", label: "Floor" }, { value: "Wall", label: "Wall" }]} />
              </div>
              <div className="calc-row">
                <Field label="Area" type="number" inputMode="decimal" min="0" value={f.area} onChange={set("area")} onBlur={() => setTouched(true)} error={areaError} />
                <div className="field">
                  <label htmlFor="cu">Unit</label>
                  <div className="field-control">
                    <select id="cu" value={f.unit} onChange={set("unit")}>
                      <option value="sqft">sq ft</option>
                      <option value="sqm">sq m</option>
                    </select>
                  </div>
                </div>
              </div>
              <div className="field">
                <label htmlFor="ct">Tile size</label>
                <div className="field-control">
                  <select id="ct" value={f.tile} onChange={(e) => { const t = TILE_SIZES.find((x) => x.value === e.target.value); setF((x) => ({ ...x, tile: t.value, thickness: String(t.bed) })); }}>
                    {TILE_SIZES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                  </select>
                </div>
              </div>
              <div className="calc-row">
                <div className="field">
                  <label htmlFor="cth">Adhesive bed</label>
                  <div className="field-control">
                    <select id="cth" value={f.thickness} onChange={set("thickness")}>
                      {[3, 4, 6, 8, 10].map((n) => <option key={n} value={n}>{n} mm</option>)}
                    </select>
                  </div>
                </div>
                <div className="field">
                  <label htmlFor="cw">Wastage</label>
                  <div className="field-control">
                    <select id="cw" value={f.wastage} onChange={set("wastage")}>
                      {[0, 5, 10, 15].map((n) => <option key={n} value={n}>{n}%</option>)}
                    </select>
                  </div>
                </div>
              </div>

              <div className={cx("calc-result", !valid && "is-empty")} aria-live="polite">
                <p className="eyebrow">Estimate</p>
                {valid ? (
                  <>
                    <p className="calc-bags tnum"><strong>{formatNumber(bags)}</strong> {bags === 1 ? "bag" : "bags"} of {product.name}</p>
                    <p className="calc-kg tnum">About {formatNumber(kg)} kg in {bagKg} kg bags</p>
                  </>
                ) : (
                  <p className="calc-kg">Enter an area to see how many bags you need.</p>
                )}
              </div>
              <Notice tone="neutral" icon={Info} title="How this is calculated">
                Area × bed thickness × {product.coverage.kgPerSqmPerMm} kg per m² per mm × wastage. {product.coverage.verified ? "" : "This consumption rate is a placeholder until the approved data sheet value is connected."} Actual use depends on the surface, trowel and tile.
              </Notice>
              <Button variant="secondary" block onClick={() => navigate(`/products/${product.id}`)}>
                View {product.name} details
              </Button>
            </div>
          );
        }}
      </Async>
    </div>
  );
}
