import React, { useState } from "react";
import { Banknote, Landmark, ReceiptText, CircleCheck, Hourglass, CircleX, Undo2, Wallet as WalletIcon } from "lucide-react";
import { api } from "../../api/client.js";
import { useApi, useApp } from "../../app/context.js";
import { useRouter } from "../../app/router.js";
import { Async, Button, EmptyState, Filters, KeyValue, Row, TopBar, Skeleton, ErrorState, Notice, cx } from "../../components/ui.jsx";
import { TxRow } from "../home/Home.jsx";
import { formatDateTime, formatNumber, formatRupees, formatSigned, relativeDay } from "../../lib/format.js";

export function Wallet() {
  const { user } = useApp();
  const { navigate } = useRouter();
  const mason = user.role === "mason";
  const [filter, setFilter] = useState("all");
  const wallet = useApi(() => api.wallet(), []);
  const ledger = useApi(() => api.ledger(filter), [filter]);
  const w = wallet.data;

  // Group by day for scanning
  const groups = [];
  (ledger.data || []).forEach((t) => {
    const k = relativeDay(t.date);
    const g = groups[groups.length - 1];
    if (g && g.k === k) g.items.push(t);
    else groups.push({ k, items: [t] });
  });

  return (
    <div className="screen">
      {mason ? null : <TopBar title="" fallback="/" />}
      <div className="page-title">
        <div>
          <h1>{mason ? "Wallet" : "Points"}</h1>
        </div>
      </div>
      <div className="wallet-card">
        {wallet.error && !w ? (
          <ErrorState error={wallet.error} onRetry={wallet.reload} compact />
        ) : (
          <>
            <p className="wallet-label">Available balance</p>
            {w ? <p className="wallet-balance tnum">{formatNumber(w.available)} <span>points</span></p> : <Skeleton h={40} w={200} />}
            {mason && w?.cash ? <p className="wallet-cash tnum">Cash equivalent {formatRupees(w.available * w.cash.rate)}</p> : null}
            <dl className="wallet-split">
              <div>
                <dt>Pending</dt>
                <dd className="tnum">{w ? formatNumber(w.pending + (w.reserved || 0)) : "—"}</dd>
              </div>
              <div>
                <dt>Redeemed</dt>
                <dd className="tnum">{w ? formatNumber(w.redeemed) : "—"}</dd>
              </div>
              <div>
                <dt>Lifetime earned</dt>
                <dd className="tnum">{w ? formatNumber(w.lifetimeEarned) : "—"}</dd>
              </div>
            </dl>
            {mason ? (
              <div className="btn-row">
                <Button icon={Banknote} onClick={() => navigate("/redeem")} disabled={w && w.available < (w.cash?.min || 0)}>Redeem cash</Button>
                <Button variant="secondary" icon={Landmark} onClick={() => navigate("/payment-methods")}>Accounts</Button>
              </div>
            ) : null}
          </>
        )}
      </div>
      {mason && w && w.available < (w.cash?.min || 0) ? (
        <div className="pad"><Notice tone="neutral">You can redeem once you have {formatNumber(w.cash.min)} points.</Notice></div>
      ) : null}
      {!mason ? (
        <div className="list-card is-flush">
          <Row icon={ReceiptText} title="My claims" subtitle="Tours and gifts you've claimed" onClick={() => navigate("/claims")} />
        </div>
      ) : null}
      <h2 className="section-title">History</h2>
      <Filters
        label="Transaction type"
        value={filter}
        onChange={setFilter}
        options={[
          { value: "all", label: "All" },
          { value: "earned", label: "Earned" },
          { value: "redemption", label: mason ? "Redemption" : "Used" },
        ]}
      />
      <Async state={ledger}>
        {(items) =>
          items.length ? (
            <div className="tx-groups">
              {groups.map((g) => (
                <div key={g.k + g.items[0].id}>
                  <p className="tx-day">{g.k}</p>
                  <div className="list-card is-flush">
                    {g.items.map((t) => <TxRow key={t.id} tx={t} onOpen={() => navigate(`/wallet/transactions/${t.id}`)} />)}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState icon={WalletIcon} title="No transactions" body={filter === "redemption" ? "Redemptions you make appear here." : "Points you earn appear here."} />
          )
        }
      </Async>
    </div>
  );
}

const TX_STATUS = {
  completed: { label: "Completed", icon: CircleCheck, tone: "success" },
  pending: { label: "Pending", icon: Hourglass, tone: "warning" },
  processing: { label: "Processing", icon: Hourglass, tone: "warning" },
  failed: { label: "Failed", icon: CircleX, tone: "error" },
  reversed: { label: "Reversed", icon: Undo2, tone: "error" },
};

export function TxStatus({ status }) {
  const s = TX_STATUS[status] || TX_STATUS.completed;
  return (
    <span className={cx("status", `tone-${s.tone}`)}>
      <s.icon size={16} strokeWidth={1.75} aria-hidden />
      {s.label}
    </span>
  );
}

export function TransactionDetail({ params }) {
  const state = useApi(() => api.transaction(params.id), [params.id]);
  return (
    <div className="screen">
      <TopBar title="Transaction" fallback="/wallet" />
      <Async state={state}>
        {(t) => {
          const isRedemption = !!t.redemptionId;
          return (
            <>
              <div className="tx-hero">
                <p className="tx-hero-amt tnum">{formatSigned(t.points)} <span>points</span></p>
                {t.cash ? <p className="tx-hero-cash tnum">{formatRupees(t.cash)}</p> : null}
                <p className="tx-hero-title">{t.title}</p>
                <TxStatus status={t.status} />
              </div>
              {t.status === "failed" ? (
                <div className="pad"><Notice tone="error" title="Payment failed">The transfer didn't go through. {formatNumber(-t.points)} points have been restored to your balance. You can try again with another account.</Notice></div>
              ) : t.status === "reversed" ? (
                <div className="pad"><Notice tone="error" title="Payment reversed">The bank returned this payment. Your points have been restored.</Notice></div>
              ) : isRedemption && ["pending", "processing"].includes(t.status) ? (
                <div className="pad"><Notice tone="warning" title="Points reserved">These points are held while the transfer is processed. Most transfers complete within one working day.</Notice></div>
              ) : null}
              <div className="pad">
                <KeyValue
                  items={[
                    ["Date", formatDateTime(t.date)],
                    t.reference ? ["Reference", <span className="tnum">{t.reference}</span>] : null,
                    t.destination ? ["Paid to", `${t.destination.title} ${t.destination.subtitle}`] : null,
                    t.redemption ? ["Last updated", formatDateTime(t.redemption.updatedAt)] : null,
                  ]}
                />
              </div>
            </>
          );
        }}
      </Async>
    </div>
  );
}
