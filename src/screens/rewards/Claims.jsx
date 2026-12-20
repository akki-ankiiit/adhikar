import React, { useState } from "react";
import { ReceiptText, Check, Download, Info } from "lucide-react";
import { api } from "../../api/client.js";
import { useApi, useApp } from "../../app/context.js";
import { useRouter } from "../../app/router.js";
import { Async, Button, EmptyState, Segmented, Section, StickyBar, SubHero, TopBar, Img, Skeleton } from "../../components/ui.jsx";
import { ClaimRow, ClaimStatus, ClaimTimeline, claimNextStep } from "../../components/rewards.jsx";
import { formatDate, formatDateTime, formatNumber } from "../../lib/format.js";
import { useT } from "../../lib/i18n.js";
import { RmCard } from "./TourDetail.jsx";
import { img } from "../../data/media.js";

const CLAIM_TABS = [
  { value: "all", label: "All" },
  { value: "tour", label: "Tours" },
  { value: "gift", label: "Gifts" },
];

export function Claims() {
  const t = useT();
  const { navigate } = useRouter();
  const [filter, setFilter] = useState("all");
  const state = useApi(() => api.claims(), []);
  const all = state.data || [];
  const open = all.filter((c) => !["fulfilled", "rejected", "cancelled"].includes(c.status)).length;
  const done = all.filter((c) => c.status === "fulfilled").length;
  const tabs = CLAIM_TABS.map((o) => ({
    ...o,
    label: t(o.label),
    count: state.data ? (o.value === "all" ? all.length : all.filter((c) => c.rewardType === o.value).length) : undefined,
  }));
  return (
    <div className="screen rewards bz-sub tmp">
      <SubHero
        title={t("My claims")}
        fallback="/rewards"
        subtitle={state.data && all.length ? `${formatNumber(open)} ${t("In progress")} · ${formatNumber(done)} ${t("Completed")}` : t("Track tours and gifts you have claimed")}
      />
      <div className="rewards-sheet rwl-sheet">
        <div className="cl-switch">
          <Segmented label={t("Claim type")} value={filter} onChange={setFilter} options={tabs} />
        </div>
        <Async state={state}>
          {(claims) => {
            const items = claims.filter((c) => filter === "all" || c.rewardType === filter);
            return items.length ? (
              <div className="rwl-list is-claims">
                {items.map((c) => <ClaimRow key={c.id} claim={c} onOpen={() => navigate(`/claims/${c.id}`)} />)}
              </div>
            ) : (
              <EmptyState
                icon={ReceiptText}
                title={t("No claims yet")}
                body={t("Claimed tours and gifts show here")}
                action={<Button variant="secondary" size="sm" onClick={() => navigate("/rewards")}>{t("Browse rewards")}</Button>}
              />
            );
          }}
        </Async>
      </div>
    </div>
  );
}

