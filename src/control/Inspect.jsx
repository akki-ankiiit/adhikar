import React, { useState } from "react";
import { Avatar, Button } from "../components/ui.jsx";
import {
  Action,
  Empty,
  Facts,
  Input,
  Status,
  date,
  download,
  products,
  useReport,
  split,
  num,
} from "./common.jsx";
import ScanMap from "./ScanMap.jsx";
import { Promotion } from "./Promotions.jsx";

const display = (object) =>
  Object.fromEntries(
    Object.entries(object).map(([k, v]) => [k, typeof v === "object" ? JSON.stringify(v) : v]),
  );
function useForm(initial) {
  const [v, set] = useState(initial);
  return [
    v,
    (k, label, options, type, props) => (
      <Input
        label={label}
        value={v[k]}
        change={(x) => set({ ...v, [k]: x })}
        options={options}
        type={type}
        {...props}
      />
    ),
  ];
}
export function SettingsView({ data, mutate, can, logout }) {
  const [form, field] = useForm({ role: "Viewer", mobile: "" });
  return (
    <>
      <section className="cc-card cc-between cc-wrap">
        <div>
          <h2>{data.name}</h2>
          {data.role} · {data.operator} · Asia/Kolkata
        </div>
        <Action onClick={logout}>Sign out</Action>
      </section>
      {can.admin && (
        <section className="cc-card cc-stack">
          <h2>Operator access</h2>
          {data.operators.map((o) => (
            <div className="cc-between" key={o.mobile}>
              {o.mobile}
              <b>{o.permission}</b>
            </div>
          ))}
          <div className="cc-fields">
            {field("mobile", "Mobile number")}
            {field("role", "Access", [
              "Super Admin",
              "Campaign Manager",
              "Operations Executive",
              "Finance and Rewards Manager",
              "Viewer",
              "Remove",
            ])}
          </div>
          <Button onClick={() => mutate("operator", form, `Change access for ${form.mobile}?`)}>
            Update access
          </Button>
        </section>
      )}
    </>
  );
}
function Detail({ row, can, mutate, open, go }) {
  const { data, error } = useReport({ view: "detail", id: row.id });
  if (!data) return <Empty>{error?.message || "Loading…"}</Empty>;
  const { s, history, changes, schemes } = data,
    fix = JSON.parse(s.location);
  return (
    <>
      <div className="cc-between">
        <h2>{s.coupon || "Unknown coupon"}</h2>
        <Status value={s.status} />
      </div>
      <Facts
        items={{
          Product: products[s.product],
          Batch: s.batch,
          Points: s.points,
          "Verified bags": s.status === "Successful" ? s.bags : 0,
          "Scan time (IST)": date(s.at),
          Mobile: s.mobile,
          Mason: (
            <button className="cc-link" onClick={() => open("profile", { id: s.userId })}>
              {s.mason}
            </button>
          ),
          Contractor: s.contractorId ? (
            <button className="cc-link" onClick={() => open("profile", { id: s.contractorId })}>
              {s.contractor}
            </button>
          ) : (
            "—"
          ),
          Transaction: s.transactionId && (
            <button className="cc-link" onClick={() => go("transactions", { id: s.transactionId })}>
              {s.transactionId}
            </button>
          ),
          Review: s.review,
          Reason: s.reason,
          Location: [s.area, s.city, s.state].filter(Boolean).join(", ") || "Location unavailable",
          GPS:
            fix?.lat != null
              ? `${fix.lat}, ${fix.lng} (±${Math.round(fix.accuracy)} m)`
              : "Location unavailable",
        }}
      />
      {schemes.map((c) => (
        <button key={c.id} className="cc-link" onClick={() => go("schemes", { q: c.name })}>
          {c.name}
        </button>
      ))}
      {can.operations && s.review === "Pending" && (
        <>
          <p>
            {s.status === "Flagged"
              ? "Approval will credit this held scan."
              : "Review only. Invalid or duplicate attempts cannot earn points."}
          </p>
          <div className="cc-flex">
            <Button
              onClick={() => mutate("review", { id: s.id, approve: true }, "Approve this scan review?")}
            >
              Approve
            </Button>
            <Action onClick={() => mutate("review", { id: s.id, approve: false }, "Reject this attempt?")}>
              Reject
            </Action>
          </div>
        </>
      )}
      {fix?.lat != null && <ScanMap rows={[s]} />}
      <h2>Coupon timeline</h2>
      {s.created && (
        <p>
          Issued · {date(s.created)}
          {s.expiry && ` · Expires ${date(s.expiry)}`}
        </p>
      )}
      {history.map((h) => (
        <button key={h.id} className="cc-list" onClick={() => open("detail", h)}>
          <span>
            {h.mason}
            <br />
            {date(h.at)}
          </span>
          <Status value={h.status} />
        </button>
      ))}
      {changes.map((a) => (
        <p key={a.id}>
          {date(a.at)} · {a.operator} · {a.action}{" "}
          {a.action === "review" && (JSON.parse(a.details).approve ? "approved" : "rejected")}
        </p>
      ))}
    </>
  );
}
function Profile({ row, open, go, can, mutate }) {
  const { data, error } = useReport({ view: "profile", id: row.id });
  if (!data) return <Empty>{error?.message || "Loading…"}</Empty>;
  const { u, people, schemes, recent, contributions, history } = data;
  const related = people.filter(
    (p) => p.contractor === u.id || p.id === u.contractor || p.architectId === u.id,
  );
  return (
    <>
      <div className="cc-flex">
        <Avatar name={u.name} photo={data.photo} />
        <div>
          <h2>{u.name}</h2>
          {u.profession || u.role} · {u.mobile}
        </div>
      </div>
      <Facts
        items={{
          Location: [u.city, u.state].filter(Boolean).join(", "),
          Registered: data.joined,
          Account: u.role ? "Registered" : "Onboarding",
          Business: u.business,
          Projects: u.projects,
          "Points earned": num(data.earned),
          "Points redeemed": num(data.redeemed),
          "Verified bags": contributions.reduce((n, r) => n + r.bags, 0),
          "Successful scans": contributions.reduce((n, r) => n + r.scans, 0),
        }}
      />
      <p>User ID: {u.id}</p>
      {can.finance && <Action onClick={() => open("adjust", { userId: u.id })}>Adjust points</Action>}
      {can.operations && <Metadata {...{ u, people, mutate }} />}
      {related.length > 0 && (
        <section>
          <h2>Team</h2>
          {related.map((p) => (
            <button key={p.id} className="cc-list" onClick={() => open("profile", p)}>
              {p.name}
              <span>{p.role}</span>
            </button>
          ))}
        </section>
      )}
      {contributions.map((r) => (
        <p key={r.mason}>
          {r.mason} · {r.scans} scans · {r.bags} bags
        </p>
      ))}
      <h2>Reward schemes</h2>
      {schemes.map((c) => (
        <div key={c.id}>
          <b>
            {c.name} · {c.status}
          </b>
          <p>
            {c.current} / {c.target} {c.unit} · {c.qualified ? "Achieved" : "In progress"}
          </p>
          {c.awards.map((a) => (
            <p key={a.id}>
              {a.value} {c.type} · {a.status}
            </p>
          ))}
        </div>
      ))}
      {data.claims.map((c) => (
        <p key={c.id}>
          {c.rewardName} · {c.status}
        </p>
      ))}
      {!schemes.length && !data.claims.length && <Empty />}
      <button className="cc-link" onClick={() => go("transactions", { userId: u.id })}>
        All points transactions
      </button>
      {history.slice(0, 4).map((h) => (
        <div className="cc-between" key={JSON.parse(h.body).id}>
          {JSON.parse(h.body).title}
          <b>{h.points}</b>
        </div>
      ))}
      <h2>Recent scans</h2>
      <ScanMap rows={recent} open={open} />
      {recent.slice(0, 8).map((r) => (
        <button key={r.id} className="cc-list" onClick={() => open("detail", r)}>
          {r.coupon}
          <small>{date(r.at)}</small>
        </button>
      ))}
      <Action
        onClick={() =>
          go("scans", {
            [u.role === "contractor" ? "contractorId" : u.role === "architect" ? "participant" : "userId"]:
              u.id,
          })
        }
      >
        Coupon history
      </Action>
    </>
  );
}
function Metadata({ u, people, mutate }) {
  const [v, f] = useForm({
    id: u.id,
    state: u.state || "",
    business: u.business || "",
    projects: u.projects || "",
    groups: u.groups?.join(", ") || "",
    architectId: u.architectId || "",
    profession: u.profession || "",
  });
  return (
    <details>
      <summary>Manage targeting and business details</summary>
      <div className="cc-stack">
        {f("state", "State")}
        {f("business", "Business or firm")}
        {f("projects", "Projects")}
        {f("groups", "Groups, comma separated")}
        {u.role === "architect" && f("profession", "Profession", { "": "Architect", engineer: "Engineer" })}
        {u.role === "contractor" &&
          f("architectId", "Credit specified projects to", {
            "": "No architect",
            ...Object.fromEntries(people.filter((p) => p.role === "architect").map((p) => [p.id, p.name])),
          })}
        <Button
          onClick={() =>
            mutate("metadata", { ...v, groups: split(v.groups) }, "Update targeting for future scans?")
          }
        >
          Save profile
        </Button>
      </div>
    </details>
  );
}
function Performance({ row, go, open, can, mutate, data }) {
  const [period, set] = useState("");
  const result = useReport({ view: "schemes", period: period || undefined });
  const c = result.data?.rows.find((x) => x.id === row.id) || row;
  if (!c.participants) return <Empty>Loading…</Empty>;
  const n = c.participants.length;
  return (
    <>
      <h2>{c.name}</h2>
      <Status value={c.status} />
      <p>{c.description}</p>
      {c.monthly && <Input label="Month (IST)" value={period} change={set} type="month" />}
      <Facts
        items={{
          Start: date(c.start),
          End: date(c.end),
          Audience: c.roles.join(", "),
          Reward: c.type,
          Eligible: c.participants.filter((p) => p.eligible).length,
          Participating: c.participation,
          Achieved: c.achieved,
          Approaching: c.approaching,
          Bags: c.bags,
          Bonus: c.bonus,
          Pending: c.pending,
          Claimed: c.claimed,
          Completion: `${n ? Math.round((100 * c.achieved) / n) : 0}%`,
        }}
      />
      {c.milestones.map((m) => (
        <p key={m.target}>
          {num(m.target)} {c.unit} → {num(m.value)} {c.reward || c.type}
        </p>
      ))}
      <CampaignActions {...{ row: c, can, mutate, open }} />
      <div className="cc-between">
        <h2>Participants</h2>
        <Action onClick={() => download(c.name, c.participants)}>Export CSV</Action>
      </div>
      <div className="cc-overflow">
        <table>
          <thead>
            <tr>
              {["Name", "Role", "City", "Target", "Progress", "Remaining", "%", "Qualified", "Reward"].map(
                (k) => (
                  <th key={k}>{k}</th>
                ),
              )}
            </tr>
          </thead>
          <tbody>
            {c.participants.map((p) => (
              <tr key={p.id}>
                <td>
                  <button
                    className="cc-link"
                    onClick={() =>
                      go(
                        "scans",
                        { participant: p.id, schemes: c.id, status: "Successful" },
                        c.monthly
                          ? {
                              from: p.period + "-01",
                              to: new Date(Date.UTC(+p.period.slice(0, 4), +p.period.slice(5), 0))
                                .toISOString()
                                .slice(0, 10),
                            }
                          : false,
                      )
                    }
                  >
                    {p.name}
                  </button>
                </td>
                {[
                  p.role,
                  p.city,
                  p.target,
                  p.current,
                  p.remaining,
                  p.percent,
                  p.qualified ? "Yes" : "No",
                  p.status,
                ].map((v, i) => (
                  <td key={i}>{v}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <small>Select a participant to inspect qualifying scans.</small>
    </>
  );
}
function CampaignActions({ row, can, mutate, open }) {
  if (!can.campaign || row.status === "Archived") return null;
  const live = ["Active", "Scheduled"].includes(row.status);
  const update = (status) => mutate("campaign", { ...row, status }, `${status} · ${row.name}?`);
  return (
    <div className="cc-flex cc-wrap">
      {(row.status === "Draft" || row.kind === "banner") && (
        <Action onClick={() => open(row.kind === "banner" ? "editBanner" : "editScheme", row)}>Edit</Action>
      )}
      {!["Completed", "Expired"].includes(row.status) && (
        <Button onClick={() => update(live ? "Paused" : "Published")}>{live ? "Pause" : "Publish"}</Button>
      )}
      {live && <Action onClick={() => update("Completed")}>Complete</Action>}
      <Action onClick={() => update("Archived")}>Archive</Action>
    </div>
  );
}
export function Inspector(props) {
  const { row, type, mutate, can, go, data } = props;
  const [v, f] = useForm({
    id: crypto.randomUUID?.() || `${Date.now()}-${Math.random()}`,
    type: "Manual adjustment",
    userId: row.userId || "",
    reason: "",
    points: 0,
  });
  if (type === "detail") return <Detail {...props} />;
  if (type === "profile") return <Profile {...props} />;
  if (type === "scheme") return <Performance {...props} />;
  if (type === "banner")
    return (
      <>
        <Promotion config={row} admin />
        <Facts
          items={{
            Name: row.name,
            Priority: row.priority,
            Start: date(row.start),
            Expiry: date(row.end),
            Impressions: row.impressions,
            "Unique viewers": row.viewers,
            Clicks: row.clicks,
            CTR: row.ctr,
            "Scheme views": row.views,
            Conversions: row.conversions,
          }}
        />
        <CampaignActions {...props} />
      </>
    );
  if (type === "adjust")
    return (
      <>
        {f("userId", "User ID")}
        {f("type", "Transaction type", ["Manual adjustment", "Refund", "Cancellation", "Reversal"])}
        {f("points", "Signed points", null, "number")}
        {f("reason", "Reason and reference")}
        <Button onClick={() => mutate("adjust", v, `Post ${v.points} points to ${v.userId}?`)}>
          Post transaction
        </Button>
      </>
    );
  if (type === "award") {
    const c = data.schemes.find((c) => c.id === row.scheme);
    return (
      <>
        <Facts
          items={{
            User: row.name,
            Scheme: c.name,
            Reward: c.reward || c.type,
            Value: row.value,
            Target: row.level,
          }}
        />
        {can.finance && (
          <Button onClick={() => mutate("approve", { id: row.id }, "Confirm distribution?")}>
            {c.type === "Bonus points" ? "Approve credit" : "Confirm fulfilment"}
          </Button>
        )}
      </>
    );
  }
  return (
    <>
      <Facts items={display(row)} />
      {type === "coupon" && (
        <>
          <Action onClick={() => go("scans", { coupon: row.id })}>Scan attempts</Action>
          {can.operations && row.status === "Unredeemed" && (
            <Button onClick={() => mutate("deactivate", { id: row.id }, "Deactivate coupon?")}>
              Deactivate
            </Button>
          )}
        </>
      )}
    </>
  );
}
