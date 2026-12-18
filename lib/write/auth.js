const { randomBytes, createHmac, timingSafeEqual } = require("crypto");
const env = process.env;
const origin = env.WRITE_ORIGIN;
const owner = 14277557;
const cookie = origin?.startsWith("https://") ? "__Host-write" : "write";
const configured = Boolean(
  origin &&
    env.WRITE_SECRET?.length >= 32 &&
    env.WRITE_CLIENT_ID &&
    env.WRITE_CLIENT_SECRET
);

function sign(value) {
  return createHmac("sha256", env.WRITE_SECRET).update(value).digest("hex");
}

function set(res, value, seconds) {
  res.setHeader(
    "Set-Cookie",
    cookie +
      "=" +
      value +
      "; HttpOnly; SameSite=Lax; Path=/; Max-Age=" +
      seconds +
      (cookie.startsWith("__Host") ? "; Secure" : "")
  );
}

function authorized(req) {
  if (!configured) return false;
  const [expires, signature] = (req.cookies[cookie] || "").split(".");
  return (
    Number(expires) > Date.now() &&
    /^[a-f0-9]{64}$/.test(signature) &&
    timingSafeEqual(
      Buffer.from(signature),
      Buffer.from(sign("session:" + expires))
    )
  );
}

async function login(req, res) {
  const redirect_uri = origin + "/api/write/callback";
  if (req.query.action === "login") {
    const state = randomBytes(32).toString("hex");
    set(res, sign("state:" + state), 600);
    return res.redirect(
      "https://github.com/login/oauth/authorize?" +
        new URLSearchParams({
          client_id: env.WRITE_CLIENT_ID,
          redirect_uri,
          state,
        })
    );
  }
  const { state, code } = req.query;
  if (!state || !code || req.cookies[cookie] !== sign("state:" + state))
    return res.status(403).end();
  set(res, "", 0);
  const token = await fetch("https://github.com/login/oauth/access_token", {
    method: "POST",
    headers: { Accept: "application/json" },
    body: new URLSearchParams({
      client_id: env.WRITE_CLIENT_ID,
      client_secret: env.WRITE_CLIENT_SECRET,
      code,
      redirect_uri,
    }),
  }).then((r) => r.json());
  if (!token.access_token) return res.status(403).end();
  const user = await fetch("https://api.github.com/user", {
    headers: { Authorization: "Bearer " + token.access_token },
  }).then((r) => r.json());
  if (user.id !== owner) return res.status(403).send("Private editor");
  const expires = Date.now() + 2592000000;
  set(res, expires + "." + sign("session:" + expires), 2592000);
  return res.redirect("/write");
}
// Only a direct connection to a local Next process may simulate publishing.
function localTest(req) {
  if (
    env.VERCEL ||
    !(
      env.WRITE_TEST === "1" ||
      (process.env.NODE_ENV === "development" && !configured)
    )
  )
    return false;
  return (
    ["127.0.0.1", "::1", "::ffff:127.0.0.1"].includes(
      req.socket?.remoteAddress
    ) && /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(req.headers.host)
  );
}

module.exports = { localTest, authorized, configured, login, origin, set };
