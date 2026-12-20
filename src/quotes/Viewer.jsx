import React, { useEffect, useRef, useState } from "react";
import { CheckCircle2, ChevronLeft, ChevronRight, Download, Printer, Share2, ZoomIn, ZoomOut } from "lucide-react";
import { Button, IconButton, Notice, Spinner } from "../components/ui.jsx";
import { useApp } from "../app/context.js";
import { documentFile, download, message, sendFile, printPDF } from "./sharing.js";
import { price, money } from "./pricing.js";
import { request } from "./api.js";
import { Fields } from "./controls.jsx";
import { templates } from "./Brand.jsx";
import { TemplatePicker } from "./TemplatePicker.jsx";
function Pages({ blob }) {
  const [page, go] = useState(1),
    [count, setCount] = useState(0),
    [zoom, scale] = useState(1),
    [error, fail] = useState(false);
  const canvas = useRef();
  const [text, setText] = useState("");
  useEffect(() => {
    let stopped = false,
      task;
    async function draw() {
      const pdf = await import("pdfjs-dist");
      pdf.GlobalWorkerOptions.workerSrc = (await import("pdfjs-dist/build/pdf.worker.min.mjs?url")).default;
      const bytes = await blob.arrayBuffer();
      if (stopped) return;
      task = pdf.getDocument({ data: bytes, isEvalSupported: false });
      const doc = await task.promise;
      if (stopped) return;
      setCount(doc.numPages);
      const p = await doc.getPage(page);
      const content = await p.getTextContent();
      if (stopped) return;
      setText(content.items.map((item) => item.str).join(" "));
      const viewport = p.getViewport({ scale: 2 });
      const c = document.createElement("canvas");
      c.width = viewport.width;
      c.height = viewport.height;
      await p.render({ viewport, canvas: c }).promise;
      if (!stopped) {
        canvas.current.width = c.width;
        canvas.current.height = c.height;
        canvas.current.getContext("2d").drawImage(c, 0, 0);
      }
    }
    draw().catch(() => {
      if (!stopped) fail(true);
    });
    return () => {
      stopped = true;
      task?.destroy();
    };
  }, [page, blob]);
  return (
    <div>
      {error ? (
        <Notice>Preview unavailable. Download the PDF to review it.</Notice>
      ) : (
        <>
          <div className="q-paper">
            <span className="sr-only">{text}</span>
            <canvas aria-label={`PDF page ${page}`} ref={canvas} style={{ width: `${zoom * 100}%` }} />
          </div>
          <div className="q-between">
            <IconButton
              icon={ChevronLeft}
              label="Previous page"
              disabled={page === 1}
              onClick={() => go(page - 1)}
            />
            <span>
              {page} / {count || "…"}
            </span>
            <IconButton
              icon={ChevronRight}
              label="Next page"
              disabled={page >= count}
              onClick={() => go(page + 1)}
            />
            <IconButton label="Zoom out" icon={ZoomOut} disabled={zoom <= 1} onClick={() => scale(zoom - 0.5)} />
            <IconButton label="Zoom in" icon={ZoomIn} disabled={zoom >= 3} onClick={() => scale(zoom + 0.5)} />
          </div>
        </>
      )}
    </div>
  );
}
export function Viewer({ record, done, set, onShared, onReady }) {
  const { toast } = useApp();
  const [blob, show] = useState(null),
    [error, fail] = useState(""),
    [retry, again] = useState(0);
  const { id, number, data: q, version, issued } = record;
  const total = number ? (record.total ?? price(q).total) : 0;
  useEffect(() => {
    let stopped = false;
    show(null);
    fail("");
    onReady?.(false);
    const timer = setTimeout(
      () =>
        request(!number ? "rates" : issued ? "pdf" : "preview", number ? { id, version } : { data: q })
          .then((b) => {
            if (!stopped) {
              show(b);
              onReady?.(true);
            }
          })
          .catch((e) => {
            if (!stopped) fail(e.message);
          }),
      200,
    );
    return () => {
      clearTimeout(timer);
      stopped = true;
    };
  }, [record, retry]);
  const file = blob && documentFile(blob, q, number);
  async function share(wa) {
    const status = await sendFile(file, message(q, number, total), q.customer.whatsapp || q.customer.mobile, wa);
    if (status === null)
      toast(wa ? "Attach the downloaded PDF in WhatsApp." : "PDF downloaded. Share it from your files.");
    else if (status) onShared?.();
  }
  return (
    <div className="q-stack">
      {done && (
        <div className="q-success">
          <CheckCircle2 size={24} strokeWidth={1.75} />
          <h2>Quotation ready</h2>
          <p>
            {number} · {q.customer.name}
          </p>
          <strong>{money(total)}</strong>
        </div>
      )}
      {set && (
        <>
          <TemplatePicker
            value={q.profile.template}
            accent={q.profile.accent}
            onChange={(template) => set({ ...q, profile: { ...q.profile, template } })}
          />
          <div className="q-pair">
            <Fields data={q.profile} spec={templates} set={(profile) => set({ ...q, profile })} />
          </div>
        </>
      )}
      {error ? (
        <>
          <Notice tone="error">{error}</Notice>
          <Button onClick={() => again(retry + 1)}>Retry PDF</Button>
        </>
      ) : !file ? (
        <div className="q-between">
          <Spinner /> Preparing PDF…
        </div>
      ) : (
        <>
          <Pages blob={blob} />
          {(!number || issued) && (
            <>
              <Button onClick={() => share(true)} icon={Share2}>
                Share on WhatsApp
              </Button>
              <small>
                Choose WhatsApp in the share sheet. If file sharing is unavailable, attach the downloaded PDF
                manually.
              </small>
              <Button icon={Download} variant="secondary" onClick={() => download(file)}>
                Download PDF
              </Button>
              <div className="q-pair">
                <Button variant="secondary" size="sm" icon={Printer} onClick={() => printPDF(file)}>
                  Print
                </Button>
                <Button size="sm" variant="secondary" icon={Share2} onClick={() => share(false)}>
                  Share
                </Button>
              </div>
              <Button
                variant="ghost"
                onClick={() => {
                  const url = URL.createObjectURL(file);
                  window.open(url, "_blank", "noopener");
                  setTimeout(() => URL.revokeObjectURL(url), 60000);
                }}
              >
                Preview PDF
              </Button>
            </>
          )}
        </>
      )}
    </div>
  );
}
