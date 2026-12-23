import { useEffect, useLayoutEffect, useRef, useState } from "react";
import Head from "next/head";
import styles from "../stack.module.css";
import ProfileHomeButton from "../components/ProfileHomeButton";
import { stack } from "../data/stack";

const tools = [...stack].sort((a, b) => a.name.localeCompare(b.name, "en"));
const reducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function DeviceIcon({ device }) {
  return (
    <svg viewBox="0 0 28 28" width="28" height="28" fill="currentColor">
      {device === "airpods" &&
        [false, true].map((mirror) => (
          <g
            key={String(mirror)}
            transform={mirror ? "translate(28 0) scale(-1 1)" : undefined}
          >
            <path d="M2 8a5 5 0 0 1 5-5q3 0 4 3h1a1 1 0 0 1 1 1v3a1 1 0 0 1-1 1h-2q-1 2-2.8 2L6 23a1.8 1.8 0 0 1-3.6-.5l1.3-10.7A5 5 0 0 1 2 8Z" />
            <rect
              x="4"
              y="6"
              width="2"
              height="4"
              rx="1"
              fill="var(--background-color)"
            />
          </g>
        ))}
      {device === "watch" && (
        <>
          <path d="M9 1h10l1 5H8zm-1 21h12l-1 5H9z" />
          <rect x="5" y="4.5" width="18" height="19" rx="5" />
          <rect x="23" y="9" width="1.6" height="4" rx=".8" />
          <path
            d="M14 8v6l4 2"
            fill="none"
            stroke="var(--background-color)"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </>
      )}
      {device === "phone" && (
        <path
          fillRule="evenodd"
          d="M10 1h8q4 0 4 4v18q0 4-4 4h-8q-4 0-4-4V5q0-4 4-4Zm2 2a1 1 0 0 0 0 2h4a1 1 0 0 0 0-2Zm-1 20a.7.7 0 0 0 0 1.4h6a.7.7 0 0 0 0-1.4Z"
        />
      )}
      {device === "blender" && (
        <path
          fillRule="evenodd"
          d="M7 2q7-2 14 0v2H7zm0 3h14l-2 11H9zm2 12h10l2 7q0 2-2 2H9q-2 0-2-2zm5 3a1.6 1.6 0 1 0 .01 0Z"
        />
      )}
    </svg>
  );
}

function Icon({ item }) {
  return (
    <span className={styles.icon} aria-hidden="true">
      {item.device ? (
        <DeviceIcon device={item.device} />
      ) : (
        <img src={item.appIcon} alt="" draggable="false" />
      )}
    </span>
  );
}

// Measure the stationary slots once. Only the artwork inside each slot moves.
function useMagnet(grid, active) {
  useEffect(() => {
    const area = grid.current;
    const media = window.matchMedia(
      "(any-hover: hover) and (prefers-reduced-motion: no-preference)",
    );
    if (active) return;

    let positions;
    let frame;
    let pointer;
    function draw() {
      frame = null;
      if (!positions) {
        positions = Array.from(area.children, (slot) => {
          return {
            button: slot.firstElementChild,
            x: slot.offsetLeft + slot.offsetWidth / 2,
            y: slot.offsetTop + slot.offsetHeight / 2 - area.scrollTop,
            radius: slot.offsetWidth * 1.75,
          };
        });
      }
      for (const point of positions) {
        const dx = pointer.clientX - point.x;
        const dy = pointer.clientY - point.y;
        const distance = Math.hypot(dx, dy);
        if (distance < point.radius) {
          const pull = 0.36 * (1 - distance / point.radius);
          point.button.style.transform = `translate(${dx * pull}px, ${dy * pull}px)`;
          point.moved = true;
        } else if (point.moved) {
          point.button.style.transform = "";
          point.moved = false;
        }
      }
    }
    function move(event) {
      if (!media.matches || event.pointerType !== "mouse") return;
      pointer = event;
      if (!frame) frame = requestAnimationFrame(draw);
    }
    function reset() {
      cancelAnimationFrame(frame);
      frame = null;
      positions?.forEach(({ button }) => (button.style.transform = ""));
      positions = null;
    }
    area.addEventListener("pointermove", move);
    area.addEventListener("pointerleave", reset);
    area.addEventListener("scroll", reset);
    window.addEventListener("resize", reset);
    window.addEventListener("blur", reset);
    media.addEventListener("change", reset);
    return () => {
      reset();
      area.removeEventListener("pointermove", move);
      area.removeEventListener("pointerleave", reset);
      area.removeEventListener("scroll", reset);
      window.removeEventListener("resize", reset);
      window.removeEventListener("blur", reset);
      media.removeEventListener("change", reset);
    };
  }, [grid, active]);
}

