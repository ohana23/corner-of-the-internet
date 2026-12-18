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

async function website({ title, subtitle, body, image }, simulate = false) {
  if (!simulate && !webReady) throw Error("Connect GitHub publishing first.");
  const id = slug(title);
  if (!id || !body.trim()) throw Error("Add a title and some text.");
  const file = photo(image);
  if (simulate) return { url: "/w/" + id };
  const { sha, commit } = await github("commits/master");
  const index = await github("contents/data/posts.json?ref=" + sha);
  const posts = JSON.parse(Buffer.from(index.content, "base64").toString());
  const url = "/w/" + id;
  if (posts.some((p) => p.url === url))
    throw Error("That title already exists. Choose another.");
  const article = {
    publicationId: randomBytes(16).toString("hex"),
    title,
    subtitle,
    body,
    url,
    external: false,
    publishedAt: new Intl.DateTimeFormat("sv-SE", {
      timeZone: "America/New_York",
    }).format(new Date()),
  };
  const tree = [];
  if (file) {
    const blob = await github("git/blobs", {
      content: file.media,
      encoding: "base64",
    });
    const src = "/writing/" + id + "." + file.ext;
    tree.push({ path: "public" + src, sha: blob.sha });
    article.image = {
      src,
      width: image.width,
      height: image.height,
      alt: image.alt || "",
      caption: image.caption || "",
      position: Number(image.position) || 0,
    };
  }
  const { body: ignored, ...metadata } = article;
  tree.push(
    {
      path: "data/posts.json",
      content: JSON.stringify([metadata, ...posts], null, 2) + "\n",
    },
    {
      path: "data/posts/" + id + ".json",
      content: JSON.stringify(article, null, 2) + "\n",
    }
  );
  await commitTree(sha, commit, tree, "Publish " + title);
  return { url, publicationId: article.publicationId };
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

async function removeWebsite({ url, title, subtitle, body, image, publicationId }, unpublish) {
  if (!webReady) throw Error("Connect GitHub publishing first.");
  const id = slug(title);
  if (!id || url !== "/w/" + id) throw Error("Check the article address.");
  const { sha, commit } = await github("commits/master");
  const index = await github("contents/data/posts.json?ref=" + sha);
  const posts = JSON.parse(Buffer.from(index.content, "base64").toString());
  const matches = posts.filter((post) => post.url === url);
  if (matches.length !== 1 || matches[0].external !== false)
    throw Error("Check the website. This article is missing or ambiguous.");
  const path = "data/posts/" + id + ".json";
  const stored = await github("contents/" + path + "?ref=" + sha);
  const article = JSON.parse(Buffer.from(stored.content, "base64").toString());
  // Older posts predate publication IDs. Always check the saved copy too.
  if (
    article.url !== url || article.external !== false ||
    article.publicationId !== publicationId ||
    article.title !== title || article.subtitle !== subtitle ||
    article.body !== body || !!article.image !== !!image ||
    matches[0].image?.src !== article.image?.src
  ) throw Error("Check the website. This copy differs from the published article.");

  const remaining = posts.filter((post) => post.url !== url);
  const tree = [
    { path: "data/posts.json", content: JSON.stringify(remaining, null, 2) + "\n" },
    { path, sha: null },
  ];
  if (image) {
    const file = photo(image);
    const src = "/writing/" + id + "." + file.ext;
    if (article.image.src !== src)
      throw Error("Check the article photo. Its location has changed.");
    const asset = await github("contents/public" + src + "?ref=" + sha);
    const bytes = Buffer.from(file.media, "base64");
    const expected = createHash("sha1").update("blob " + bytes.length + "\0").update(bytes).digest("hex");
    if (asset.sha !== expected)
      throw Error("Check the article photo. Its contents have changed.");
    if (!remaining.some((post) => post.image?.src === src))
      tree.push({ path: "public" + src, sha: null });
  }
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
module.exports = { website, removeWebsite, tweet, webReady, xReady };
