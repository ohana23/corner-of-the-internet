import Head from "next/head";
import { useEffect, useRef, useState } from "react";
import ProfileHomeButton from "../components/ProfileHomeButton";
import ReadNextBackdrop from "../components/ReadNextBackdrop";
import resources from "../data/design-index.json";
import shell from "../stack.module.css";
import layout from "../design-index.module.css";
import styles from "../components/ReadNext.module.css";

const index = [...resources].sort((a, b) =>
  a.name.localeCompare(b.name, "en", { sensitivity: "base", numeric: true })
);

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
      <main className={shell.page + " " + shell.loaded + " " + layout.page}>
        <header className={shell.pageHeader + " " + layout.header}>
          <div className={shell.profileHomeButton}><ProfileHomeButton /></div>
          <div>
            <h1 className={shell.pageTitle}>Design Index</h1>
            <p className={layout.subtitle}>
              Articles and resources I&apos;d recommend to others because I haven&apos;t been able to forget about them.
            </p>
          </div>
        </header>
        <div className={shell.tableWrap}>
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
        </div>
      </main>
    </>
  );
}
