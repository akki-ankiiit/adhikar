import React, { useState } from "react";
import { Truck, ShieldCheck, PackageOpen } from "lucide-react";
import { api } from "../../api/client.js";
import { useApi, useApp } from "../../app/context.js";
import { Async, KeyValue, Section, Skeleton } from "../../components/ui.jsx";
import { RewardProgress, RewardStatus, RewardTiming } from "../../components/rewards.jsx";
import { formatDate, formatNumber } from "../../lib/format.js";
import ClaimFlow from "./ClaimFlow.jsx";
import { DetailHero, RewardAction, EarnSheet, RmCard, share } from "./TourDetail.jsx";

export default function GiftDetail({ params }) {
  const state = useApi(() => api.reward(params.id), [params.id]);
  const wallet = useApi(() => api.wallet(), []);
  const { user, toast } = useApp();
  const [claimOpen, setClaimOpen] = useState(false);
  const [earnOpen, setEarnOpen] = useState(false);
  return (
    <Async state={state} skeleton={<div aria-busy><Skeleton h={340} r={0} /><div className="pad" style={{ marginTop: 20, display: "grid", gap: 12 }}><Skeleton h={28} w="70%" /><Skeleton h={120} r={16} /></div></div>}>
      {(g) => (
        <div className="screen detail has-sticky">
          <DetailHero image={g.image} label={g.name} onShare={() => share(g.name, toast)} />
          <div className="detail-head">
            <p className="eyebrow">{g.category}</p>
            <h1>{g.name}</h1>
            <p className="detail-points tnum">{formatNumber(g.requiredPoints)} points</p>
          </div>
          <Section title="Your progress" id="gp-h" className="detail-section">
            <div className="qual-card">
              <div className="qual-top">
                <RewardStatus status={g.status} />
                <RewardTiming reward={g} />
              </div>
              <RewardProgress progress={g.progress} status={g.status} basis="available" label="Available points" />
              <KeyValue
                items={[
                  ["Availability", g.availableQuantity === 0 ? "Currently unavailable" : "Available"],
                  g.qualificationDeadline ? ["Offer ends", formatDate(g.qualificationDeadline)] : null,
                  ["When you claim", `${formatNumber(g.requiredPoints)} points are deducted`],
                ]}
              />
            </div>
          </Section>
          <Section title="About this gift" id="ga-h" className="detail-section">
            <p className="prose">{g.description}</p>
            <KeyValue
              items={[
                ["Brand and model", g.brand ? `${g.brand} ${g.model || ""}` : "Confirmed when your claim is approved"],
                g.variants?.length ? ["Colours", g.variants.join(", ")] : null,
                ...(g.specs || []).map((s) => [s.label, s.value]),
              ]}
            />
          </Section>
          <Section title="Delivery and warranty" id="gd-h" className="detail-section">
            <ul className="inclusions is-stacked">
              <li><PackageOpen size={20} strokeWidth={1.6} aria-hidden /><span><strong>In the box</strong>{g.included.join(", ")}</span></li>
              {g.warranty ? <li><ShieldCheck size={20} strokeWidth={1.6} aria-hidden /><span><strong>Warranty</strong>{g.warranty}</span></li> : null}
              <li><Truck size={20} strokeWidth={1.6} aria-hidden /><span><strong>Delivery or collection</strong>{g.fulfilment}</span></li>
            </ul>
          </Section>
          <Section title="Need help?" id="grm-h" className="detail-section">
            <RmCard rm={user.rm} />
          </Section>
          <RewardAction reward={g} kind="gift" onClaim={() => setClaimOpen(true)} onEarn={() => setEarnOpen(true)} />
          {g.status === "eligible" ? <ClaimFlow reward={g} open={claimOpen} onClose={() => setClaimOpen(false)} wallet={wallet.data} /> : null}
          <EarnSheet open={earnOpen} onClose={() => setEarnOpen(false)} role={user.role} />
        </div>
      )}
    </Async>
  );
}
