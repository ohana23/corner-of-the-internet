import Head from "next/head";
import { useEffect, useRef, useState } from "react";
import { configured, authorized, localTest } from "../lib/write/auth";
import { webReady, xReady } from "../lib/write/publish";
import { openDrafts, readPhoto, save, replaceLocal } from "../lib/write/drafts";
import { thread, weight, slug } from "../lib/write/text";
import {
  afterRemoval,
  creationTime,
  isPublished,
  entries,
  resume,
  destinations,
} from "../lib/write/library";
import Story, { pictures } from "../components/write/Story";
import Deployment from "../components/write/Deployment";
import { writing } from "../data/writing";
import { forThread } from "../lib/write/inline";
import header from "../components/ArticleHeader.module.css";
import article from "../writing-article.module.css";
import Article from "../components/write/Article";
import s from "../write.module.css";

export function getServerSideProps({ req, res }) {
  res.setHeader("Cache-Control", "private, no-store");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("X-Robots-Tag", "noindex, nofollow");
  const testing = localTest(req);
  const access = (testing && !configured) || authorized(req);
  return {
    props: {
      configured,
      access,
      testing,
      webReady: access && (testing || webReady),
      xReady: access && (testing || xReady),
    },
  };
}

export default function Write(props) {
  useEffect(() => {
    document.body.classList.add("loaded");
  }, []);
  return (
    <div className={s.app}>
      <Head>
        <title>Write</title>
        <link key="manifest" rel="manifest" href="/write.webmanifest" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
      </Head>
      {props.access ? (
        <Editor {...props} />
      ) : (
        <div className={s.login}>
          <h1>Write</h1>
          {props.configured ? (
            <a className={s.primary} href="/api/write/login">
              Sign in with GitHub
            </a>
          ) : (
            <p>Private editor · Sign-in hasn’t been configured.</p>
          )}
        </div>
      )}
    </div>
  );
}

function fresh() {
  const now = Date.now();
  return {
    id: crypto.randomUUID(),
    createdAt: now,
    time: now,
    title: "",
    subtitle: "",
    body: "",
    image: null,
    posts: null,
    photoAt: 0,
    sent: [],
    url: null,
  };
}

