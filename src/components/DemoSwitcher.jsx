import React, { useState } from "react";
import { HardHat, BrickWall, Repeat, UserRound } from "lucide-react";
import { api, session } from "../api/client.js";
import { useApp } from "../app/context.js";
import { useRouter } from "../app/router.js";
import { DEV_OTP } from "../data/seed.js";
import { Row, Sheet } from "./ui.jsx";

const PEOPLE = [
  { mobile: "9876500001", title: "Manish Prajapati", sub: "Contractor · 10 mistris, 3 requests, 2 invitations", icon: HardHat },
  { mobile: "9876500004", title: "Anil Deshmukh", sub: "Second contractor · Kiran Jadhav's team", icon: HardHat },
  { mobile: "9876500003", title: "Suresh Kumar", sub: "Mistri in Manish's team", icon: BrickWall },
  { mobile: "9811100001", title: "Sanjay Patil", sub: "Mistri without a team · request pending", icon: UserRound },
  { mobile: "9811100003", title: "Kiran Jadhav", sub: "Mistri in Anil's team · request to Manish", icon: UserRound },
  { mobile: "9811100004", title: "Vikas Kamble", sub: "Mistri · invited by Manish", icon: UserRound },
];

/** Demo only: sign in as another person to see the other side of a membership action */
export function DemoSwitchSheet({ open, onClose }) {
  const { user, setUser, toast } = useApp();
  const { navigate } = useRouter();
  const [busy, setBusy] = useState(null);

  const go = async (p) => {
    setBusy(p.mobile);
    try {
      await api.requestOtp(p.mobile).catch(() => {});
      const { token, user: u } = await api.verifyOtp(p.mobile, DEV_OTP);
      session.set(token);
      setUser(u);
      onClose();
      navigate("/", { replace: true });
      toast(`Now viewing as ${u.name}`);
    } catch (e) {
      toast(e.message, "error");
    } finally {
      setBusy(null);
    }
  };

  return (
    <Sheet open={open} onClose={onClose} title="Demo: view as">
      <p className="sheet-note">Switch between contractor and mistri to see both sides of an action. Shared demo data, nothing is sent.</p>
      <div className="opt-list">
        {PEOPLE.filter((p) => p.mobile !== user?.mobile).map((p) => (
          <Row
            key={p.mobile}
            icon={p.icon}
            title={p.title}
            subtitle={p.sub}
            meta={busy === p.mobile ? "…" : undefined}
            onClick={busy ? undefined : () => go(p)}
          />
        ))}
      </div>
    </Sheet>
  );
}

export function DemoSwitchRow() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Row icon={Repeat} title="Demo: switch role" subtitle="View as contractor or mistri" onClick={() => setOpen(true)} />
      <DemoSwitchSheet open={open} onClose={() => setOpen(false)} />
    </>
  );
}
