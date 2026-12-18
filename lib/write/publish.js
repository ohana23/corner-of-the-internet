const { randomBytes, createHmac, createHash } = require("crypto");
const { slug, weight } = require("./text");
const env = process.env;
const webReady = !!env.WRITE_GITHUB_TOKEN;
const xReady = !!(
  env.X_KEY &&
  env.X_SECRET &&
  env.X_TOKEN &&
  env.X_TOKEN_SECRET
);

function photo(file) {
  if (!file) return null;
  const match = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(
    file.src
  );
  if (
    !match ||
    ![file.width, file.height].every(
      (v) => Number.isInteger(v) && v > 0 && v < 50000
    )
  )
    throw Error("Choose a JPEG, PNG or WebP image.");
  const bytes = Buffer.from(match[2], "base64");
  if (bytes.length > 3145728) throw Error("Photo exceeds 3 MB.");
  const header = bytes.toString("hex", 0, 12);
  if (
    !(match[1] === "jpeg"
      ? header.startsWith("ffd8ff")
      : match[1] === "png"
      ? header.startsWith("89504e470d0a1a0a")
      : /^52494646.{8}57454250/.test(header))
  )
    throw Error("Invalid photo.");
  return { ext: match[1], media: match[2] };
}

async function github(path, data, method = "POST") {
  const r = await fetch(
    "https://api.github.com/repos/ohana23/corner-of-the-internet/" + path,
    {
      method: data ? method : "GET",
      headers: {
        Authorization: "Bearer " + env.WRITE_GITHUB_TOKEN,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data),
    }
  );
  if (!r.ok)
    throw Error(
      "GitHub rejected " +
        path.split("?")[0] +
        " (" +
        r.status +
        "). Check the branch before retrying."
    );
  return r.json();
}

function articleId(url) {
  if (!/^\/w\/[a-z0-9]+(?:-[a-z0-9]+)*$/.test(url))
    throw Error("Check the article address.");
  return url.slice(3);
}

async function readJSON(path, sha) {
  const file = await github("contents/data/" + path + ".json?ref=" + sha);
  return JSON.parse(Buffer.from(file.content, "base64").toString());
}

async function catalog() {
  const { sha, commit } = await github("commits/master");
  return { sha, commit, posts: await readJSON("posts", sha) };
}

function photos(row) {
  return row.images || (row.image ? [row.image] : []);
}

async function loadArticle(url, sha, posts) {
  const id = articleId(url);
  const matches = posts.filter(p => p.url === url);
  if (matches.length !== 1 || matches[0].external !== false)
    throw Error("Check the website. This article is missing or ambiguous.");
  const article = await readJSON("posts/" + id, sha);
  if (article.url !== url || article.external !== false ||
      JSON.stringify(photos(matches[0])) !== JSON.stringify(photos(article)))
    throw Error("Check the article and its photos before continuing.");
  return article;
}

function assetPath(src) {
  if (!/^\/writing\/[a-z0-9-]+\.(png|jpeg|webp)$/.test(src))
    throw Error("Check the article photo.");
  return "public" + src;
}

async function library({ url, src }) {
  if (!webReady) throw Error("Connect GitHub publishing first.");
  if (src) {
    const asset = await github("contents/" + assetPath(src) + "?ref=master");
    const blob = asset.content ? asset : await github("git/blobs/" + asset.sha);
    return { src: "data:image/" + src.split(".").pop() + ";base64," + blob.content.replace(/\s/g, "") };
  }
  const { sha, posts } = await catalog();
  return url ? loadArticle(url, sha, posts) : posts;
}

// One request per original keeps multi-photo posts below the host's request limit.
// Sign the validated blob so clients cannot attach arbitrary Git objects.
function signature({ sha, ext, width, height }) {
  return createHmac("sha256", env.WRITE_SECRET)
    .update(JSON.stringify([sha, ext, width, height])).digest("hex");
}

async function stage(image) {
  if (!webReady) throw Error("Connect GitHub publishing first.");
  const file = photo(image);
  const { sha } = await github("git/blobs", { content: file.media, encoding: "base64" });
  const result = { sha, ext: file.ext, width: image.width, height: image.height };
  return { ...result, signature: signature(result) };
}

function validated(image) {
  if (!image.signature) return photo(image);
  if (image.signature !== signature(image)) throw Error("Invalid photo.");
  return image;
}

function digest(media) {
  const bytes = Buffer.from(media, "base64");
  return createHash("sha1").update("blob " + bytes.length + "\0").update(bytes).digest("hex");
}

function removeAssets(article, remaining, tree) {
  for (const { src } of photos(article)) {
    if (!remaining.some(p => photos(p).some(i => i.src === src)))
      tree.push({ path: assetPath(src), sha: null });
  }
}

