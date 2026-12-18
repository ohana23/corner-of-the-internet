const assert = require("node:assert/strict");
const {
  creationTime,
  entries,
  resume,
  destinations,
} = require("../lib/write/library");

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
rows.forEach((row, index) => {
  row.time = rows.length - index;
});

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

const older = { ...draft, createdAt: 10, time: 90 };
const newer = { ...photo, createdAt: 20, time: 30 };
assert.deepEqual(entries([older, newer], "drafts"), [newer, older]);
assert.deepEqual(entries([newer, older], "drafts"), [newer, older]);
assert.equal(resume([older, newer], () => blank)[0], older);
const oldArticle = { ...web, createdAt: 10, time: 150 };
const newArticle = { ...x, createdAt: 20, time: 45 };
assert.deepEqual(entries([oldArticle, newArticle], "published"), [
  newArticle,
  oldArticle,
]);
const migrated = { ...web, createdAt: creationTime(web), time: 250 };
assert.equal(creationTime(migrated), web.time);
assert.deepEqual(entries([migrated, newArticle], "published"), [
  newArticle,
  migrated,
]);
console.log("PASS — creation order, resume, and legacy timestamps");
