import { randomUUID } from "node:crypto";
import { z } from "zod";
import { CASH_RULES } from "../src/data/seed.js";
import { describeMethod } from "../src/api/server.js";
import { check } from "./campaigns.js";

// All changes run inside the loyalty store's BEGIN IMMEDIATE transaction.
export function payouts(db, state, post) {
  const demo = state.environment === "development";
  const wallet = (state.payoutWallet ??= { auto: false, deposits: [] });
  const rows = state.redemptions.filter((r) => r.requestKey);
  const available = () =>
    (demo ? 50000 : 0) +
    wallet.deposits.reduce((n, d) => n + d.amount, 0) -
    rows.reduce((n, r) => n + (["processing", "completed"].includes(r.status) ? r.cash : 0), 0);
  const audit = (operator, action, entity, details) =>
    db.run(
      "INSERT INTO audit(at,operator,action,entity,details) VALUES(?,?,?,?,?)",
      Date.now(),
      operator,
      action,
      entity,
      JSON.stringify(details),
    );
  const find = (id) => rows.find((r) => r.id === id);
  function update(r, status, operator, reason = "") {
    r.status = status;
    r.reason = reason;
    r.updatedAt = new Date().toISOString();
    db.run("UPDATE transactions SET body=json_set(body,'$.status',?) WHERE id=?", status, r.ledgerId);
    const returned = status === "rejected" || status === "failed";
    if (returned)
      post(r.userId, r.points, "Cash redemption returned", { kind: "cashRefund", reference: r.reference });
    if (status === "completed")
      state.masonActivity.push({
        id: randomUUID(),
        masonId: r.userId,
        kind: "redeem",
        points: r.points,
        date: r.updatedAt,
        note: "Cash redemption",
      });
    audit(operator, `payout.${status}`, r.reference, { amount: r.cash, reason });
    if (status === "processing" || state.users[r.userId].prefs?.redemptions === false) return;
    state.notifications.push({
      id: randomUUID(),
      userId: r.userId,
      date: r.updatedAt,
      read: false,
      kind: "redemption",
      link: `/wallet/transactions/${r.ledgerId}`,
      title: returned ? `Redemption ${status}` : `₹${r.cash.toLocaleString("en-IN")} sent`,
      body: returned ? `${reason} ${r.points} points returned.` : r.destination.subtitle,
    });
  }
  function approve(r, operator) {
    check(available() >= r.cash, "Insufficient wallet balance. Add funds first.");
    r.automatic = operator === "Automatic";
    update(r, demo ? "completed" : "processing", operator);
  }
  function create(user, p) {
    check(user.role === "mason", "Permission denied.", "forbidden");
    const { points, methodId, idempotencyKey } = z
      .object({
        points: z.number().int().min(CASH_RULES.min).max(CASH_RULES.max),
        methodId: z.string(),
        idempotencyKey: z.string().min(1).max(128),
      })
      .parse(p);
    let r = rows.find((x) => x.userId === user.id && x.requestKey === idempotencyKey);
    if (r) check(r.points === points && r.methodId === methodId, "Request key already used.");
    else {
      const pm = state.paymentMethods.find((m) => m.userId === user.id && m.id === methodId && m.verified);
      check(pm, "Choose a verified payment account.");
      const id = randomUUID(),
        reference = `RDM-${id.slice(0, 13).toUpperCase()}`;
      const cash = points * CASH_RULES.rate,
        createdAt = new Date().toISOString();
      const { transactionId } = post(user.id, -points, "Cash redemption", {
        cash,
        status: "pending",
        reference,
        redemptionId: id,
      });
      r = {
        id,
        reference,
        userId: user.id,
        methodId,
        points,
        cash,
        createdAt,
        updatedAt: createdAt,
        ledgerId: transactionId,
        requestKey: idempotencyKey,
        destination: describeMethod(pm),
        status: "pending",
      };
      state.redemptions.push(r);
      rows.push(r);
      if (wallet.auto && available() >= cash) approve(r, "Automatic");
    }
    return {
      ...r,
      transactionId: r.ledgerId,
      balance: db.get("SELECT balance FROM transactions WHERE userId=? ORDER BY rowid DESC LIMIT 1", user.id)
        .balance,
    };
  }
  function manage(action, p, operator, deposit) {
    if (action === "payoutMode") {
      wallet.auto = z.boolean().parse(p.auto);
      audit(operator, action, "Wallet", { auto: wallet.auto });
    } else if (action === "payoutFund") {
      const d = z
        .object({
          amount: z.number().int().positive().max(100000000),
          reference: z.string().trim().min(1).max(128),
        })
        .parse(demo ? p : deposit);
      check(!wallet.deposits.some((x) => x.reference === d.reference), "Deposit already credited.");
      wallet.deposits.push({ ...d, operator, at: Date.now() });
      audit(operator, action, d.reference, { amount: d.amount });
    } else {
      const r = find(p.id);
      if (action === "payoutSync") check(r?.status === "processing", "Transfer already settled.");
      else {
        check(r?.status === "pending", "Request already reviewed. Refresh the queue.");
        if (action === "payoutAccept") approve(r, operator);
        else if (action === "payoutReject")
          update(r, "rejected", operator, z.string().trim().min(1).max(200).parse(p.reason));
        else check(false);
      }
      return { id: r.id, status: r.status };
    }
    return { ok: true };
  }
  return {
    create,
    manage,
    report: () => ({
      demo,
      auto: wallet.auto,
      balance: available(),
      deposits: [...wallet.deposits].reverse(),
      rows: [...rows]
        .reverse()
        .map(({ requestKey, ...r }) => ({ ...r, name: state.users[r.userId].name || r.destination.holder })),
    }),
    job(id) {
      const r = find(id);
      if (r?.status !== "processing") return null;
      const destination = state.paymentMethods.find((m) => m.id === r.methodId && m.userId === r.userId);
      check(destination);
      return { id, amount: r.cash, currency: "INR", destination };
    },
    settle(id, status) {
      const r = find(id);
      if (r?.status === "processing" && ["completed", "failed"].includes(status))
        update(r, status, "Provider");
      return r.status;
    },
  };
}
