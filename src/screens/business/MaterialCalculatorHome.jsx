import React from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { useApp } from "../../app/context.js";
import { useRouter } from "../../app/router.js";
import { IconButton, Img } from "../../components/ui.jsx";
import './grout/calculator.css';
import { useT } from "../../lib/i18n.js";
import Calculator from "./Calculator.jsx";

const OPTIONS = [
  { id: "adhesive", title: "Tile adhesive", body: "Estimate bags for fixing tiles", images: ['k60','k80'], to: "/calculator/adhesive" },
  { id: "grout", title: "Grout", body: "Estimate bags or kits for tile joints", images: ['bucket','grout1kg'], to: "/calculator/grout" },
];

function Landing() {
  const t = useT();
  const { navigate, back } = useRouter();
  const { user } = useApp();
  return (
    <div className="screen rd material-home">
      <section className="rd-hero">
        <header className="rd-bar">
          <IconButton icon={ArrowLeft} label={t("Back")} onClick={() => back(user.role === "mason" ? "/" : "/business")} />
        </header>
        <div className="cl-head"><h1>{t("Material calculator")}</h1><p>{t('What do you need to estimate?')}</p></div>
      </section>
      <div className="rd-body">
        <nav className="material-choices" aria-label={t('Material calculator')}>
          {OPTIONS.map((o) => (
            <button key={o.id} type="button" className="material-choice" onClick={() => navigate(o.to)}>
              <span className="material-copy">
                <strong>{t(o.title)}</strong>
                <span>{t(o.body)}</span>
                <span className="material-arrow"><ArrowRight size={20} strokeWidth={1.75} aria-hidden /></span>
              </span>
              <span className="material-packs" aria-hidden>{o.images.map(src => <Img key={src} src={src} eager />)}</span>
            </button>
          ))}
        </nav>
      </div>
    </div>
  );
}

/** /calculator is the chooser. Old links that carry ?product= still open the adhesive calculator. */
export default function MaterialCalculatorHome(props) {
  return props.query?.product ? <Calculator {...props} /> : <Landing />;
}
