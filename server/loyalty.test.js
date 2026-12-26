import { afterEach, expect, it } from "vitest";
import { Worker } from "node:worker_threads";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { openLoyalty } from "./loyalty.js";

it("reserves cash requests once, releases rejected points and pays new requests automatically", () => {
  const { call, mason, boss } = setup();
  const report = () => call("control.report", { view: "payouts" });
  const balance = () => call("wallet.summary", {}, mason);
  const request = (idempotencyKey) =>
    call("redemption.create", { points: 200, methodId: "pm-1", idempotencyKey }, mason);
  const start = balance();
  const profile = () => call("control.report", { view: "profile", id: "u-mason" });
  const before = profile();
  const pending = request("one");
  expect(request("one").id).toBe(pending.id);
  expect(balance().available).toBe(start.available - 200);
  expect(() => call("control.payoutAccept", pending, boss)).toThrow();
  expect(() => call("payment.remove", { id: "pm-1" }, mason)).toThrow();
  call("control.payoutMode", { auto: true });
  expect(request("two").status).toBe("completed");
  expect(report().balance).toBe(49800);
  expect(report().payoutQueue).toBe(1);
  call("control.payoutReject", { id: pending.id, reason: "Check details" });
  expect(() => call("control.payoutAccept", pending)).toThrow();
  expect(balance()).toMatchObject({ available: start.available - 200, lifetimeEarned: start.lifetimeEarned });
  expect(profile()).toMatchObject({ earned: before.earned, redeemed: before.redeemed + 200 });
  expect(call("wallet.transaction", { id: pending.transactionId }, mason).status).toBe("rejected");
  call("control.payoutMode", { auto: false });
  const third = request("three");
  call("control.payoutAccept", third);
  expect(() => call("control.payoutAccept", third)).toThrow();
  expect(report().balance).toBe(49600);
  const deposit = { amount: 400, reference: "deposit-1" };
  call("control.payoutFund", deposit);
  expect(() => call("control.payoutFund", deposit)).toThrow();
  expect(report().balance).toBe(50000);
});

let dir, service;
it("keeps underfunded requests pending and releases both holds once on a confirmed provider failure", () => {
  service = openLoyalty(":memory:", { admin: "9999999999" });
  const { call, transfer } = service;
  const admin = account("9999999999"),
    partner = account("9876500003");
  const { id: userId } = call("auth.setRole", { role: "mason" }, partner);
  call(
    "control.adjust",
    { id: "test-credit", userId, points: 500, type: "Manual adjustment", reason: "Test" },
    admin,
  );
  const pm = { upi: "partner@bank", idempotencyKey: "test-method" };
  expect(() => call("payment.addUpi", pm, partner)).toThrow();
  const { id: methodId } = call("payment.addUpi", pm, partner, { verified: true, name: "Partner" });
  call("control.payoutMode", { auto: true }, admin);
  const r = call("redemption.create", { points: 500, methodId, idempotencyKey: "cash" }, partner);
  expect(r.status).toBe("pending");
  expect(() => call("control.payoutAccept", r, admin)).toThrow();
  const deposit = { amount: 500, reference: "ref" };
  expect(() => call("control.payoutFund", deposit, admin)).toThrow();
  call("control.payoutFund", {}, admin, deposit);
  expect(call("control.payoutAccept", r, admin).status).toBe("processing");
  const wallet = () => call("control.report", { view: "payouts" }, admin);
  expect(wallet().balance).toBe(0);
  expect(transfer(r.id)).toMatchObject({ amount: 500, destination: { upi: pm.upi } });
  transfer(r.id, "failed");
  transfer(r.id, "failed");
  expect(transfer(r.id)).toBeNull();
  expect(wallet().balance).toBe(500);
  expect(call("wallet.summary", {}, partner).available).toBe(500);
  const next = call("redemption.create", { points: 500, methodId, idempotencyKey: "retry" }, partner);
  expect(next.balance).toBe(0);
  expect(transfer(next.id, "completed")).toBe("completed");
  expect(transfer(next.id, "failed")).toBe("completed");
  expect(wallet().balance).toBe(0);
});
afterEach(() => {
  service?.close();
  if (dir) rmSync(dir, { recursive: true, force: true });
  dir = null;
});
function account(mobile) {
  const { sms, devCode } = service.call("auth.requestOtp", { mobile });
  return service.call("auth.verifyOtp", { mobile, code: sms || devCode }).token;
}
function setup() {
  dir = mkdtempSync(join(tmpdir(), "control-"));
  const file = join(dir, "control.sqlite");
  service = openLoyalty(file, { demo: true });
  const mason = account("9876500003"),
    boss = account("9876500001");
  const { call } = service;
  const issue = (bags, count = 1) =>
    call("control.issue", { batch: "B1", product: "k80", points: 50, bags, count, expiry: null });
  const publish = (extra = {}) =>
    call("control.campaign", {
      kind: "scheme",
      name: "Bag bonus",
      start: Date.now() - 5000,
      end: Date.now() + 86400000,
      status: "Published",
      roles: ["contractor"],
      products: ["k80"],
      monthly: false,
      unit: "bags",
      automatic: true,
      type: "Bonus points",
      repeat: false,
      cumulative: true,
      limit: 1,
      milestones: [{ target: 5000, value: 10000 }],
      ...extra,
    });
  const scan = (code, key = crypto.randomUUID(), location) =>
    call("qr.redeem", { code, idempotencyKey: key, location }, mason);
  return { file, call, issue, publish, scan, mason, boss };
}

