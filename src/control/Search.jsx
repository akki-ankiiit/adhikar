import React, { useEffect, useRef, useState } from "react";
import { Search as SearchIcon, X } from "lucide-react";
import { IconButton } from "../components/ui.jsx";

export default function Search({ pages, go, close }) {
  const [q, set] = useState(""),
    [active, move] = useState(0),
    dialog = useRef(),
    input = useRef();
  const term = q.trim();
  const groups = [
    term && [
      "Search records",
      ["scans", "users", "transactions", "schemes", "banners"].map((key) => {
        const [name, Icon] = pages[key];
        return { id: "find-" + key, Icon, label: name, hint: `“${term}”`, run: () => go(key, { q: term }) };
      }),
    ],
    [
      "Go to page",
      Object.entries(pages)
        .filter(([, [name]]) => name.toLowerCase().includes(term.toLowerCase()))
        .map(([key, [name, Icon]]) => ({ id: "page-" + key, Icon, label: name, run: () => go(key) })),
    ],
  ].filter((group) => group && group[1].length);
  const items = groups.flatMap(([, list]) => list);
  const current = items[active];

  useEffect(() => {
    const d = dialog.current;
    d.showModal();
    input.current.focus();
    return () => d.close();
  }, []);
  useEffect(() => {
    if (current) document.getElementById(current.id)?.scrollIntoView({ block: "nearest" });
  }, [current?.id]);

  function key(e) {
    if (e.nativeEvent.isComposing) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      move((active + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      current?.run();
    }
  }

  return (
    <dialog
      className="cc-palette"
      aria-label="Search Control Center"
      ref={dialog}
      onCancel={close}
      onClick={(e) => e.target === dialog.current && close()}
    >
      <div className="cc-palette-head">
        <SearchIcon size={20} aria-hidden />
        <input
          ref={input}
          role="combobox"
          aria-expanded="true"
          aria-controls="cc-palette-list"
          aria-activedescendant={current?.id}
          aria-label="Search coupons, people or pages"
          placeholder="Search coupons, people or pages…"
          autoComplete="off"
          spellCheck="false"
          enterKeyHint="search"
          value={q}
          onChange={(e) => {
            set(e.target.value);
            move(0);
          }}
          onKeyDown={key}
        />
        <IconButton icon={X} label="Close" onClick={close} />
      </div>
      <div className="cc-palette-list" id="cc-palette-list" role="listbox" aria-label="Results">
        {groups.map(([title, list]) => (
          <div role="group" aria-label={title} key={title}>
            <small aria-hidden>{title}</small>
            {list.map((item) => (
              <button
                type="button"
                role="option"
                tabIndex={-1}
                id={item.id}
                key={item.id}
                aria-selected={item === current}
                onMouseMove={() => move(items.indexOf(item))}
                onClick={item.run}
              >
                <item.Icon size={20} aria-hidden />
                <span>{item.label}</span>
                {item.hint && <em>{item.hint}</em>}
              </button>
            ))}
          </div>
        ))}
      </div>
      <div className="cc-palette-foot" aria-hidden>
        <span>
          <kbd>↑</kbd>
          <kbd>↓</kbd> Move
        </span>
        <span>
          <kbd>↵</kbd> Open
        </span>
        <span>
          <kbd>esc</kbd> Close
        </span>
      </div>
    </dialog>
  );
}
