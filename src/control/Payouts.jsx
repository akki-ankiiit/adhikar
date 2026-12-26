import React, { useLayoutEffect, useRef, useState } from "react";
import { Check, Plus, Wallet } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { gsap } from "gsap";
import { Button, Segmented } from "../components/ui.jsx";
import { newKey } from "../api/client.js";
import { date, Empty, Facts, Input, num } from "./common.jsx";
import "./payouts.css";

const money = (n) => `₹${num(n)}`;
const destination = (r) => `${r.destination.title} · ${r.destination.subtitle}`;
const labels = { processing: "Processing", completed: "Paid", rejected: "Rejected", failed: "Failed" };

function Balance({ amount }) {
  const reduced = useReducedMotion();
  const ref = useRef(null),
    counter = useRef({ value: amount });
  useLayoutEffect(() => {
    const display = () => {
      ref.current.textContent = money(Math.round(counter.current.value));
    };
    if (reduced || counter.current.value === amount) {
      counter.current.value = amount;
      display();
      return;
    }
    const tween = gsap.to(counter.current, {
      value: amount,
      duration: 0.45,
      ease: "power3.out",
      onUpdate: display,
    });
    return () => tween.kill();
  }, [amount, reduced]);
  return (
    <strong className="pay-balance" aria-label={money(amount)}>
      <span aria-hidden ref={ref} />
    </strong>
  );
}

function Decision({ data, row, type, mutate, busy, close }) {
  const [value, set] = useState("");
  const [key] = useState(newKey);
  const funding = type === "payoutFund",
    accept = type === "payoutAccept";
  const blocked = accept && row.cash > data.balance;
  function submit(e) {
    e.preventDefault();
    mutate(
      type,
      funding
        ? data.demo
          ? { reference: key, amount: value }
          : { reference: value.trim() }
        : { id: row.id, reason: value.trim() },
    );
  }
  return (
    <form className="cc-stack" onSubmit={submit}>
      {funding ? (
        <>
          <Facts items={{ "Available balance": money(data.balance) }} />
          {data.demo ? (
            <>
              <Input
                type="number"
                label="Amount (₹)"
                required
                min={1}
                max={100000000}
                value={value}
                change={set}
              />
              <p>Test funds only. No money will be charged.</p>
            </>
          ) : (
            <>
              <Input label="Deposit reference" required maxLength={128} value={value} change={set} />
              <p>Enter the reference from your payout provider. Only settled INR deposits can be credited.</p>
            </>
          )}
        </>
      ) : (
        <>
          <Facts
            items={{
              Partner: row.name,
              Recipient: row.destination.holder,
              Account: destination(row),
              Reference: row.reference,
              Amount: money(row.cash),
              ...(accept && !blocked && { "Balance after payout": money(data.balance - row.cash) }),
            }}
          />
          {accept ? (
            <p>
              {blocked
                ? "Add funds before accepting this request."
                : data.demo
                  ? "This will simulate the transfer using test funds."
                  : "This will immediately submit the transfer to the payout provider."}
            </p>
          ) : (
            <>
              <Input
                label="Reason for rejection"
                type="textarea"
                value={value}
                change={set}
                required
                maxLength={200}
              />
              <p>The partner will see this reason and get {num(row.points)} points back.</p>
            </>
          )}
        </>
      )}
      <div className="pay-actions">
        <Button variant="secondary" type="button" onClick={close}>
          Cancel
        </Button>
        <Button disabled={blocked || (!accept && !String(value).trim())} loading={busy}>
          {funding ? "Add funds" : accept ? "Accept & pay" : "Reject"}
        </Button>
      </div>
    </form>
  );
}

