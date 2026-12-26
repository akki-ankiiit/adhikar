import React, { useState } from "react";
import { Clock } from "lucide-react";
import { ArrowLeft, Check, Download, CalendarDays, Hash, Banknote, Coins, Gift, QrCode, Landmark, ReceiptText, CircleCheck, CircleX, Undo2, Wallet as WalletIcon } from "lucide-react";
import { api } from "../../api/client.js";
import { useApi, useApp } from "../../app/context.js";
import { useRouter } from "../../app/router.js";
import { Async, Button, IconButton, StickyBar, EmptyState, KeyValue, PageTitle, Row, Section, Segmented, TopBar, Skeleton, ErrorState, Notice, cx } from "../../components/ui.jsx";
import { TxRow } from "../home/Home.jsx";
import GoldCoin from "../../components/GoldCoin.jsx";
import { Rupees } from "../../components/Rupees.jsx";
import { Logo } from "../../components/Logo.jsx";
import ReceiptPrinter from "../../components/kokonutui/receipt-printer.tsx";
import { MACHINE_AT_BOTTOM } from "../../components/kokonutui/machine.ts";
import { useT } from "../../lib/i18n.js";
import { saveReceipt } from "../../lib/receipt.js";
import { formatDateTime, formatNumber, formatRupees, formatSigned, relativeDay } from "../../lib/format.js";

