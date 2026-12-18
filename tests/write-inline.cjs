const assert = require("node:assert/strict");
const { safeUrl, runs, serialize, forThread } = require("../lib/write/inline");

for (const bad of ["javascript:alert(1)", "data:text/html,x", "//example.com", "https://a:b@example.com", "not a URL"])
  assert.equal(safeUrl(bad), "");
const href = safeUrl("https://example.com/a(b)?x=1&y=2");
assert.equal(href, "https://example.com/a%28b%29?x=1&y=2");
const text = data => ({ nodeType: 3, data });
const el = (nodeName, ...childNodes) => ({ nodeName, childNodes });
const link = { ...el("A", el("STRONG", text("Read")), text(" [more]")), getAttribute: () => href };
const body = serialize(el("DIV",
  el("P", text("Try "), link, text(".")),
  el("P", el("I", text("Next")), text(" * 2"))
));
const [one, two] = body.split("\n\n");
assert.deepEqual(runs(one), [
  { text: "Try ", mask: 0 },
  { text: "Read", mask: 2, href },
  { text: " ", mask: 0, href },
  { text: "[", mask: 0, href },
  { text: "more", mask: 0, href },
  { text: "]", mask: 0, href },
  { text: ".", mask: 0 },
]);
assert.equal(runs(two)[0].mask, 1);
assert.equal(forThread(body), "Try Read [more] " + href + ".\n\nNext * 2");
assert.equal(forThread("## Hello\n\n**Bold** and *italic*"), "Hello\n\nBold and italic");
assert.equal(runs("**bold***italic*")[1].mask, 1);
assert.equal(runs("***both***")[0].mask, 3);
assert.equal(runs("[bad](javascript:alert(1))").some(run => run.href), false);
console.log("PASS — linked text, mixed styles, escaping, unsafe URLs and X output");
