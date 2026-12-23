import { useEffect, useLayoutEffect, useRef, useState } from "react";
import Head from "next/head";
import styles from "../stack.module.css";
import ProfileHomeButton from "../components/ProfileHomeButton";
import { stack } from "../data/stack";

const tools = [...stack].sort((a, b) => a.name.localeCompare(b.name, "en"));
const reducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Measure white coverage separately so even small colored marks retain their hue.
const palettes = new WeakMap();
function palette(image) {
  if (palettes.has(image)) return palettes.get(image);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 40;
  const ctx = canvas.getContext("2d");
  if (!ctx || !image.naturalWidth) return { white: 0 };
  if (getComputedStyle(image.parentElement).backgroundImage !== "none") {
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, 40, 40);
  }
  const transform = getComputedStyle(image).transform;
  const size = transform === "none" ? 40 : 40 * new DOMMatrix(transform).a;
  ctx.drawImage(image, (40 - size) / 2, (40 - size) / 2, size, size);
  const pixels = ctx.getImageData(0, 0, 40, 40).data;
  let white = 0;
  let visible = 0;
  const bins = Array(24).fill(0);
  for (let i = 0; i < pixels.length; i += 4) {
    const r = pixels[i], g = pixels[i + 1], b = pixels[i + 2];
    const max = Math.max(r, g, b);
    const range = max - Math.min(r, g, b);
    const alpha = pixels[i + 3] / 255;
    visible += alpha;
    if (range < 28) {
      white += alpha * Math.max(0, Math.min(1, (max - range - 205) / 40));
      continue;
    }
    if (alpha < 0.5) continue;
    const hue = max === r ? (g - b) / range
      : max === g ? 2 + (b - r) / range : 4 + (r - g) / range;
    bins[Math.round((hue + 6) * 4) % 24] += range;
  }
  const peak = Math.max(...bins);
  const sample = {
    hue: peak < 900 ? undefined : bins.indexOf(peak) * 15,
    white: white / (visible || 1),
  };
  palettes.set(image, sample);
  return sample;
}

// Deep shade, sampled-color tint, accent, edge and light placement.
// Keep the neutral tones and secondary colors that hue grouping loses.
const washes = {
  anker: "032d46 00b8ec 4ae9de 006ec4 12 24",
  bmw: "111926 267cd5 aebdce 183775 80 4",
  applecalendar: "51242d ff5547 ffc0a5 b32145 24 86",
  cashapp: "003b23 00d64c 79f791 009861 62 75",
  chatgpt: "242a2b a4b7b0 e1e2dc 586967 18 53",
  claude: "522921 df7956 f7ab79 ac493a 86 27",
  "cleanshot-x": "23204a 4287fc ff995b 6851ce 42 82",
  "copilot-money": "132652 217bff a9d6ff 4249d1 8 5",
  figma: "271739 ff6350 29bfff 10c590 15 38",
  gifski: "35103e e32fb5 ff533a e8a12c 92 69",
  github: "10131c 414554 9894bd 303749 37 16",
  goodreads: "38241e 76503a dec79b 94704d 0 92",
  "google-calendar": "132c55 3983fc f9bb25 12ac69 70 56",
  duo: "232224 84838b d9c9bb 504e5a 96 8",
  itsycal: "253455 91aeff f4e6cb 4d6389 38 7",
  letterboxd: "102633 ff8400 35bdfa 00bc65 95 96",
  loom: "181345 6058ff a353ff 2848cf 16 20",
  midjourney: "14202c 708398 c1d2dc 355575 56 100",
  mobbin: "090909 343434 979797 222222 100 42",
  "muse-from-meta": "192344 347bff ce69f8 19bfd7 35 44",
  mymind: "532032 eb5725 f09c47 c44467 55 98",
  notes: "493118 ffca33 ffe692 d68520 37 0",
  passwords: "152b42 429fdc 40c990 e7a32c 94 19",
  raycast: "25151f ff4052 7a2636 bc2146 76 10",
  reminders: "42243b f54b42 419ffa ffad26 5 71",
  robinhood: "263405 c9fe00 7ac325 a2a902 22 6",
  safari: "062658 0084ff 40e2ff ec4144 88 81",
  spotify: "061e17 1ed760 087960 0e5830 5 24",
  strava: "561900 fc4c02 ff8024 d42b05 88 16",
  substack: "512a16 ff6719 ffc166 c66118 12 80",
  trek: "390817 d20d2a ff5555 8c0014 42 65",
  xcode: "0c2753 278bd8 99ecff 1254b5 61 15",
  youtube: "45051e ff0033 ff6569 cf0044 6 46",
};