it("issues unique printable codes and resumes the same bulk request without leaking its key into logs", () => {
  const { call, scan } = setup();
  const request = {
    batch: "Print 1",
    product: "k80",
    points: 50,
    bags: 1,
    count: 1000,
    expiry: null,
    printKey: "ab".repeat(32),
  };
  const rows = call("control.issue", request);
  expect(rows).toHaveLength(1000);
  expect(new Set(rows.map((r) => r.code)).size).toBe(1000);
  expect(rows.every((r) => /^[A-NP-Z1-9]{10}$/.test(r.code))).toBe(true);
  expect(call("control.issue", request)).toEqual(rows);
  expect(() => call("control.issue", { ...request, count: 5 })).toThrow("does not match");
  expect(call("control.report", { view: "inventory", filters: { batch: request.batch } }).total).toBe(1000);
  const logs = JSON.stringify(call("control.report", { view: "logs" }));
  expect(logs).not.toContain(request.printKey);
  expect(logs).not.toContain(rows[0].code);
  expect(scan(rows[0].code.toLowerCase()).points).toBe(50);
  expect(() => scan(rows[0].code)).toThrow("Already scanned");
  const printed = rows[1].code;
  expect(scan(` ${printed.slice(0, 5)} ${printed.slice(5)} `).points).toBe(50);
  expect(() => scan(printed)).toThrow("Already scanned");
  expect(scan("adh-k80-7q2m").points).toBe(150);
});

it("requires an OTP session, denies partners and enforces changed permissions on existing sessions", () => {
  service = openLoyalty(":memory:", { admin: "9876500001" });
  const { call } = service;
  expect(() => call("control.report")).toThrow("Sign in");
  const owner = account("9876500001"),
    viewer = account("9876500002");
  expect(() => call("control.report", {}, viewer)).toThrow("Permission denied");
  call("control.operator", { mobile: "9876500002", role: "Viewer" }, owner);
  expect(call("control.report", {}, viewer).rows).toHaveLength(0);
  expect(() => call("control.issue", {}, viewer)).toThrow("Permission denied");
  expect(() => call("dev.addPoints", {}, owner)).toThrow("Unavailable");
  call("control.operator", { mobile: "9876500002", role: "Remove" }, owner);
  expect(() => call("control.report", {}, viewer)).toThrow("Permission denied");
});

