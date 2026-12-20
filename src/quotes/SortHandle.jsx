import React, { useRef } from "react";
import { GripVertical } from "lucide-react";
// Pointer capture keeps touch reordering on the handle; elsewhere the list remains scrollable.
export function SortHandle({ index, onMove }) {
  const state = useRef();
  React.useEffect(() => () => stop(true), []);
  function stop(cancel) {
    const drag = state.current;
    if (!drag) return;
    state.current = null;
    cancelAnimationFrame(drag.frame);
    drag.source.style.translate = "";
    drag.source.classList.remove("q-lift");
    drag.target?.classList.remove("q-drop");
    if (!cancel && drag.target && drag.target !== drag.source) onMove(Number(drag.target.dataset.index));
  }
  function start(e) {
    if (!e.isPrimary || e.button !== 0) return;
    const source = e.currentTarget.closest("article");
    const scroll = document.getElementById("main");
    e.currentTarget.setPointerCapture(e.pointerId);
    source.classList.add("q-lift");
    const drag = (state.current = { source, y: e.clientY });
    const top = e.clientY + scroll.scrollTop;
    function draw() {
      const box = scroll.getBoundingClientRect();
      const y = drag.y;
      if (y > box.bottom - 100) scroll.scrollTop += 8;
      else if (y < box.top + 70) scroll.scrollTop -= 8;
      source.style.translate = `0 ${y + scroll.scrollTop - top}px`;
      const target = [...source.parentElement.querySelectorAll("article")].find((row) => {
        if (row === source) return false;
        const r = row.getBoundingClientRect();
        return r.top <= y && r.bottom >= y;
      });
      if (target !== drag.target) {
        drag.target?.classList.remove("q-drop");
        target?.classList.add("q-drop");
        drag.target = target;
      }
      drag.frame = requestAnimationFrame(draw);
    }
    draw();
  }
  return (
    <span
      className="q-grip"
      title="Drag to reorder"
      onPointerDown={start}
      onPointerMove={(e) => {
        if (state.current) state.current.y = e.clientY;
      }}
      onPointerUp={() => stop(false)}
      onLostPointerCapture={() => stop(true)}
    >
      <GripVertical size={20} strokeWidth={1.75} /> {index + 1}
    </span>
  );
}
