import Head from "next/head";
import { useRouter } from "next/router";
import { memo, useEffect, useRef, useState } from "react";
import Chevron from "../components/Chevron";
import ProfileHomeButton from "../components/ProfileHomeButton";
import homeStyles from "../styles.module.css";
import styles from "../hn.module.css";

async function fetchHN(path, signal) {
  const response = await fetch(
    `https://hacker-news.firebaseio.com/v0/${path}.json`,
    { signal },
  );
  if (!response.ok) throw new Error(`HN returned ${response.status}`);
  return response.json();
}

async function topStories() {
  const signal = AbortSignal.timeout(20000);
  const ids = await fetchHN("topstories", signal);
  const now = Math.floor(Date.now() / 1000);
  const stories = [];

  // Keep HN's order even when item requests finish out of order.
  for (let i = 0; i < ids.length; i += 15) {
    const batch = await Promise.all(
      ids.slice(i, i + 15).map((id) => fetchHN(`item/${id}`, signal)),
    );
    for (const item of batch) {
      if (
        item?.type !== "story" || item.dead || item.deleted || !item.title ||
        !(item.time > now - 86400 && item.time <= now)
      ) continue;

      const discussion = `https://news.ycombinator.com/item?id=${item.id}`;
      const url = URL.canParse(item.url) ? new URL(item.url) : null;
      const external = url && ["https:", "http:"].includes(url.protocol);
      stories.push({
        id: item.id,
        author: item.by ?? "unknown",
        score: item.score ?? 0,
        time: item.time,
        title: item.title,
        href: external ? url.href : discussion,
        domain: external ? url.hostname.replace(/^www\./, "") : "Hacker News",
        comments: item.descendants ?? 0,
      });
      if (stories.length === 10) return stories;
    }
  }
  return stories;
}

export async function getServerSideProps({ res }) {
  try {
    const stories = await topStories();
    res.setHeader("Cache-Control", "public, s-maxage=60, stale-while-revalidate=60");
    return { props: { stories } };
  } catch (error) {
    console.error("Hacker News unavailable", error);
    res.setHeader("Cache-Control", "no-store");
    return { props: { stories: null } };
  }
}

async function fetchThread(id, signal) {
  const response = await fetch(`https://hn.algolia.com/api/v1/items/${id}`, { signal });
  if (!response.ok) throw new Error("Thread unavailable");
  const item = await response.json();
  if (!Array.isArray(item.children)) throw new Error("Invalid thread");
  return item;
}

// Recreate only supported elements. Never insert HN markup into the page.
function CommentText({ html }) {
  const doc = new DOMParser().parseFromString(html, "text/html");
  function render(node, index) {
    if (node.nodeType === 3) return node.textContent;
    const tag = node.localName;
    const children = Array.from(node.childNodes, render);
    if (tag === "a" && /^https?:\/\//i.test(node.getAttribute("href"))) {
      return <a key={index} href={node.href} target="_blank" rel="noreferrer">{children}</a>;
    }
    if (tag === "br") return <br key={index} />;
    if (["p", "pre", "code", "i", "em", "strong", "b"].includes(tag)) {
      const Tag = tag;
      return <Tag key={index}>{children}</Tag>;
    }
    return children;
  }
  return <div className={styles.copy}>{Array.from(doc.body.childNodes, render)}</div>;
}

function age(seconds) {
  const minutes = Math.max(0, Math.floor((Date.now() / 1000 - seconds) / 60));
  return minutes < 1 ? "just now" : minutes < 60 ? minutes + "m ago" : Math.floor(minutes / 60) + "h ago";
}

function Comments({ items, depth = 0 }) {
  const [limit, setLimit] = useState(12);
  return (
    <>
      {items.slice(0, limit).map((item) => (
        <Comment key={item.id} item={item} depth={depth} />
      ))}
      {items.length > limit && (
        <button className={styles.pill} onClick={() => setLimit(limit + 12)}>
          Show more {depth ? "replies" : "comments"} ({items.length - limit})
        </button>
      )}
    </>
  );
}

function returnToComment(pane, accordion, delta) {
  const start = pane.scrollTop;
  // Account for the shorter scroll range when this is the last thread.
  const limit = pane.scrollHeight - pane.clientHeight - accordion.offsetHeight;
  const target = Math.max(0, Math.min(start + delta, limit));
  if (target >= start) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    pane.scrollTop = target;
    return;
  }

  const started = performance.now();
  const controller = new AbortController();
  let frame;
  function stop() {
    cancelAnimationFrame(frame);
    controller.abort();
  }
  for (const event of ["wheel", "touchstart", "pointerdown", "keydown"]) {
    pane.addEventListener(event, stop, { passive: true, signal: controller.signal });
  }

  function step(now) {
    const t = Math.max(0, Math.min(1, (now - started) / 180));
    pane.scrollTop = target + (start - target) * (1 - t) ** 3;
    if (t < 1) frame = requestAnimationFrame(step);
    else stop();
  }
  frame = requestAnimationFrame(step);
}

