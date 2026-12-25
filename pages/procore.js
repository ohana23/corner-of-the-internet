import Head from "next/head";
import Image from "next/image";
import { useEffect, useState } from "react";
import ProfileHomeButton from "../components/ProfileHomeButton";
import styles from "../procore.module.css";

// Hero photos: replace public/procore/hero-1.jpg … hero-3.jpg.
// Originals live in source-assets/procore/. Grain and tone stay in CSS.
const heroPanels = [
  {
    src: "/procore/hero-1.jpg",
    alt: "Miami high-rise construction site with tower cranes, rebar piles, and excavators",
    crop: "site",
    // Cover crops a landscape photo into a tall panel, so sizes must
    // describe the scaled image width, not the narrow panel width.
    sizes: "(max-width: 600px) 110vw, 45vw",
  },
  {
    src: "/procore/hero-2.jpg",
    alt: "Danny Ohana talking with visitors at a Procore booth in front of an orange Procore AI banner",
    crop: "people",
    sizes: "(max-width: 600px) 110vw, 45vw",
  },
  {
    src: "/procore/hero-3.jpg",
    alt: "Open construction site with foundation trenches, excavators, orange fencing, and storm clouds",
    crop: "field",
    sizes: "(max-width: 600px) 110vw, 45vw",
  },
];

export default function ProcorePage() {
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    document.body.classList.add("loaded", "procore-page");
    setIsLoaded(true);

    return () => {
      document.body.classList.remove("procore-page");
    };
  }, []);

  return (
    <>
      <Head>
        <title>Procore Selected Work — Danny Ohana</title>
        <meta
          name="description"
          content="Selected work by Danny Ohana, Design Engineer at Procore."
        />
        <meta
          property="og:title"
          content="Procore Selected Work — Danny Ohana"
        />
        <meta
          property="og:description"
          content="Selected work by Danny Ohana, Design Engineer at Procore."
        />
        <meta property="og:image" content="/procore/hero-2.jpg" />
        <link rel="canonical" href="https://www.dannyohana.com/procore" />
      </Head>

      <div className={`${styles.page} ${isLoaded ? styles.loaded : ""}`}>
        <header className={styles.hero}>
          <div className={styles.homeButton}>
            <ProfileHomeButton />
          </div>

          <div className={styles.heroCopy}>
            <p className={styles.eyebrow}>Procore</p>
            <h1 className={styles.title}>Selected Work</h1>
            <p className={styles.meta}>
              Design Engineer
              <span aria-hidden="true"> · </span>
              <span className={styles.metaDates}>Aug 2022 – Today</span>
            </p>
          </div>

          <div className={styles.triptych}>
            {heroPanels.map((panel) => (
              <figure
                className={`${styles.panel} ${styles[`panel_${panel.crop}`]}`}
                key={panel.src}
              >
                <Image
                  src={panel.src}
                  alt={panel.alt}
                  layout="fill"
                  objectFit="cover"
                  priority
                  sizes={panel.sizes}
                />
                <span className={styles.tone} aria-hidden="true" />
                <span className={styles.grain} aria-hidden="true" />
              </figure>
            ))}
          </div>
        </header>

        <main className={styles.caseStudy} id="case-study">
          {/* Case study sections will go here. */}
          <h2 className={styles.caseStudyMarker}>Case study</h2>
        </main>
      </div>
    </>
  );
}
