import React, { useMemo, useState } from "react";
import {
  Target,
  FolderOpen,
  Calculator as CalcIcon,
  Package,
  FileSpreadsheet,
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
  UserRound,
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
  TextLink,
  IconButton,
  Img,
  KeyValue,
  Row,
  Section,
  Sheet,
  SubHero,
  TopBar,
  Skeleton,
  Segmented,
  StickyBar,
  cx,
} from "../../components/ui.jsx";
import { formatDate } from "../../lib/format.js";
import { img, PRODUCT_MODELS } from "../../data/media.js";
import ProductViewer from "../../components/ProductViewer.jsx";
import { RmCard } from "../rewards/TourDetail.jsx";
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

/** One lead: photo, name, place, status and date */
function LeadRow({ lead, onOpen }) {
  const t = useT();
  return (
    <Row
      className="lead-row"
      title={t(lead.name)}
      subtitle={t(lead.location)}
      leading={<Img src={lead.image} className="lead-thumb" ratio="1 / 1" />}
      meta={
        <span className="lead-meta tnum">
          <StatusChip status={lead.status} />
          <time>{formatDate(lead.assigned, { short: true })}</time>
        </span>
      }
      chevron={false}
      onClick={onOpen}
    />
  );
}

function LeadList({ items, navigate }) {
  return (
    <div className="list-card lead-rows">
      {items.map((lead) => (
        <LeadRow key={lead.id} lead={lead} onOpen={() => navigate(`/business/leads/${lead.id}`)} />
      ))}
    </div>
  );
}

export function BusinessHub({ query }) {
  const t = useT();
  const { navigate } = useRouter();
  const { user } = useApp();
  const tab = query.tab === "tools" ? "tools" : "leads";
  const [managerOpen, setManagerOpen] = useState(false);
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
    ...(user.role === 'contractor' ? [{ icon: FileSpreadsheet, title: "Quotation Maker", hint: t("Price a job and share it"), to: "/business/quotation" }] : []),
    { icon: Package, title: "Products", hint: products.data ? t("{n} products", { n: products.data.length }) : "", to: "/products" },
  ];
  return (
    <div className="screen rewards bz-hub">
      <header className="rewards-hero">
        <h1 className="sr-only">{t("Business")}</h1>
        <div className="rewards-top">
          <Segmented
            label={t("Business")}
            value={tab}
            onChange={(value) => navigate(value === "tools" ? "/business?tab=tools" : "/business", { replace: true })}
            options={[
              { value: "leads", label: t("Leads") },
              { value: "tools", label: t("Tools") },
            ]}
          />
          {user.rm && (
            <button className="pill-link" aria-haspopup="dialog" onClick={() => setManagerOpen(true)}>
              <UserRound size={20} strokeWidth={1.75} aria-hidden />{t("Manager")}
            </button>
          )}
        </div>
        {tab === "leads" ? (
          <div className="rw-coin tnum">
            <small>{t("Total leads")}</small>
            <strong>{leads.data ? all.length : "–"}</strong>
          </div>
        ) : null}
      </header>
      <div className="rewards-sheet">
        {tab === "leads" ? (
          <>
            <div className="bz-stats tnum">
              {[["New", fresh], ["Active", active], ["Won", won]].map(([label, count]) => (
                <div key={label}>
                  <small>{t(label)}</small>
                  <strong>{leads.data ? count : "–"}</strong>
                </div>
              ))}
            </div>
            <Section title={t("Hot leads")} id="bz-leads" action={<TextLink to="/business/leads">{t("See all")}</TextLink>}>
              <Async state={leads}>
                {(items) => items.length ? <LeadList items={items.slice(0, 5)} navigate={navigate} /> : <EmptyState icon={Target} title={t("No leads yet")} />}
              </Async>
            </Section>
          </>
        ) : (
          <Section title={t("Tools")} id="bz-tools">
            <div className="list-card bz-tools">
              {tools.map((tool) => (
                <Row key={tool.to} className="tnum" title={t(tool.title)} subtitle={tool.hint}
                  leading={<span className="bz-tool-icon"><tool.icon size={24} strokeWidth={1.75} aria-hidden /></span>}
                  onClick={() => navigate(tool.to)} />
              ))}
            </div>
          </Section>
        )}
      </div>
      <Sheet open={managerOpen} onClose={() => setManagerOpen(false)} title={t("Your manager")}>
        <RmCard rm={user.rm} flat />
      </Sheet>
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
    <div className="screen rewards bz-sub">
      <SubHero title={t("Hot leads")} subtitle={t("New enquiries assigned to you")} fallback="/business" actions={cities.length > 1 && (
        <label className="pill-link lead-city">
          <MapPin size={20} strokeWidth={1.75} aria-hidden />
          <select aria-label={t("City")} value={city} onChange={(e) => setCity(e.target.value)}>
            <option value="all">{t("All cities")}</option>
            {cities.map((c) => <option key={c} value={c}>{t(c)}</option>)}
          </select>
        </label>
      )} />
      <div className="rewards-sheet">
      <div className="cl-switch lead-switch">
        <Segmented label={t("Status")} value={tab} onChange={setTab} options={tabs} />
      </div>
      <Async state={state}>
        {(leads) => {
          const items = leads.filter((l) => match(l, tab) && (city === "all" || l.city === city));
          return items.length ? (
            <div className="pad"><LeadList items={items} navigate={navigate} /></div>
          ) : (
            <EmptyState icon={Target} title={t("No leads yet")} />
          );
        }}
      </Async>
      </div>
    </div>
  );
}

