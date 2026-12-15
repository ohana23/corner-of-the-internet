import Head from "next/head";
import { useEffect } from "react";
import ProfileHomeButton from "../components/ProfileHomeButton";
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
        title: item.title,
        href: external ? url.href : discussion,
        domain: external ? url.hostname.replace(/^www\./, "") : "Hacker News",
        comments: item.descendants ?? 0,
        discussion,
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

export default function HackerNews({ stories }) {
  useEffect(() => {
    document.body.classList.add("loaded");
  }, []);

  return (
    <main className={styles.page}>
      <Head>
        <title>Hacker News · Danny Ohana</title>
      </Head>
      <header className={styles.header}>
        <ProfileHomeButton />
        <div>
          <h1>Hacker News</h1>
          <p>Top 10 stories from the past 24 hours</p>
        </div>
      </header>
      {stories?.length ? (
        <ol className={styles.list} role="list">
          {stories.map(({ id, title, href, domain, comments, discussion }, index) => (
            <li key={id}>
              <span className={styles.rank} aria-hidden="true">
                {String(index + 1).padStart(2, "0")}
              </span>
              <div>
                <a className={styles.title} href={href}>{title}</a>
                <div className={styles.meta}>
                  <span>{domain}</span>
                  <span aria-hidden="true"> · </span>
                  <a href={discussion} aria-label={`Discussion for ${title}, ${comments} comments`}>
                    {comments} {comments === 1 ? "comment" : "comments"}
                  </a>
                </div>
              </div>
            </li>
          ))}
        </ol>
      ) : (
        <p role="status">
          {stories ? "No stories in the past 24 hours." : "Couldn’t load Hacker News."}{" "}
          <a href="/hn">Try again</a>
        </p>
      )}
    </main>
  );
}
