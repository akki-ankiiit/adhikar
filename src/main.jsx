import React from "react";
import { createRoot } from "react-dom/client";
import "@fontsource/dm-sans/latin-400.css";
import "@fontsource/dm-sans/latin-500.css";
import "@fontsource/dm-sans/latin-600.css";
import "@fontsource/noto-sans-devanagari/devanagari-400.css";
import "@fontsource/noto-sans-devanagari/devanagari-500.css";
import "@fontsource/noto-sans-devanagari/devanagari-600.css";
import App from "./app/App.jsx";
import "./styles/tokens.css";
import "./styles/app.css";
import "./styles/tailwind.css";
const Control = React.lazy(()=>import('./control/Control.jsx'));
const partner = location.hash.startsWith('#/') || location.pathname === '/app' || location.pathname.startsWith('/calculator') || import.meta.env.VITE_USE_MOCK_API==='true';

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    {partner ? <App /> : <React.Suspense><Control /></React.Suspense>}
  </React.StrictMode>,
);
