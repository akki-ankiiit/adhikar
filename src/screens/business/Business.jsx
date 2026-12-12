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
  StickyBar,
  cx,
} from "../../components/ui.jsx";
import { formatDate, formatNumber } from "../../lib/format.js";
import { img, PRODUCT_MODELS } from "../../data/media.js";
import ProductViewer from "../../components/ProductViewer.jsx";
import { DetailHero, RmCard } from "../rewards/TourDetail.jsx";
import { useT } from "../../lib/i18n.js";

const LEAD_STATUS = {
  new: "New",
  contacted: "Contacted",
  in_progress: "In progress",
  won: "Won",
  lost: "Closed",
};

const OPEN_STATUSES = ["contacted", "in_progress"];
const LEAD_TABS = [
  { value: "all", label: "All" },
  { value: "new", label: "New" },
  { value: "active", label: "Active" },
  { value: "won", label: "Won" },
];

function StatusChip({ status }) {
  const t = useT();
  return <span className={cx("lead-chip", `is-${status}`)}>{t(LEAD_STATUS[status])}</span>;
}

export function BusinessHub() {
  const t = useT();
  const { navigate } = useRouter();
  const { user } = useApp();
  const leads = useApi(() => api.leads(), []);
  const assets = useApi(() => api.assets(), []);
  const products = useApi(() => api.products(), []);
  const all = leads.data || [];
  const fresh = all.filter((l) => l.status === "new").length;
  const active = all.filter((l) => OPEN_STATUSES.includes(l.status)).length;
  const won = all.filter((l) => l.status === "won").length;
  const tools = [
    { icon: FolderOpen, title: "Marketing assets", hint: assets.data ? t("{n} files", { n: assets.data.length }) : "", to: "/assets" },
    { icon: CalcIcon, title: "Coverage calculator", hint: t("Estimate bags for a job"), to: "/coverage" },
    { icon: Package, title: "Products", hint: products.data ? t("{n} products", { n: products.data.length }) : "", to: "/products" },
  ];
  return (
    <div className="screen bz">
      <header className="bz-head">
        <h1>{t("Business")}</h1>
        <p>{t("Leads, marketing and tools in one place")}</p>
      </header>

      <button className="bz-leads" onClick={() => navigate("/business/leads")}>
        <span className="bz-leads-top">
          <span className="bz-leads-icon"><Target size={24} strokeWidth={1.75} aria-hidden /></span>
          <span className="bz-leads-title">
            <strong>{t("Hot leads")}</strong>
            <span>{fresh ? t("{n} new", { n: fresh }) : t("No new leads")}</span>
          </span>
          <ChevronRight size={20} aria-hidden />
        </span>
        <span className="bz-leads-stats tnum">
          <span><strong>{leads.data ? fresh : "–"}</strong>{t("New")}</span>
          <span><strong>{leads.data ? active : "–"}</strong>{t("Active")}</span>
          <span><strong>{leads.data ? won : "–"}</strong>{t("Won")}</span>
        </span>
      </button>

      <Section title={t("Tools")} id="bz-tools">
        <div className="bz-tools">
          {tools.map((x) => (
            <button key={x.title} className="bz-tool" onClick={() => navigate(x.to)}>
              <span className="bz-tool-icon"><x.icon size={24} strokeWidth={1.75} aria-hidden /></span>
              <span className="bz-tool-text">
                <strong>{t(x.title)}</strong>
                {x.hint ? <span>{x.hint}</span> : null}
              </span>
              <ChevronRight size={18} className="row-chevron" aria-hidden />
            </button>
          ))}
        </div>
      </Section>

      <Section title={t("Your manager")} id="b-rm">
        <RmCard rm={user.rm} />
      </Section>
    </div>
  );
}

