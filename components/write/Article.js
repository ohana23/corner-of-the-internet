import Image from "next/image";
import { Fragment } from "react";
import ArticleHeader from "../ArticleHeader";
import ProfileHomeButton from "../ProfileHomeButton";
import ReadNext from "../ReadNext";
import { paragraphs } from "../../lib/write/text";
import styles from "../../writing-article.module.css";

function inline(text) {
  return text
    .split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g)
    .map((s, i) =>
      i % 2 === 0 ? (
        s
      ) : s.startsWith("**") ? (
        <strong key={i}>{s.slice(2, -2)}</strong>
      ) : (
        <em key={i}>{s.slice(1, -1)}</em>
      )
    );
}

export default function Article({ post }) {
  const { title, subtitle, body, publishedAt, url, image } = post;
  const date = new Date(publishedAt + "T12:00:00Z").toLocaleDateString(
    "en-US",
    { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" }
  );
  const blocks = paragraphs(body);
  const at = Math.min(blocks.length, Number(image?.position) || 0);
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
                  {image && i === at && (
                    <figure className={styles.articleImage}>
                      <Image
                        src={image.src}
                        alt={image.alt}
                        width={image.width}
                        height={image.height}
                        layout="responsive"
                        unoptimized={image.src.startsWith("data:")}
                        priority
                      />
                      {image.caption && (
                        <figcaption style={{ fontSize: 14, marginTop: 8 }}>
                          {image.caption}
                        </figcaption>
                      )}
                    </figure>
                  )}
                  {p &&
                    (p.startsWith("## ") ? (
                      <h2>{inline(p.slice(3))}</h2>
                    ) : (
                      <p style={{ whiteSpace: "pre-wrap" }}>{inline(p)}</p>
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
