import React, { useState } from "react";
import { ReceiptText, CircleCheck, Download } from "lucide-react";
import { api } from "../../api/client.js";
import { useApi, useApp } from "../../app/context.js";
import { useRouter } from "../../app/router.js";
import { Async, Button, EmptyState, Filters, KeyValue, Section, TopBar, Img, Skeleton } from "../../components/ui.jsx";
import { ClaimRow, ClaimStatus, ClaimTimeline, claimNextStep } from "../../components/rewards.jsx";
import { formatDate, formatDateTime, formatNumber } from "../../lib/format.js";
import { RmCard } from "./TourDetail.jsx";
import { img } from "../../data/media.js";

export function Claims() {
  const { navigate } = useRouter();
  const [filter, setFilter] = useState("all");
  const state = useApi(() => api.claims(), []);
  return (
    <div className="screen">
      <TopBar title="My claims" fallback="/rewards" />
      <Filters
        label="Claim type"
        value={filter}
        onChange={setFilter}
        options={[
          { value: "all", label: "All" },
          { value: "tour", label: "Tours" },
          { value: "gift", label: "Gifts" },
        ]}
      />
      <Async state={state}>
        {(claims) => {
          const items = claims.filter((c) => filter === "all" || c.rewardType === filter);
          return items.length ? (
            <div className="list-card is-flush">
              {items.map((c) => <ClaimRow key={c.id} claim={c} onOpen={() => navigate(`/claims/${c.id}`)} />)}
            </div>
          ) : (
            <EmptyState
              icon={ReceiptText}
              title="No claims yet"
              body="When you claim a tour or gift, you can follow its progress here."
              action={<Button variant="secondary" size="sm" onClick={() => navigate("/rewards")}>Browse rewards</Button>}
            />
          );
        }}
      </Async>
    </div>
  );
}

export function ClaimDetail({ params, query }) {
  const { navigate } = useRouter();
  const { user } = useApp();
  const state = useApi(() => api.claim(params.id), [params.id]);
  const isNew = query.new === "1";
  return (
    <div className="screen">
      {!isNew ? <TopBar title="Claim" fallback="/claims" /> : null}
      <Async state={state} skeleton={<div className="pad" style={{ display: "grid", gap: 12, paddingTop: 24 }}><Skeleton h={64} /><Skeleton h={200} r={16} /></div>}>
        {(c) =>
          isNew ? (
            <div className="success">
              <span className="success-icon"><CircleCheck size={40} strokeWidth={1.5} aria-hidden /></span>
              <h1>{c.rewardType === "tour" ? "Tour claim submitted" : "Gift claim submitted"}</h1>
              <p>{c.rewardType === "tour" ? "Your relationship manager will contact you regarding the next steps." : "Your relationship manager will assist you with the next steps."}</p>
              <div className="success-card">
                <KeyValue
                  items={[
                    [c.rewardType === "tour" ? "Tour" : "Gift", c.rewardName],
                    ["Claim reference", <span className="tnum">{c.reference}</span>],
                    ["Submitted", formatDateTime(c.createdAt)],
                    ["Status", <ClaimStatus status={c.status} />],
                    c.pointsDeducted ? ["Points deducted", <span className="tnum">{formatNumber(c.pointsDeducted)}</span>] : null,
                  ]}
                />
              </div>
              <div className="success-actions">
                <Button block onClick={() => navigate(`/claims/${c.id}`, { replace: true })}>Track claim</Button>
                <Button block variant="ghost" onClick={() => navigate("/rewards", { replace: true })}>Back to rewards</Button>
              </div>
            </div>
          ) : (
            <>
              <div className="claim-head">
                <Img src={c.image} className="claim-head-img" />
                <div>
                  <p className="eyebrow">{c.rewardType === "tour" ? "Tour claim" : "Gift claim"}</p>
                  <h1>{c.rewardName}</h1>
                  <ClaimStatus status={c.status} />
                </div>
              </div>
              {claimNextStep(c.status) ? <p className="next-step">{claimNextStep(c.status)}</p> : null}
              <Section title="Progress" id="tl-h">
                <ClaimTimeline events={c.timeline} />
              </Section>
              <Section title="Details" id="cd-h">
                <KeyValue
                  items={[
                    ["Reference", <span className="tnum">{c.reference}</span>],
                    ["Submitted", formatDate(c.createdAt)],
                    ["Qualifying points at claim", <span className="tnum">{formatNumber(c.qualifyingPoints)}</span>],
                    ["Points deducted", c.pointsDeducted ? <span className="tnum">{formatNumber(c.pointsDeducted)}</span> : "None"],
                    c.details?.variant ? ["Colour", c.details.variant] : null,
                    c.details?.fulfilment ? ["Receive by", c.details.fulfilment] : null,
                    c.details?.dietary ? ["Meal preference", c.details.dietary] : null,
                  ]}
                />
              </Section>
              <Section title="Relationship manager" id="crm-h">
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
  const { navigate } = useRouter();
  const state = useApi(() => api.memories(), []);
  return (
    <div className="screen">
      <TopBar title="" fallback="/rewards" />
      <div className="page-title">
        <div>
          <h1>Memories</h1>
          <p>Moments from earlier Adhikar journeys and events.</p>
        </div>
      </div>
      <Async state={state}>
        {(items) => (
          <div className="memory-list">
            {items.map((m, i) => (
              <button key={m.id} className={i === 0 ? "memory-card is-lead" : "memory-card"} onClick={() => navigate(`/memories/${m.id}`)}>
                <Img src={m.cover} ratio={i === 0 ? "4 / 5" : "4 / 3"} eager={i === 0} />
                <span className="memory-text">
                  <span className="memory-meta">{m.kind} · {formatDate(m.date)}</span>
                  <strong>{m.title}</strong>
                  <span>{m.place} · {m.photos.length} {m.photos.length === 1 ? "photo" : "photos"}</span>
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
  const state = useApi(() => api.memories(), []);
  return (
    <div className="screen">
      <TopBar title="" fallback="/memories" />
      <Async state={state}>
        {(items) => {
          const m = items.find((x) => x.id === params.id);
          if (!m) return <EmptyState title="Memory not found" />;
          return (
            <>
              <div className="page-title">
                <div>
                  <h1>{m.title}</h1>
                  <p>{m.place} · {formatDate(m.date)}</p>
                </div>
              </div>
              <div className="gallery">
                {m.photos.map((p, i) => (
                  <figure key={p + i}>
                    <Img src={p} ratio={i === 0 ? "4 / 3" : "1 / 1"} />
                  </figure>
                ))}
              </div>
              <p className="caption pad">Photos are shared with the consent of participants. Download for personal use only.</p>
              <div className="pad">
                <a className="btn btn-secondary btn-block" href={img(m.cover)} download={`${m.title}.jpg`}>
                  <Download size={20} strokeWidth={1.75} aria-hidden />
                  <span>Download cover photo</span>
                </a>
              </div>
            </>
          );
        }}
      </Async>
    </div>
  );
}