export function Wallet() {
  const t = useT();
  const { user } = useApp();
  const { navigate, back } = useRouter();
  const mason = user.role === "mason";
  const [filter, setFilter] = useState("all");
  const wallet = useApi(() => api.wallet(), []);
  const ledger = useApi(() => api.ledger(filter), [filter]);
  const w = wallet.data;

  // Group by day for scanning
  const groups = [];
  (ledger.data || []).forEach((tx) => {
    const k = relativeDay(tx.date);
    const g = groups[groups.length - 1];
    if (g && g.k === k) g.items.push(tx);
    else groups.push({ k, items: [tx] });
  });

  const canRedeem = !w || w.available >= (w.cash?.min || 0);

  return (
    <div className="screen wallet">
      <section className="hero hero-mason hero-sheet" aria-label={t("Balance")}>
        <header className="wallet-bar">
          {mason ? null : <IconButton icon={ArrowLeft} label={t("Back")} className="on-hero" onClick={() => back("/")} />}
          <h1>{mason ? t("Wallet") : t("Points")}</h1>
        </header>
        {wallet.error && !w ? (
          <ErrorState error={wallet.error} onRetry={wallet.reload} compact />
        ) : (
          <div className="hero-points">
            {w ? <p className="hero-balance has-coin tnum" aria-live="polite"><GoldCoin size={104} /><span className="coin-digits">{formatNumber(w.available)}</span></p> : <Skeleton h={56} w={180} r={12} className="on-hero" />}
            {w ? <p className="hero-sub is-label">{t("Available points")}</p> : null}
          </div>
        )}
        {mason ? (
          <div className="hero-actions">
            <button className="hero-action is-primary" onClick={() => navigate("/redeem")} disabled={!canRedeem}>
              <Banknote size={20} strokeWidth={1.75} aria-hidden />
              <span>{t("Redeem cash")}</span>
            </button>
            <button className="hero-action" onClick={() => navigate("/payment-methods")}>
              <Landmark size={20} strokeWidth={1.75} aria-hidden />
              <span>{t("Accounts")}</span>
            </button>
          </div>
        ) : null}
        {mason && !canRedeem ? <p className="wallet-hint">{t("Redeem from {n} points", { n: formatNumber(w.cash.min) })}</p> : null}
      </section>

      <div className="home-sheet">
      <dl className="wallet-split" aria-label={t("Points summary")}>
        <div className="is-earned">
          <dt>{t("Total points earned")}</dt>
          <dd className="tnum">{w ? formatNumber(w.lifetimeEarned) : "—"}</dd>
        </div>
        <div>
          <dt>{t("Total redeemed")}</dt>
          <dd className="tnum">{w ? formatNumber(w.redeemed) : "—"}</dd>
        </div>
      </dl>

      {!mason ? (
        <div className="wallet-links">
          <Row icon={ReceiptText} title={t("My claims")} onClick={() => navigate("/claims")} />
        </div>
      ) : null}

      <Section title={t("History")} id="history-h">
        <Segmented
          label={t("Transaction type")}
          value={filter}
          onChange={setFilter}
          options={[
            { value: "all", label: t("All") },
            { value: "earned", label: t("Earned") },
            { value: "redemption", label: mason ? t("Redeemed") : t("Used") },
          ]}
        />
        <div className="wallet-history">
          <Async state={ledger}>
            {(items) =>
              items.length ? (
                groups.map((g) => (
                  <div key={g.k + g.items[0].id} className="tx-group">
                    <p className="tx-day">{g.k}</p>
                    <div className="tx-card">
                      {g.items.map((tx) => <TxRow key={tx.id} tx={tx} showTime onOpen={() => navigate(`/wallet/transactions/${tx.id}`)} />)}
                    </div>
                  </div>
                ))
              ) : (
                <EmptyState icon={WalletIcon} title={t("Nothing yet")} />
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
  pending: { label: "Awaiting review", icon: Clock, tone: "warning" },
  processing: { label: "Processing", icon: Clock, tone: "warning" },
  rejected: { label: "Rejected", icon: CircleX, tone: "error" },
  failed: { label: "Failed", icon: CircleX, tone: "error" },
  reversed: { label: "Reversed", icon: Undo2, tone: "error" },
};

export function TxStatus({ status }) {
  const t = useT();
  const s = TX_STATUS[status] || TX_STATUS.completed;
  return (
    <span className={cx("status", `tone-${s.tone}`)}>
      <s.icon size={16} strokeWidth={1.75} aria-hidden />
      {t(s.label)}
    </span>
  );
}

export function TransactionDetail({ params }) {
  const t = useT();
  const { back, navigate } = useRouter();
  const { toast } = useApp();
  const state = useApi(() => api.transaction(params.id), [params.id]);
  const [landed, setLanded] = useState(false);
  return (
    <div className="screen txd">
      <Async state={state}>
        {(tx) => {
          const earn = tx.points > 0;
          const Icon = tx.cash ? Banknote : !earn ? Gift : /scan/i.test(tx.title || "") ? QrCode : Coins;
          const bad = ["failed", "reversed", "rejected"].includes(tx.status);
          const waiting = ["pending", "processing"].includes(tx.status);
          const tone = bad ? "bad" : "ok";
          const kind = tx.cash ? "Cash redemption" : earn ? "Points earned" : "Points redeemed";
          const receipt = {
            items: [{ name: t(tx.title), quantity: 1, price: tx.cash ?? Math.abs(tx.points) }],
            details: [
              [t("Type"), t(kind)],
              tx.cash ? [t("Points used"), formatNumber(-tx.points)] : null,
              tx.destination ? [t("Paid to"), tx.destination.title] : null,
              [t("Status"), t({ completed: "Completed", pending: "Pending", processing: "Processing", failed: "Failed", reversed: "Reversed" }[tx.status] || "Completed"), bad ? "error" : tx.status === "completed" ? "success" : undefined],
            ].filter(Boolean),
          };
          const file = {
            merchant: "Adhikar",
            order: tx.reference || tx.id,
            date: formatDateTime(tx.date),
            items: receipt.items,
            details: receipt.details,
            tone: bad ? "error" : undefined,
            total: tx.cash ?? Math.abs(tx.points),
            currency: tx.cash ? "₹" : "",
            footer: bad ? "Points returned to your wallet" : tx.cash ? "Paid successfully" : "Points added to your wallet",
            formatMoney: formatNumber,
          };
          const save = async () => {
            try {
              await saveReceipt(file, `Adhikar-receipt-${tx.reference || tx.id}.png`);
              toast(t("Receipt saved"));
            } catch (e) {
              toast(e.message, "error");
            }
          };
          return (
            <>
              <header className={cx("hero hero-mason hero-sheet sr-hero txd-hero", bad && "is-bad")}>
                <div className="sr-bar">
                  <IconButton icon={ArrowLeft} label={t("Back")} className="on-hero" onClick={() => back("/wallet")} />
                </div>
                <div className="hero-points sr-points">
                  <p className="hero-balance has-coin tnum" aria-live="polite">
                    <span className="sr-coin">
                      <GoldCoin size={96} motion="settle" onSettled={() => setLanded(true)} />
                      <span className={cx("rd-badge", landed && "is-in", bad && "is-failed")} aria-hidden="true">
                        {waiting ? <Clock size={20} /> : bad ? <CircleX size={18} strokeWidth={2.5} /> : <Check size={18} strokeWidth={3} />}
                      </span>
                    </span>
                    <span className="coin-label">{t(kind)}</span>
                    <span className="coin-digits">{tx.cash ? <Rupees value={tx.cash} /> : formatSigned(tx.points)}</span>
                  </p>
                  {tx.cash ? <p className="hero-chip tnum">{t("{n} points", { n: formatNumber(-tx.points) })}</p> : null}
                </div>
              </header>
              <div className="home-sheet txd-sheet">
                {tx.status === "rejected" ? (
                  <Notice tone="error" title={t("Rejected")}>{tx.redemption?.reason} {t("Your points are back.")}</Notice>
                ) : tx.status === "failed" ? (
                  <Notice tone="error" title={t("Payment failed")}>{t("{n} points are back in your balance.", { n: formatNumber(-tx.points) })}</Notice>
                ) : tx.status === "reversed" ? (
                  <Notice tone="error" title={t("Payment reversed")}>{t("Your points are back.")}</Notice>
                ) : null}
                <dl className="txd-card" aria-label={t("Details")}>
                  <div>
                    <dt>{t("Status")}</dt>
                    <dd><TxStatus status={tx.status} /></dd>
                  </div>
                  {tx.title !== kind ? (
                    <div>
                      <dt>{t("For")}</dt>
                      <dd>{t(tx.title)}</dd>
                    </div>
                  ) : null}
                  <div>
                    <dt>{t("Date")}</dt>
                    <dd>{formatDateTime(tx.date)}</dd>
                  </div>
                  {tx.reference ? (
                    <div>
                      <dt>{t("Reference")}</dt>
                      <dd className="tnum">{tx.reference}</dd>
                    </div>
                  ) : null}
                  {tx.destination ? (
                    <div>
                      <dt>{t(waiting || bad ? "Account" : "Paid to")}</dt>
                      <dd>{tx.destination.title}<span className="tnum">{t(tx.destination.subtitle)}</span></dd>
                    </div>
                  ) : null}
                  {tx.redemption ? (
                    <div>
                      <dt>{t("Updated")}</dt>
                      <dd>{formatDateTime(tx.redemption.updatedAt)}</dd>
                    </div>
                  ) : null}
                </dl>
                {tx.cash || bad ? <Button variant="secondary" block onClick={() => navigate("/support")}>{t("Need help with this?")}</Button> : null}
              {!waiting && !bad && <section className={cx("txd-panel", `is-${tone}`)} aria-label={t("Receipt")}>
                <h2>{t("Receipt")}</h2>
              <div className="txd-machine">
                <ReceiptPrinter
                  className={MACHINE_AT_BOTTOM}
                  merchant="Adhikar"
                  logo={<Logo size={22} fixed />}
                  order={tx.reference || tx.id}
                  date={formatDateTime(tx.date)}
                  items={receipt.items}
                  details={receipt.details}
                  footer={t(bad ? "Points returned to your wallet" : tx.cash ? "Paid successfully" : "Points added to your wallet")}
                  formatMoney={formatNumber}
                  currency={tx.cash ? "₹" : ""}
                  tax={0}
                  showSubtotal={false}
                  tone={bad ? "error" : undefined}
                />
              </div>
              </section>}
              </div>
              <StickyBar>
                {!waiting && !bad && <Button variant="secondary" icon={Download} onClick={save}>{t("Save")}</Button>}
                <Button block onClick={() => back("/wallet")}>{t("Done")}</Button>
              </StickyBar>
            </>
          );
        }}
      </Async>
    </div>
  );
}