async function send(action, data) {
  const r = await fetch("/api/write/" + action, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  const value = await r.json();
  if (!r.ok) throw Error(value.error || "Couldn’t publish.");
  return value;
}

function Field({ value, onChange, ...rest }) {
  const ref = useRef();
  useEffect(() => {
    const fit = () => {
      const el = ref.current;
      el.style.height = "auto";
      el.style.height = el.scrollHeight + "px";
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [value]);
  return (
    <textarea
      {...rest}
      ref={ref}
      rows={1}
      value={value}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}

function timestamp(value) {
  if (!value) return "";
  const dayOnly = typeof value === "string" && value.length === 10;
  const date = new Date(dayOnly ? value + "T12:00:00" : value);
  return <time dateTime={dayOnly ? value : date.toISOString()}>
    {date.toLocaleString("en-US", { dateStyle: "medium", ...(!dayOnly && { timeStyle: "short" }) })}
  </time>;
}

async function payload(row, testing) {
  const { title, subtitle, body, editing, url, publicationId } = row;
  const images = [];
  for (const image of pictures(row)) {
    if (testing) {
      // Validate each original separately, just as in live publishing.
      await send("test-website", { title, body, editing, image });
    } else {
      const { alt, caption, position } = image;
      images.push({ ...await send("photo", image), alt, caption, position });
    }
  }
  return { title, subtitle, body, editing, url, publicationId, images };
}

function publishedRows(rows, remote) {
  const local = entries(rows, "published");
  if (!remote) return local;
  const sites = remote.map(post => {
    const existing = local.find(r => r.url === post.url);
    return { ...post, id: existing?.id || post.url, sent: existing?.sent || [], remote: true };
  });
  const other = local.filter(r => r.sent.length && !sites.some(p => p.url === r.url))
    .map(r => ({ ...r, url: null }));
  const legacy = writing.filter(p => !p.url.startsWith("/w/")).map(p => ({
    ...p, legacy: true, sent: [], id: p.url,
  }));
  const date = r => new Date(r.firstPublished || r.publishedAt || r.time).getTime();
  return [...sites, ...legacy, ...other].sort((a, b) => date(b) - date(a));
}

function Editor({ webReady, xReady, testing, configured }) {
  const [drafts, list] = useState([]);
  const [view, show] = useState("write");
  const [error, warn] = useState("");
  const [status, note] = useState("");
  const [saveFailed, setSaveFailed] = useState(false);
  const [busy, lock] = useState(false);
  const picker = useRef();
  const replacing = useRef(null);
  function choosePhoto(index = null) {
    replacing.current = index;
    picker.current.multiple = index === null;
    picker.current.click();
  }
  const latest = useRef();
  const d = drafts[0];
  const stop = useRef(false);
  useEffect(() => {
    openDrafts(testing)
      .then((rows) => list(resume(rows, fresh)))
      .catch(() =>
        warn("Local storage unavailable. Enable site storage to write.")
      );
  }, []);
  const insert = useRef();
  const [remote, setRemote] = useState(null);
  const [loading, setLoading] = useState(false);
  const current = useRef();
  current.current = { drafts, busy, view };
  useEffect(() => {
    if (view !== "published" || testing || !webReady) return;
    let cancelled = false;
    setLoading(true);
    send("library", {}).then(posts => {
      if (!cancelled) setRemote(posts);
    }).catch(e => {
      if (!cancelled) warn(e.message);
    }).finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [view, testing, webReady]);

  useEffect(() => {
    function restore({ state }) {
      if (!state?.writer) return;
      const { drafts, busy } = current.current;
      if (busy || stop.current) return;
      const { screen, id } = state.writer;
      const row = drafts.find(r => r.id === id);
      if (row) list([row, ...drafts.filter(r => r.id !== id)]);
      const tab = ["drafts", "published"].includes(screen);
      show(tab ? screen : !row ? "drafts" : isPublished(row) ?
        (screen === "x" ? "x" : "done") : screen === "done" ? "write" : screen);
      warn("");
      note("");
    }
    window.addEventListener("popstate", restore);
    return () => window.removeEventListener("popstate", restore);
  }, []);
  useEffect(() => {
    if (d) history.replaceState({ writer: { screen: view, id: d.id } }, "");
  }, [view, d?.id]);
  if (!d) return <p role="status">{error || "Opening drafts…"}</p>;

  function go(next, row = d, replace = false) {
    history[replace ? "replaceState" : "pushState"]({ writer: { screen: next, id: row.id } }, "");
    note("");
    show(next);
    warn("");
    window.scrollTo(0, 0);
  }
  function update(patch, base = d) {
    const next = {
      ...base,
      ...patch,
      createdAt: creationTime(base),
      time: Date.now(),
    };
    latest.current = next;
    list((rows) => [next, ...rows.filter((row) => row.id !== next.id)]);
    // Autosave silently. Only the newest write can change the warning.
    const pending = save(next);
    pending.then(
      () => {
        if (latest.current === next) setSaveFailed(false);
      },
      () => {
        if (latest.current === next) setSaveFailed(true);
      }
    );
    return pending;
  }
  function open(row, duplicate = false) {
    if (!duplicate) {
      list((rows) => [row, ...rows.filter((item) => item.id !== row.id)]);
    } else {
      update({}, row);
    }
    go(isPublished(row) ? "done" : "write", row);
  }
  async function load(row) {
    if (!row.remote) return open(row);
    warn("");
    lock(true);
    note("Opening…");
    try {
      const post = await send("library", { url: row.url });
      const images = await Promise.all(pictures(post).map(async image => ({
        ...image, ...await send("library", { src: image.src }),
      })));
      const old = drafts.find(r => r.id === row.id);
      open({ ...fresh(), ...post, id: row.id, images, image: images[0] || null,
        sent: row.sent, posts: old?.posts || null, photoAt: old?.photoAt || 0 });
    } catch (e) {
      warn(e.message);
      note("");
    } finally {
      lock(false);
    }
  }

  function editPublished() {
    const existing = drafts.find(r => r.editing?.url === d.url && !isPublished(r));
    if (existing) return open(existing);
    open({ ...fresh(), title: d.title, subtitle: d.subtitle, body: d.body,
      images: pictures(d), image: d.image,
      editing: { url: d.url, publicationId: d.publicationId, publishedAt: d.publishedAt } }, true);
  }

  async function attach(files, point, replacement = null) {
    if (!files.length || busy || view !== "write") return;
    lock(true);
    warn("");
    try {
      const images = await Promise.all(Array.from(files, readPhoto));
      insert.current?.(images, point, replacement);
    } catch (e) {
      warn(e.message);
    } finally {
      lock(false);
    }
  }
  const posts =
    d.posts ||
    thread(forThread(d.body));
  const canWeb = !d.url && webReady && !!slug(d.title) && !!d.body.trim();
  const canX =
    xReady &&
    posts.length > d.sent.length &&
    posts.every((t) => t.trim() && weight(t) <= 280);
  const partial = d.sent.length > 0 && d.sent.length < posts.length;
  const reviewing = view === "website" || view === "x";
  const frozen = isPublished(d);
  const library = view === "drafts" || view === "published";
  const visible = view === "published"
    ? publishedRows(drafts, testing ? null : remote || writing.filter(p => p.url.startsWith("/w/")))
    : library ? entries(drafts, view) : [];
  const back =
    view === "done"
      ? "published"
      : view === "write"
      ? "drafts"
      : frozen
      ? "done"
      : "write";

  const changePosts = (next, at = d.photoAt) =>
    update({ posts: next, photoAt: at });
  async function publish(web, x) {
    if (stop.current || (web && !canWeb) || (x && !canX)) return;
    stop.current = true;
    lock(true);
    warn("");
    let row = { ...d, posts };
    try {
      await update({}, row);
      if (web) {
        note("Publishing…");
        const result = await send(testing ? "test-website" : "website", await payload(row, testing));
        const former = drafts.find(r => r.url === result.url && r.id !== row.id);
        row = { ...row, ...result, editing: null };
        if (!testing) setRemote(items => items && [
          { ...result, title: row.title },
          ...items.filter(item => item.url !== result.url),
        ]);
        if (former) {
          const keep = former.sent.length ? [{ ...former, url: null }] : [];
          await replaceLocal(former.id, [row, ...keep]);
          list(rows => [...rows.filter(r => r.id !== former.id), ...keep]);
        }
        await update({}, row);
      }
      if (x) {
        for (let i = row.sent.length; i < posts.length; i++) {
          note("Posting " + (i + 1) + " of " + posts.length);
          const { id } = await send(testing ? "test-tweet" : "tweet", {
            text: posts[i],
            previous: row.sent[i - 1],
            image: row.photoAt === i ? row.image : null,
          });
          row = { ...row, sent: [...row.sent, id] };
          await update({}, row);
        }
      }
      go("done", row, true);
    } catch (e) {
      if (row.sent.length || row.url) go("done", row, true);
      warn(e.message || "Check both destinations before retrying.");
    } finally {
      note("");
      lock(false);
      stop.current = false;
    }
  }
  async function remove(row, restore = false) {
    if (busy || stop.current || (!row.url && isPublished(row))) return;
    const name = row.title.trim() || row.body.trim().slice(0, 60) || "Untitled";
    const action = restore ? "Unpublish" : row.url ? "Delete permanently" : "Delete draft";
    const detail = !row.url
      ? "This deletes the draft and its photos from this device. You can’t undo this."
      : restore
      ? "Remove the article from your website and keep the text and photos in Drafts on this device."
      : "Remove the article and its unshared photos from your website and delete this device’s website copy. Git history and copies on other devices remain.";
    const extra = row.sent.length ? " Your X posts and their local record will stay." : "";
    if (!window.confirm(action + " — “" + name + "”?\n\n" + detail + extra)) return;
    stop.current = true;
    lock(true);
    warn("");
    note(restore ? "Unpublishing…" : "Deleting…");
    let committed = false;
    try {
      const replacements = afterRemoval(row, restore, fresh);
      if (row.url && !testing) {
        // Confirm durable storage before taking the public copy down.
        if (restore) await save(row);
        const { url } = row;
        const result = await send(restore ? "unpublish" : "delete-website", await payload(row, false));
        setRemote(items => items?.filter(p => p.url !== url) || null);
        if (result.removed !== url) throw Error("Check the website before retrying.");
        committed = true;
      }
      try {
        await replaceLocal(row.id, replacements);
      } catch {
        if (!committed) throw Error("Couldn’t update drafts on this device. Try again.");
        // The published row is still stored. Keep it available for recovery.
        throw Error("Website removal committed, but local storage failed. Open the saved record and use Duplicate as draft to recover it.");
      }
      list((rows) => resume([...replacements, ...rows.filter((item) => item.id !== row.id)], fresh));
      if (latest.current?.id === row.id) {
        latest.current = null;
        setSaveFailed(false);
      }
      go(restore || !row.url ? "drafts" : "published", row, true);
      if (committed) note("Deploying…");
    } catch (e) {
      note("");
      warn(e.message || "Couldn’t update the article.");
      window.scrollTo(0, 0);
    } finally {
      lock(false);
      stop.current = false;
    }
  }

  return (
    <>
      <nav className={s.nav} aria-label="Writing">
        {library ? <a className={s.home} href="/">‹ Website</a> :
        <button disabled={busy} onClick={() => go(back)}>
          {view === "write"
            ? "Drafts"
            : view === "done"
            ? "Published"
            : reviewing && !frozen
            ? "‹ Edit"
            : "‹ Back"}
        </button>}
        <small role="status">{status}</small>
        {view === "write" ? (
          <button
            key="review"
            disabled={busy || !d.body.trim()}
            className={s.primary}
            onClick={() => go(d.title.trim() ? "website" : "x")}
          >
            Review
          </button>
        ) : (
          <button key="new-draft" disabled={busy} onClick={() => open(fresh())}>
            New draft
          </button>
        )}
      </nav>
      {testing && (
        <div style={{ textAlign: "center", fontSize: 13 }}>
          Local test · Nothing will be published
        </div>
      )}
      {saveFailed && (
        <p role="alert" className={s.error}>
          Local save failed. Keep this tab open and copy your text.
        </p>
      )}
      {error && (
        <p role="alert" className={s.error}>
          {error}
        </p>
      )}
      <div inert={busy ? "" : undefined}>
        {library && (
          <main className={s.sheet}>
            <div
              className={s.tabs}
              role="group"
              aria-label="Writing library"
            >
              <button
                aria-pressed={view === "drafts"}
                onClick={() => go("drafts")}
              >
                Drafts
              </button>
              <button
                aria-pressed={view === "published"}
                onClick={() => go("published")}
              >
                Published
              </button>
            </div>
            <p className={s.libraryNote}>
              {view === "drafts" ? (visible.length ? "Saved on this device" : "No drafts on this device.") :
                testing ? "Simulated on this device" : loading ? "Refreshing website posts…" :
                !webReady ? "Connect GitHub to manage website articles." :
                "Website archive · X history on this device"}
            </p>
            {visible.map((row) => (
              <div className={s.entry} key={row.id}>
                {row.legacy ? (
                  <a className={s.row} href={row.url}>
                    <span>{row.title}<small>{timestamp(row.publishedAt)}</small></span>
                    <small>{row.url.startsWith("/") ? "Website" : "Substack"} ↗</small>
                  </a>
                ) : (
                  <button className={s.row} disabled={row.remote && !webReady} onClick={() => load(row)}>
                    <span>{row.title.trim() || row.body.trim().slice(0, 60) || "Untitled"}
                      <small>{row.editing ? "Revision · " : ""}
                        {view === "drafts" ? "Edited " : "Published "}
                        {timestamp(row.firstPublished || row.publishedAt || row.time)}
                      </small>
                    </span>
                    {isPublished(row) && <small>{destinations(row)}</small>}
                  </button>
                )}
              {view === "drafts" && (
                <button className={s.danger} disabled={busy} onClick={() => remove(row)}
                  aria-label={"Delete draft “" + (row.title.trim() || row.body.slice(0, 40) || "Untitled") + "”"}>
                  Delete draft
                </button>
              )}
              </div>
            ))}
            {configured && (
              <details className={s.account}
                onBlur={e => {
                  if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) e.currentTarget.open = false;
                }}
                onKeyDown={e => {
                  if (e.key === "Escape") e.currentTarget.open = false;
                }}>
                <summary>Account</summary>
                <form method="post" action="/api/write/logout"><button>Sign out</button></form>
              </details>
            )}
          </main>
        )}
        {view === "write" && (
          <main
            className={article.page + " " + article.layout + " " + s.draft}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              attach(e.dataTransfer.files, [e.clientX, e.clientY]);
            }}
            onPaste={(e) => {
              if (e.clipboardData.files.length) {
                e.preventDefault();
                attach(e.clipboardData.files);
              }
            }}
          >
            <div className={s.draftMeta}>
              <p className={header.eyebrow}>
                {d.editing ? "Editing published article" : new Intl.DateTimeFormat("en-US", {
                  month: "long", day: "numeric", year: "numeric",
                  timeZone: "America/New_York",
                }).format(new Date())}
              </p>
              <div className={s.tools}>
                <button
                  onClick={() => choosePhoto()}
                  aria-label="Add a photo"
                >
                  <svg
                    width="19"
                    height="19"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                  >
                    <rect x="3" y="4" width="18" height="16" rx="4" />
                    <circle cx="9" cy="10" r="1.5" />
                    <path d="m4 18 5-4 3 2 5-5 4 4" />
                  </svg>
                  Add a photo
                </button>
              </div>
            </div>
            <Field
              className={header.title}
              aria-label="Title"
              placeholder="Title"
              value={d.title}
              onChange={(title) => update({ title })}
            />
            <Field
              className={header.summary}
              aria-label="Subtitle"
              placeholder="Subtitle"
              value={d.subtitle}
              onChange={(subtitle) => update({ subtitle })}
            />
            <input
              hidden
              type="file" multiple
              ref={picker}
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => {
                attach(e.target.files, null, replacing.current);
                e.target.value = "";
              }}
            />
            <Story key={d.id} row={d} insert={insert} replace={choosePhoto} onChange={update} />
          </main>
        )}
        {reviewing && (
          <>
            <div className={s.tabs}>
              {["website", "x"].map((v) => (
                <button key={v} aria-pressed={view === v} onClick={() => go(v)}>
                  {v === "x" ? "X" : "Website"}
                </button>
              ))}
            </div>
            {view === "website" ? (
              !slug(d.title) ? (
                <p className={s.center}>
                  Add a title to publish on your website.
                </p>
              ) : (
                <Article
                  post={{
                    ...d,
                    url: d.editing?.url || "/w/" + slug(d.title),
                    publishedAt: d.editing?.publishedAt || new Intl.DateTimeFormat("sv-SE", {
                      timeZone: "America/New_York",
                    }).format(new Date()),
                  }}
                />
              )
            ) : (
              <main className={s.thread}>
                {pictures(d).length > 1 && <p className={s.libraryNote}>Only the first photo will be included on X.</p>}
                {posts.map((t, i) => (
                  <section className={s.post} key={i}>
                    <span className={s.number}>{i + 1}</span>
                    <Field
                      aria-label={"Post " + (i + 1)}
                      value={t}
                      readOnly={i < d.sent.length}
                      onChange={(value) =>
                        changePosts(posts.map((p, j) => (j === i ? value : p)))
                      }
                    />
                    {d.image && d.photoAt === i && (
                      <img alt={d.image.alt} src={d.image.src} />
                    )}
                    <div className={s.tools}>
                      {i < d.sent.length ? (
                        "Posted"
                      ) : (
                        <>
                          <small className={weight(t) > 280 ? s.error : ""}>
                            {weight(t)} / 280
                          </small>
                          {d.image && d.photoAt >= d.sent.length && (
                            <button
                              onClick={() =>
                                changePosts(posts, d.photoAt === i ? -1 : i)
                              }
                            >
                              {d.photoAt === i
                                ? "Detach photo"
                                : "Attach photo"}
                            </button>
                          )}
                          <button
                            onClick={() =>
                              changePosts(
                                [
                                  ...posts.slice(0, i + 1),
                                  "",
                                  ...posts.slice(i + 1),
                                ],
                                d.photoAt > i ? d.photoAt + 1 : d.photoAt
                              )
                            }
                          >
                            + Post
                          </button>
                          {posts.length > d.sent.length + 1 && (
                            <button
                              onClick={() =>
                                changePosts(
                                  posts.filter((_, j) => i !== j),
                                  d.photoAt === i
                                    ? -1
                                    : d.photoAt > i
                                    ? d.photoAt - 1
                                    : d.photoAt
                                )
                              }
                            >
                              Remove
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </section>
                ))}
                {!frozen && (
                  <small>
                    Editing the article body resets the thread to match.
                  </small>
                )}
              </main>
            )}
            <footer className={s.actions}>
              {view === "website" ? (
                <button
                  className={s.primary}
                  disabled={busy || !canWeb}
                  onClick={() => publish(true, false)}
                >
                  {!webReady ? "GitHub setup required" : d.editing ? "Publish changes" : "Publish to website"}
                </button>
              ) : (
                <button
                  className={s.primary}
                  disabled={busy || !canX}
                  onClick={() => publish(false, true)}
                >
                  {!xReady
                    ? "X setup required"
                    : partial
                    ? "Resume thread"
                    : posts.length > 1
                    ? "Post thread to X"
                    : "Post to X"}
                </button>
              )}
              {canWeb && canX && view === "x" && (
                <button disabled={busy} onClick={() => publish(true, true)}>
                  Publish to both
                </button>
              )}
              {canWeb && canX && view === "website" && (
                <button onClick={() => go("x")}>Review X too</button>
              )}
            </footer>
          </>
        )}
        {view === "done" && (
          <main className={s.sheet}>
            <h1>{partial ? "Thread paused" : d.title || "Posted to X"}</h1>
            {testing && d.url && <p>Website test passed · {d.url}</p>}
            {d.url && (
              <>
                <p className={s.libraryNote}>
                  Published {timestamp(d.firstPublished || d.publishedAt || d.time)}
                  {d.updated && d.updated !== d.firstPublished && <> · Updated {timestamp(d.updated)}</>}
                </p>
                {!testing && (d.updated ?
                  <Deployment key={d.publicationId} url={d.url} revision={d.publicationId} /> :
                  <p><a href={d.url}>View article</a></p>)}
                <button className={s.primary} disabled={!webReady || busy} onClick={editPublished}>
                  {drafts.some(r => r.editing?.url === d.url && !isPublished(r)) ? "Continue editing" : "Edit article"}
                </button>
              </>
            )}
            {testing && !!d.sent.length && (
              <p>
                X test · {d.sent.length} of {posts.length} simulated
              </p>
            )}
            {!testing && !!d.sent.length && (
              <p>
                <a href={"https://x.com/i/status/" + d.sent[0]}>
                  {d.sent.length} of {posts.length} posted to X
                </a>
              </p>
            )}
            {posts.length > d.sent.length && (
              <button onClick={() => go("x")}>
                {partial ? "Review remaining posts" : "Review for X"}
              </button>
            )}
            {!d.url && d.title && (
              <button onClick={() => go("website")}>Review for website</button>
            )}
            <button
              onClick={() =>
                open(
                  {
                    ...d,
                    editing: null,
                    firstPublished: null,
                    publishedAt: null,
                    updated: null,
                    publicationId: null,
                    id: crypto.randomUUID(),
                    createdAt: Date.now(),
                    url: null,
                    sent: [],
                  },
                  true
                )
              }
            >
              Duplicate as draft
            </button>
            {d.url && (
              <div className={s.manage}>
                <button disabled={busy || !webReady} onClick={() => remove(d, true)}>
                  Unpublish
                </button>
                <button className={s.danger} disabled={busy || !webReady} onClick={() => remove(d)}>
                  Delete permanently
                </button>
                {!webReady && <p>Connect GitHub publishing to manage website posts.</p>}
              </div>
            )}
          </main>
        )}
      </div>
    </>
  );
}
