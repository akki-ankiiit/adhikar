import React, { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "leaflet.markercluster";
import "leaflet.markercluster/dist/MarkerCluster.css";
import "leaflet.markercluster/dist/MarkerCluster.Default.css";
import { HeatLayer } from "leaflet.heat";
import { date, Empty, products } from "./common.jsx";

export default function ScanMap({ rows, heat = false, open }) {
  const ref = useRef(),
    [density, set] = useState(heat);
  const points = rows.map((r) => ({ ...r, fix: JSON.parse(r.location) })).filter((r) => r.fix?.lat != null);
  const key = points.map((r) => r.id).join();
  useEffect(() => {
    if (!points.length) return;
    const map = L.map(ref.current, { scrollWheelZoom: false });
    L.tileLayer(import.meta.env.VITE_MAP_TILES || "https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "© OpenStreetMap contributors",
      maxZoom: 19,
    }).addTo(map);
    const positions = points.map((r) => [r.fix.lat, r.fix.lng]);
    map.fitBounds(positions, { maxZoom: 16, padding: [20, 20] });
    if (density) new HeatLayer(positions, { radius: 26, minOpacity: 0.55 }).addTo(map);
    else {
      const cluster = L.markerClusterGroup();
      points.forEach((r, i) => {
        const popup = document.createElement("button");
        popup.textContent = [
          r.coupon,
          r.mason,
          r.contractor,
          products[r.product],
          r.points != null ? r.points + " pts" : "",
          date(r.at),
        ]
          .filter(Boolean)
          .join(" · ");
        popup.onclick = () => open?.("detail", r);
        cluster.addLayer(
          L.marker(positions[i], { icon: L.divIcon({ className: "cc-pin", iconSize: [18, 18] }) }).bindPopup(
            popup,
          ),
        );
      });
      cluster.addTo(map);
    }
    return () => map.remove();
  }, [key, density]);
  if (!points.length) return <Empty>Location unavailable</Empty>;
  return (
    <>
      <div className="cc-map" ref={ref} />
      <button className="cc-link" onClick={() => set(!density)}>
        {density ? "Show markers" : "Show heatmap"} · {points.length} scans
      </button>
    </>
  );
}
