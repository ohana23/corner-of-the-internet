import { useEffect, useRef, useState } from "react";
import Head from "next/head";
import styles from "../stack.module.css";
import ProfileHomeButton from "../components/ProfileHomeButton";
import { stack } from "../data/stack";
import { AirPods, Watch, Blender, Car } from "../components/tools/Hardware";
import {
  Calendar,
  Assistant,
  CleanShot,
  Figma,
  Raycast,
  MyMind,
} from "../components/tools/Software";

const previews = {
  airpods: AirPods,
  watch: Watch,
  bmw: Car,
  beast: Blender,
  calendar: Calendar,
  assistant: Assistant,
  cleanshot: CleanShot,
  figma: Figma,
  raycast: Raycast,
  mymind: MyMind,
};

// Keep the illustration in the space between the labels even near a scroll edge.
function trackPreview(button, scroller) {
  const position = () => {
    const bounds = button.getBoundingClientRect();
    const top = scroller.firstElementChild.getBoundingClientRect().bottom;
    const bottom = scroller.getBoundingClientRect().bottom;
    const center = (bounds.top + bounds.bottom) / 2;
    const margin = Math.min(128, (bottom - top) / 2);
    const y = Math.max(top + margin, Math.min(center, bottom - margin));
    button.style.setProperty("--edge", y - center + "px");
    button.style.setProperty(
      "--visible",
      bounds.bottom > top && bounds.top < bottom ? 1 : 0,
    );
  };
  position();
  scroller.addEventListener("scroll", position, { passive: true });
  window.addEventListener("resize", position);
  return () => {
    scroller.removeEventListener("scroll", position);
    window.removeEventListener("resize", position);
  };
}

function Tool({ item, active, activate, scroller }) {
  const Preview = previews[item.id];
  const row = useRef(null);
  const hoverTimer = useRef(null);
  const [mounted, setMounted] = useState(false);
  const cancelHover = () => clearTimeout(hoverTimer.current);
  useEffect(() => cancelHover, []);

  // Keep the previous piece mounted only during its short exit.
  useEffect(() => {
    if (active) {
      setMounted(true);
      return;
    }
    if (!mounted) return;
    const timer = setTimeout(() => setMounted(false), 155);
    return () => clearTimeout(timer);
  }, [active, mounted]);

  useEffect(() => {
    if (!active) return;
    if (window.matchMedia("(min-width: 760px)").matches) {
      return trackPreview(row.current, scroller.current);
    }
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const timer = setTimeout(
      () => {
        row.current.scrollIntoView({
          block: "nearest",
          behavior: reduced ? "instant" : "smooth",
        });
      },
      reduced ? 0 : 320,
    );
    return () => clearTimeout(timer);
  }, [active, scroller]);

  const close = () => {
    cancelHover();
    activate((current) => (current === item.id ? null : current));
  };
  const hover = (e) => {
    if (
      e.pointerType !== "mouse" ||
      !window.matchMedia("(min-width: 760px)").matches
    )
      return;
    cancelHover();
    hoverTimer.current = setTimeout(() => activate(item.id), 65);
  };
  const follow = (e) => {
    if (e.pointerType !== "mouse" || !active) return;
    const bounds = row.current.getBoundingClientRect();
    const x = (e.clientX - bounds.left) / bounds.width;
    const y = (e.clientY - bounds.top) / bounds.height;
    row.current.style.setProperty("--offset-x", (x - 0.5) * 26 + "px");
    row.current.style.setProperty("--offset-y", (y - 0.5) * 32 + "px");
  };
  return (
    <li>
      <button
        type="button"
        className={styles.row}
        aria-expanded={active}
        aria-describedby={active ? item.id + "-preview" : undefined}
        ref={row}
        onPointerEnter={hover}
        onPointerMove={follow}
        onPointerLeave={(e) => {
          if (e.pointerType === "mouse" && window.innerWidth >= 760) close();
        }}
        onFocus={(e) => {
          if (e.currentTarget.matches(":focus-visible")) activate(item.id);
        }}
        onClick={() => {
          cancelHover();
          activate(active ? null : item.id);
        }}
      >
        <span className={styles.name}>{item.name}</span>
        <span className={styles.description}>{item.description}</span>
        <span className={styles.slot} aria-hidden="true">
          <span className={styles.clip}>
            {(active || mounted) && (
              <span className={styles.float}>
                <span className={styles.piece}>
                  <Preview />
                </span>
              </span>
            )}
          </span>
        </span>
      </button>
      <span hidden id={item.id + "-preview"}>
        {item.preview}
      </span>
    </li>
  );
}

export default function StackPage() {
  const [isLoaded, setIsLoaded] = useState(false);
  const scroller = useRef(null);
  const [current, setCurrent] = useState(null);
  useEffect(() => {
    window.scrollTo(0, 0);
    document.body.classList.add("loaded", "stack-page");
    setIsLoaded(true);
    return () => document.body.classList.remove("stack-page");
  }, []);
  useEffect(() => {
    const dismiss = (e) => {
      if (e.key === "Escape") setCurrent(null);
    };
    window.addEventListener("keydown", dismiss);
    return () => window.removeEventListener("keydown", dismiss);
  }, []);
  return (
    <>
      <Head>
        <title>Tools I Use — Danny Ohana</title>
        <meta
          name="description"
          content="The software and hardware Danny Ohana uses."
        />
        <link rel="preload" as="image" href="/tools/airpods.webp" />
      </Head>
      <main
        className={styles.page + " " + (isLoaded ? styles.loaded : "")}
        onPointerDown={(e) => {
          if (!e.target.closest("button")) setCurrent(null);
        }}
      >
        <header className={styles.pageHeader}>
          <div className={styles.profileHomeButton}>
            <ProfileHomeButton />
          </div>
          <h1 className={styles.pageTitle}>Tools I Use</h1>
          <span className={styles.hint}>Tap to preview</span>
        </header>
        <div className={styles.tableWrap} ref={scroller}>
          <div aria-hidden="true" className={styles.labels}>
            <span>Name</span>
            <span>Description</span>
          </div>
          {/* Keep the old row open through pointer down. Collapsing on blur can move the next tap target before its click. */}
          <ul
            className={styles.list}
            onBlur={(e) => {
              if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget))
                setCurrent(null);
            }}
          >
            {stack.map((item) => (
              <Tool
                key={item.id}
                item={item}
                active={current === item.id}
                activate={setCurrent}
                scroller={scroller}
              />
            ))}
          </ul>
        </div>
      </main>
    </>
  );
}
