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

// The spacers center the first and last rows, so one row of travel always
// advances one tool. Only update nearby icons, without rendering on scroll.
function useScrollFocus(grid, setSelection) {
  const [mobile, setMobile] = useState(false);
  useEffect(() => {
    const query = window.matchMedia(phoneLayout);
    function changeLayout() {
      setMobile(query.matches);
      if (query.matches) setSelection(null);
    }
    changeLayout();
    query.addEventListener("change", changeLayout);
    return () => query.removeEventListener("change", changeLayout);
  }, [setSelection]);

  useEffect(() => {
    if (!mobile) return;
    const list = grid.current;
    const rows = list.children;
    let frame;
    let step;
    let previous = 0;

    function update() {
      frame = null;
      if (!step) return;
      const position = Math.max(
        0,
        Math.min(rows.length - 1, list.scrollTop / step),
      );
      const current = Math.round(position);
      if (previous !== current) {
        rows[previous].removeAttribute("aria-current");
        rows[previous].style.removeProperty("--proximity");
        previous = current;
      }
      if (!rows[current].hasAttribute("aria-current")) tint(rows[current]);
      rows[current].setAttribute("aria-current", "true");
      rows[current].style.setProperty(
        "--proximity",
        1 - 2 * Math.abs(position - current),
      );
    }

    function scroll() {
      if (!frame) frame = requestAnimationFrame(update);
    }
    function measure() {
      step = rows[0].getBoundingClientRect().height;
      update();
    }
    const observer = new ResizeObserver(measure);
    observer.observe(rows[0]);
    measure();
    list.addEventListener("scroll", scroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      list.removeEventListener("scroll", scroll);
      rows[previous].removeAttribute("aria-current");
      rows[previous].style.removeProperty("--proximity");
    };
  }, [grid, mobile]);

  return mobile;
}

// Send each neighbor past the first edge along its outward path.
function scatter(grid, origin) {
  const { width, height } = grid.getBoundingClientRect();
  const center = origin.getBoundingClientRect();
  // Bias the burst toward the chosen tool while keeping the center clear.
  const burstX = width / 2 + (center.left + center.width / 2 - width / 2) * 0.3;
  const burstY =
    height / 2 + (center.top + center.height / 2 - height / 2) * 0.3;
  const slots = Array.from(grid.children);
  const bounds = slots.map((slot) => slot.getBoundingClientRect());
  slots.forEach((slot, i) => {
    const rect = bounds[i];
    if (slot.contains(origin) || rect.bottom < 0 || rect.top > height) return;
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    const angle = Math.atan2(y - burstY, x - burstX);
    const vx = Math.cos(angle);
    const vy = Math.sin(angle);
    const distance = Math.min(
      ((vx > 0 ? width - x : x) + rect.width) / Math.abs(vx),
      ((vy > 0 ? height - y : y) + rect.height) / Math.abs(vy),
    );
    // Longer paths travel faster. Stretch slightly along the flight direction
    // so the blur follows the motion without widening the icon across it.
    const speed = Math.min(distance / 600, 1);
    const stretch = speed * 0.12;
    const xy = stretch * vx * vy;
    const smear = `matrix(${1 + stretch * vx * vx}, ${xy}, ${xy}, ${1 + stretch * vy * vy}, 0, 0)`;
    slot.style.setProperty("--blur", `${1 + 2 * speed}px`);
    slot.style.setProperty(
      "--flight",
      `translate(${distance * vx}px, ${distance * vy}px) ${smear} rotate(${vx * 14}deg)`,
    );
  });
}

