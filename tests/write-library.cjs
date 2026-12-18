const assert = require("node:assert/strict");
const { entries, resume, destinations } = require("../lib/write/library");

const blank = {
  id: "empty",
  title: "",
  subtitle: "",
  body: "",
  sent: [],
  url: null,
};
const draft = { ...blank, id: "draft", body: "A thought" };
const photo = { ...blank, id: "photo", image: { src: "photo" } };
const web = { ...draft, id: "web", url: "/w/thought" };
const x = { ...draft, id: "x", posts: ["A thought"], sent: ["123"] };
const both = { ...x, id: "both", url: web.url };
const paused = { ...x, id: "paused", posts: ["A thought", "A follow-up"] };
const rows = [web, x, both, paused, blank, draft, photo];

assert.deepEqual(entries(rows, "drafts"), [draft, photo]);
assert.deepEqual(entries(rows, "published"), [web, x, both, paused]);
assert.equal(destinations(paused), "X paused · 1/2");
assert.equal(destinations(both), "Website · X");
assert.equal(resume(rows, () => blank)[0], draft);
assert.deepEqual(
  resume([web, x], () => blank),
  [blank, web, x]
);
const duplicate = { ...both, id: "copy", url: null, sent: [] };
assert.deepEqual(entries([duplicate, both], "drafts"), [duplicate]);
console.log(
  "PASS — drafts, publications, paused threads, duplicates and reopen"
);