export function ClaimDetail({ params, query }) {
  const t = useT();
  const { navigate } = useRouter();
  const { user } = useApp();
  const state = useApi(() => api.claim(params.id), [params.id]);
  const isNew = query.new === "1";
  return (
    <div className="screen">
      {!isNew ? <TopBar title={t("Claim")} fallback="/claims" /> : null}
      <Async state={state} skeleton={<div className="pad" style={{ display: "grid", gap: 12, paddingTop: 24 }}><Skeleton h={64} /><Skeleton h={200} r={16} /></div>}>
        {(c) =>
          isNew ? (
            <div className="clm-done">
              <div className="clm-done-top">
                <span className="clm-done-mark" aria-hidden><Check size={36} strokeWidth={2.5} /></span>
                <h1>{t("Claim submitted")}</h1>
                <p>{t("Your relationship manager will call you.")}</p>
              </div>
              <div className="clm-done-reward">
                <Img src={c.image} className="clm-done-img" />
                <div>
                  <p className="eyebrow">{t(c.rewardType === "tour" ? "Tour" : "Gift")}</p>
                  <strong>{t(c.rewardName)}</strong>
                </div>
              </div>
              <dl className="clm-lines">
                <div><dt>{t("Reference")}</dt><dd className="tnum">{c.reference}</dd></div>
                <div><dt>{t("Submitted")}</dt><dd>{formatDateTime(c.createdAt)}</dd></div>
                <div><dt>{t("Status")}</dt><dd><ClaimStatus status={c.status} /></dd></div>
                {c.pointsDeducted ? <div><dt>{t("Deducted")}</dt><dd className="tnum">{formatNumber(c.pointsDeducted)}</dd></div> : null}
              </dl>
              <StickyBar className="success-bar">
                <Button variant="secondary" onClick={() => navigate("/rewards", { replace: true })}>{t("Done")}</Button>
                <Button block onClick={() => navigate(`/claims/${c.id}`, { replace: true })}>{t("Track claim")}</Button>
              </StickyBar>
            </div>
          ) : (
            <>
              <header className="clm-hero">
                <Img src={c.image} className="clm-hero-img" ratio="16 / 9" eager />
                <div className="clm-hero-text">
                  <p className="eyebrow">{t(c.rewardType === "tour" ? "Tour claim" : "Gift claim")}</p>
                  <h1>{t(c.rewardName)}</h1>
                  <ClaimStatus status={c.status} />
                </div>
              </header>
              {claimNextStep(c.status) ? <p className="clm-next"><Info size={18} strokeWidth={1.75} aria-hidden />{t(claimNextStep(c.status))}</p> : null}
              <Section title={t("Progress")} id="tl-h">
                <ClaimTimeline events={c.timeline} />
              </Section>
              <Section title={t("Details")} id="cd-h">
                <dl className="clm-lines">
                  <div><dt>{t("Reference")}</dt><dd className="tnum">{c.reference}</dd></div>
                  <div><dt>{t("Submitted")}</dt><dd>{formatDate(c.createdAt)}</dd></div>
                  <div><dt>{t("Your points")}</dt><dd className="tnum">{formatNumber(c.qualifyingPoints)}</dd></div>
                  <div><dt>{t("Deducted")}</dt><dd className="tnum">{c.pointsDeducted ? formatNumber(c.pointsDeducted) : t("None")}</dd></div>
                  {c.details?.variant ? <div><dt>{t("Colour")}</dt><dd>{t(c.details.variant)}</dd></div> : null}
                  {c.details?.fulfilment ? <div><dt>{t("Receive")}</dt><dd>{t(c.details.fulfilment)}</dd></div> : null}
                  {c.details?.dietary ? <div><dt>{t("Meals")}</dt><dd>{t(c.details.dietary)}</dd></div> : null}
                </dl>
              </Section>
              <Section title={t("Your manager")} id="crm-h">
                <RmCard rm={user.rm} />
              </Section>
            </>
          )
        }
      </Async>
    </div>
  );
}

export function Memories() {
  const t = useT();
  const { navigate } = useRouter();
  const state = useApi(() => api.memories(), []);
  return (
    <div className="screen">
      <TopBar title="" fallback="/rewards" />
      <div className="page-title">
        <div>
          <h1>{t("Memories")}</h1>
        </div>
      </div>
      <Async state={state}>
        {(items) => (
          <div className="memory-list">
            {items.map((m, i) => (
              <button key={m.id} className={i === 0 ? "memory-card is-lead" : "memory-card"} onClick={() => navigate(`/memories/${m.id}`)}>
                <Img src={m.cover} ratio={i === 0 ? "4 / 5" : "4 / 3"} eager={i === 0} />
                <span className="memory-text">
                  <span className="memory-meta">{formatDate(m.date, { short: true })}</span>
                  <strong>{t(m.title)}</strong>
                  <span>{t(m.place)}</span>
                </span>
              </button>
            ))}
          </div>
        )}
      </Async>
    </div>
  );
}

export function MemoryDetail({ params }) {
  const t = useT();
  const state = useApi(() => api.memories(), []);
  return (
    <div className="screen">
      <TopBar title="" fallback="/memories" />
      <Async state={state}>
        {(items) => {
          const m = items.find((x) => x.id === params.id);
          if (!m) return <EmptyState title={t("Memory not found")} />;
          return (
            <>
              <div className="page-title">
                <div>
                  <h1>{t(m.title)}</h1>
                  <p>{t(m.place)} · {formatDate(m.date)}</p>
                </div>
              </div>
              <div className="gallery">
                {m.photos.map((p, i) => (
                  <figure key={p + i}>
                    <Img src={p} ratio={i === 0 ? "4 / 3" : "1 / 1"} />
                  </figure>
                ))}
              </div>
              <p className="caption pad">{t("For personal use only")}</p>
              <div className="pad">
                <a className="btn btn-secondary btn-block" href={img(m.cover)} download={`${m.title}.jpg`}>
                  <Download size={20} strokeWidth={1.75} aria-hidden />
                  <span>{t("Download")}</span>
                </a>
              </div>
            </>
          );
        }}
      </Async>
    </div>
  );
}
