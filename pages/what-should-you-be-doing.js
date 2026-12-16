import Head from "next/head";
import { useEffect } from "react";
import ProfileHomeButton from "../components/ProfileHomeButton";
import ReadNext from "../components/ReadNext";
import ArticleHeader from "../components/ArticleHeader";
import styles from "../writing-article.module.css";

export default function WhatShouldIBeDoingPage() {
  useEffect(() => {
    document.body.classList.add("loaded");
  }, []);

  return (
    <>
      <Head>
        <title>Quick question... what should I be doing? — Danny Ohana</title>
        <meta
          name="description"
          content="I imagine a specter looking over my shoulder as I sit at my computer. What would I want it to see me doing?"
        />
        <link
          rel="canonical"
          href="https://www.dannyohana.com/what-should-you-be-doing"
        />
      </Head>

      <main className={styles.page}>
        <header className={styles.siteHeader}>
          <ProfileHomeButton />
        </header>

        <div className={styles.layout}>
          <article className={styles.article}>
            <ArticleHeader
              eyebrow="December 23, 2025"
              title="Quick question... what should I be doing?"
            />

            <div className={styles.body}>
              <p>
                <em>I imagine a specter looking over my shoulder as I sit at my
                computer.</em> One who doesn’t look away. It can’t read my mind,
                but it’s constantly analyzing my habits and decisions, the sites
                I visit and the clicks I make.
              </p>

              <p>
                What would I want it to see me doing?
              </p>

              <p>
                Would I rather it see me consuming? Clicking around in my
                browser, cycling through the same tabs I visit so often I don’t
                even realize I’ve opened them until I’ve already started
                scrolling? Wasting hours watching pointless YouTube videos or
                reading yet another article on design philosophy? Seeing what
                the people I was once friends with are up to on Instagram?
                Doomscrolling on X?
              </p>

              <p>
                Or would I rather it see me creating? Writing down my thoughts
                so I’ll always have a trove of ideas I’ve taken the time to put
                into words? Would I rather it see me working in Figma or Cursor
                or Notes, or sketching with a pen or marker in hand, learning by
                doing and creating something new? Working on my craft, getting
                better at what I do?
              </p>

              <p>
                And would I rather it see me messing around on my phone or
                meeting up with friends in real life? Lying on my couch or
                making plans, seeing people, going places, doing things on my
                own or with others?
              </p>

              <p>
                It helps to have that accountability. That’s why I think people
                who truly believe in a god are more likely to act as if
                someone’s watching. I felt that much more strongly as a kid. I
                wanted to do good because I believed God was watching me.
              </p>

              <p>
                I feel something similar around my friends. Sometimes all it
                takes is for a friend to ask what I’m up to this week. If the
                only honest answer I can give is “Probably going to sit on the
                couch and scroll,” I’m a lot more likely to make plans.
              </p>

              <p>
                I know the answers to all those questions. I know what’s good
                for me. I just have to keep making time for it.
              </p>

              <p>
                But going back to the beginning, when I’m on my laptop, what
                should I be doing?
              </p>
            </div>
          </article>
        </div>
      </main>

      <ReadNext currentUrl="/what-should-you-be-doing" />
    </>
  );
}
