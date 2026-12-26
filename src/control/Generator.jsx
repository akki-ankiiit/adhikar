import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  Upload,
  Move,
  Minus,
  Plus,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  QrCode,
  Palette,
  Type,
  TicketPlus,
  FileDown,
  FileArchive,
  FileSpreadsheet,
  CheckCircle2,
  Printer,
  Image as ImageIcon,
} from "lucide-react";
import { Button, IconButton, Segmented } from "../components/ui.jsx";
import { LOGO_PATHS } from "../components/Logo.jsx";
import { Action, Input, call, download, products, num } from "./common.jsx";
import { sheet, printPdf, printPngs } from "./print.js";
import { classic } from "./qr.js";
import QrDesigner, { useQrPreview } from "./QrDesigner.jsx";
import "./generator.css";

const initial = { product: "k80", points: 100, bags: 0, batch: "", count: 100, expiry: "" };
const sample = "7K9D3XA2VT";
function starter(product, points) {
  const art = document.createElement("canvas");
  art.width = 1200;
  art.height = 520;
  const ctx = art.getContext("2d");
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, 1200, 520);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, 730, 520);
  ctx.clip();
  ctx.fillStyle = "#dc380c";
  ctx.fillRect(0, 0, 730, 520);
  ctx.strokeStyle = "#ff906a";
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 52; i++) {
    ctx.beginPath();
    ctx.ellipse(720, 485, 245 + i * 5, 90 + i * 4, 0.8 - i * 0.035, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = "#fff";
  ctx.save();
  ctx.translate(60, 35);
  ctx.scale(3.8, 3.8);
  for (const path of Object.values(LOGO_PATHS)) ctx.fill(new Path2D(path));
  ctx.restore();
  const value = num(points || 0);
  ctx.font = `600 ${Math.min(154, 590 / value.length)}px "DM Sans",sans-serif`;
  ctx.fillText(value, 52, 290);
  ctx.font = '600 38px "DM Sans",sans-serif';
  ctx.fillText("Loyalty points", 60, 346);
  ctx.font = '500 29px "DM Sans",sans-serif';
  ctx.fillText(products[product] + "   /   Scan to redeem", 60, 462);
  ctx.restore();
  ctx.strokeStyle = "#b2b7bf";
  ctx.lineWidth = 3;
  ctx.setLineDash([10, 10]);
  ctx.beginPath();
  ctx.moveTo(756, 0);
  ctx.lineTo(756, 520);
  ctx.stroke();
  return art;
}
const clamp = (n, max, min = 0) => Math.min(max, Math.max(min, Math.round(n)));
function position(box, art) {
  return { ...box, x: clamp(box.x, art.width - box.w), y: clamp(box.y, art.height - box.h) };
}
function defaultLayout(art) {
  const size = Math.round(Math.min(art.width * 0.29, art.height * 0.6)),
    font = Math.max(10, Math.round(size / 6));
  const center = art.width * 0.815;
  return {
    qr: position({ x: center - size / 2, y: art.height * 0.095, w: size, h: size }, art),
    code: position({ x: center - font * 3, y: art.height * 0.76, w: font * 6, h: font }, art),
    color: "black",
  };
}
function Placeholder({ box, label, art, active, select, change, children }) {
  const drag = useRef();
  function start(e) {
    if (e.button !== 0) return;
    select();
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = {
      x: e.clientX,
      y: e.clientY,
      scale: art.width / e.currentTarget.parentElement.getBoundingClientRect().width,
      box,
    };
  }
  function move(e) {
    const d = drag.current;
    if (!d) return;
    d.next = position(
      { ...d.box, x: d.box.x + (e.clientX - d.x) * d.scale, y: d.box.y + (e.clientY - d.y) * d.scale },
      art,
    );
    e.currentTarget.style.transform = `translate(${(d.next.x - d.box.x) / d.scale}px,${(d.next.y - d.box.y) / d.scale}px)`;
  }
  function release(e) {
    const d = drag.current;
    drag.current = null;
    e.currentTarget.style.transform = "";
    if (d?.next && e.type !== "pointercancel") change(d.next);
  }
  function nudge(e) {
    const dir = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!dir) return;
    e.preventDefault();
    const step = e.shiftKey ? 10 : 1;
    change(position({ ...box, x: box.x + step * dir[0], y: box.y + step * dir[1] }, art));
  }
  return (
    <button
      type="button"
      className={"cp-box " + (active ? "cp-active" : "")}
      aria-label={"Move " + label}
      onFocus={select}
      onKeyDown={nudge}
      onPointerDown={start}
      onPointerMove={move}
      onPointerUp={release}
      onPointerCancel={release}
      onLostPointerCapture={release}
      style={{
        left: (100 * box.x) / art.width + "%",
        top: (100 * box.y) / art.height + "%",
        width: (100 * box.w) / art.width + "%",
        height: (100 * box.h) / art.height + "%",
      }}
    >
      {children}
    </button>
  );
}

