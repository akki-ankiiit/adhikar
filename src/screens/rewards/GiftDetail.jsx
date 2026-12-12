import React, { useState } from "react";
import { Truck, ShieldCheck, PackageOpen } from "lucide-react";
import { api } from "../../api/client.js";
import { useApi, useApp } from "../../app/context.js";
import { Async, KeyValue, Section, Skeleton } from "../../components/ui.jsx";
import { RewardProgress, RewardStatus, RewardTiming } from "../../components/rewards.jsx";
import { formatDate, formatNumber } from "../../lib/format.js";
import { useT } from "../../lib/i18n.js";
import ClaimFlow from "./ClaimFlow.jsx";
import { DetailHero, RewardAction, EarnSheet, RmCard, share } from "./TourDetail.jsx";

export default function GiftDetail({ params }) {
  const t = useT();
  const state = useApi(() => api.reward(params.id), [params.id]);
  const wallet = useApi(() => api.wallet(), []);
  const { user, toast } = useApp();
  const [claimOpen, setClaimOpen] = useState(false);
  const [earnOpen, setEarnOpen] = useState(false);
  return (
    <Async state={state} skeleton={<div aria-busy><Skeleton h={340} r={0} /><div className="pad" style={{ marginTop: 20, display: "grid", gap: 12 }}><Skeleton h={28} w="70%" /><Skeleton h={120} r={16} /></div></div>}>
      {(g) => (
        <div className="screen detail has-sticky">
          <DetailHero image={g.image} label={t(g.name)} onShare={() => share(t(g.name), toast)} />
          <div className="detail-head">
            <p className="eyebrow">{t(g.category)}</p>
            <h1>{t(g.name)}</h1>
            <p className="detail-points tnum">{t("{n} points", { n: formatNumber(g.requiredPoints) })}</p>
          </div>
          <Section title={t("Progress")} id="gp-h" className="detail-section">
            <div className="qual-card">
              <div className="qual-top">
                <RewardStatus status={g.status} />
                <RewardTiming reward={g} />
              </div>
              <RewardProgress progress={g.progress} status={g.status} label={t("Your points")} />
              <KeyValue
                items={[
                  [t("Stock"), t(g.availableQuantity === 0 ? "Out of stock" : "In stock")],
                  g.qualificationDeadline ? [t("Ends"), formatDate(g.qualificationDeadline)] : null,
                  [t("Deducted on claim"), <span className="tnum">{formatNumber(g.requiredPoints)}</span>],
                ]}
              />
            </div>
          </Section>
          <Section title={t("About")} id="ga-h" className="detail-section">
            <p className="prose">{t(g.description)}</p>
            <KeyValue
              items={[
                [t("Model"), g.brand ? `${g.brand} ${g.model || ""}` : t("Confirmed on approval")],
                g.variants?.length ? [t("Colours"), g.variants.map((v) => t(v)).join(", ")] : null,
                ...(g.specs || []).map((s) => [t(s.label), t(s.value)]),
              ]}
            />
          </Section>
          <Section title={t("Delivery")} id="gd-h" className="detail-section">
            <ul className="inclusions is-stacked">
              <li><PackageOpen size={20} strokeWidth={1.6} aria-hidden /><span><strong>{t("In the box")}</strong>{g.included.map((x) => t(x)).join(", ")}</span></li>
              {g.warranty ? <li><ShieldCheck size={20} strokeWidth={1.6} aria-hidden /><span><strong>{t("Warranty")}</strong>{t(g.warranty)}</span></li> : null}
              <li><Truck size={20} strokeWidth={1.6} aria-hidden /><span><strong>{t("Delivery")}</strong>{t(g.fulfilment)}</span></li>
            </ul>
          </Section>
          <Section title={t("Need help?")} id="grm-h" className="detail-section">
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
