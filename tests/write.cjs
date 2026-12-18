const assert = require("assert").strict;
const crypto = require("crypto");
Object.assign(process.env, {
  WRITE_ORIGIN: "https://www.dannyohana.com",
  WRITE_SECRET: crypto.randomBytes(32).toString("hex"),
  WRITE_CLIENT_ID: "client",
  WRITE_CLIENT_SECRET: "secret",
  WRITE_GITHUB_TOKEN: "mock",
  X_KEY: "key",
  X_SECRET: "secret",
  X_TOKEN: "token",
  X_TOKEN_SECRET: "token_secret",
});
const { thread, weight, slug } = require("../lib/write/text");
const { website, tweet } = require("../lib/write/publish");
const { login, authorized } = require("../lib/write/auth");

async function main() {
  assert.equal(slug("Danny’s Café!"), "dannys-cafe");
  assert.deepEqual(thread("Hello"), ["Hello"]);
  assert.deepEqual(thread("x".repeat(279) + "\n\nAnother paragraph."), [
    "x".repeat(279),
    "Another paragraph.",
  ]);
  for (const body of [
    "First sentence. ".repeat(80),
    "abc ".repeat(200),
    "🤔".repeat(302),
    "漢".repeat(420),
  ]) {
    const posts = thread(body);
    assert(posts.every((t) => weight(t) <= 280 && t.length));
    assert.equal(posts.join("").replace(/\s/g, ""), body.replace(/\s/g, ""));
  }
  assert.equal(weight("https://example.org/" + "x".repeat(400)), 23);
  let cookie, redirect, code;
  const res = {
    setHeader(_, v) {
      cookie = v.split(";")[0].split("=")[1];
    },
    redirect(v) {
      redirect = v;
    },
    status(v) {
      code = v;
      return this;
    },
    send() {},
    end() {},
  };
  const req = { query: { action: "login" }, cookies: {} };
  assert(!authorized(req));
  for (const id of [1234, 14277557]) {
    await login(req, res);
    req.cookies["__Host-write"] = cookie;
    const state = new URL(redirect).searchParams.get("state");
    global.fetch = async (url) => ({
      json: async () =>
        url.endsWith("user") ? { id } : { access_token: "test" },
    });
    await login({ ...req, query: { state, code: "abc" } }, res);
    req.cookies["__Host-write"] = cookie;
    if (id === 1234) {
      assert.equal(code, 403);
      assert(!authorized(req));
    } else assert(authorized(req));
  }
  req.cookies["__Host-write"] += "a";
  assert(!authorized(req));
  const image = {
    src: "data:image/png;base64,iVBORw0KGgo=",
    height: 1,
    width: 1,
  };
  const requests = [];
  const mock = (responses) => async (url, opts) => {
    assert(responses.length, "Unexpected fetch");
    requests.push({ url, opts, data: opts.body && JSON.parse(opts.body) });
    return { ok: true, json: async () => responses.shift() };
  };
  const head = { sha: "start", commit: { tree: { sha: "root" } } };
  const index = (rows) => ({
    content: Buffer.from(JSON.stringify(rows)).toString("base64"),
  });
  global.fetch = mock([
    head,
    index([]),
    { sha: "photo" },
    { sha: "tree" },
    { sha: "revision" },
    {},
  ]);
  const draft = { title: "A thought", subtitle: "", body: "Some text", image };
  assert.deepEqual(await website(draft), { url: "/w/a-thought" });
  assert.equal(requests[2].data.content, image.src.split(",")[1]);
  assert.equal(requests[3].data.tree.length, 3);
  assert.equal(requests[3].data.base_tree, "root");
  assert.deepEqual(requests[5].data, { sha: "revision", force: false });
  global.fetch = mock([head, index([{ url: "/w/a-thought" }])]);
  await assert.rejects(website(draft), /already exists/);
  global.fetch = mock([]);
  await assert.rejects(
    website({
      ...draft,
      image: { ...image, src: "data:image/svg+xml;base64,QQ==" },
    }),
    /Choose/
  );
  requests.length = 0;
  global.fetch = mock([
    { data: { id: "9" } },
    { data: { id: "10" } },
    { data: { id: "11" } },
  ]);
  const first = await tweet({ text: "First", image });
  await tweet({ text: "Second", previous: first.id });
  assert.deepEqual(requests[1].data, {
    text: "First",
    media: { media_ids: ["9"] },
  });
  assert.deepEqual(requests[2].data, {
    text: "Second",
    reply: { in_reply_to_tweet_id: "10" },
  });
  assert(requests[2].opts.headers.Authorization.startsWith("OAuth "));
  await assert.rejects(tweet({ text: "y".repeat(281) }), /length/);
  console.log(
    "PASS — sign-in, sessions, splitting, original photo, Git commit, duplicate prevention, X replies"
  );
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