function Comment({ item, depth }) {
  const [open, setOpen] = useState(false);
  const [visited, setVisited] = useState(false);
  const toggle = useRef(null);

  function expand() {
    setVisited(true);
    setOpen(true);
  }

  const replies = item.children || [];

  function collapse() {
    const button = toggle.current;
    const pane = button.closest('[role="region"]');
    const viewport = pane.getBoundingClientRect();
    const parent = button.closest("section").getBoundingClientRect();

    // Keep an on-screen parent stationary. For a long comment, keep its
    // reply toggle reachable even when the whole comment cannot fit.
    const alignParent = parent.top - viewport.top - 44;
    const keepToggle = button.getBoundingClientRect().bottom - viewport.bottom + 16;
    const delta = Math.min(0, Math.max(alignParent, keepToggle));
    button.focus({ preventScroll: true });
    returnToComment(pane, button.nextElementSibling, delta);
    setOpen(false);
  }

  if (!item.text && !replies.length) return null;
  return (
    <section className={styles.comment}>
      <div className={styles.byline}>
        <strong>{item.author || "[deleted]"}</strong>
        <a href={`https://news.ycombinator.com/item?id=${item.id}`} target="_blank" rel="noreferrer">
          {age(item.created_at_i)}
        </a>
      </div>
      {item.text && <CommentText html={item.text} />}
      {replies.length > 0 && (
        <>
          <button ref={toggle} className={styles.toggle} aria-expanded={open}
            onClick={open ? collapse : expand}>
            <Chevron direction={open ? "down" : "right"} />
            {open ? "Hide replies" : replies.length === 1 ? "1 reply" : replies.length + " replies"}
          </button>
          <div className={styles.accordion} data-open={open} aria-hidden={!open}
            inert={open ? undefined : ""}>
            <div className={styles.clip}>
              {visited && (
                <div className={depth < 4 ? styles.nested : undefined}>
                  {depth < 4 && (
                    <button
                      type="button"
                      className={styles.rail}
                      aria-label={`Collapse replies to ${item.author || "deleted comment"}`}
                      onClick={collapse}
                    />
                  )}
                  <Comments items={replies} depth={depth + 1} />
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </section>
  );
}

function ExternalArrow() {
  return (
    <svg aria-hidden="true" width="0.8em" height="0.8em" viewBox="0 0 16 16" fill="none">
      <path d="M3 13 13 3M4 3h9v9" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

const Thread = memo(function Thread({ story }) {
  const [thread, setThread] = useState(null);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 20000);
    let active = true;
    fetchThread(story.id, controller.signal)
      .then((result) => { if (active) setThread(result); })
      .catch(() => { if (active) setThread(false); })
      .finally(() => clearTimeout(timeout));
    return () => {
      active = false;
      clearTimeout(timeout);
      controller.abort();
    };
  }, [story.id, attempt]);

  return (
    <article className={styles.article}>
      <div className={styles.meta}>{story.domain}</div>
      <h2><a href={story.href} target="_blank" rel="noreferrer">{story.title} <span aria-hidden="true"><ExternalArrow /></span></a></h2>
      <div className={styles.meta}>
        <span style={{ whiteSpace: "nowrap" }}>
          {story.score}{" "}
          <svg role="img" aria-label={story.score === 1 ? "point" : "points"}
            width="1em" height="1em" viewBox="0 0 12 12" fill="none"
            style={{ verticalAlign: "-0.12em" }}>
            <path d="M2 8 6 4l4 4" stroke="currentColor" strokeWidth="1.65"
              strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>{" "}· {story.author}
        {thread && " · " + age(story.time)}
      </div>
      {thread?.text && <CommentText html={thread.text} />}
      <header className={styles.discussion}>
        <h3>{story.comments} {story.comments === 1 ? "comment" : "comments"}</h3>
      </header>
      {thread === null ? <p role="status">Loading comments…</p> : !thread ? (
        <p role="alert">Couldn’t load comments.{" "}
          <button className={styles.pill} onClick={() => { setThread(null); setAttempt(attempt + 1); }}>Try again</button>
        </p>
      ) : thread.children.length ? <Comments items={thread.children} /> : (
        <p>{story.comments ? "Comments haven’t synced yet." : "No comments yet."}</p>
      )}
    </article>
  );
});

// Move the fade into view over the first 40px of each pane's scroll.
function updateTopFade({ currentTarget: pane }) {
  const offset = Math.min(40, Math.max(0, pane.scrollTop));
  const value = offset + "px";
  if (pane.style.getPropertyValue("--fade-offset") !== value) {
    pane.style.setProperty("--fade-offset", value);
  }
}

export default function HackerNews({ stories }) {
  const router = useRouter();
  const [selected, setSelected] = useState(0);
  const [visited, setVisited] = useState([0]);
  const routeIndex = stories?.findIndex((story) => String(story.id) === router.query.post) ?? -1;
  const current = routeIndex >= 0 ? routeIndex : selected;
  // On mobile, /hn is the posts list and /hn?post=… is the reader.
  // Desktop still displays both panes.
  const menu = routeIndex < 0;
  const picker = useRef(null);
  const list = useRef(null);
  const flip = useRef(null);
  const previousMenu = useRef(menu);
  const openedFromList = useRef(false);

  useEffect(() => {
    const previous = previousMenu.current;
    previousMenu.current = menu;
    const icon = picker.current?.querySelector("svg");
    if (icon && previous !== menu && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      // Reverse in place if a second tap interrupts the flip.
      if (flip.current?.playState === "running") {
        flip.current.reverse();
      } else {
        flip.current = icon.animate([
          { transform: "perspective(64px) rotateX(0deg)" },
          { transform: "perspective(64px) translateZ(12px) rotateX(90deg)" },
          { transform: "perspective(64px) rotateX(180deg)" },
        ], {
          duration: 220,
          easing: "cubic-bezier(.32, .05, .18, 1)",
          direction: menu ? "normal" : "reverse",
        });
      }
    }
  }, [menu]);

  useEffect(() => {
    document.body.classList.add("loaded", "stack-page");
    return () => document.body.classList.remove("stack-page");
  }, []);

  useEffect(() => {
    if (routeIndex >= 0) setSelected(routeIndex);
  }, [routeIndex]);

  useEffect(() => {
    setVisited((previous) => previous.includes(current) ? previous : [...previous, current]);
    list.current?.querySelector('[aria-current="true"]')?.scrollIntoView({ block: "nearest" });
  }, [current, menu]);

  function select(index) {
    if (!stories?.[index]) return;
    const mobile = window.matchMedia("(max-width: 760px)").matches;
    if (!mobile && menu) {
      setSelected(index);
      return;
    }

    if (menu) picker.current?.focus();
    if (index === routeIndex) return;
    const url = {
      pathname: router.pathname,
      query: { ...router.query, post: String(stories[index].id) },
    };
    const options = { shallow: true, scroll: false };
    if (menu) {
      // Enter the reader once; next/previous posts replace this entry so
      // one browser Back always brings the user to the list.
      openedFromList.current = true;
      router.push(url, undefined, options);
    } else {
      router.replace(url, undefined, options);
    }
  }

  function toggleMenu() {
    if (menu) {
      select(current);
    } else if (openedFromList.current) {
      router.back();
    } else {
      // A directly opened post URL may not have a list entry behind it.
      const { post, ...query } = router.query;
      router.replace({ pathname: router.pathname, query }, undefined, { shallow: true, scroll: false });
    }
  }

  return (
    <main className={styles.page} onKeyDown={(event) => {
      if (event.key === "Escape" && menu && window.matchMedia("(max-width: 760px)").matches) select(current);
    }}>
      <Head><title>Hacker News · Danny Ohana</title></Head>
      <header className={styles.header}>
        <ProfileHomeButton />
        <div>
          <h1>Hacker News</h1>
          <div className={styles.meta}>Today&apos;s Top 10 HN Posts</div>
        </div>
      </header>
      {stories?.length ? (
        <>
          <div className={styles.controls}>
            <button ref={picker} className={styles.picker} aria-expanded={menu}
              aria-controls="stories" onClick={toggleMenu}>
              Posts
              <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none">
                <path d="M3.5 6 8 10.5 12.5 6" stroke="currentColor" strokeWidth="1.6"
                  strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
            <span className={styles.meta}>{current + 1} / {stories.length}</span>
            <button className={homeStyles.carouselButton} aria-label="Previous post" disabled={!current}
              onClick={() => select(current - 1)}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <polyline points="6 15 12 9 18 15" />
              </svg>
            </button>
            <button className={homeStyles.carouselButton} aria-label="Next post" disabled={current === stories.length - 1}
              onClick={() => select(current + 1)}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <polyline points="6 9 12 15 18 9" />
              </svg>
            </button>
          </div>
          <nav id="stories" ref={list} onScroll={updateTopFade} aria-label="Posts" className={styles.list} data-open={menu}>
            {stories.map((story, i) => (
              <button key={story.id} aria-current={current === i} onClick={() => select(i)}>
                <span className={styles.rank}>{i + 1}</span>
                <span>{story.title}
                  <span className={styles.meta}>{story.domain} · {story.comments} {story.comments === 1 ? "comment" : "comments"}</span>
                </span>
              </button>
            ))}
          </nav>
          {(visited.includes(current) ? visited : [...visited, current]).map((i) => (
            <div key={stories[i].id} className={styles.reader} data-menu={menu} hidden={current !== i}
              onScroll={updateTopFade} role="region" aria-label={stories[i].title} tabIndex={0}>
              <Thread story={stories[i]} />
            </div>
          ))}
        </>
      ) : (
        <p role="status">{stories ? "No recent posts." : "Couldn’t load Hacker News."} <a href="/hn">Try again</a></p>
      )}
    </main>
  );
}