export function Leads() {
  const t = useT();
  const { navigate } = useRouter();
  const [tab, setTab] = useState("all");
  const [city, setCity] = useState("all");
  const state = useApi(() => api.leads(), []);
  const all = state.data || [];
  const cities = useMemo(() => [...new Set(all.map((l) => l.city))], [state.data]); // eslint-disable-line react-hooks/exhaustive-deps
  const match = (l, v) => v === "all" || (v === "active" ? OPEN_STATUSES.includes(l.status) : l.status === v);
  const tabs = LEAD_TABS.map((o) => ({ ...o, label: t(o.label), count: state.data ? all.filter((l) => match(l, o.value)).length : undefined }));
  return (
    <div className="screen bz">
      <TopBar title="" fallback="/business" />
      <header className="bz-head">
        <h1>{t("Hot leads")}</h1>
        <p>{t("New enquiries assigned to you")}</p>
      </header>
      <div className="cl-switch">
        <Segmented label={t("Status")} value={tab} onChange={setTab} options={tabs} />
      </div>
      {cities.length > 1 ? (
        <div className="pad inline-select">
          <MapPin size={16} aria-hidden />
          <label className="sr-only" htmlFor="city">{t("City")}</label>
          <select id="city" value={city} onChange={(e) => setCity(e.target.value)}>
            <option value="all">{t("All cities")}</option>
            {cities.map((c) => <option key={c} value={c}>{t(c)}</option>)}
          </select>
        </div>
      ) : null}
      <Async state={state}>
        {(leads) => {
          const items = leads.filter((l) => match(l, tab) && (city === "all" || l.city === city));
          return items.length ? (
            <div className="cl-list">
              {items.map((l) => (
                <button key={l.id} className="claim-card lead-row" onClick={() => navigate(`/business/leads/${l.id}`)}>
                  <Img src={l.image} className="claim-card-img" ratio="1 / 1" />
                  <span className="claim-card-body">
                    <span className="claim-card-type">{t(l.type)}</span>
                    <span className="claim-card-title">{t(l.name)}</span>
                    <span className="claim-card-sub"><MapPin size={13} aria-hidden /> {t(l.location)}</span>
                    <span className="claim-card-foot">
                      <StatusChip status={l.status} />
                      <span className="claim-card-pts tnum">{formatDate(l.assigned, { short: true })}</span>
                    </span>
                  </span>
                  <ChevronRight size={18} className="row-chevron" aria-hidden />
                </button>
              ))}
            </div>
          ) : (
            <EmptyState icon={Target} title={t("No leads yet")} />
          );
        }}
      </Async>
    </div>
  );
}

export function LeadDetail({ params }) {
  const t = useT();
  const { navigate, back } = useRouter();
  const { invalidate, toast } = useApp();
  const state = useApi(() => api.lead(params.id), [params.id]);
  const [saving, setSaving] = useState(false);
  const update = async (status) => {
    setSaving(true);
    try {
      await api.updateLead(params.id, status);
      invalidate();
      toast(t("Marked as {status}", { status: t(LEAD_STATUS[status]).toLowerCase() }));
    } catch (e) {
      toast(t(e.message), "error");
    } finally {
      setSaving(false);
    }
  };
  return (
    <Async state={state} skeleton={<div className="pad" style={{ display: "grid", gap: 12, paddingTop: 24 }}><Skeleton h={200} r={20} /><Skeleton h={28} w="70%" /><Skeleton h={120} r={16} /></div>}>
      {(l) => {
        const phone = l.contact.phone.replace(/\s/g, "");
        return (
          <div className="screen bz ld has-sticky">
            <TopBar title="" fallback="/business/leads" />
            <div className="ld-hero">
              <Img src={l.image} className="ld-img" ratio="16 / 10" eager />
              <span className="ld-chip">{t(l.type)}</span>
            </div>
            <header className="ld-head">
              <StatusChip status={l.status} />
              <h1>{t(l.name)}</h1>
              <p><MapPin size={16} aria-hidden /> {t(l.location)}</p>
            </header>

            <dl className="rd-card ld-facts">
              <div><dt>{t("Requirement")}</dt><dd>{t(l.need)}</dd></div>
              <div><dt>{t("Assigned")}</dt><dd>{formatDate(l.assigned)}</dd></div>
              <div><dt>{t("Contact")}</dt><dd>{t(l.contact.name)}<span className="tnum">{l.contact.phone}</span></dd></div>
            </dl>

            <Section title={t("About the project")} id="lp">
              <p className="prose">{t(l.summary)}</p>
            </Section>

            <Section title={t("Update status")} id="ls">
              <div className="ld-status" role="radiogroup" aria-label={t("Lead status")}>
                {["contacted", "in_progress", "won", "lost"].map((st) => (
                  <button key={st} role="radio" aria-checked={l.status === st} className={cx("ld-status-opt", l.status === st && "is-on")} disabled={saving} onClick={() => l.status !== st && update(st)}>
                    {l.status === st ? <Check size={16} strokeWidth={2.5} aria-hidden /> : null}
                    {t(LEAD_STATUS[st])}
                  </button>
                ))}
              </div>
            </Section>

            <Section title={t("Suggested products")} id="lr">
              <div className="ld-products">
                {l.productDetails.map((p) => (
                  <button key={p.id} className="ld-product" onClick={() => navigate(`/products/${p.id}`)}>
                    <Img src={p.image} className="ld-product-img" ratio="1 / 1" />
                    <span>{t(p.name)}</span>
                  </button>
                ))}
              </div>
            </Section>

            <Section title={t("Assigned by")} id="lrm">
              <RmCard rm={l.rm} />
            </Section>

            <StickyBar>
              <a className="btn btn-primary btn-block" href={`tel:${phone}`}>
                <Phone size={20} strokeWidth={1.75} aria-hidden />
                <span>{t("Call")} {t(l.contact.name)}</span>
              </a>
            </StickyBar>
          </div>
        );
      }}
    </Async>
  );
}

