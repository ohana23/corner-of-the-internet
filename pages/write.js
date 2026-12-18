import Head from "next/head";
import { useEffect, useRef, useState } from "react";
import { configured, authorized, localTest } from "../lib/write/auth";
import { webReady, xReady } from "../lib/write/publish";
import { openDrafts, readPhoto, save, replaceLocal } from "../lib/write/drafts";
import { paragraphs, thread, weight, slug } from "../lib/write/text";
import {
  afterRemoval,
  creationTime,
  isPublished,
  entries,
  resume,
  destinations,
} from "../lib/write/library";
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
      el.style.height = el.scrollHeight + 2 + "px";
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

function Editor({ webReady, xReady, testing, configured }) {
  const [drafts, list] = useState([]);
  const [view, show] = useState("write");
  const [error, warn] = useState("");
  const [status, note] = useState("");
  const [saveFailed, setSaveFailed] = useState(false);
  const [busy, lock] = useState(false);
  const [selection, select] = useState(null);
  const picker = useRef();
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
  if (!d) return <p role="status">{error || "Opening drafts…"}</p>;

  function go(next) {
    note("");
    show(next);
    select(null);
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
    go(isPublished(row) ? "done" : "write");
  }
  async function attach(file) {
    if (!file || busy || view !== "write") return;
    lock(true);
    warn("");
    try {
      await update({ image: await readPhoto(file), photoAt: 0 });
    } catch (e) {
      warn(e.message);
    } finally {
      lock(false);
    }
  }
  const posts =
    d.posts ||
    thread(
      d.body
        .replace(/^## /gm, "")
        .replace(/\*\*([^*]+)\*\*|\*([^*]+)\*/g, (_, a, b) => a || b)
    );
  const canWeb = !d.url && webReady && !!slug(d.title) && !!d.body.trim();
  const canX =
    xReady &&
    posts.length > d.sent.length &&
    posts.every((t) => t.trim() && weight(t) <= 280);
  const partial = d.sent.length > 0 && d.sent.length < posts.length;
  const reviewing = view === "website" || view === "x";
  const frozen = isPublished(d);
  const library = view === "drafts" || view === "published";
  const visible = library ? entries(drafts, view) : [];
  const back =
    view === "done"
      ? "published"
      : view === "write"
      ? "drafts"
      : frozen
      ? "done"
      : "write";
  const photo = (patch) => update({ image: { ...d.image, ...patch } });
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
        const { title, subtitle, body, image } = row;
        const { url, publicationId } = await send(testing ? "test-website" : "website", {
          title,
          subtitle,
          body,
          image,
        });
        row = { ...row, url, publicationId };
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
      go("done");
    } catch (e) {
      if (row.sent.length || row.url) go("done");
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
      ? "This deletes the draft and its photo from this device. You can’t undo this."
      : restore
      ? "Remove the article from your website and keep the text and photo in Drafts on this device."
      : "Remove the article and its unshared photo from your website and delete this device’s website copy. Git history and copies on other devices remain.";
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
        const { title, subtitle, body, image, url, publicationId } = row;
        const result = await send(restore ? "unpublish" : "delete-website", {
          title, subtitle, body, image, url, publicationId,
        });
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
      go(restore || !row.url ? "drafts" : "published");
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

  function format(mark) {
    const { start, end } = selection;
    update({
      body:
        d.body.slice(0, start) +
        mark +
        d.body.slice(start, end) +
        mark +
        d.body.slice(end),
      posts: null,
      photoAt: 0,
    });
    select(null);
  }
  return (
    <>
      <nav className={s.nav} aria-label="Writing">
        <button disabled={busy} onClick={() => go(back)}>
          {view === "write"
            ? "Drafts"
            : view === "done"
            ? "Published"
            : reviewing && !frozen
            ? "‹ Edit"
            : "‹ Back"}
        </button>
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
              aria-label="Writing on this device"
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
              {!visible.length
                ? view === "drafts"
                  ? "No drafts on this device."
                  : testing
                  ? "No test publications yet."
                  : "Nothing published from this device yet."
                : view === "drafts"
                ? "Saved on this device"
                : testing
                ? "Simulated on this device"
                : "Published from this device"}
            </p>
            {visible.map((row) => (
              <div className={s.entry} key={row.id}>
                <button className={s.row} onClick={() => open(row)}>
                <span>
                  {row.title.trim() ||
                    row.body.trim().slice(0, 60) ||
                    "Untitled"}
                </span>
                {isPublished(row) && <small>{destinations(row)}</small>}
              </button>
              {view === "drafts" && (
                <button className={s.danger} disabled={busy} onClick={() => remove(row)}
                  aria-label={"Delete draft “" + (row.title.trim() || row.body.slice(0, 40) || "Untitled") + "”"}>
                  Delete draft
                </button>
              )}
              </div>
            ))}
            {configured && (
              <form method="post" action="/api/write/logout">
                <button>Sign out</button>
              </form>
            )}
          </main>
        )}
        {view === "write" && (
          <main
            className={s.sheet}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              attach(e.dataTransfer.files[0]);
            }}
            onPaste={(e) => {
              if (e.clipboardData.files.length) {
                e.preventDefault();
                attach(e.clipboardData.files[0]);
              }
            }}
          >
            <Field
              className={s.title}
              aria-label="Title"
              placeholder="Title"
              value={d.title}
              onChange={(title) => update({ title })}
            />
            <Field
              className={s.subtitle}
              aria-label="Subtitle"
              placeholder="Subtitle"
              value={d.subtitle}
              onChange={(subtitle) => update({ subtitle })}
            />
            <input
              hidden
              type="file"
              ref={picker}
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => {
                attach(e.target.files[0]);
                e.target.value = "";
              }}
            />
            {d.image && (
              <div className={s.photo}>
                <img src={d.image.src} alt={d.image.alt} />
                <input
                  placeholder="Caption"
                  aria-label="Caption"
                  value={d.image.caption}
                  onChange={(e) => photo({ caption: e.target.value })}
                />
                <input
                  placeholder="Alt text"
                  aria-label="Alt text"
                  value={d.image.alt}
                  onChange={(e) => photo({ alt: e.target.value })}
                />
                <select
                  aria-label="Photo position"
                  value={Math.min(d.image.position, paragraphs(d.body).length)}
                  onChange={(e) => photo({ position: Number(e.target.value) })}
                >
                  <option value={0}>Before text</option>
                  {paragraphs(d.body).map((p, i) => (
                    <option key={i} value={i + 1}>
                      After paragraph {i + 1}
                    </option>
                  ))}
                </select>
                <button onClick={() => update({ image: null })}>
                  Remove photo
                </button>
              </div>
            )}
            <div className={s.tools}>
              <button
                onClick={() => picker.current.click()}
                aria-label={d.image ? "Replace photo" : "Add a photo"}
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
                {d.image ? "Replace photo" : "Add a photo"}
              </button>
              {selection && (
                <>
                  <button
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => format("**")}
                  >
                    <b>Bold</b>
                  </button>
                  <button
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => format("*")}
                  >
                    <i>Italic</i>
                  </button>
                </>
              )}
            </div>
            <Field
              className={s.body}
              placeholder="Start writing…"
              aria-label="Body"
              value={d.body}
              onSelect={(e) => {
                const { selectionStart: start, selectionEnd: end } = e.target;
                select(start === end ? null : { start, end });
              }}
              onChange={(body) => update({ body, posts: null, photoAt: 0 })}
            />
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
                    url: "/w/" + slug(d.title),
                    publishedAt: new Intl.DateTimeFormat("sv-SE", {
                      timeZone: "America/New_York",
                    }).format(new Date()),
                  }}
                />
              )
            ) : (
              <main className={s.thread}>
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
                  {webReady ? "Publish to website" : "GitHub setup required"}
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
            {!testing && d.url && (
              <p>
                Committed to GitHub. <a href={d.url}>View article</a> once
                deployment finishes.
              </p>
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
