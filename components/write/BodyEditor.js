import { useEffect, useRef, useState } from "react";
import { paragraphs } from "../../lib/write/text";
import { safeUrl, serialize } from "../../lib/write/inline";
import Inline from "./Inline";
import article from "../../writing-article.module.css";
import s from "../../write.module.css";

function position(bar, range) {
  const rects = Array.from(range.getClientRects()).filter((r) => r.width);
  const viewport = window.visualViewport;
  const left = viewport?.offsetLeft || 0;
  const top = viewport?.offsetTop || 0;
  const right = left + (viewport?.width || window.innerWidth);
  const bottom = top + (viewport?.height || window.innerHeight);
  const nav = document.querySelector('nav[aria-label="Writing"]');
  const ceiling = Math.max(top, nav?.getBoundingClientRect().bottom || 0) + 6;
  const visible = rects.filter((r) => r.bottom > ceiling && r.top < bottom);
  if (!visible.length && !bar.contains(document.activeElement)) {
    bar.style.visibility = "hidden";
    return;
  }
  const first = visible[0] || rects[0];
  if (!first) return;
  const last = visible[visible.length - 1] || first;
  bar.style.maxWidth = right - left - 16 + "px";
  const { width, height } = bar.getBoundingClientRect();
  const above = first.top - height - 10;
  const below = last.bottom + 10;
  const flip = above < ceiling && below + height < bottom - 6;
  const anchor = flip ? last : first;
  const center = anchor.left + anchor.width / 2;
  bar.style.left = Math.max(left + 8, Math.min(center - width / 2, right - width - 8)) + "px";
  bar.style.top = Math.max(ceiling, Math.min(flip ? below : above, bottom - height - 6)) + "px";
  bar.style.visibility = "visible";
}

