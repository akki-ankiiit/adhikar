// Use the same frame for both readers. Some browsers expose BarcodeDetector
// but don't support QR, or return no detections for a particular camera.
export function qrReader() {
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  let detector;
  try {
    if (window.BarcodeDetector) detector = new window.BarcodeDetector({ formats: ["qr_code"] });
  } catch {
    /* QR format unavailable */
  }

  return async function read(source) {
    const live = !!source.videoWidth;
    const w = source.videoWidth || source.naturalWidth;
    const h = source.videoHeight || source.naturalHeight;
    // Match object-fit: cover so codes outside the visible preview cannot win.
    const scale = live ? Math.min(w / source.clientWidth, h / source.clientHeight) : 1;
    const width = live ? source.clientWidth * scale : w;
    const height = live ? source.clientHeight * scale : h;
    const ratio = Math.min(1, (live ? 800 : 1600) / Math.max(width, height));
    const cw = Math.round(width * ratio),
      ch = Math.round(height * ratio);
    if (!cw || !ch) return null;
    if (canvas.width !== cw || canvas.height !== ch) {
      canvas.width = cw;
      canvas.height = ch;
    }
    ctx.drawImage(source, (w - width) / 2, (h - height) / 2, width, height, 0, 0, cw, ch);
    if (detector) {
      try {
        const [code] = await detector.detect(canvas);
        if (code?.rawValue) return code.rawValue;
      } catch {
        detector = null;
      }
    }
    const { default: decode } = await import("jsqr");
    return decode(ctx.getImageData(0, 0, cw, ch).data, cw, ch, { inversionAttempts: "dontInvert" })?.data;
  };
}