// Send each neighbor past the first edge along its outward path.
function scatter(grid, origin) {
  const { width, height } = grid.getBoundingClientRect();
  const center = origin.getBoundingClientRect();
  const singleColumn = getComputedStyle(grid).flexDirection === "column";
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
    // Fan a single column out sideways so the icons never stack up.
    const tilt = singleColumn ? Math.sin(i * 2.4) * 0.65 : 0;
    const angle = Math.atan2(y - burstY, x - burstX) + tilt;
    const vx = Math.cos(angle);
    const vy = Math.sin(angle);
    const distance = Math.min(
      ((vx > 0 ? width - x : x) + rect.width) / Math.abs(vx),
      ((vy > 0 ? height - y : y) + rect.height) / Math.abs(vy),
    );
    slot.style.setProperty(
      "--flight",
      `translate(${distance * vx}px, ${distance * vy}px) rotate(${vx * 14}deg)`,
    );
  });
}

function zoomFrom(small, large) {
  const x = small.left - large.left + (small.width - large.width) / 2;
  const y = small.top - large.top + (small.height - large.height) / 2;
  return `translate(${x}px, ${y}px) scale(${small.width / large.width})`;
}

function ToolDetail({ selection, onReturn, onClose }) {
  const { item, origin, start, closing } = selection;
  const dialog = useRef(null);
  const hero = useRef(null);

  useLayoutEffect(() => {
    const modal = dialog.current;
    modal.showModal();
    modal.focus({ preventScroll: true });
    const button = hero.current;
    if (!reducedMotion()) {
      button.animate(
        [
          { transform: zoomFrom(start, button.getBoundingClientRect()) },
          { transform: "none" },
        ],
        { duration: 550, easing: "cubic-bezier(.2,.85,.19,1.04)" },
      );
    }
    return () => modal.close();
  }, [start]);

  function close() {
    if (closing) return;
    if (reducedMotion()) return onClose();
    onReturn();
    // Start at the current visual position, even if the opening zoom is unfinished.
    const button = hero.current;
    const current = button.getBoundingClientRect();
    button.getAnimations().forEach((animation) => animation.cancel());
    const end = origin.getBoundingClientRect();
    const full = button.getBoundingClientRect();
    const animation = button.animate(
      [current, end].map((rect) => ({ transform: zoomFrom(rect, full) })),
      {
        duration: 420,
        easing: "cubic-bezier(.22,.74,.22,1)",
        fill: "forwards",
      },
    );
    animation.onfinish = onClose;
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
        close();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      <button
        type="button"
        className={styles.hero}
        ref={hero}
        aria-label="Return to all tools"
        onClick={close}
      >
        <Icon item={item} />
      </button>
      <div className={styles.caption}>
        <h2 id="tool-name">{item.name}</h2>
        <p id="tool-description">{item.description}</p>
      </div>
      <button
        className={styles.close}
        type="button"
        aria-label="Close"
        onClick={close}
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
  useMagnet(grid, !!selection);

  useEffect(() => {
    document.body.classList.add("loaded", "stack-page");
    return () => document.body.classList.remove("stack-page");
  }, []);

  function select(item, origin) {
    origin.focus({ preventScroll: true });
    if (!reducedMotion()) scatter(grid.current, origin);
    setSelection({ item, origin, start: origin.getBoundingClientRect() });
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
        <div className={styles.home}>
          <ProfileHomeButton />
        </div>
        <ul
          className={styles.grid}
          ref={grid}
          data-scattered={!!selection && !selection.closing}
          aria-label="Tools"
        >
          {tools.map((item) => (
            <li
              className={styles.slot}
              key={item.name}
              data-selected={selection?.item === item}
            >
              <button
                className={styles.tool}
                type="button"
                aria-label={item.name}
                aria-haspopup="dialog"
                onClick={(event) => select(item, event.currentTarget)}
              >
                <Icon item={item} />
              </button>
            </li>
          ))}
        </ul>
        {selection && (
          <ToolDetail
            selection={selection}
            onReturn={() => setSelection({ ...selection, closing: true })}
            onClose={() => setSelection(null)}
          />
        )}
      </main>
    </>
  );
}
