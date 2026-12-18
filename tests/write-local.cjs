// Run after npm run build. No network or real credentials required.
const assert = require("node:assert/strict");
for (const key of Object.keys(process.env)) {
  if (/^(WRITE_|X_|VERCEL)/.test(key)) delete process.env[key];
}
process.env.NODE_ENV = "production";
let calls = 0;
global.fetch = async () => {
  calls++;
  throw Error("Unexpected outbound request");
};
const { getServerSideProps } = require("../.next/server/pages/write.js");
const handle = require("../.next/server/pages/api/write/[action].js").default;
const req = {
  method: "POST",
  cookies: {},
  socket: { remoteAddress: "::ffff:127.0.0.1" },
  headers: { host: "localhost:3000", origin: "http://localhost:3000" },
};
const res = {
  setHeader() {},
  status(code) {
    this.code = code;
    return this;
  },
  json(data) {
    return data;
  },
};
const props = () => getServerSideProps({ req, res }).props;
async function post(action, body, code = 200) {
  res.code = 200;
  const result = await handle({ ...req, query: { action }, body }, res);
  assert.equal(res.code, code);
  return result;
}
async function run() {
  assert.equal(props().access, false);
  process.env.WRITE_TEST = "1";
  assert(
    props().access && props().testing && props().webReady && props().xReady
  );
  assert.equal(
    (await post("test-website", { title: "Hello there", body: "test" })).url,
    "/w/hello-there"
  );
  const { id } = await post("test-tweet", { text: "first" });
  assert.match(id, /^\d+$/);
  await post("test-tweet", { text: "next", previous: id });
  await post("test-tweet", { text: "x".repeat(281) }, 400);
  await post("library", {}, 403);
  await post("photo", {}, 403);
  await post("website", {}, 403);
  await post("tweet", {}, 403);
  req.headers.origin = "https://example.com";
  await post("test-tweet", { text: "test" }, 403);
  req.headers.host = "www.dannyohana.com";
  assert(!props().access);
  req.headers.host = "127.0.0.1:3000";
  req.socket.remoteAddress = "192.168.0.2";
  assert(!props().access);
  req.socket.remoteAddress = "127.0.0.1";
  process.env.VERCEL = "1";
  assert(!props().access);
  assert.equal(calls, 0);
  console.log(
    "PASS — production gate, local simulation, external requests blocked"
  );
}
run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
