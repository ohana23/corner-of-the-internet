import Head from "next/head";
import { useEffect } from "react";
import ProfileHomeButton from "../components/ProfileHomeButton";
import ReadNext from "../components/ReadNext";
import ArticleHeader from "../components/ArticleHeader";
import styles from "../writing-article.module.css";

export default function WhatShouldYouBeDoingPage() {
  useEffect(() => {
    document.body.classList.add("loaded");
  }, []);

  return (
    <>
      <Head>
        <title>Quick question... what should you be doing? — Danny Ohana</title>
        <meta
          name="description"
          content="Imagine a specter over your shoulder watching you on your computer. What would you want it to see you doing?"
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
              title="Quick question... what should you be doing?"
            />

            <div className={styles.body}>
              <p>
                <em>Imagine a specter over your shoulder watching you on your
                computer.</em> One who doesn’t look away. It can’t read your
                mind, but it’s constantly analyzing your habits and decisions -
                the sites you visit and the clicks you make.
              </p>

              <p>
                What would you want it to see you doing?
              </p>

              <p>
                Would you rather it sees you consuming? Clicking around in your
                browser, running through those tabs you constantly visit, like
                the ones that are so habitual you don’t realize you’ve opened
                them until you’ve already started scrolling? Wasting hours
                watching pointless YouTube videos or reading yet another article
                on design philosophy? Seeing what the people you were once
                friends with are up to on Instagram? Doom scrolling on X?
              </p>

              <p>
                Or would you rather it sees you creating? Writing your thoughts
                down so that you have an everlasting trove of ideas and words
                you’ve spent the energy articulating. Would you rather it sees
                you in your tools, like Figma and Cursor and Notes, or in a
                sketchbook with pen or marker in hand, learning by doing and
                creating something new? Working on your craft, on your abilities,
                getting better at what you do?
              </p>

              <p>
                Then would you rather it see you messing around on your phone or
                meeting up with others in real life? Laying on your couch or
                making plans, experiencing the world, seeing people and places.
                Doing things alone or with others?
              </p>

              <p>
                It helps to have that accountability. That’s why I think, on
                average, people who truly believe in a god behave more as if
                they’re being watched in some way. I felt this as a kid much more
                strongly. I wanted to do good for the god I believed was watching
                me. Same goes for individuals who are around people more. When
                you have friends that keep them accountable or even simply ask
                what their plan is for the week, they act accordingly and do
                things that won’t seem sad or a waste of time.
              </p>

              <p>
                You know the answer to all of the questions above. You know
                what’s good and optimal for life, and you have to keep working
                towards building these things in.
              </p>

              <p>
                But going back to the beginning, when you’re on your laptop,
                what should you be computer?
              </p>
            </div>
          </article>
        </div>
      </main>

      <ReadNext currentUrl="/what-should-you-be-doing" />
    </>
  );
}
