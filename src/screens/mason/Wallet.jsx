import React, { useState } from "react";
import { ArrowLeft, CalendarDays, Hash, Banknote, Coins, Gift, QrCode, Landmark, ReceiptText, CircleCheck, CircleX, Undo2, Wallet as WalletIcon } from "lucide-react";
import { api } from "../../api/client.js";
import { useApi, useApp } from "../../app/context.js";
import { useRouter } from "../../app/router.js";
import { Async, Button, IconButton, EmptyState, KeyValue, PageTitle, Row, Section, Segmented, TopBar, Skeleton, ErrorState, Notice, cx } from "../../components/ui.jsx";
import { TxRow } from "../home/Home.jsx";
import GoldCoin from "../../components/GoldCoin.jsx";
import { Rupees } from "../../components/Rupees.jsx";
import { Logo } from "../../components/Logo.jsx";
import ReceiptPrinter from "../../components/kokonutui/receipt-printer.tsx";
import { MACHINE_AT_BOTTOM } from "../../components/kokonutui/machine.ts";
import { formatDateTime, formatNumber, formatRupees, formatSigned, relativeDay } from "../../lib/format.js";

export function Wallet() {
  const { user } = useApp();
  const { navigate, back } = useRouter();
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

  const canRedeem = !w || w.available >= (w.cash?.min || 0);

  return (
    <div className="screen wallet">
      <section className="hero hero-mason hero-sheet" aria-label="Balance">
        <header className="wallet-bar">
          {mason ? null : <IconButton icon={ArrowLeft} label="Back" className="on-hero" onClick={() => back("/")} />}
          <h1>{mason ? "Wallet" : "Points"}</h1>
        </header>
        {wallet.error && !w ? (
          <ErrorState error={wallet.error} onRetry={wallet.reload} compact />
        ) : (
          <div className="hero-points">
            {w ? <p className="hero-balance has-coin tnum" aria-live="polite"><GoldCoin size={104} /><span className="coin-digits">{formatNumber(w.available)}</span></p> : <Skeleton h={56} w={180} r={12} className="on-hero" />}
            {w ? <p className="hero-sub is-label">Available points</p> : null}
          </div>
        )}
        {mason ? (
          <div className="hero-actions">
            <button className="hero-action is-primary" onClick={() => navigate("/redeem")} disabled={!canRedeem}>
              <Banknote size={20} strokeWidth={1.75} aria-hidden />
              <span>Redeem cash</span>
            </button>
            <button className="hero-action" onClick={() => navigate("/payment-methods")}>
              <Landmark size={20} strokeWidth={1.75} aria-hidden />
              <span>Accounts</span>
            </button>
          </div>
        ) : null}
        {mason && !canRedeem ? <p className="wallet-hint">Redeem from {formatNumber(w.cash.min)} points</p> : null}
      </section>

      <div className="home-sheet">
      <dl className="wallet-split" aria-label="Points summary">
        <div className="is-earned">
          <dt>Total points earned</dt>
          <dd className="tnum">{w ? formatNumber(w.lifetimeEarned) : "—"}</dd>
        </div>
        <div>
          <dt>Total redeemed</dt>
          <dd className="tnum">{w ? formatNumber(w.redeemed) : "—"}</dd>
        </div>
      </dl>

      {!mason ? (
        <div className="wallet-links">
          <Row icon={ReceiptText} title="My claims" onClick={() => navigate("/claims")} />
        </div>
      ) : null}

      <Section title="History" id="history-h">
        <Segmented
          label="Transaction type"
          value={filter}
          onChange={setFilter}
          options={[
            { value: "all", label: "All" },
            { value: "earned", label: "Earned" },
            { value: "redemption", label: mason ? "Redeemed" : "Used" },
          ]}
        />
        <div className="wallet-history">
          <Async state={ledger}>
            {(items) =>
              items.length ? (
                groups.map((g) => (
                  <div key={g.k + g.items[0].id} className="tx-group">
                    <p className="tx-day">{g.k}</p>
                    {g.items.map((t) => <TxRow key={t.id} tx={t} showTime onOpen={() => navigate(`/wallet/transactions/${t.id}`)} />)}
                  </div>
                ))
              ) : (
                <EmptyState icon={WalletIcon} title="Nothing yet" />
              )
            }
          </Async>
        </div>
      </Section>
      </div>
    </div>
  );
}

