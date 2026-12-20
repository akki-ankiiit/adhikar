import React, { useState } from "react";
import { api } from "../../api/client.js";
import { devFlags, resetDatabase } from "../../api/server.js";
import { useApi, useApp } from "../../app/context.js";
import { Async, Button, Notice, Section, TopBar } from "../../components/ui.jsx";
import { ClaimStatus } from "../../components/rewards.jsx";
import { DemoSwitchRow } from "../../components/DemoSwitcher.jsx";
import { TxStatus } from "../mason/Wallet.jsx";
import { formatDateTime, formatNumber, formatRupees } from "../../lib/format.js";

/**
 * Development-only console. Stands in for the RM dashboard and payment
 * provider callbacks so claim and redemption flows can be tested end to end.
 * Excluded from production builds by the router and the mock server.
 */
export default function DevConsole() {
  const { user, invalidate, toast, signOut } = useApp();
  const state = useApi(() => api.dev.inbox(), []);
  const [, force] = useState(0);
  const [notes, setNotes] = useState({});

  const act = async (fn, msg) => {
    try {
      await fn();
      invalidate();
      if (msg) toast(msg);
    } catch (e) {
      toast(e.message, "error");
    }
  };

  return (
    <div className="screen dev">
      <TopBar title="Developer console" fallback="/profile" />
      <div className="pad">
        <Notice tone="warning" title="Mock integrations">
          This build has no backend. RM notifications, payments and SMS are simulated locally and nothing is sent.
        </Notice>
      </div>

      <Section title="Demo role" id="d-role">
        <DemoSwitchRow />
      </Section>

      <Section title="Simulate" id="d-sim">
        <div className="toggle-list">
          <label className="toggle-row">
            <span>Network offline</span>
            <input type="checkbox" role="switch" checked={devFlags.offline} onChange={(e) => { devFlags.offline = e.target.checked; force((x) => x + 1); }} />
          </label>
          <label className="toggle-row">
            <span>Fail the next cash redemption</span>
            <input type="checkbox" role="switch" checked={devFlags.failNextRedemption} onChange={(e) => { devFlags.failNextRedemption = e.target.checked; force((x) => x + 1); }} />
          </label>
        </div>
        <div className="btn-row">
          <Button variant="secondary" size="sm" disabled={user.role === "mason"} onClick={() => act(() => api.dev.addPoints(user.id, 4000), "4,000 points credited")}>Credit 4,000 points</Button>
          <Button variant="secondary" size="sm" disabled={user.role === "mason"} onClick={() => act(() => api.dev.addPoints(user.id, 10000), "10,000 points credited")}>Credit 10,000 points</Button>
          <Button
            variant="danger"
            size="sm"
            onClick={() => {
              resetDatabase();
              toast("Demo data reset");
              signOut();
            }}
          >
            Reset demo data
          </Button>
        </div>
      </Section>

      <Async state={state}>
        {(d) => (
          <>
            <Section title={`RM inbox (${d.notifications.length})`} id="d-rm">
              {d.notifications.length ? (
                <ul className="dev-list">
                  {d.notifications.map((n) => (
                    <li key={n.id}>
                      <strong>{n.title}</strong>
                      <span>{n.body}</span>
                      <span className="tnum">
                        {n.claimReference} · {n.customerRole} · {formatNumber(n.qualifyingPoints)} pts · {formatDateTime(n.submittedAt)} · {n.claimStatus}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="muted">No claims submitted yet.</p>
              )}
            </Section>

            <Section title="Claims" id="d-claims">
              {d.claims.length ? (
                <ul className="dev-list">
                  {d.claims.map((c) => (
                    <li key={c.id}>
                      <strong>{c.rewardName}</strong>
                      <span className="tnum">{c.reference} · {c.customer}</span>
                      <ClaimStatus status={c.status} />
                      <input className="dev-input" placeholder="Note to customer (optional)" value={notes[c.id] || ""} onChange={(e) => setNotes({ ...notes, [c.id]: e.target.value })} />
                      <div className="dev-actions">
                        {["under_review", "awaiting_confirmation", "approved", "confirmed", "fulfilled", "info_requested", "rejected"].map((s) => (
                          <button key={s} onClick={() => act(() => api.dev.updateClaim(c.id, s, notes[c.id]), `Claim set to ${s.replace(/_/g, " ")}`)}>
                            {s.replace(/_/g, " ")}
                          </button>
                        ))}
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="muted">No claims yet.</p>
              )}
            </Section>

            <Section title="Cash redemptions" id="d-red">
              <ul className="dev-list">
                {d.redemptions.map((r) => (
                  <li key={r.id}>
                    <strong className="tnum">{formatRupees(r.cash)} · {r.reference}</strong>
                    <span>{r.customer} · {r.destination?.title} {r.destination?.subtitle}</span>
                    <TxStatus status={r.status} />
                    {["pending", "processing"].includes(r.status) ? (
                      <div className="dev-actions">
                        {["processing", "completed", "failed", "reversed"].map((o) => (
                          <button key={o} onClick={() => act(() => api.dev.settle(r.id, o), `Marked ${o}`)}>{o}</button>
                        ))}
                      </div>
                    ) : null}
                  </li>
                ))}
              </ul>
            </Section>
          </>
        )}
      </Async>
    </div>
  );
}