async function website(input, simulate = false) {
  if (!simulate && !webReady) throw Error("Connect GitHub publishing first.");
  const { title, subtitle, body, editing } = input;
  const id = editing ? articleId(editing.url) : slug(title);
  if (!id || !title.trim() || !body.trim()) throw Error("Add a title and some text.");
  const images = photos(input);
  const files = images.map(validated);
  const url = "/w/" + id;
  const publicationId = randomBytes(16).toString("hex");
  const updated = new Date().toISOString();
  if (simulate) return { url, publicationId, updated };
  const { sha, commit, posts } = await catalog();
  const old = editing && await loadArticle(url, sha, posts);
  if (old && (!editing.publicationId || old.publicationId !== editing.publicationId))
    throw Error("Check Published. A newer version exists. Your draft is still saved.");
  if (!old && posts.some(p => p.url === url))
    throw Error("That title already exists. Choose another.");
  const article = {
    publicationId, title, subtitle, body, url, external: false, updated,
    firstPublished: old ? old.firstPublished || old.publishedAt : updated,
    publishedAt: old?.publishedAt || new Intl.DateTimeFormat("sv-SE", {
      timeZone: "America/New_York",
    }).format(new Date()),
  };
  const tree = [];
  const pictures = await Promise.all(files.map(async (file, i) => {
    const { width, height, alt = "", caption = "", position = 0 } = images[i];
    const blob = file.sha ? file : await github("git/blobs", {
      content: file.media, encoding: "base64",
    });
    const suffix = old || files.length > 1 ? "-" + publicationId + "-" + i : "";
    const src = "/writing/" + id + suffix + "." + file.ext;
    return { src, width, height, alt, caption, position, hash: blob.sha };
  }));
  if (pictures.length) {
    article.image = pictures[0];
    article.images = pictures;
    for (const pic of pictures) tree.push({ path: assetPath(pic.src), sha: pic.hash });
  }
  const { body: ignored, ...metadata } = article;
  const next = old ? posts.map(p => p.url === url ? metadata : p) : [metadata, ...posts];
  if (old) removeAssets(old, next, tree);
  tree.push(
    { path: "data/posts.json", content: JSON.stringify(next, null, 2) + "\n" },
    { path: "data/posts/" + id + ".json", content: JSON.stringify(article, null, 2) + "\n" }
  );
  await commitTree(sha, commit, tree, (old ? "Update " : "Publish ") + title);
  return { url, publicationId, updated, firstPublished: article.firstPublished, publishedAt: article.publishedAt };
}

async function commitTree(sha, commit, tree, message) {
  const next = await github("git/trees", {
    base_tree: commit.tree.sha,
    tree: tree.map((entry) => ({ mode: "100644", type: "blob", ...entry })),
  });
  const revision = await github("git/commits", {
    message,
    tree: next.sha,
    parents: [sha],
  });
  await github(
    "git/refs/heads/master",
    { sha: revision.sha, force: false },
    "PATCH"
  );
}

async function removeWebsite(input, unpublish) {
  if (!webReady) throw Error("Connect GitHub publishing first.");
  const { url, title, subtitle, body, publicationId } = input;
  const id = articleId(url);
  const { sha, commit, posts } = await catalog();
  const article = await loadArticle(url, sha, posts);
  const images = photos(input);
  if (article.publicationId !== publicationId || article.title !== title ||
      article.subtitle !== subtitle || article.body !== body ||
      photos(article).length !== images.length)
    throw Error("Check the website. This copy differs from the published article.");

  await Promise.all(photos(article).map(async ({ src }, i) => {
    const file = validated(images[i]);
    const asset = await github("contents/" + assetPath(src) + "?ref=" + sha);
    if (!src.startsWith("/writing/" + id + ".") && !src.startsWith("/writing/" + id + "-"))
      throw Error("Check the article photo. Its location has changed.");
    if (asset.sha !== (file.sha || digest(file.media)))
      throw Error("Check the article photo. Its contents have changed.");
  }));
  const remaining = posts.filter(p => p.url !== url);
  const tree = [
    { path: "data/posts.json", content: JSON.stringify(remaining, null, 2) + "\n" },
    { path: "data/posts/" + id + ".json", sha: null },
  ];
  removeAssets(article, remaining, tree);
  await commitTree(sha, commit, tree, (unpublish ? "Unpublish " : "Delete ") + title);
  return { removed: url };
}

const escape = (s) =>
  encodeURIComponent(s).replace(
    /[!'()*]/g,
    (c) => "%" + c.charCodeAt(0).toString(16).toUpperCase()
  );
async function xRequest(path, payload) {
  const url = "https://api.x.com/2/" + path;
  const params = {
    oauth_consumer_key: env.X_KEY,
    oauth_nonce: randomBytes(18).toString("hex"),
    oauth_signature_method: "HMAC-SHA1",
    oauth_timestamp: Math.floor(Date.now() / 1000),
    oauth_token: env.X_TOKEN,
    oauth_version: "1.0",
  };
  const query = Object.keys(params)
    .sort()
    .map((k) => k + "=" + escape(params[k]))
    .join("&");
  params.oauth_signature = createHmac(
    "sha1",
    escape(env.X_SECRET) + "&" + escape(env.X_TOKEN_SECRET)
  )
    .update(["POST", url, query].map(escape).join("&"))
    .digest("base64");
  const Authorization =
    "OAuth " +
    Object.entries(params)
      .map(([k, v]) => k + '="' + escape(v) + '"')
      .join(", ");
  const r = await fetch(url, {
    method: "POST",
    headers: { Authorization, "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const result = await r.json();
  if (!r.ok || !result.data?.id)
    throw Error(
      "X " + path + " failed (" + r.status + "). Check X before retrying."
    );
  return result.data.id;
}

async function tweet({ text, previous, image }, simulate = false) {
  if (!simulate && !xReady) throw Error("Connect X first.");
  if (
    !text.trim() ||
    weight(text) > 280 ||
    (previous && !/^\d+$/.test(previous))
  )
    throw Error("Check the post text and length.");
  const payload = { text };
  if (previous) payload.reply = { in_reply_to_tweet_id: previous };
  const file = photo(image);
  if (simulate) return { id: randomBytes(6).readUIntBE(0, 6).toString() };
  if (file)
    payload.media = {
      media_ids: [
        await xRequest("media/upload", {
          media: file.media,
          media_category: "tweet_image",
        }),
      ],
    };
  return { id: await xRequest("tweets", payload) };
}
module.exports = { library, stage, website, removeWebsite, tweet, webReady, xReady };