// The button in the dialog is a transparent target. Its grid counterpart
// keeps the original image mounted and moves into this space.
function ToolDetail({ selection, setSelection }) {
  const { item, origin, closing } = selection;
  const dialog = useRef(null);
  const target = useRef(null);

  useLayoutEffect(() => {
    const modal = dialog.current;
    modal.showModal();
    modal.focus({ preventScroll: true });

    function position() {
      const from = origin.parentElement.getBoundingClientRect();
      const to = target.current.getBoundingClientRect();
      // Render at full resolution and scale down into the grid slot.
      // Scaling a grid-sized bitmap up softens the icon in WebKit.
      origin.style.setProperty("--rest-scale", from.width / to.width);
      origin.style.setProperty(
        "--zoom",
        `translate(${to.left - from.left}px, ${to.top - from.top}px)`,
      );
    }
    position();
    // Establish the starting scale before enabling the transition.
    origin.getBoundingClientRect();
    origin.dataset.zoomReady = "true";
    modal.dataset.ready = "true";
    const observer = new ResizeObserver(position);
    observer.observe(modal);
    observer.observe(target.current);
    observer.observe(origin.parentElement);
    modal.addEventListener("scroll", position);
    return () => {
      observer.disconnect();
      modal.removeEventListener("scroll", position);
      delete origin.dataset.zoomReady;
      origin.style.removeProperty("--rest-scale");
      origin.style.removeProperty("--zoom");
      modal.close();
    };
  }, [origin]);

  useLayoutEffect(() => {
    if (!closing) return;
    // CSS reverses in place. A subsequent click invalidates this particular
    // return, even if its transition has already queued a completion callback.
    const grid = origin.closest("ul");
    const flights = grid.getAnimations({ subtree: true });
    Promise.allSettled(flights.map((animation) => animation.finished)).then(
      () => {
        setSelection((current) => (current === selection ? null : current));
      },
    );
  }, [closing, origin, selection, setSelection]);

  function toggle() {
    setSelection({ ...selection, closing: !closing });
  }

  return (
    <dialog
      className={styles.detail}
      ref={dialog}
      aria-labelledby="tool-name"
      aria-describedby="tool-description"
      data-closing={closing}
      onCancel={(event) => {
        event.preventDefault();
        if (!closing) toggle();
      }}
      onClick={(event) => {
        // WebKit restores :focus-visible even after a mouse dismissal.
        if (event.detail && !closing) origin.dataset.pointerReturn = "true";
        else delete origin.dataset.pointerReturn;
        toggle();
      }}
    >
      <button
        type="button"
        className={styles.hero}
        ref={target}
        aria-label={closing ? `Show ${item.name}` : "Return to all tools"}
      />
      <div className={styles.caption}>
        <h2 id="tool-name">{item.name}</h2>
        <p id="tool-description">{item.description}</p>
      </div>
      <button
        className={styles.close}
        type="button"
        aria-label={closing ? "Reopen" : "Close"}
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
    </dialog>
  );
}

export default function StackPage() {
  const grid = useRef(null);
  const [selection, setSelection] = useState(null);
  const mobile = useScrollFocus(grid, setSelection);

  useEffect(() => {
    document.body.classList.add("loaded", "stack-page");
    return () => document.body.classList.remove("stack-page");
  }, []);

  function select(item, origin) {
    if (mobile) {
      origin.parentElement.scrollIntoView({
        block: "center",
        behavior: reducedMotion() ? "instant" : "smooth",
      });
      return;
    }
    tint(origin.parentElement);
    origin.focus({ preventScroll: true });
    if (!reducedMotion()) scatter(grid.current, origin);
    setSelection({ item, origin, closing: false });
  }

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
        data-focused={!!selection}
      >
        <div
          aria-hidden="true"
          className={styles.ambient}
          data-visible={mobile || (!!selection && !selection.closing)}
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
            const row = event.target.closest('li[aria-current], li[data-selected="true"]');
            if (row) tint(row);
          }}
          data-scattered={!!selection && !selection.closing}
          aria-label="Tools"
        >
          {tools.map((item, index) => (
            <li
              className={styles.slot}
              key={item.name}
              data-selected={selection?.item === item}
            >
              <button
                className={styles.tool}
                type="button"
                aria-label={item.name}
                aria-haspopup={mobile ? undefined : "dialog"}
                aria-describedby={mobile ? `description-${index}` : undefined}
                onBlur={(event) => delete event.currentTarget.dataset.pointerReturn}
                onKeyDown={(event) => delete event.currentTarget.dataset.pointerReturn}
                onClick={(event) => select(item, event.currentTarget)}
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
        {selection && (
          <ToolDetail selection={selection} setSelection={setSelection} />
        )}
      </main>
    </>
  );
}
