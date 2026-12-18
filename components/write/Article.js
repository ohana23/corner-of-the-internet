import Image from "next/image";
import { Fragment } from "react";
import ArticleHeader from "../ArticleHeader";
import ProfileHomeButton from "../ProfileHomeButton";
import ReadNext from "../ReadNext";
import { paragraphs } from "../../lib/write/text";
import styles from "../../writing-article.module.css";

import Inline from "./Inline";

export default function Article({ post }) {
  const { title, subtitle, body, publishedAt, url, image } = post;
  const date = new Date(publishedAt + "T12:00:00Z").toLocaleDateString(
    "en-US",
    { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" }
  );
  const blocks = paragraphs(body);
  const images = post.images || (image ? [image] : []);
  return (
    <>
      <main className={styles.page} style={{ overflowWrap: "anywhere" }}>
        <header className={styles.siteHeader}>
          <ProfileHomeButton />
        </header>
        <div className={styles.layout}>
          <article className={styles.article}>
            <ArticleHeader title={title} summary={subtitle} eyebrow={date} />
            <div className={styles.body}>
              {[...blocks, null].map((p, i) => (
                <Fragment key={i}>
                  {images.filter(pic => Math.min(blocks.length, pic.position || 0) === i).map((image, n) => (
                    <figure key={n} className={styles.articleImage}>
                      <Image
                        src={image.src}
                        alt={image.alt}
                        width={image.width}
                        height={image.height}
                        layout="responsive"
                        unoptimized={image.src.startsWith("data:")}
                        priority={image === images[0]}
                      />
                      {image.caption && (
                        <figcaption style={{ fontSize: 14, marginTop: 8 }}>
                          {image.caption}
                        </figcaption>
                      )}
                    </figure>
                  ))}
                  {p &&
                    (p.startsWith("## ") ? (
                      <h2><Inline text={p.slice(3)} /></h2>
                    ) : (
                      <p style={{ whiteSpace: "pre-wrap" }}><Inline text={p} /></p>
                    ))}
                </Fragment>
              ))}
            </div>
          </article>
        </div>
      </main>
      <ReadNext currentUrl={url} />
    </>
  );
}
