import React, { useEffect, useState } from "react";
import { Clock } from "lucide-react";
import Counter from "./Counter.jsx";
import { useApp } from "../app/context.js";
import { useT } from "../lib/i18n.js";

const DAY = 86400000;

/**
 * A live countdown to a reward deadline, built from the animated Counter.
 * Days, hours and minutes while there is more than a day left; hours and minutes after that.
 * Re-checks eligibility with the server when the deadline passes, like RewardCountdown.
 */
export function RewardClock({ deadline, label }) {
  const t = useT();
  const { invalidate } = useApp();
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    if (!deadline) return undefined;
    const ms = Date.parse(deadline) - Date.now();
    const id = setInterval(() => setNow(Date.now()), 1000);
    let expire;
    if (ms > 0 && ms < 2 ** 31 - 1) expire = setTimeout(() => invalidate(), ms + 500);
    return () => {
      clearInterval(id);
      clearTimeout(expire);
    };
  }, [deadline, invalidate]);

  const ms = deadline ? Date.parse(deadline) - now : 0;
  if (!(ms > 0)) return null;

  const days = Math.floor(ms / DAY);
  const hours = Math.floor((ms % DAY) / 3600000);
  const minutes = Math.floor((ms % 3600000) / 60000);
  const seconds = Math.floor((ms % 60000) / 1000);

  const units = [
    ...(days > 0 ? [{ key: "d", value: days, digits: 1, name: days === 1 ? "day" : "days", spoken: t(days === 1 ? "{n} day" : "{n} days", { n: days }) }] : []),
    { key: "h", value: hours, digits: 2, name: hours === 1 ? "hour" : "hours", spoken: t(hours === 1 ? "{n} hour" : "{n} hours", { n: hours }) },
    { key: "m", value: minutes, digits: 2, name: "min", spoken: t(minutes === 1 ? "{n} minute" : "{n} minutes", { n: minutes }) },
    { key: "s", value: seconds, digits: 2, name: "sec", spoken: t(seconds === 1 ? "{n} second" : "{n} seconds", { n: seconds }) },
  ];

  return (
    <div className="te-clock" role="timer" aria-label={`${label}: ${units.map((u) => u.spoken).join(", ")}`}>
      <p className="te-clock-label" aria-hidden="true">
        <Clock size={16} strokeWidth={1.75} />
        {label}
      </p>
      <div className="te-clock-units" aria-hidden="true">
        {units.map((u, i) => (
          <React.Fragment key={u.key}>
            {i > 0 ? <span className="te-clock-sep">:</span> : null}
          <div className="te-clock-unit">
            <Counter value={u.value} minDigits={u.digits} fontSize={36} fontWeight={600} direction="auto" duration={0.7} bounce={0.2} stagger={0.04} fade={0.3} motionBlur intro tabular />
            <small>{t(u.name)}</small>
          </div>
          </React.Fragment>
        ))}
      </div>
    </div>
  );
}