function tint(row) {
  const page = row.closest("main");
  const image = row.querySelector("img");
  const key = image ? image.src.split("/").pop().split(".")[0] : "duo";
  const [deep, bloom, accent, edge, x, y] = (washes[key] || washes.duo).split(" ");
  // The inline Duo glyph covers 26 × 22 of its 28 × 28 viewBox at 74% scale.
  const { hue, white } = image ? palette(image) : { white: 1 - 0.74 ** 2 * 26 * 22 / 28 ** 2 };
  page.dataset.light = white >= 0.46;
  page.style.setProperty("--white", Math.sqrt(white).toFixed(3));
  const light = hue === undefined ? `#${bloom}`
    : `color-mix(in srgb, #${bloom} 68%, hsl(${hue} 89% 55%))`;
  page.style.setProperty("--deep", `#${deep}`);
  page.style.setProperty("--bloom", light);
  page.style.setProperty("--accent", `#${accent}`);
  page.style.setProperty("--edge", `#${edge}`);
  page.style.setProperty("--light-x", x + "%");
  page.style.setProperty("--light-y", y + "%");
}

function Icon({ item }) {
  return (
    <span className={styles.icon} aria-hidden="true">
      {item.device === "duo" ? (
        <svg viewBox="0 0 28 28" fill="currentColor">
          <rect x="1" y="3" width="26" height="22" rx="4" />
          <path
            d="M13.5 3h1v22h-1z"
            fill="var(--background-color)"
            opacity=".55"
          />
          <circle cx="23.5" cy="6.5" r="1" fill="var(--background-color)" />
          <rect
            x="10"
            y="22"
            width="8"
            height="1"
            rx=".5"
            fill="var(--background-color)"
          />
        </svg>
      ) : (
        <img src={item.appIcon} alt="" draggable="false" />
      )}
    </span>
  );
}

const phoneLayout =
  "(max-width: 700px), (pointer: coarse) and (max-height: 500px)";

const useBeforePaint = typeof window === "undefined" ? useEffect : useLayoutEffect;