const FILE_ICON = { PDF: FileText, MP4: FileVideo, PNG: FileImage, ZIP: FileArchive };

export function Assets() {
  const t = useT();
  const { toast, user } = useApp();
  const [q, setQ] = useState("");
  const [preview, setPreview] = useState(null);
  const state = useApi(() => api.assets(), []);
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
    toast(t("Placeholder downloaded"));
  };
  const shareAsset = (a) => {
    if (navigator.share) navigator.share({ title: a.title, text: t("{title} from Adhikar", { title: t(a.title) }) }).catch(() => {});
    else toast(t("Can't share on this device"));
  };

  return (
    <div className="screen gd">
      <header className="gd-head">
        <TopBar title="" fallback={mason ? "/" : "/business"} />
        <h1>{mason ? t("Guides") : t("Marketing assets")}</h1>
        <p>{mason ? t("Data sheets, how-to videos and product guides") : t("Brochures, posters and sheets to share with clients")}</p>
      </header>
      <div className="pad gd-search">
        <Field type="search" placeholder={t("Search")} aria-label={t("Search")} value={q} onChange={(e) => setQ(e.target.value)} prefix={<Search size={18} aria-hidden />} />
      </div>
      <Async state={state}>
        {(assets) => {
          const items = assets.filter((a) => `${a.title} ${t(a.title)}`.toLowerCase().includes(q.trim().toLowerCase()));
          return items.length ? (
            <div className="gd-grid">
              {items.map((a) => {
                const Icon = FILE_ICON[a.type] || FileText;
                return (
                  <article className="gd-card" key={a.id}>
                    <button className="gd-open" onClick={() => setPreview(a)} aria-label={t("Open {title}", { title: t(a.title) })}>
                      <span className="gd-thumb">
                        <Img src={a.image} className="gd-bag" ratio="4 / 3" />
                        <span className="gd-type"><Icon size={14} strokeWidth={1.75} aria-hidden /> {a.type}</span>
                      </span>
                      <span className="gd-body">
                        <span className="gd-cat">{t(a.category)}</span>
                        <strong>{t(a.title)}</strong>
                      </span>
                    </button>
                    <div className="gd-foot">
                      <span className="gd-meta tnum">{a.size}</span>
                      <button className="gd-dl" aria-label={t("Download {title}", { title: t(a.title) })} onClick={() => download(a)}>
                        <Download size={18} strokeWidth={1.75} aria-hidden />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <EmptyState icon={Search} title={t("Nothing found")} />
          );
        }}
      </Async>
      <Sheet open={!!preview} onClose={() => setPreview(null)} title={preview ? t(preview.title) : undefined}>
        {preview ? (
          <>
            <Img src={preview.image} className="asset-preview gd-bag" ratio="4 / 3" />
            <KeyValue items={[[t("Type"), preview.type], [t("Size"), preview.size], [t("Category"), t(preview.category)], [t("Updated"), formatDate(preview.date)]]} />
            <div className="btn-row">
              <Button variant="secondary" icon={Share2} onClick={() => shareAsset(preview)}>{t("Share")}</Button>
              <Button icon={Download} onClick={() => download(preview)}>{t("Download")}</Button>
            </div>
          </>
        ) : null}
      </Sheet>
    </div>
  );
}

export function Products() {
  const t = useT();
  const { navigate } = useRouter();
  const { user } = useApp();
  const [cat, setCat] = useState("all");
  const state = useApi(() => api.products(), []);
  return (
    <div className="screen">
      {user.role === "mason" ? null : <TopBar title="" fallback="/business" />}
      <div className="page-title">
        <div>
          <h1>{t("Products")}</h1>
        </div>
      </div>
      <Async state={state}>
        {(products) => (
          <div className="product-grid">
            {products.map((p) => (
              <button key={p.id} className="product-card" onClick={() => navigate(`/products/${p.id}`)}>
                <Img src={p.image} className="product-img" ratio="5 / 4" />
                <strong>{t(p.name)}</strong>
                <span className="product-short">{t(p.category)}</span>
              </button>
            ))}
          </div>
        )}
      </Async>
    </div>
  );
}


export function ProductDetail({ params }) {
  const t = useT();
  const { navigate, back } = useRouter();
  const state = useApi(() => api.product(params.id), [params.id]);
  const assets = useApi(() => api.assets(), []);
  return (
    <Async state={state} skeleton={<Skeleton h={360} r={0} />}>
      {(p) => {
        const tds = (assets.data || []).find((a) => a.category === "Data sheets" && a.title.startsWith(p.name));
        const model = PRODUCT_MODELS[p.id];
        return (
          <div className="screen pd">
            <header className="pd-hero">
              <div className="pd-bar">
                <IconButton icon={ArrowLeft} label={t("Back")} className="on-image" onClick={() => back("/products")} />
              </div>
              <div className="pd-stage">
                {model ? (
                  <ProductViewer model={`/assets/products3d/${model}.glb`} fallback={img(p.image)} label={t(p.fullName)} />
                ) : (
                  <Img src={p.image} className="pd-flat" eager />
                )}
              </div>
              {model ? <p className="pd-hint"><Rotate3d size={16} strokeWidth={1.75} aria-hidden /> {t("Drag to turn")}</p> : null}
            </header>
            <div className="pd-sheet">
              <p className="eyebrow">{t(p.category)}</p>
              <h1>{t(p.fullName)}</h1>
              <div className="pd-chips">
                {p.packSizes.map((x) => <span key={x} className="pd-chip">{t(x)}</span>)}
                {p.standard ? <span className="pd-chip is-plain">{t(p.standard)}</span> : null}
              </div>
              <p className="pd-desc">{t(p.short || p.description)}</p>

              {p.applications?.length ? (
                <section className="pd-block" aria-labelledby="pa">
                  <h2 id="pa">{t("Use for")}</h2>
                  <ul className="pd-tags">{p.applications.map((x) => <li key={x}>{t(x)}</li>)}</ul>
                </section>
              ) : null}
              {p.benefits?.length ? (
                <section className="pd-block" aria-labelledby="pb">
                  <h2 id="pb">{t("Benefits")}</h2>
                  <ul className="pd-checks">{p.benefits.map((x) => <li key={x}><Check size={18} strokeWidth={1.75} aria-hidden />{t(x)}</li>)}</ul>
                </section>
              ) : null}
              {p.steps?.length ? (
                <section className="pd-block" aria-labelledby="ps">
                  <h2 id="ps">{t("How to apply")}</h2>
                  <ol className="pd-steps">{p.steps.map((x) => <li key={x}>{t(x)}</li>)}</ol>
                </section>
              ) : null}
              {p.coverage || tds ? (
                <section className="pd-block" aria-labelledby="pr">
                  <h2 id="pr">{t("Resources")}</h2>
                  <div className="list-card is-flush">
                    {p.coverage ? <Row icon={CalcIcon} title={t("Calculate bags")} onClick={() => navigate(`/calculator/adhesive?product=${p.id}`)} /> : null}
                    {tds ? <Row icon={FileText} title={t("Data sheet")} meta={tds.type} onClick={() => navigate("/assets")} /> : null}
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
