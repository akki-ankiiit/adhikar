import React from "react";
import { useT } from "../../lib/i18n.js";
import { Logo } from "../../components/Logo.jsx";

export default function Splash() {
  const t = useT();
  return (
    <div className="splash" role="status" aria-label={t("Loading Adhikar")}>
      <div className="splash-mark">
        <Logo size={48} />
      </div>
    </div>
  );
}
