import React, { useEffect, useMemo, useRef, useState } from "react";
import { CheckCircle2, CircleAlert, RotateCcw, Upload, Trash2 } from "lucide-react";
import { Button, IconButton, Segmented } from "../components/ui.jsx";
import { Drawer, Action, Input } from "./common.jsx";
import { classic, contrast, presets, moduleCount, qrImage, scanSample } from "./qr.js";

export function useQrPreview(style, size, sample) {
  const [logo, setLogo] = useState(null),
    [result, setResult] = useState(null);
  useEffect(() => {
    if (!style.logo) {
      setLogo(null);
      return;
    }
    const image = new Image();
    image.onload = () => setLogo(image);
    image.onerror = () => setLogo({ src: style.logo, failed: true });
    image.src = style.logo;
    return () => {
      image.onload = image.onerror = null;
    };
  }, [style.logo]);
  const ready = !style.logo || logo?.src === style.logo;
  const image = useMemo(
    () => qrImage(sample, style, ready && !logo?.failed ? logo : null),
    [sample, style, logo, ready],
  );
  const src = useMemo(() => image.toDataURL(), [image]);
  const ratio = contrast(style),
    minimum = moduleCount(style) * 3;
  const warning =
    style.logo && ready && logo?.failed
      ? "Replace the unreadable logo."
      : ratio < 4.5
        ? "Use darker ink and corners or a lighter background."
        : size < minimum
          ? `Increase QR size to at least ${minimum} px.`
          : "";
  useEffect(() => {
    if (!ready || warning) return;
    let active = true;
    const timer = setTimeout(() => {
      scanSample(image, size, sample)
        .then((ok) => {
          if (active)
            setResult({
              image,
              size,
              error: ok ? "" : "Sample could not be read. Try square modules or a smaller logo.",
            });
        })
        .catch(() => {
          if (active) setResult({ image, size, error: "Scan check unavailable. Refresh and try again." });
        });
    }, 120);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [image, size, sample, ready, warning]);
  const checked = ready && result?.image === image && result.size === size;
  const error = warning || (checked ? result.error : "");
  return { src, logo, ratio, minimum, error, valid: checked && !error };
}

function ColorField({ label, value, change }) {
  const [draft, set] = useState(null);
  return (
    <div className="qr-color">
      <label>
        {label}
        <input
          aria-label={label + " color"}
          type="color"
          value={value}
          onChange={(e) => change(e.target.value)}
        />
      </label>
      <input
        aria-label={label + " hex"}
        spellCheck={false}
        maxLength={7}
        value={draft ?? value.toUpperCase()}
        onChange={(e) => {
          const v = e.target.value;
          set(v);
          if (/^#?[\da-f]{6}$/i.test(v)) change("#" + v.replace("#", "").toLowerCase());
        }}
        onBlur={() => set(null)}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.currentTarget.blur();
        }}
      />
    </div>
  );
}

const Samples = React.memo(function Samples({ sample, style, choose }) {
  const thumbs = useMemo(
    () =>
      Object.entries(presets).map(([name, value]) => ({
        name,
        value,
        src: qrImage(sample, value).toDataURL(),
      })),
    [sample],
  );
  return (
    <div className="qr-presets">
      {thumbs.map(({ name, value, src }) => (
        <button
          key={name}
          type="button"
          aria-pressed={["pattern", "frame", "center", "ink", "eyes", "paper"].every(
            (k) => value[k] === style[k],
          )}
          onClick={() => choose(value)}
        >
          <img src={src} alt="" />
          {name}
        </button>
      ))}
    </div>
  );
});

