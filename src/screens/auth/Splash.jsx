import React from "react";
import { Logo } from "../../components/Logo.jsx";

export default function Splash() {
  return (
    <div className="splash" role="status" aria-label="Loading Adhikar">
      <div className="splash-mark">
        <Logo size={48} />
      </div>
    </div>
  );
}
