import Head from "next/head";
import { useEffect, useRef, useState } from "react";
import ProfileHomeButton from "../components/ProfileHomeButton";
import DesignIndexViewToggle from "../components/DesignIndexViewToggle";
import ReadNextBackdrop from "../components/ReadNextBackdrop";
import resources from "../data/design-index.json";
import shell from "../stack.module.css";
import layout from "../design-index.module.css";
import styles from "../components/ReadNext.module.css";

const index = [...resources].sort((a, b) =>
  a.name.localeCompare(b.name, "en", { sensitivity: "base", numeric: true })
);

const VIEW_KEY = "design-index-view";

// Capture the resource page, not just its domain. Tracking parameters do not
// affect the image and would otherwise create separate screenshot cache keys.
function previewSource(item) {
  if (item.previewImage) return item.previewImage;
  const url = new URL(item.previewUrl || item.url);
  url.searchParams.delete("ref");
  url.hash = "";
  return `https://image.thum.io/get/width/720/crop/750/noanimate/${url.href}`;
}

function GalleryPreview({ item }) {
  const [status, setStatus] = useState("loading");
  const hostname = new URL(item.url).hostname.replace(/^www\./, "");

  return (
    <div className={layout.preview} aria-hidden="true">
      {status === "error" ? (
        <span className={layout.previewFallback}>{hostname}</span>
      ) : (
        <img
          className={status === "loaded" ? layout.previewImage + " " + layout.previewLoaded : layout.previewImage}
          src={previewSource(item)}
          style={item.previewFit === "contain" ? { objectFit: "contain", objectPosition: "center", padding: 10, boxSizing: "border-box" } : undefined}
          alt=""
          width="720"
          height="450"
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onLoad={() => setStatus("loaded")}
          onError={() => setStatus("error")}
        />
      )}
    </div>
  );
}

function Gallery({ items }) {
  return (
    <ul className={layout.gallery} aria-label="Design resources">
      {items.map(item => (
        <li key={item.url} className={layout.galleryItem}>
          <a
            className={layout.galleryLink}
            href={item.url}
            target="_blank"
            rel="noopener noreferrer"
          >
            <GalleryPreview item={item} />
            <span className={layout.galleryTitle}>{item.name}</span>
          </a>
        </li>
      ))}
    </ul>
  );
}

function moveFocus(event) {
  if (event.altKey || event.metaKey || event.ctrlKey || event.shiftKey) return;
  const links = Array.from(event.currentTarget.querySelectorAll("a"));
  const current = links.indexOf(event.target);
  const next = { ArrowDown: current + 1, ArrowUp: current - 1, Home: 0, End: links.length - 1 }[event.key];
  if (links[next]) {
    event.preventDefault();
    links[next].focus();
  }
}

export default function DesignIndex() {
  const contentRef = useRef(null);
  const scrollRef = useRef(null);
  const [view, setView] = useState("gallery");
  const [hoveredLink, setHoveredLink] = useState(null);
  const [focusedLink, setFocusedLink] = useState(null);

  useEffect(() => {
    document.body.classList.add("loaded", "stack-page");
    try {
      if (window.localStorage.getItem(VIEW_KEY) === "list") setView("list");
    } catch {
      // The toggle also works when local storage is unavailable.
    }
    return () => document.body.classList.remove("stack-page");
  }, []);

  function changeView(nextView) {
    if (view === nextView) return;
    setHoveredLink(null);
    setFocusedLink(null);
    setView(nextView);
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
    try {
      window.localStorage.setItem(VIEW_KEY, nextView);
    } catch {
      // The view still changes for this visit.
    }
  }

  return (
    <>
      <Head>
        <title>Design Index — Danny Ohana</title>
        <meta name="description" content="A growing collection of design resources, tools and people collected by Danny Ohana." />
      </Head>
      <main className={shell.page + " " + shell.loaded + " " + layout.page}>
        <header className={shell.pageHeader + " " + layout.header}>
          <div className={shell.profileHomeButton}><ProfileHomeButton /></div>
          <div className={layout.headerText}>
            <h1 className={shell.pageTitle}>Design Index</h1>
            <p className={layout.subtitle}>
              Articles and resources I&apos;d recommend to others.
            </p>
          </div>
          <DesignIndexViewToggle view={view} onChange={changeView} />
        </header>
        <div ref={scrollRef} className={shell.tableWrap}>
          {view === "gallery" ? (
            <Gallery items={index} />
          ) : (
            <div className={layout.stage}>
              <ReadNextBackdrop contentRef={contentRef} activeLink={hoveredLink || focusedLink} />
              <div ref={contentRef} className={styles.inner}>
                <ul className={styles.list} onKeyDown={moveFocus}>
                  {index.map(item => (
                    <li key={item.url} className={styles.item}>
                      <a
                        className={styles.link}
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        onPointerEnter={event => {
                          if (event.pointerType !== "touch") setHoveredLink(event.currentTarget);
                        }}
                        onPointerLeave={() => setHoveredLink(null)}
                        onFocus={event => {
                          if (event.currentTarget.matches(":focus-visible")) setFocusedLink(event.currentTarget);
                        }}
                        onBlur={() => setFocusedLink(null)}
                      >
                        <span className={styles.title}>{item.name}</span>
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </div>
      </main>
    </>
  );
}