export default function QrDesigner({ initial, sample, size, mm, apply, close }) {
  const [style, set] = useState(initial),
    [tab, switchTo] = useState("Design"),
    [loading, wait] = useState(false),
    [error, fail] = useState("");
  const file = useRef();
  const preview = useQrPreview(style, size, sample);
  const change = (patch) => set((prev) => ({ ...prev, ...patch }));
  function option(k, label, options, numeric = false) {
    return (
      <Input
        label={label}
        options={options}
        value={style[k]}
        change={(v) => change({ [k]: numeric ? Number(v) : v })}
      />
    );
  }
  async function upload(png) {
    if (!png) return;
    fail("");
    wait(true);
    try {
      if (png.size > 2000000) throw Error("Choose a PNG up to 2 MB.");
      const head = new DataView(await png.slice(0, 24).arrayBuffer());
      if (
        head.byteLength !== 24 ||
        head.getUint32(0) !== 0x89504e47 ||
        head.getUint32(4) !== 0x0d0a1a0a ||
        head.getUint32(16) * head.getUint32(20) > 8000000
      )
        throw Error("Use a PNG of up to 8 megapixels.");
      const image = await createImageBitmap(png);
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 160;
      const scale = 160 / Math.max(image.width, image.height),
        w = image.width * scale,
        h = image.height * scale;
      canvas.getContext("2d").drawImage(image, (160 - w) / 2, (160 - h) / 2, w, h);
      image.close();
      change({ logo: canvas.toDataURL(), correction: "H" });
    } catch (e) {
      fail(e.message);
    } finally {
      wait(false);
    }
  }
  return (
    <Drawer title="Customize QR" close={close}>
      <div className="qr-proof">
        <img src={preview.src} alt="QR design preview" />
        <div>
          <b>
            {size} × {size} px{mm > 0 ? ` · ${mm.toFixed(1)} mm` : ""}
          </b>
          <p>Contrast {preview.ratio.toFixed(1)}:1</p>
          <div role="status" className={"cc-flex " + (preview.valid ? "cc-positive" : "")}>
            {preview.valid ? (
              <>
                <CheckCircle2 size={16} />
                Sample decoded
              </>
            ) : preview.error ? (
              <>
                <CircleAlert size={16} />
                {preview.error}
              </>
            ) : (
              "Checking sample…"
            )}
          </div>
        </div>
      </div>
      <Segmented
        label="QR settings"
        options={["Design", "Colors", "Logo", "Print"].map((value) => ({ value, label: value }))}
        value={tab}
        onChange={switchTo}
      />
      {tab === "Design" && (
        <>
          <Samples
            style={style}
            sample={sample}
            choose={(value) =>
              set({
                ...style,
                pattern: value.pattern,
                frame: value.frame,
                center: value.center,
                ink: value.ink,
                eyes: value.eyes,
                paper: value.paper,
              })
            }
          />
          <div className="cc-fields">
            {option("pattern", "Pattern", ["Square", "Rounded", "Dots"])}
            {option("frame", "Corner frame", ["Square", "Rounded"])}
            {option("center", "Corner center", ["Square", "Rounded", "Circle"])}
          </div>
        </>
      )}
      {tab === "Colors" && (
        <>
          <p>
            Choose colors or enter six-digit hex values. Keep both inks darker than the background with at
            least 4.5:1 contrast.
          </p>
          {Object.entries({ ink: "Pattern", eyes: "Corners", paper: "Background" }).map(([k, label]) => (
            <ColorField key={k} label={label} value={style[k]} change={(v) => change({ [k]: v })} />
          ))}
        </>
      )}
      {tab === "Logo" && (
        <>
          <p>
            Use a simple, square PNG up to 2 MB. Adding a logo enables high error correction and reserves a
            small area at the center.
          </p>
          <input
            type="file"
            hidden
            ref={file}
            accept="image/png"
            aria-label="QR logo PNG"
            onChange={(e) => {
              upload(e.target.files[0]);
              e.target.value = "";
            }}
          />
          <div className="cc-flex cc-wrap">
            <Action icon={Upload} loading={loading} onClick={() => file.current.click()}>
              {style.logo ? "Replace logo" : "Upload logo"}
            </Action>
            {style.logo && (
              <Action icon={Trash2} onClick={() => change({ logo: "" })}>
                Remove logo
              </Action>
            )}
          </div>
          {style.logo &&
            option("logoSize", "Logo width", { 3: "Small · 12%", 4: "Medium · 16%", 5: "Large · 20%" }, true)}
          {error && <p role="alert">{error}</p>}
        </>
      )}
      {tab === "Print" && (
        <>
          <div className="cc-fields">
            {option(
              "margin",
              "Clear border (modules)",
              { 4: "4 · Standard", 5: "5", 6: "6", 7: "7", 8: "8 · Wide" },
              true,
            )}
            {option("rotation", "Rotation", { 0: "0°", 90: "90°", 180: "180°", 270: "270°" }, true)}
          </div>
          {style.logo ? (
            <b>Error correction: High (H) · required for logos</b>
          ) : (
            option("correction", "Error correction", {
              L: "Low (L) · 7%",
              M: "Medium (M) · 15%",
              Q: "Quartile (Q) · 25%",
              H: "High (H) · 30%",
            })
          )}
          <small>
            The clear border separates the QR from the artwork. Higher correction helps a scanner recover
            damaged data. Test a printed sample at the final size.
          </small>
        </>
      )}
      <div className="cc-between cc-wrap qr-actions">
        <IconButton
          icon={RotateCcw}
          label="Reset QR design"
          disabled={loading}
          onClick={() => {
            set(classic);
            fail("");
          }}
        />
        <div className="cc-flex">
          <Action onClick={close}>Cancel</Action>
          <Button size="md" disabled={!preview.valid || loading} onClick={() => apply(style)}>
            Apply design
          </Button>
        </div>
      </div>
    </Drawer>
  );
}
