import Head from "next/head";
import { useEffect, useRef, useState } from "react";
import ProfileHomeButton from "../components/ProfileHomeButton";
import resources from "../data/design-index.json";
import shell from "../stack.module.css";
import styles from "../design-index.module.css";

const index = [...resources].sort((a, b) =>
  a.name.localeCompare(b.name, "en", { sensitivity: "base", numeric: true })
);
const categories = [...new Set(index.map(item => item.category))].sort();
const favorites = "Danny’s favorites";
if (index.some(item => item.favorite)) categories.unshift(favorites);

function Resource({ item }) {
  const { origin, hostname } = new URL(item.url);
  const [failed, setFailed] = useState(false);
  const icon = useRef(null);

  useEffect(() => {
    // A cached failure can predate hydration and the React error handler.
    if (icon.current?.complete && !icon.current.naturalWidth) setFailed(true);
  }, []);

  return (
    <li className={styles.item}>
      <a className={styles.link} href={item.url} target="_blank" rel="noopener noreferrer">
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
        <span className={styles.meta}>
          <span>{item.category}</span>
          <span className={styles.domain}>{hostname.replace(/^www\./, "")}</span>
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
  const [filter, setFilter] = useState("");
  const visible = index.filter(item =>
    filter === favorites ? item.favorite : !filter || item.category === filter
  );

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
          <select className={styles.filter} aria-label="Filter by category"
            value={filter} onChange={event => setFilter(event.target.value)}>
            <option value="">All categories</option>
            {categories.map(category => <option key={category}>{category}</option>)}
          </select>
        </header>
        <div className={shell.tableWrap} key={filter}>
          <div className={styles.directory}>
            <div className={styles.label}>
              <span aria-live="polite">{visible.length} {visible.length === 1 ? "resource" : "resources"}</span>
              <span>A–Z</span>
            </div>
            <ul className={styles.list} onKeyDown={moveFocus}>
              {visible.map(item => <Resource key={item.url} item={item} />)}
            </ul>
          </div>
        </div>
      </main>
    </>
  );
}
