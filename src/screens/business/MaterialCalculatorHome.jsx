import React from "react";
import { ArrowLeft, ChevronRight, Layers, LayoutGrid } from "lucide-react";
import { useApp } from "../../app/context.js";
import { useRouter } from "../../app/router.js";
import { IconButton } from "../../components/ui.jsx";
import { useT } from "../../lib/i18n.js";
import Calculator from "./Calculator.jsx";

const OPTIONS = [
  { id: "adhesive", title: "Tile adhesive", body: "How many bags for a job", icon: Layers, to: "/calculator/adhesive" },
  { id: "grout", title: "Grout", body: "How much grout for the joints", icon: LayoutGrid, to: "/calculator/grout" },
];

function Landing() {
  const t = useT();
  const { navigate, back } = useRouter();
  const { user } = useApp();
  return (
    <div className="screen rd">
      <section className="rd-hero">
        <header className="rd-bar">
          <IconButton icon={ArrowLeft} label={t("Back")} onClick={() => back(user.role === "mason" ? "/" : "/business")} />
        </header>
        <div className="cl-head">
          <h1>{t("Material calculator")}</h1>
          <p>{t("What do you need to estimate?")}</p>
        </div>
      </section>
      <div className="rd-body">
        <div className="rd-list" role="list">
          {OPTIONS.map((o) => (
            <button key={o.id} type="button" role="listitem" className="rd-opt" onClick={() => navigate(o.to)}>
              <span className="rd-opt-icon"><o.icon size={24} strokeWidth={1.75} aria-hidden /></span>
              <span className="rd-opt-body">
                <strong>{t(o.title)}</strong>
                <span>{t(o.body)}</span>
              </span>
              <ChevronRight size={18} className="row-chevron" aria-hidden />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

/** /calculator is the chooser. Old links that carry ?product= still open the adhesive calculator. */
export default function MaterialCalculatorHome(props) {
  return props.query?.product ? <Calculator {...props} /> : <Landing />;
}
