import { useEffect, useState } from "react";

export default function Deployment({ url, revision }) {
  const [state, setState] = useState("checking");
  const [attempt, retry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    let timer, timeout;
    const deadline = Date.now() + 120000;
    async function check() {
      const request = new AbortController();
      const cancel = () => request.abort();
      controller.signal.addEventListener("abort", cancel);
      timeout = setTimeout(cancel, 9000);
      try {
        const response = await fetch(url + "?revision=" + revision, {
          cache: "no-store", signal: request.signal, redirect: "error",
        });
        if (response.ok) {
          const page = new DOMParser().parseFromString(await response.text(), "text/html");
          if (page.querySelector('meta[name="article-revision"]')?.content === revision) {
            if (!controller.signal.aborted) setState("live");
            return;
          }
        }
      } catch {
        // A deployment may temporarily be unreachable.
      } finally {
        clearTimeout(timeout);
        controller.signal.removeEventListener("abort", cancel);
      }
      if (controller.signal.aborted) return;
      if (Date.now() >= deadline) setState("waiting");
      else timer = setTimeout(check, 5000);
    }
    check();
    return () => {
      controller.abort();
      clearTimeout(timeout);
      clearTimeout(timer);
    };
  }, [url, revision, attempt]);
  return (
    <p role="status">
      {state === "live" ? <>Live · <a href={url}>View article</a></> :
        state === "checking" ? "Saved to GitHub · Checking deployment…" :
        <>Saved to GitHub. This version isn’t confirmed live yet.{" "}
          <button onClick={() => { setState("checking"); retry(n => n + 1); }}>Check again</button>
        </>}
    </p>
  );
}