function newKey() {
  return Array.from(crypto.getRandomValues(new Uint8Array(32)), (n) => n.toString(16).padStart(2, "0")).join(
    "",
  );
}
function readRun(key) {
  try {
    return JSON.parse(sessionStorage.getItem(key));
  } catch {
    return null;
  }
}

function SizeField({ label, value, resize }) {
  const [draft, setDraft] = useState(null);
  return (
    <Input
      type="number"
      label={label}
      value={draft ?? value}
      change={(v) => {
        setDraft(v);
        if (v !== "") resize(v);
      }}
      onBlur={() => setDraft(null)}
      onKeyDown={(e) => {
        if (e.key === "Enter") e.currentTarget.blur();
      }}
    />
  );
}

function Scale({ label, value, min, max, step, change, unit }) {
  const current = clamp(value, max, min);
  return (
    <div className="cp-scale">
      <div className="cc-between">
        <label htmlFor={unit + "-scale"}>{label}</label>
        <strong>
          {value || "—"} {unit}
        </strong>
      </div>
      <div className="cp-slider">
        <IconButton
          type="button"
          icon={Minus}
          label={`Decrease ${label}`}
          disabled={current <= min}
          onClick={() => change(Math.max(min, current - step))}
        />
        <input
          type="range"
          id={unit + "-scale"}
          min={min}
          max={max}
          value={current}
          aria-valuetext={`${current} ${unit}`}
          onChange={(e) => change(Number(e.target.value))}
          style={{ "--fill": `${(100 * (current - min)) / (max - min)}%` }}
        />
        <IconButton
          type="button"
          icon={Plus}
          label={`Increase ${label}`}
          disabled={current >= max}
          onClick={() => change(Math.min(max, current + step))}
        />
      </div>
    </div>
  );
}

