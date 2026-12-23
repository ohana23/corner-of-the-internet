import { useEffect, useLayoutEffect, useRef, useState } from "react";
import Head from "next/head";
import styles from "../stack.module.css";
import ProfileHomeButton from "../components/ProfileHomeButton";
import { stack } from "../data/stack";

const tools = [...stack].sort((a, b) => a.name.localeCompare(b.name, "en"));
const reducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Sample once per image. Group by hue so white margins and lettering
// don't overwhelm smaller, colorful parts of the artwork.
const palettes = new WeakMap();
function palette(image) {
  if (palettes.has(image)) return palettes.get(image);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 40;
  const ctx = canvas.getContext("2d");
  if (!ctx || !image.naturalWidth) return [];
  ctx.drawImage(image, 0, 0, 40, 40);
  const pixels = ctx.getImageData(0, 0, 40, 40).data;
  const bins = Array(24).fill(0);
  for (let i = 0; i < pixels.length; i += 4) {
    const r = pixels[i], g = pixels[i + 1], b = pixels[i + 2];
    const max = Math.max(r, g, b);
    const range = max - Math.min(r, g, b);
    if (range < 28 || pixels[i + 3] < 128) continue;
    const hue = max === r ? (g - b) / range
      : max === g ? 2 + (b - r) / range : 4 + (r - g) / range;
    bins[Math.round((hue + 6) * 4) % 24] += range;
  }
  const hues = [];
  const peak = Math.max(...bins);
  while (hues.length < 3) {
    const weight = Math.max(...bins);
    if (weight < Math.max(900, peak * 0.075)) break;
    const index = bins.indexOf(weight);
    hues.push(index * 15);
    for (let j = -2; j <= 2; j++) bins[(index + j + 24) % 24] = 0;
  }
  palettes.set(image, hues);
  return hues;
}

function tint(row) {
  const page = row.closest("main");
  const image = row.querySelector("img");
  const hues = image ? palette(image) : [];
  // Monochrome artwork gets a graphite and silver wash.
  const [base = 218, accent = base + 23, edge = base - 19] = hues;
  const color = (h, s, l) => `hsl(${h} ${hues.length ? s : 9}% ${l}%)`;
  page.style.setProperty("--deep", color(base, 62, 15));
  page.style.setProperty("--bloom", color(base, 86, 56));
  page.style.setProperty("--accent", color(accent, 82, 62));
  page.style.setProperty("--edge", color(edge, 78, 44));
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