export default function Payouts(props) {
  const { data, open, busy, mutate, dialog } = props;
  const [tab, select] = useState("pending");
  const reduced = useReducedMotion();
  if (dialog) return <Decision {...props} />;
  const { balance, auto, rows, demo, deposits } = data;
  const pending = rows.filter((r) => r.status === "pending");
  const due = pending.reduce((sum, r) => sum + r.cash, 0);
  const list = tab === "pending" ? pending : rows.filter((r) => r.status !== "pending");
  return (
    <div className="cc-stack pay">
      <section className="cc-card pay-head">
        <div className="pay-wallet">
          <div className="cc-flex">
            <Wallet size={20} />
            {demo ? "Test wallet" : "Payout wallet"}
          </div>
          <div className="cc-between cc-wrap">
            <Balance amount={balance} />
            <Button variant="secondary" icon={Plus} onClick={() => open("payoutFund")}>
              Add funds
            </Button>
          </div>
          <div className="pay-track" aria-hidden>
            <motion.div
              animate={{ scaleX: due ? Math.min(1, due / (balance || 1)) : 0 }}
              initial={false}
              transition={{ duration: reduced ? 0 : 0.35 }}
            />
          </div>
          <div className="cc-between cc-wrap">
            <span>{money(due)} awaiting review</span>
            {due > balance ? (
              <span role="alert">Short by {money(due - balance)}</span>
            ) : (
              <small>{money(balance - due)} after approval</small>
            )}
          </div>
        </div>
        <div className="pay-mode">
          <div className="cc-between">
            <h2 id="pay-label">Auto-accept</h2>
            <button
              role="switch"
              aria-checked={auto}
              aria-labelledby="pay-label"
              aria-describedby="pay-policy"
              disabled={busy}
              onClick={() => mutate("payoutMode", { auto: !auto })}
            >
              <span>
                <motion.i
                  initial={false}
                  animate={{ x: auto ? "100%" : "0%" }}
                  transition={{ duration: reduced ? 0 : 0.22, ease: "easeOut" }}
                />
              </span>
            </button>
          </div>
          <p id="pay-policy">
            {auto
              ? "New requests are paid immediately when funds are available. All others stay in review."
              : "Review each request before paying. Turn on auto-accept to pay new requests immediately when funds are available."}
          </p>
        </div>
      </section>
      <section className="cc-card pay-list">
        <div className="cc-between cc-wrap">
          <h2>Redemption requests</h2>
          <Segmented
            label="Redemption activity"
            value={tab}
            onChange={select}
            options={[
              { value: "pending", label: "Review", count: pending.length },
              { value: "history", label: "History" },
              { value: "funds", label: "Deposits" },
            ]}
          />
        </div>
        {tab === "funds" ? (
          <>
            {deposits.map((d) => (
              <div className="pay-row" key={d.reference}>
                <div>
                  <b>{d.reference}</b>
                  <small>
                    {date(d.at)} · {d.operator}
                  </small>
                </div>
                <strong>+{money(d.amount)}</strong>
              </div>
            ))}
            {demo && (
              <div className="pay-row">
                <b>Opening test balance</b>
                <strong>+₹50,000</strong>
              </div>
            )}
            {!demo && !deposits.length && <Empty>No deposits yet.</Empty>}
          </>
        ) : (
          <>
            {list.map((r) => (
              <motion.article
                layout={reduced ? false : "position"}
                transition={{ duration: 0.22 }}
                className="pay-row"
                key={r.id}
              >
                <div>
                  <b>{r.name}</b>
                  <small>{destination(r)}</small>
                  <small>
                    {r.reference} · {date(r.createdAt)}
                  </small>
                </div>
                <div className="pay-amount">
                  <strong>{money(r.cash)}</strong>
                  <small>{num(r.points)} points</small>
                </div>
                {r.status === "pending" ? (
                  <div className="pay-actions">
                    <Button disabled={busy} variant="secondary" onClick={() => open("payoutReject", r)}>
                      Reject
                    </Button>
                    {balance >= r.cash ? (
                      <Button disabled={busy} icon={Check} onClick={() => open("payoutAccept", r)}>
                        Accept
                      </Button>
                    ) : (
                      <Button onClick={() => open("payoutFund")}>Add funds</Button>
                    )}
                  </div>
                ) : (
                  <div className="pay-status">
                    <b data-state={r.status}>{labels[r.status]}</b>
                    <small>
                      {r.automatic && "Auto · "}
                      {date(r.updatedAt)}
                    </small>
                    {r.reason && <small>{r.reason}</small>}
                    {r.status === "processing" && (
                      <Button
                        variant="secondary"
                        disabled={busy}
                        onClick={() => mutate("payoutSync", { id: r.id })}
                      >
                        Check transfer
                      </Button>
                    )}
                  </div>
                )}
              </motion.article>
            ))}
            {!list.length && (
              <Empty>{tab === "pending" ? "No requests awaiting review." : "No decisions yet."}</Empty>
            )}
          </>
        )}
      </section>
    </div>
  );
}