export default function Generator({ operator, go }) {
  const storage = "adhikar.print." + operator;
  const [run, setRun] = useState(() => readRun(storage));
  const [form, setForm] = useState(run?.form || initial),
    [file, setFile] = useState(null),
    [selected, select] = useState("qr");
  const [layout, setLayout] = useState(run?.layout || null),
    [mm, width] = useState(run?.mm || 90);
  const [codes, setCodes] = useState(null),
    [busy, setBusy] = useState(""),
    [error, fail] = useState(""),
    [progress, advance] = useState(0);
  const input = useRef(),
    preview = useRef();
  const [zoom, setZoom] = useState(100);
  const [designing, setDesigning] = useState(false);
  const [style, setStyle] = useState(run?.layout?.style || classic);
  const workspace = useRef();
  const base = useMemo(() => starter(form.product, form.points), [form.product, form.points]);
  const art = file?.art || base;
  const needsFile = run?.file && !file;
  const boxes = needsFile ? defaultLayout(base) : layout || defaultLayout(art),
    box = boxes[selected];
  const { qr, code } = boxes;
  const qrPreview = useQrPreview(style, qr.w, sample);
  const minSize = selected === "qr" ? qrPreview.minimum : 10;
  const maxSize = selected === "qr" ? Math.min(art.width, art.height) : Math.floor(art.width / 6);
  const sizeLabel = selected === "qr" ? "QR code size" : "Coupon code size";
  useLayoutEffect(() => {
    const pane = workspace.current;
    const paper = preview.current.parentElement;
    const focus = paper.querySelector(".cp-active");
    if (!focus) return;
    const frame = pane.getBoundingClientRect(),
      rect = focus.getBoundingClientRect();
    pane.scrollLeft += rect.left + rect.width / 2 - frame.left - pane.clientWidth / 2;
    pane.scrollTop += rect.top + rect.height / 2 - frame.top - pane.clientHeight / 2;
  }, [zoom, selected, file]);
  const overlap =
    qr.x < code.x + code.w && qr.x + qr.w > code.x && qr.y < code.y + code.h && qr.y + qr.h > code.y;
  const paper = sheet(art.width, art.height, mm || 1);
  function applyDesign(next) {
    setStyle(next);
    if (run) {
      const saved = { ...run, layout: { ...run.layout, style: next } };
      sessionStorage.setItem(storage, JSON.stringify(saved));
      setRun(saved);
    }
    setDesigning(false);
  }
  useEffect(() => {
    preview.current.replaceChildren(art);
  }, [art]);
  useEffect(() => {
    if (!busy) return;
    function guard(e) {
      e.preventDefault();
      e.returnValue = true;
    }
    window.addEventListener("beforeunload", guard);
    return () => window.removeEventListener("beforeunload", guard);
  }, [busy]);
  async function load(png) {
    if (!png || busy) return;
    fail("");
    try {
      if (png.size > 12000000) throw Error("Choose a PNG below 12 MB.");
      const header = new DataView(await png.slice(0, 24).arrayBuffer());
      if (header.byteLength < 24 || header.getUint32(0) !== 0x89504e47 || header.getUint32(4) !== 0x0d0a1a0a)
        throw Error("Choose a PNG image.");
      const w = header.getUint32(16),
        h = header.getUint32(20);
      if (w < 300 || h < 180 || w * h > 16000000 || Math.max(w, h) > 8192)
        throw Error("Use a PNG at least 300 × 180 px, up to 16 megapixels and 8,192 px per side.");
      const image = await createImageBitmap(png);
      const art = document.createElement("canvas");
      art.width = image.width;
      art.height = image.height;
      art.getContext("2d").drawImage(image, 0, 0);
      image.close();
      const same = run?.file?.name === png.name && run.file.w === art.width && run.file.h === art.height;
      setFile({ art, name: png.name });
      setZoom(100);
      setLayout(same ? run.layout : defaultLayout(art));
      if (!same) width(Math.min(90, Math.floor((275 * art.width) / art.height)));
    } catch (e) {
      fail(e.message);
    }
  }
  function update(k, b) {
    setLayout({ ...boxes, [k]: b });
  }
  function resize(size) {
    const h = clamp(size, maxSize, minSize);
    const w = selected === "qr" ? h : h * 6;
    update(selected, position({ x: box.x + (box.w - w) / 2, y: box.y + (box.h - h) / 2, w, h }, art));
  }
  function field(k, label, opts = {}) {
    return <Input label={label} value={form[k]} change={(v) => setForm({ ...form, [k]: v })} {...opts} />;
  }
  async function issue(e) {
    e.preventDefault();
    if (busy) return;
    if (
      !run &&
      !confirm(
        `Activate ${num(form.count)} ${products[form.product]} coupons worth ${num(form.points * form.count)} points in total?`,
      )
    )
      return;
    setBusy("Generating coupons");
    fail("");
    try {
      const request = run || {
        form,
        mm,
        layout: { ...boxes, style },
        printKey: newKey(),
        file: file && { name: file.name, w: art.width, h: art.height },
      };
      sessionStorage.setItem(storage, JSON.stringify(request));
      setRun(request);
      const result = await call("issue", {
        ...form,
        batch: form.batch.trim(),
        printKey: request.printKey,
        expiry: form.expiry ? Date.parse(form.expiry + ":00+05:30") : null,
      });
      setCodes(result);
    } catch (e) {
      fail(e.message);
      if (e.status === 400 && !run) {
        sessionStorage.removeItem(storage);
        setRun(null);
      }
    } finally {
      setBusy("");
    }
  }
  async function output(type) {
    setBusy(type);
    advance(0);
    fail("");
    try {
      const render = type === "PNG" ? printPngs : printPdf;
      const proof = type === "Sample PDF";
      await render({
        art,
        layout: { ...boxes, style, logo: qrPreview.logo },
        mm,
        codes: proof ? [{ code: sample }] : codes,
        progress: advance,
        name: proof ? "adhikar-sample" : "adhikar-" + codes[0].coupon,
        proof,
      });
    } catch (e) {
      fail(e.message);
    } finally {
      setBusy("");
    }
  }
  function finish() {
    if (
      !confirm(
        "End this print session? Save your files first. The codes will remain active in inventory, but cannot be downloaded again after you clear this session.",
      )
    )
      return;
    sessionStorage.removeItem(storage);
    setCodes(null);
    setRun(null);
    fail("");
    setForm({ ...form, batch: "" });
  }
  const valid = !overlap && !needsFile && qrPreview.valid && code.h >= 10;
  const canPrint = valid && mm >= 1 && mm <= 190 && paper.perPage > 0;
  const pages = Math.ceil(form.count / paper.perPage);
  return (
    <div className="cp-layout">
      {designing && (
        <QrDesigner
          initial={style}
          sample={sample}
          size={qr.w}
          mm={(qr.w * mm) / art.width}
          apply={applyDesign}
          close={() => setDesigning(false)}
        />
      )}
      <section className="cc-card cc-stack cp-editor">
        <div className="cc-between cc-wrap">
          <h2>Coupon artwork</h2>
          <div className="cc-flex cc-wrap">
            <Action
              icon={Palette}
              disabled={!!busy}
              onClick={() => {
                select("qr");
                setDesigning(true);
              }}
            >
              Customize QR
            </Action>
            <Action icon={Upload} disabled={!!busy} onClick={() => input.current.click()}>
              {file ? "Replace PNG" : "Upload PNG"}
            </Action>
          </div>
        </div>
        <input
          type="file"
          hidden
          ref={input}
          accept="image/png"
          aria-label="Coupon PNG"
          onChange={(e) => {
            load(e.target.files[0]);
            e.target.value = "";
          }}
        />
        <div
          className="cp-workspace"
          ref={workspace}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            load(e.dataTransfer.files[0]);
          }}
        >
          <div
            className="cp-stage"
            style={{ aspectRatio: art.width / art.height, maxWidth: `${(440 * art.width) / art.height}px` }}
          >
            <div
              className="cp-paper"
              style={{
                width: `${zoom}%`,
                aspectRatio: art.width / art.height,
                margin: zoom > 100 ? 0 : "auto",
              }}
            >
              <div ref={preview} className="cp-art" />
              {["qr", "code"].map((k) => (
                <Placeholder
                  key={k}
                  art={art}
                  box={boxes[k]}
                  label={k === "qr" ? "QR code" : "coupon code"}
                  select={() => select(k)}
                  active={selected === k}
                  change={(v) => update(k, v)}
                >
                  {k === "qr" ? (
                    <img alt="Sample QR" draggable={false} src={qrPreview.src} />
                  ) : (
                    <svg viewBox="0 0 600 100">
                      <text
                        x="0"
                        y="79"
                        textLength="600"
                        lengthAdjust="spacingAndGlyphs"
                        fontFamily="Courier New, monospace"
                        fontWeight="bold"
                        fontSize="100"
                        fill={boxes.color}
                      >
                        {sample}
                      </text>
                    </svg>
                  )}
                </Placeholder>
              ))}
            </div>
          </div>
        </div>
        <div className="cc-between cc-wrap cp-caption">
          <span className="cc-flex">
            <ImageIcon size={16} />
            {file?.name || "Adhikar template"} · {art.width} × {art.height} px
          </span>
          <div className="cp-zoom" role="group" aria-label="Preview zoom">
            <IconButton
              icon={ZoomOut}
              label="Zoom out"
              disabled={zoom <= 50}
              onClick={() => setZoom(zoom - 25)}
            />
            <button type="button" aria-label="Fit preview" title="Fit preview" onClick={() => setZoom(100)}>
              {zoom}%
            </button>
            <IconButton
              icon={ZoomIn}
              label="Zoom in"
              disabled={zoom >= 300}
              onClick={() => setZoom(zoom + 25)}
            />
          </div>
        </div>
        <div className="cc-between">
          <h2>Placeholders</h2>
          <IconButton
            label="Reset positions"
            icon={RotateCcw}
            onClick={() => setLayout(defaultLayout(art))}
          />
        </div>
        <Segmented
          value={selected}
          onChange={select}
          label="Edit placeholder"
          options={[
            {
              value: "qr",
              label: (
                <span className="cc-flex">
                  <QrCode size={16} />
                  QR code
                </span>
              ),
            },
            {
              value: "code",
              label: (
                <span className="cc-flex">
                  <Type size={16} />
                  Coupon code
                </span>
              ),
            },
          ]}
        />
        <Scale
          label={sizeLabel}
          value={box.h}
          min={minSize}
          max={maxSize}
          unit="px"
          step={Math.max(1, Math.round(defaultLayout(art)[selected].h / 20))}
          change={resize}
        />
        <div className="cp-coords">
          {["x", "y"].map((k) => (
            <Input
              key={k}
              type="number"
              label={k.toUpperCase() + " (px)"}
              value={box[k]}
              change={(v) => update(selected, position({ ...box, [k]: v }, art))}
            />
          ))}
          <SizeField
            key={selected}
            label={selected === "qr" ? "Size (px)" : "Font (px)"}
            value={box.h}
            resize={resize}
          />
          {selected === "code" && (
            <Input
              label="Ink"
              options={{ black: "Black", white: "White" }}
              value={boxes.color}
              change={(v) => update("color", v)}
            />
          )}
        </div>
        <div className="cc-flex cp-help">
          <Move size={16} />
          Drag either sample or use arrow keys to position it. Preview zoom does not change print size.
        </div>
        {overlap && <p role="alert">Move the code outside the QR square.</p>}
        {qrPreview.error && <p role="alert">{qrPreview.error}</p>}
        {needsFile && <p role="alert">Re-upload {run.file.name} to resume printing this batch.</p>}
        <Action icon={FileDown} disabled={!!busy || !canPrint} onClick={() => output("Sample PDF")}>
          Download sample PDF
        </Action>
      </section>
      <form className="cc-card cc-stack cp-settings" onSubmit={issue}>
        <h2>Batch details</h2>
        <fieldset disabled={!!run || !!busy} className="cc-stack">
          {field("product", "Product", { options: products })}
          {field("batch", "Manufacturing batch", {
            placeholder: "Enter batch number",
            maxLength: 80,
            required: true,
            pattern: ".*\\S.*",
          })}
          <div className="cp-pair">
            {field("points", "Points per coupon", { type: "number", min: 1, max: 1000000, required: true })}
            {field("bags", "Verified bags", { type: "number", min: 0, max: 1000000, required: true })}
          </div>
          <small>Use 0 bags unless the purchase quantity is confirmed.</small>
          {field("expiry", "Expiry (IST, optional)", { type: "datetime-local" })}
          {field("count", "Quantity (1–1,000)", { type: "number", min: 1, max: 1000, required: true })}
        </fieldset>
        <div className="cp-rule">
          <div className="cc-between">
            <span>Total points</span>
            <strong>{num(form.points * form.count)}</strong>
          </div>
          <p>Each QR contains its printed 10-character random code. No O or 0.</p>
        </div>
        <div className="cc-flex">
          <Printer size={20} />
          <b>A4 print layout</b>
        </div>
        <Scale
          label="Print width"
          value={mm}
          min={1}
          max={Math.min(190, Math.floor((277 * art.width) / art.height))}
          step={5}
          change={width}
          unit="mm"
        />
        <Input label="Coupon width (mm)" type="number" min={1} max={190} value={mm} change={width} required />
        <small>
          {paper.perPage && mm > 0
            ? `${paper.perPage} per sheet · ${pages} ${pages === 1 ? "sheet" : "sheets"} · QR ${Math.round((qr.w * mm) / art.width)} mm`
            : "Reduce the width to fit A4."}
        </small>
        {mm > 0 && (qr.w * mm) / art.width < 15 && (
          <small>The QR is under 15 mm. Try a larger size and test a printed sample.</small>
        )}
        {error && <p role="alert">{error}</p>}
        {busy && (
          <div role="status">
            {busy} {codes && `${progress} / ${codes.length}`}
            <progress max={form.count} value={codes ? progress : undefined} />
          </div>
        )}
        {!codes ? (
          <Button icon={TicketPlus} disabled={!!busy || (!run && !canPrint)} type="submit">
            {run ? "Resume batch" : `Generate ${num(form.count)} coupons`}
          </Button>
        ) : (
          <>
            <b className="cc-flex cc-positive">
              <CheckCircle2 size={20} />
              {num(codes.length)} coupons issued
            </b>
            <Button
              icon={FileDown}
              type="button"
              disabled={!!busy || !canPrint}
              onClick={() => output("PDF")}
            >
              Download print PDF
            </Button>
            <Action
              icon={FileArchive}
              type="button"
              disabled={!!busy || !valid}
              onClick={() => output("PNG")}
            >
              Download PNGs (.zip)
            </Action>
            <Action
              icon={FileSpreadsheet}
              type="button"
              disabled={!!busy}
              onClick={() => download("adhikar-" + codes[0].coupon, codes)}
            >
              Download codes CSV
            </Action>
            <small>
              Save files before closing the tab. You can resume this batch in this tab for 24 hours. Large PNG
              batches download in separate ZIP files.
            </small>
            <button
              type="button"
              className="cc-link"
              disabled={!!busy}
              onClick={() => go("inventory", { batch: form.batch.trim() })}
            >
              View this batch in inventory
            </button>
          </>
        )}
        {run && (
          <Action type="button" disabled={!!busy} onClick={finish}>
            Start new batch
          </Action>
        )}
      </form>
    </div>
  );
}