export default function BodyEditor({ value, onChange, index, last, remember }) {
  const root = useRef(null);
  const bar = useRef(null);
  const saved = useRef(null);
  const editing = useRef(false);
  const [active, setActive] = useState(null);
  const [url, setUrl] = useState(null);
  const [invalid, setInvalid] = useState(false);
  // The browser owns the live DOM and undo history until this draft unmounts.
  const [initial] = useState(() => paragraphs(value).map((block, i) =>
    block.startsWith("## ") ? (
      <h2 key={i}><Inline text={block.slice(3)} /></h2>
    ) : (
      <p key={i}><Inline text={block} /></p>
    )
  ));

  function close() {
    saved.current = null;
    editing.current = false;
    setActive(null);
    setUrl(null);
    setInvalid(false);
  }

  function capture() {
    if (editing.current || bar.current?.contains(document.activeElement)) return;
    const selection = window.getSelection();
    if (selection?.rangeCount && root.current.contains(selection.getRangeAt(0).startContainer))
      remember(root.current, selection.getRangeAt(0).cloneRange());
    if (!selection?.rangeCount || selection.isCollapsed ||
        !root.current.contains(selection.anchorNode) ||
        !root.current.contains(selection.focusNode) || !selection.toString().trim()) {
      if (saved.current) close();
      return;
    }
    const range = selection.getRangeAt(0).cloneRange();
    saved.current = range;
    const start = range.startContainer;
    const link = (start.nodeType === 1 ? start : start.parentElement)?.closest("a");
    setActive({
      link: link && link.contains(range.endContainer) ? link : null,
      bold: document.queryCommandState("bold"),
      italic: document.queryCommandState("italic"),
    });
  }

  useEffect(() => {
    let frame;
    function move() {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        if (bar.current && saved.current) position(bar.current, saved.current);
      });
    }
    function outside(e) {
      if (!bar.current?.contains(e.target)) close();
    }
    document.addEventListener("selectionchange", capture);
    document.addEventListener("pointerdown", outside);
    window.addEventListener("scroll", move, true);
    window.addEventListener("resize", move);
    window.visualViewport?.addEventListener("resize", move);
    window.visualViewport?.addEventListener("scroll", move);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("selectionchange", capture);
      document.removeEventListener("pointerdown", outside);
      window.removeEventListener("scroll", move, true);
      window.removeEventListener("resize", move);
      window.visualViewport?.removeEventListener("resize", move);
      window.visualViewport?.removeEventListener("scroll", move);
    };
  }, []);

  useEffect(() => {
    if (bar.current && saved.current) position(bar.current, saved.current);
  }, [active, url, invalid]);

  const linking = url !== null;
  useEffect(() => {
    if (linking) bar.current?.querySelector("input")?.focus({ preventScroll: true });
  }, [linking]);

  function startLink() {
    if (editing.current || !saved.current) return;
    editing.current = true;
    setUrl(active?.link?.getAttribute("href") || "");
  }

  function sync() {
    const body = serialize(root.current);
    if (body !== value) onChange(body);
  }

  function apply(command, target) {
    const range = saved.current;
    if (!range || !root.current.contains(range.commonAncestorContainer)) return close();
    if (active?.link && (command === "createLink" || command === "unlink"))
      range.selectNodeContents(active.link);
    root.current.focus({ preventScroll: true });
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    if (command) {
      // Native commands keep keyboard undo and mixed inline styles intact.
      document.execCommand(command, false, target);
      sync();
    }
    if (selection.rangeCount) selection.collapseToEnd();
    close();
  }

  function key(e) {
    if (e.key === "Escape" && saved.current) {
      e.preventDefault();
      apply();
    } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      startLink();
    }
  }

  return (
    <>
      <div
        ref={root}
        data-part={index}
        data-last={last}
        className={article.body + " " + s.editor}
        role="textbox"
        aria-label="Body"
        aria-multiline="true"
        data-empty={!value.trim()}
        contentEditable
        suppressContentEditableWarning
        onInput={sync}
        onClick={(e) => {
          if (e.target.closest("a")) e.preventDefault();
        }}
        onKeyDown={key}
        onPaste={(e) => {
          if (e.clipboardData.files.length) return;
          e.preventDefault();
          document.execCommand("insertText", false, e.clipboardData.getData("text/plain"));
        }}
        onDrop={(e) => {
          if (!e.dataTransfer.files.length) e.preventDefault();
        }}
      >{initial}</div>
      {active && (
        <div
          ref={bar}
          className={s.bubble}
          role="group"
          aria-label="Format selection"
          onKeyDown={key}
          onMouseDown={(e) => {
            if (e.target.tagName !== "INPUT") e.preventDefault();
          }}
        >
          {url === null ? (
            <>
              <button aria-pressed={active.bold} onClick={() => apply("bold")}><b>Bold</b></button>
              <button aria-pressed={active.italic} onClick={() => apply("italic")}><i>Italic</i></button>
              <button onClick={startLink}>{active.link ? "Edit link" : "Link"}</button>
            </>
          ) : (
            <form onSubmit={(e) => {
              e.preventDefault();
              const raw = url.trim();
              const href = safeUrl(/^[a-z][a-z\d+.-]*:/i.test(raw) ? raw : "https://" + raw);
              if (!href) return setInvalid(true);
              apply("createLink", href);
            }}>
              <input aria-label="Link URL" placeholder="https://…" inputMode="url"
                autoCapitalize="none" autoComplete="off" spellCheck={false}
                value={url} aria-invalid={invalid}
                onChange={(e) => { setUrl(e.target.value); setInvalid(false); }} />
              <button type="submit">{active.link ? "Save" : "Add"}</button>
              {active.link && <button type="button" onClick={() => apply("unlink")}>Remove</button>}
              <button type="button" aria-label="Cancel link" onClick={() => apply()}>×</button>
              {invalid && <span role="alert">Enter a valid http or https address.</span>}
            </form>
          )}
        </div>
      )}
    </>
  );
}
