import React, { useEffect, useRef } from "react";
import { Check, Mail } from "lucide-react";
import gsap from "gsap";
import { Avatar } from "../../components/ui.jsx";

/** An envelope travels from the contractor to you, then a tick lands. Plays on a loop, still when motion is reduced. */
export function InviteMotion({ from, to }) {
  const root = useRef(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return undefined;
    const q = (s) => el.querySelector(s);
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const ctx = gsap.context(() => {
      if (reduced) {
        gsap.set(".ivm-env", { autoAlpha: 0 });
        gsap.set(".ivm-check", { scale: 1, autoAlpha: 1 });
        return;
      }
      const run = q(".ivm-track").getBoundingClientRect().width - 28;
      gsap.set(".ivm-check", { scale: 0, autoAlpha: 0 });
      gsap.set(".ivm-env", { x: 0, y: 0, scale: 0.6, autoAlpha: 0 });
      gsap.set(".ivm-line", { scaleX: 0 });
      const tl = gsap.timeline({ repeat: -1, repeatDelay: 1.6, defaults: { ease: "power2.out" } });
      tl.from(".ivm-node", { scale: 0.7, autoAlpha: 0, duration: 0.5, stagger: 0.12 })
        .to(".ivm-line", { scaleX: 1, duration: 0.5, ease: "power1.inOut" }, "-=0.2")
        .to(".ivm-env", { autoAlpha: 1, scale: 1, duration: 0.25 }, "-=0.1")
        .to(".ivm-env", { x: run, duration: 1.1, ease: "power2.inOut" }, "<")
        .to(".ivm-env", { keyframes: [{ y: -14, duration: 0.55, ease: "sine.out" }, { y: 0, duration: 0.55, ease: "sine.in" }] }, "<")
        .to(".ivm-env", { autoAlpha: 0, scale: 0.4, duration: 0.2 }, ">-0.1")
        .fromTo(".ivm-ring", { scale: 1, autoAlpha: 0.5 }, { scale: 1.7, autoAlpha: 0, duration: 0.8 }, "<")
        .to(".ivm-check", { scale: 1, autoAlpha: 1, duration: 0.4, ease: "back.out(2.4)" }, "<0.05")
        .to({}, { duration: 1.2 })
        .to([".ivm-check", ".ivm-line"], { autoAlpha: 0, duration: 0.3 })
        .set(".ivm-line", { scaleX: 0, autoAlpha: 1 });
    }, el);
    return () => ctx.revert();
  }, []);

  return (
    <div className="ivm" ref={root} aria-hidden>
      <span className="ivm-node">
        <Avatar name={from?.name} photo={from?.photo} size={56} className="on-hero" />
      </span>
      <span className="ivm-track">
        <span className="ivm-line" />
        <span className="ivm-env"><Mail size={18} strokeWidth={1.75} /></span>
      </span>
      <span className="ivm-node">
        <span className="ivm-ring" />
        <Avatar name={to?.name} photo={to?.photo} size={56} className="on-hero" />
        <span className="ivm-check"><Check size={14} strokeWidth={2.5} /></span>
      </span>
    </div>
  );
}