it("serializes competing connections, preserves failures and grants exactly one campaign bonus", async () => {
  const { file, call, issue, publish, mason, boss } = setup();
  const { id } = publish(),
    [{ code, coupon }] = issue(5000);
  const compete = (i) =>
    new Promise((resolve, reject) => {
      const worker = new Worker(
        `const {parentPort,workerData:p}=require('node:worker_threads');
      import(p.url).then(({openLoyalty})=>{
        const s=openLoyalty(p.file,{demo:true});
        try {parentPort.postMessage(s.call('qr.redeem',{code:p.code,idempotencyKey:p.key},p.mason))}
        catch(e){parentPort.postMessage(e.code)}finally{s.close()}
      })`,
        {
          eval: true,
          workerData: {
            url: new URL("./loyalty.js", import.meta.url).href,
            file,
            code,
            mason,
            key: `request-${i}`,
          },
        },
      );
      worker.once("message", resolve);
      worker.once("error", reject);
    });
  const results = await Promise.all([compete(1), compete(2), compete(3)]);
  expect(results.filter((r) => r === "qr_used")).toHaveLength(2);
  const { rows } = call("control.report", { view: "scans", filters: { coupon } });
  expect(rows).toHaveLength(3);
  expect(rows.filter((r) => r.transactionId)).toHaveLength(1);
  expect(rows.every((r) => !r.location)).toBe(true);
  expect(call("control.report", { view: "transactions", filters: { scheme: id } }).total).toBe(1);
  expect(call("wallet.summary", {}, boss).available).toBe(60000);
  expect(call("campaigns", {}, boss)[0].current).toBe(5000);
  expect(call("campaigns", {}, mason)).toHaveLength(0);
});

it("rolls back the scan and progress on ledger failure, then replays a successful request", () => {
  const { file, call, scan, publish, issue, boss } = setup();
  publish();
  const [{ code, coupon }] = issue(5000),
    sql = new DatabaseSync(file);
  sql.exec(
    "CREATE TRIGGER fault BEFORE INSERT ON transactions WHEN NEW.award IS NOT NULL BEGIN SELECT RAISE(ABORT,'fault'); END",
  );
  expect(() => scan(code)).toThrow("fault");
  expect(call("control.report", { view: "scans", filters: { coupon } }).total).toBe(0);
  expect(call("campaigns", {}, boss)[0].current).toBe(0);
  sql.exec("DROP TRIGGER fault");
  sql.close();
  const key = crypto.randomUUID(),
    tx = scan(code, key);
  expect(scan(code, key).transactionId).toBe(tx.transactionId);
  expect(call("wallet.summary", {}, boss).available).toBe(60000);
});

it("uses explicit quantities, holds anomalous locations, and pays only the highest milestone delta", () => {
  const { call, scan, publish, issue, boss } = setup();
  publish({
    cumulative: false,
    milestones: [
      { target: 1000, value: 500 },
      { target: 2000, value: 2000 },
    ],
  });
  scan(issue(0)[0].code);
  expect(call("campaigns", {}, boss)[0].current).toBe(0);
  const [a, b] = issue(1000, 2);
  scan(a.code, undefined, { lat: 21, lng: 81, accuracy: 10 });
  expect(() => scan(b.code, undefined, { lat: 26, lng: 80, accuracy: 5 })).toThrow("pending");
  expect(call("wallet.summary", {}, boss).available).toBe(50500);
  const { id } = call("control.report", { view: "scans", filters: { coupon: b.coupon } }).rows[0];
  call("control.review", { id, approve: true });
  expect(() => call("control.review", { id, approve: true })).toThrow("Already reviewed");
  expect(call("wallet.summary", {}, boss).available).toBe(52000);
});

it("publishes targeted banners and schemes together, hides paused promotions and prevents repeat manual approval", () => {
  const { call, scan, publish, issue, boss } = setup();
  const architect = account("9876500002");
  publish({
    automatic: false,
    cities: ["Raipur"],
    ad: {
      title: "Winter",
      priority: 1,
      placement: "Home",
      align: "center",
      color: "#222222",
      size: 20,
      crop: 50,
    },
  });
  expect(call("campaigns", {}, architect)).toHaveLength(0);
  expect(call("campaigns", {}, boss)).toHaveLength(2);
  scan(issue(5000)[0].code);
  const { id } = call("control.report", { view: "transactions" }).pending[0];
  call("control.approve", { id });
  expect(() => call("control.approve", { id })).toThrow("Already processed");
  const c = call("control.report", { view: "schemes" }).rows[0];
  call("control.campaign", { ...c, status: "Paused" });
  expect(call("campaigns", {}, boss)).toHaveLength(0);
  expect(call("wallet.summary", {}, boss).available).toBe(60000);
});
