import Head from "next/head";
import { useEffect } from "react";
import Article from "../../components/write/Article";
import posts from "../../data/posts.json";
import fs from "fs";
import path from "path";

export function getStaticPaths() {
  return { paths: posts.map((p) => p.url), fallback: false };
}

export function getStaticProps({ params }) {
  if (!posts.some((p) => p.url === "/w/" + params.slug))
    return { notFound: true };
  const file = path.join(process.cwd(), "data/posts", params.slug + ".json");
  return { props: { post: JSON.parse(fs.readFileSync(file, "utf8")) } };
}

export default function Page({ post }) {
  useEffect(() => {
    document.body.classList.add("loaded");
  }, []);
  const url = "https://www.dannyohana.com" + post.url;
  return (
    <>
      <Head>
        <meta name="article-revision" content={post.publicationId} />
        <title>{post.title} — Danny Ohana</title>
        <link rel="canonical" href={url} />
        <meta
          name="description"
          content={post.subtitle || post.body.slice(0, 155)}
        />
        <meta property="og:title" content={post.title} />
        <meta property="og:url" content={url} />
        <meta
          name="twitter:card"
          content={post.image ? "summary_large_image" : "summary"}
        />
        {post.image && (
          <meta
            property="og:image"
            content={"https://www.dannyohana.com" + post.image.src}
          />
        )}
      </Head>
      <Article post={post} />
    </>
  );
}
