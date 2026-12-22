import React from "react";
import { ArrowLeft } from "lucide-react";
import { IconButton, cx } from "../../components/ui.jsx";
import { useT } from "../../lib/i18n.js";

export const CALC_STEPS = [
  ["product", "Product"],
  ["size", "Measurements"],
  ["result", "Result"],
];

/**
 * Orange header shared by both calculators: back, title, optional step dots, then a headline.
 * With `sheet` it is the app's standard sub-page header, and the content sits on a curved card over it.
 */
export default function CalcHero({ title, step, steps, headline, hint, onBack, sheet }) {
  const t = useT();
  const at = steps ? steps.findIndex(([k]) => k === step) : -1;
  const dots = at >= 0 && (
    <ol className="calc-dots" aria-label={t("Step {n} of {total}: {name}", { n: at + 1, total: steps.length, name: t(steps[at][1]) })}>
      {steps.map(([k, label], i) => (
        <li key={k} className={cx(i === at && "is-current", i < at && "is-done")} aria-current={i === at ? "step" : undefined}>
          <span className="sr-only">{t(label)}</span>
        </li>
      ))}
    </ol>
  );
  if (sheet)
    return (
      <header className={cx("rewards-hero bz-subhero calc-subhero", step && `is-${step}`)}>
        <div className="rewards-top">
          {onBack && <IconButton icon={ArrowLeft} label={t("Back")} className="on-hero" onClick={onBack} />}
          <h1 className="calc-subhero-title">{title}</h1>
          {dots}
        </div>
        {headline && (
          <div className="bz-subhero-text">
            <h2>{headline}</h2>
            {hint && <p>{hint}</p>}
          </div>
        )}
      </header>
    );
  return (
    <header className={cx("calc-hero", step && `is-${step}`)}>
      <div className="calc-hero-bar">
        {onBack && <IconButton icon={ArrowLeft} label={t("Back")} className="on-hero" onClick={onBack} />}
        <h1>{title}</h1>
        {dots}
      </div>
      {headline && (
        <div className="calc-hero-text">
          <h2>{headline}</h2>
          {hint && <p>{hint}</p>}
        </div>
      )}
    </header>
  );
}

/** Page frame for a calculator. In sheet mode the content sits on the curved card; otherwise it is the plain page. */
export function CalcShell({ sheet, className, hero, children, ...rest }) {
  return (
    <div {...rest} className={cx("screen", sheet && "rewards bz-sub", className)}>
      {hero && <CalcHero {...hero} sheet={sheet} />}
      {sheet ? <div className="rewards-sheet gr-sheet">{children}</div> : children}
    </div>
  );
}