export function LeadDetail({ params }) {
  const t = useT();
  const { navigate } = useRouter();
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
          <div className="screen ld has-sticky">
            <TopBar fallback="/business/leads" />
            <header className="ld-head">
              <Img src={l.image} className="ld-photo" ratio="16 / 9" eager />
              <p className="ld-type">{t(l.type)}</p>
              <h1>{t(l.name)}</h1>
              <p className="ld-place"><MapPin size={16} strokeWidth={1.75} aria-hidden /><span>{t(l.location)}</span></p>
              <p className="ld-state tnum">
                <StatusChip status={l.status} />
                <span>{t("Assigned")} {formatDate(l.assigned)}</span>
              </p>
            </header>

            <Section title={t("Status")} id="ls">
              <div className="ld-status" role="radiogroup" aria-label={t("Lead status")}>
                {["contacted", "in_progress", "won", "lost"].map((st) => (
                  <button key={st} role="radio" aria-checked={l.status === st} className={cx("ld-status-opt", l.status === st && "is-on")} disabled={saving} onClick={() => l.status !== st && update(st)}>
                    {l.status === st ? <Check size={16} strokeWidth={1.75} aria-hidden /> : null}
                    {t(LEAD_STATUS[st])}
                  </button>
                ))}
              </div>
            </Section>

            <Section title={t("Project")} id="lp">
              <div className="list-card ld-card">
                <p className="ld-summary">{t(l.summary)}</p>
                <KeyValue items={[
                  [t("Requirement"), t(l.need)],
                  [t("Contact"), <>{t(l.contact.name)}<br /><span className="tnum">{l.contact.phone}</span></>],
                ]} />
              </div>
            </Section>

            {l.productDetails.length > 0 && (
              <Section title={t("Suggested products")} id="lr">
                <div className="list-card">
                  {l.productDetails.map((p) => (
                    <Row key={p.id} title={t(p.name)} onClick={() => navigate(`/products/${p.id}`)}
                      leading={<Img src={p.image} className="ld-product-img" ratio="1 / 1" />} />
                  ))}
                </div>
              </Section>
            )}

            {l.rm && (
              <Section title={t("Assigned by")} id="lrm">
                <RmCard rm={l.rm} />
              </Section>
            )}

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
    <div className="screen rewards bz-sub gd">
      <SubHero
        title={mason ? t("Guides") : t("Marketing assets")}
        subtitle={mason ? t("Data sheets, how-to videos and product guides") : t("Brochures, posters and sheets to share with clients")}
        fallback={mason ? "/" : "/business?tab=tools"}
      />
      <div className="rewards-sheet">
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
      </div>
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
  const state = useApi(() => api.products(), []);
  return (
    <div className="screen rewards bz-sub">
      <SubHero title={t("Products")} fallback="/business?tab=tools" back={user.role !== "mason"} />
      <div className="rewards-sheet">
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
        const grout = p.id === 'grout' || p.id === 'infinity' || !!p.groutConfig;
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
              {grout || p.coverage || tds ? (
                <section className="pd-block" aria-labelledby="pr">
                  <h2 id="pr">{t("Resources")}</h2>
                  <div className="list-card is-flush">
                    {grout ? <Row icon={CalcIcon} title={t('Grout calculator')} onClick={() => navigate(`/calculator/grout?product=${p.id}`)} /> : p.coverage ? <Row icon={CalcIcon} title={t("Calculate bags")} onClick={() => navigate(`/calculator/adhesive?product=${p.id}`)} /> : null}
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
