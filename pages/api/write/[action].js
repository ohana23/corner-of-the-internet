import {
  authorized,
  configured,
  login,
  origin,
  set,
} from "../../../lib/write/auth";
import { website, tweet } from "../../../lib/write/publish";

export const config = { api: { bodyParser: { sizeLimit: "4.4mb" } } };

export default async function handle(req, res) {
  res.setHeader("Cache-Control", "private, no-store");
  res.setHeader("Referrer-Policy", "no-referrer");
  const { action } = req.query;
  if (!configured)
    return res.status(503).json({ error: "Set up the private editor first." });
  try {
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
