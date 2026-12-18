import {
  authorized,
  localTest,
  configured,
  login,
  origin,
  set,
} from "../../../lib/write/auth";
import { website, tweet, removeWebsite, library, stage } from "../../../lib/write/publish";

export const config = { api: { bodyParser: { sizeLimit: "4.4mb" } } };

export default async function handle(req, res) {
  res.setHeader("Cache-Control", "private, no-store");
  res.setHeader("Referrer-Policy", "no-referrer");
  const { action } = req.query;
  const testing = localTest(req);
  if (!configured && !testing)
    return res.status(503).json({ error: "Set up the private editor first." });
  try {
    if (testing && req.method === "POST" && action !== "logout") {
      if (
        req.headers.origin !== "http://" + req.headers.host ||
        (configured && !authorized(req))
      )
        return res.status(403).json({ error: "Local test access denied." });
      if (action !== "test-website" && action !== "test-tweet")
        return res
          .status(403)
          .json({ error: "Live publishing is disabled in test mode." });
      const simulate = action === "test-website" ? website : tweet;
      return res.json(await simulate(req.body, true));
    }
    if (!configured || (process.env.WRITE_TEST === "1" && !testing))
      return res.status(403).json({ error: "Local test access denied." });
    if (req.method === "GET" && ["login", "callback"].includes(action))
      return await login(req, res);
    if (
      req.method !== "POST" ||
      req.headers.origin !== origin ||
      !authorized(req)
    )
      return res.status(403).json({ error: "Sign in again to publish." });
    if (action === "logout") {
      set(res, "", 0);
      return res.redirect(303, "/write");
    }
    if (action === "library") return res.json(await library(req.body));
    if (action === "photo") return res.json(await stage(req.body));
    if (action === "unpublish" || action === "delete-website")
      return res.json(await removeWebsite(req.body, action === "unpublish"));
    if (action !== "website" && action !== "tweet")
      return res.status(404).end();
    return res.json(await (action === "website" ? website : tweet)(req.body));
  } catch (error) {
    const message =
      /^(GitHub |X |Check |Choose |Invalid photo|That title|Connect |Add |Photo exceeds)/.test(
        error.message
      )
        ? error.message
        : "Couldn’t confirm the request. Check the destination before retrying.";
    return res.status(400).json({ error: message });
  }
}
