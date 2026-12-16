import Head from "next/head";
import { useEffect, useRef, useState } from "react";
import ProfileHomeButton from "../components/ProfileHomeButton";
import ReadNextBackdrop from "../components/ReadNextBackdrop";
import resources from "../data/design-index.json";
import shell from "../stack.module.css";
import styles from "../design-index.module.css";

const index = [...resources].sort((a, b) =>
  a.name.localeCompare(b.name, "en", { sensitivity: "base", numeric: true })
);
function Resource({ item, setHoveredLink, setFocusedLink }) {
  const { origin, hostname } = new URL(item.url);
  const [failed, setFailed] = useState(false);
  const icon = useRef(null);

  useEffect(() => {
    // A cached failure can predate hydration and the React error handler.
    if (icon.current?.complete && !icon.current.naturalWidth) setFailed(true);
  }, []);

  return (
    <li className={styles.item}>
      <a
        className={styles.link}
        href={item.url}
        title={hostname.replace(/^www\./, "")}
        target="_blank"
        rel="noopener noreferrer"
        data-backdrop-row
        onPointerEnter={event => {
          if (event.pointerType !== "touch") setHoveredLink(event.currentTarget);
        }}
        onPointerLeave={() => setHoveredLink(null)}
        onFocus={event => {
          if (event.currentTarget.matches(":focus-visible")) setFocusedLink(event.currentTarget);
        }}
        onBlur={() => setFocusedLink(null)}
      >
        <span className={styles.icon} aria-hidden="true">
          {failed ? item.name[0] : (
            <img
              ref={icon}
              src={item.icon || origin + "/favicon.ico"}
              referrerPolicy="no-referrer"
              alt=""
              width="20"
              height="20"
              onError={() => setFailed(true)}
            />
          )}
        </span>
        <span className={styles.copy}>
          <strong>{item.name}</strong>
          <span>{item.description}</span>
        </span>
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <path d="M4 12 12 4M4 4h8v8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </a>
    </li>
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
  const [hoveredLink, setHoveredLink] = useState(null);
  const [focusedLink, setFocusedLink] = useState(null);

  useEffect(() => {
    document.body.classList.add("loaded", "stack-page");
    return () => document.body.classList.remove("stack-page");
  }, []);

  return (
    <>
      <Head>
        <title>Design Index — Danny Ohana</title>
        <meta name="description" content="A growing collection of design resources, tools and people collected by Danny Ohana." />
      </Head>
      <main className={shell.page + " " + shell.loaded}>
        <header className={shell.pageHeader}>
          <div className={shell.profileHomeButton}><ProfileHomeButton /></div>
          <h1 className={shell.pageTitle}>Design Index</h1>
        </header>
        <div className={shell.tableWrap}>
          <div className={styles.stage}>
            <ReadNextBackdrop contentRef={contentRef} activeLink={hoveredLink || focusedLink} />
            <div ref={contentRef} className={styles.directory}>
              <ul className={styles.list} onKeyDown={moveFocus}>
                {index.map(item => (
                  <Resource
                    key={item.url}
                    item={item}
                    setHoveredLink={setHoveredLink}
                    setFocusedLink={setFocusedLink}
                  />
                ))}
              </ul>
            </div>
          </div>
        </div>
      </main>
    </>
  );
}