const TX_STATUS = {
  completed: { label: "Completed", icon: CircleCheck, tone: "success" },
  // No pending stage for now: anything still waiting reads as paid
  pending: { label: "Completed", icon: CircleCheck, tone: "success" },
  processing: { label: "Completed", icon: CircleCheck, tone: "success" },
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
  const { back, navigate } = useRouter();
  const state = useApi(() => api.transaction(params.id), [params.id]);
  return (
    <div className="screen txd">
      <Async state={state}>
        {(t) => {
          const earn = t.points > 0;
          const Icon = t.cash ? Banknote : !earn ? Gift : /scan/i.test(t.title || "") ? QrCode : Coins;
          const bad = ["failed", "reversed"].includes(t.status);
          const tone = bad ? "bad" : t.cash ? "cash" : earn ? "earn" : "gift";
          const kind = t.cash ? "Cash redemption" : earn ? "Points earned" : "Points redeemed";
          const receipt = {
            items: [{ name: t.title, quantity: 1, price: t.cash ?? Math.abs(t.points) }],
            details: [
              ["Type", kind],
              t.cash ? ["Points used", formatNumber(-t.points)] : null,
              t.destination ? ["Paid to", t.destination.title] : null,
              ["Status", { completed: "Completed", pending: "Pending", processing: "Processing", failed: "Failed", reversed: "Reversed" }[t.status] || "Completed"],
            ].filter(Boolean),
          };
          return (
            <>
              <section className={cx("txd-top", `is-${tone}`)}>
                <Icon className="txd-mark" size={220} strokeWidth={1} aria-hidden />
                <header className="txd-bar">
                  <IconButton icon={ArrowLeft} label="Back" onClick={() => back("/wallet")} />
                  <h1>{kind}</h1>
                </header>
                <div className="txd-sum">
                  <span className="txd-tile"><Icon size={28} strokeWidth={1.75} aria-hidden /></span>
                  {t.title !== kind ? <p className="txd-kind">{t.title}</p> : null}
                  <p className={cx("txd-amount tnum", bad && "is-void")}>
                    {t.cash ? <Rupees value={t.cash} /> : formatSigned(t.points)}
                  </p>
                  {t.cash ? <p className="txd-points tnum">{formatNumber(-t.points)} points</p> : null}
                  <TxStatus status={t.status} />
                </div>
              </section>
              <div className="txd-body">
                {t.status === "failed" ? (
                  <Notice tone="error" title="Payment failed">{formatNumber(-t.points)} points are back in your balance.</Notice>
                ) : t.status === "reversed" ? (
                  <Notice tone="error" title="Payment reversed">Your points are back.</Notice>
                ) : null}
                <dl className="txd-card" aria-label="Details">
                  <div>
                    <dt><CalendarDays size={18} strokeWidth={1.75} aria-hidden />Date</dt>
                    <dd>{formatDateTime(t.date)}</dd>
                  </div>
                  {t.reference ? (
                    <div>
                      <dt><Hash size={18} strokeWidth={1.75} aria-hidden />Reference</dt>
                      <dd className="tnum">{t.reference}</dd>
                    </div>
                  ) : null}
                  {t.destination ? (
                    <div>
                      <dt><Landmark size={18} strokeWidth={1.75} aria-hidden />Paid to</dt>
                      <dd>{t.destination.title}<span className="tnum">{t.destination.subtitle}</span></dd>
                    </div>
                  ) : null}
                  {t.redemption ? (
                    <div>
                      <dt><CircleCheck size={18} strokeWidth={1.75} aria-hidden />Updated</dt>
                      <dd>{formatDateTime(t.redemption.updatedAt)}</dd>
                    </div>
                  ) : null}
                </dl>
                {t.cash || bad ? <Button variant="secondary" block onClick={() => navigate("/support")}>Need help with this?</Button> : null}
              </div>
              <section className={cx("txd-panel", `is-${tone}`)} aria-label="Receipt">
                <h2>Receipt</h2>
              <div className="txd-machine">
                <ReceiptPrinter
                  className={MACHINE_AT_BOTTOM}
                  merchant="Adhikar"
                  logo={<Logo size={22} fixed />}
                  order={t.reference || t.id}
                  date={formatDateTime(t.date)}
                  items={receipt.items}
                  details={receipt.details}
                  footer={bad ? "Points returned to your wallet" : t.cash ? "Paid successfully" : "Points added to your wallet"}
                  formatMoney={formatNumber}
                  currency={t.cash ? "₹" : ""}
                  tax={0}
                  showSubtotal={false}
                />
              </div>
              </section>
            </>
          );
        }}
      </Async>
    </div>
  );
}