// Keep the same buttons mounted in both layouts. The grid scroll offset and
// the centered list item are independent, even when the viewport changes.
function useBrowser(grid) {
  const [mobile, setMobile] = useState(false);
  const [open, setOpen] = useState(false);
  const browsing = mobile || open;
  const current = useRef(0);
  const offset = useRef(0);
  const motion = useRef(null);
  const pending = useRef(null);

  useEffect(() => {
    const query = window.matchMedia(phoneLayout);
    function resize() {
      setMobile(query.matches);
      if (query.matches) setOpen(false);
    }
    resize();
    query.addEventListener("change", resize);
    return () => query.removeEventListener("change", resize);
  }, []);

  function toggle(index, pointer) {
    const list = grid.current;
    const button = list.children[index].firstElementChild;
    const from = button.getBoundingClientRect();
    motion.current?.cancel();
    if (!browsing) offset.current = list.scrollTop;
    current.current = index;
    pending.current = { button, from, pointer };
    setOpen(!browsing);
  }

  function select(index, pointer) {
    if (!browsing || (!mobile && index === current.current)) {
      toggle(index, pointer);
    } else {
      grid.current.children[index].scrollIntoView({
        block: "center",
        behavior: reducedMotion() ? "instant" : "smooth",
      });
    }
  }

  useBeforePaint(() => {
    const list = grid.current;
    const rows = list.children;
    let frame;
    let step;
    // Include the caption gap and wrapped lines in the centered group.
    function centerCaption() {
      const row = rows[current.current];
      row.style.setProperty("--lift", row.lastElementChild.offsetHeight / 2 + "px");
    }
    const captionObserver = browsing ? new ResizeObserver(centerCaption) : null;
    function update() {
      frame = null;
      if (!step) return;
      const position = Math.max(0, Math.min(rows.length - 1, list.scrollTop / step));
      const index = Math.round(position);
      const row = rows[index];
      if (index !== current.current) {
        const last = rows[current.current];
        last.removeAttribute("aria-current");
        last.style.removeProperty("--proximity");
        current.current = index;
      }
      if (!row.hasAttribute("aria-current")) {
        captionObserver.disconnect();
        captionObserver.observe(row.lastElementChild);
        centerCaption();
        tint(row);
        row.setAttribute("aria-current", "true");
      }
      row.style.setProperty("--proximity", 1 - 2 * Math.abs(position - index));
    }
    function scroll() {
      if (!frame) frame = requestAnimationFrame(update);
    }
    function measure() {
      const height = rows[0].getBoundingClientRect().height;
      if (height === step) return;
      step = height;
      list.scrollTop = current.current * step;
      update();
    }

    if (browsing) measure();
    else list.scrollTop = offset.current;

    const change = pending.current;
    pending.current = null;
    if (change) {
      const { button, from, pointer } = change;
      if (!browsing) {
        const rect = button.getBoundingClientRect();
        if (rect.top < 0 || rect.bottom > list.clientHeight) {
          button.scrollIntoView({ block: "nearest", behavior: "instant" });
        }
      }
      if (pointer) button.dataset.pointerReturn = "true";
      else delete button.dataset.pointerReturn;
      button.focus({ preventScroll: true });
      if (!reducedMotion()) {
        const to = button.getBoundingClientRect();
        const dx = from.left - to.left + (from.width - to.width) / 2;
        const dy = from.top - to.top + (from.height - to.height) / 2;
        motion.current = button.animate([
          { transform: `translate(${dx}px, ${dy}px) scale(${from.width / to.width})`, zIndex: 2 },
          { transform: "none", zIndex: 2 },
        ], { duration: browsing ? 430 : 340, easing: "cubic-bezier(.2,.85,.19,1)" });
      }
    }
    if (!browsing) return;
    // Apply the initial palette before enabling transitions between rows.
    const page = list.closest("main");
    list.getBoundingClientRect();
    page.dataset.blend = "true";
    const observer = new ResizeObserver(measure);
    observer.observe(rows[0]);
    list.addEventListener("scroll", scroll, { passive: true });
    return () => {
      delete page.dataset.blend;
      cancelAnimationFrame(frame);
      observer.disconnect();
      captionObserver.disconnect();
      list.removeEventListener("scroll", scroll);
      rows[current.current].removeAttribute("aria-current");
      rows[current.current].style.removeProperty("--proximity");
    };
  }, [grid, browsing]);

  useEffect(() => {
    if (!open) return;
    function key(event) {
      if (event.altKey || event.metaKey || event.ctrlKey) return;
      if (event.key === "Escape") {
        event.preventDefault();
        toggle(current.current, false);
        return;
      }
      const delta = { ArrowDown: 1, ArrowUp: -1, PageDown: 1, PageUp: -1 }[event.key];
      if (!delta) return;
      event.preventDefault();
      const row = grid.current.children[current.current + delta];
      if (row) {
        row.firstElementChild.focus({ preventScroll: true });
        row.scrollIntoView({ block: "center", behavior: reducedMotion() ? "instant" : "smooth" });
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [open]);

  return { browsing, open, select, close: (pointer) => toggle(current.current, pointer) };
}

export default function StackPage() {
  const grid = useRef(null);
  const { browsing, open, select, close } = useBrowser(grid);

  useEffect(() => {
    document.body.classList.add("loaded", "stack-page");
    return () => document.body.classList.remove("stack-page");
  }, []);

  return (
    <>
      <Head>
        <title>Tools I Use — Danny Ohana</title>
        <meta
          name="description"
          content="The software, hardware, and services Danny Ohana uses."
        />
      </Head>
      <main
        className={styles.page}
        aria-label="Tools I Use"
        data-list={browsing} data-open={open}
      >
        <div
          aria-hidden="true"
          className={styles.ambient}
          data-visible={browsing}
        >
          <div />
          <span />
          <i className={styles.shade} />
        </div>
        <div className={styles.home}>
          <ProfileHomeButton />
        </div>
        <ul
          className={styles.grid}
          ref={grid}
          onLoadCapture={(event) => {
            const row = event.target.closest('li[aria-current]');
            if (row) tint(row);
          }}
          onClick={(event) => {
            if (open && !event.target.closest("button")) close(true);
          }}
          aria-label="Tools"
        >
          {tools.map((item, index) => (
            <li
              className={styles.slot}
              key={item.name}
            >
              <button
                className={styles.tool}
                type="button"
                aria-label={item.name}
                aria-describedby={browsing ? `description-${index}` : undefined}
                onBlur={(event) => delete event.currentTarget.dataset.pointerReturn}
                onKeyDown={(event) => delete event.currentTarget.dataset.pointerReturn}
                onClick={(event) => select(index, event.detail > 0)}
              >
                <span className={styles.surface}>
                  <Icon item={item} />
                </span>
              </button>
              <div className={styles.mobileCaption} aria-hidden="true">
                <h2>{item.name}</h2>
                <p id={`description-${index}`}>{item.description}</p>
              </div>
            </li>
          ))}
        </ul>
        {open && (
          <button
            className={styles.close}
            type="button"
            aria-label="Return to all tools"
            onClick={(event) => close(event.detail > 0)}
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 20 20"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M5 5l10 10M15 5 5 15"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
            </svg>
          </button>
        )}
      </main>
    </>
  );
}
