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
  ChevronRight,
  CalendarDays,
  ArrowLeft,
  Check,
  Rotate3d,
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
  IconButton,
  Img,
  KeyValue,
  Row,
  Section,
  Sheet,
  TopBar,
  Skeleton,
  Segmented,
  cx,
} from "../../components/ui.jsx";
import { formatDate, formatNumber } from "../../lib/format.js";
import { img } from "../../data/media.js";
import ProductViewer from "../../components/ProductViewer.jsx";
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
        </div>
      </div>
      <div className="list-card is-flush">
        <Row icon={Target} title="Hot leads" subtitle={fresh ? `${fresh} new` : null} meta={leads.data ? leads.data.length : null} onClick={() => navigate("/business/leads")} />
        <Row icon={FolderOpen} title="Marketing assets" meta={assets.data?.length} onClick={() => navigate("/assets")} />
        <Row icon={CalcIcon} title="Coverage calculator" onClick={() => navigate("/coverage")} />
        <Row icon={Package} title="Products" meta={products.data?.length} onClick={() => navigate("/products")} />
      </div>
      <Section title="Your manager" id="b-rm">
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
                    <span className="lead-card-need">{l.need}</span>
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <EmptyState icon={Target} title="No leads yet" />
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
            <p className="eyebrow">{l.type}</p>
            <h1>{l.name}</h1>
            <p className="detail-cities"><MapPin size={16} aria-hidden /> {l.location}</p>
          </div>
          <Section title="Project" id="lp" className="detail-section">
            <p className="prose">{l.summary}</p>
            <KeyValue items={[["Requirement", l.need], ["Status", LEAD_STATUS[l.status]]]} />
          </Section>
          <Section title="Status" id="ls" className="detail-section">
            <Segmented
              label="Lead status"
              size="sm"
              value={l.status}
              onChange={(v) => !saving && update(v)}
              options={["contacted", "in_progress", "won", "lost"].map((s) => ({ value: s, label: LEAD_STATUS[s] }))}
            />
          </Section>
          <Section title="Products" id="lr" className="detail-section">
            <div className="list-card is-flush">
              {l.productDetails.map((p) => (
                <Row key={p.id} leading={<Img src={p.image} className="row-thumb is-product" />} title={p.fullName} onClick={() => navigate(`/products/${p.id}`)} />
              ))}
            </div>
          </Section>
          <Section title="Contact" id="lc" className="detail-section">
            <a className="btn btn-primary btn-block" href={`tel:${l.contact.phone.replace(/\s/g, "")}`}>
              <Phone size={20} strokeWidth={1.75} aria-hidden />
              <span>Call</span>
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
  const { toast, user } = useApp();
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("all");
  const [preview, setPreview] = useState(null);
  const state = useApi(() => api.assets(), []);
  const categories = useMemo(() => [...new Set((state.data || []).map((a) => a.category))], [state.data]);
  const mason = user.role === "mason";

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
    else toast("Can't share on this device");
  };

  return (
    <div className="screen gd">
      <header className="gd-head">
        <TopBar title="" fallback={mason ? "/" : "/business"} />
        <h1>{mason ? "Guides" : "Marketing assets"}</h1>
        <p>{mason ? "Data sheets, how-to videos and product guides" : "Brochures, posters and sheets to share with clients"}</p>
      </header>
      <div className="pad gd-search">
        <Field type="search" placeholder="Search" aria-label="Search" value={q} onChange={(e) => setQ(e.target.value)} prefix={<Search size={18} aria-hidden />} />
      </div>
      <Filters label="Category" value={cat} onChange={setCat} options={[{ value: "all", label: "All" }, ...categories.map((c) => ({ value: c, label: c }))]} />
      <Async state={state}>
        {(assets) => {
          const items = assets.filter((a) => (cat === "all" || a.category === cat) && a.title.toLowerCase().includes(q.trim().toLowerCase()));
          return items.length ? (
            <div className="gd-grid">
              {items.map((a) => {
                const Icon = FILE_ICON[a.type] || FileText;
                return (
                  <article className="gd-card" key={a.id}>
                    <button className="gd-open" onClick={() => setPreview(a)} aria-label={`Open ${a.title}`}>
                      <span className="gd-thumb">
                        <Img src={a.image} ratio="4 / 3" />
                        <span className="gd-type"><Icon size={14} strokeWidth={1.75} aria-hidden /> {a.type}</span>
                      </span>
                      <span className="gd-body">
                        <span className="gd-cat">{a.category}</span>
                        <strong>{a.title}</strong>
                        <span className="gd-meta tnum">{a.size}</span>
                      </span>
                    </button>
                    <button className="gd-dl" aria-label={`Download ${a.title}`} onClick={() => download(a)}>
                      <Download size={18} strokeWidth={1.75} aria-hidden />
                    </button>
                  </article>
                );
              })}
            </div>
          ) : (
            <EmptyState icon={Search} title="Nothing found" />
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
  return (
    <div className="screen">
      {user.role === "mason" ? null : <TopBar title="" fallback="/business" />}
      <div className="page-title">
        <div>
          <h1>Products</h1>
        </div>
      </div>
      <Async state={state}>
        {(products) => (
          <div className="product-grid">
            {products.map((p) => (
              <button key={p.id} className="product-card" onClick={() => navigate(`/products/${p.id}`)}>
                <Img src={p.image} className="product-img" ratio="5 / 4" />
                <strong>{p.name}</strong>
                <span className="product-short">{p.category}</span>
              </button>
            ))}
          </div>
        )}
      </Async>
    </div>
  );
}

const MODELS = {
  k50: "k50",
  k60: "k60_white",
  k80: "k80_white",
  k90: "k90_white",
  infinity: "infinity_white",
  grout: "bucket",
};

export function ProductDetail({ params }) {
  const { navigate, back } = useRouter();
  const state = useApi(() => api.product(params.id), [params.id]);
  const assets = useApi(() => api.assets(), []);
  return (
    <Async state={state} skeleton={<Skeleton h={360} r={0} />}>
      {(p) => {
        const tds = (assets.data || []).find((a) => a.category === "Data sheets" && a.title.startsWith(p.name));
        const model = MODELS[p.id];
        return (
          <div className="screen pd">
            <header className="pd-hero">
              <div className="pd-bar">
                <IconButton icon={ArrowLeft} label="Back" className="on-image" onClick={() => back("/products")} />
              </div>
              <div className="pd-stage">
                {model ? (
                  <ProductViewer model={`/assets/products3d/${model}.glb`} fallback={img(p.image)} label={p.fullName} />
                ) : (
                  <Img src={p.image} className="pd-flat" eager />
                )}
              </div>
              {model ? <p className="pd-hint"><Rotate3d size={16} strokeWidth={1.75} aria-hidden /> Drag to turn</p> : null}
            </header>
            <div className="pd-sheet">
              <p className="eyebrow">{p.category}</p>
              <h1>{p.fullName}</h1>
              <div className="pd-chips">
                {p.packSizes.map((x) => <span key={x} className="pd-chip">{x}</span>)}
                {p.standard ? <span className="pd-chip is-plain">{p.standard}</span> : null}
              </div>
              <p className="pd-desc">{p.short || p.description}</p>

              {p.applications?.length ? (
                <section className="pd-block" aria-labelledby="pa">
                  <h2 id="pa">Use for</h2>
                  <ul className="pd-tags">{p.applications.map((x) => <li key={x}>{x}</li>)}</ul>
                </section>
              ) : null}
              {p.benefits?.length ? (
                <section className="pd-block" aria-labelledby="pb">
                  <h2 id="pb">Benefits</h2>
                  <ul className="pd-checks">{p.benefits.map((x) => <li key={x}><Check size={18} strokeWidth={1.75} aria-hidden />{x}</li>)}</ul>
                </section>
              ) : null}
              {p.steps?.length ? (
                <section className="pd-block" aria-labelledby="ps">
                  <h2 id="ps">How to apply</h2>
                  <ol className="pd-steps">{p.steps.map((x) => <li key={x}>{x}</li>)}</ol>
                </section>
              ) : null}
              {p.coverage || tds ? (
                <section className="pd-block" aria-labelledby="pr">
                  <h2 id="pr">Resources</h2>
                  <div className="list-card is-flush">
                    {p.coverage ? <Row icon={CalcIcon} title="Calculate bags" onClick={() => navigate(`/calculator?product=${p.id}`)} /> : null}
                    {tds ? <Row icon={FileText} title="Data sheet" meta={tds.type} onClick={() => navigate("/assets")} /> : null}
                  </div>
                </section>
              ) : null}
            </div>
          </div>
        );
      }}
    </Async>
  );
}
