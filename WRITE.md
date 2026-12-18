# Write

Open `/write` on the canonical site host. Website posts and X posts are separate actions. A title is optional for X. Review shows the article template or an editable thread. Use the X preview for **Publish to both**, which commits the website first and then posts to X. The editor checks the article’s revision for up to two minutes after GitHub accepts the commit. If it is still pending, use **Check again**.

## Test on your Mac

With no sign-in settings, `npm run dev` opens a local test editor at [localhost:3000/write](http://localhost:3000/write). To use the production build, stop the dev server and run

```sh
npm run build
WRITE_TEST=1 npm start -- -H 127.0.0.1
```

Open [127.0.0.1:3000/write](http://127.0.0.1:3000/write). Confirm the **Local test** label before trying Publish. Write several paragraphs, attach a photo, reload to check autosave, then review Website and X and try Publish to both. Test drafts are isolated from normal drafts and are specific to the browser and hostname. Local test requests validate the inputs and return simulated results without contacting GitHub or X for publishing. They cannot verify deployment, API permissions, billing or live media handling.

To include real sign-in, register a separate GitHub OAuth app with callback `http://127.0.0.1:3000/api/write/callback`. Put the four sign-in settings below in `.env.local`, using `WRITE_ORIGIN=http://127.0.0.1:3000`. Leave all publishing keys unset. Restart the production build with the same WRITE_TEST command. GitHub sign-in is required when configured. Keep WRITE_TEST off hosted deployments. A regular production build without credentials displays the private setup screen.

## One-time setup

Use Node 22. Store these values in the host's server environment or in ignored `.env.local` for development. Keep publishing credentials off untrusted previews. Never prefix them with NEXT_PUBLIC_. Redeploy after setting variables.

| Variable | Value |
| --- | --- |
| WRITE_ORIGIN | Canonical origin without a trailing slash, e.g. https://www.dannyohana.com |
| WRITE_SECRET | Random value generated with `openssl rand -hex 32`. Rotating it invalidates all sessions. |
| WRITE_CLIENT_ID, WRITE_CLIENT_SECRET | Credentials for a [GitHub OAuth app](https://github.com/settings/applications/new). Set its callback to the exact origin followed by `/api/write/callback`. |
| WRITE_GITHUB_TOKEN | [Fine-grained token](https://github.com/settings/personal-access-tokens/new) limited to ohana23/corner-of-the-internet with Contents read and write. |
| X_KEY, X_SECRET | Consumer key and secret of a [developer app](https://console.x.com/) with read and write access. |
| X_TOKEN, X_TOKEN_SECRET | OAuth 1.0a user token and secret for the intended posting account. Generate after granting write access. Enable API billing before posting. |

The editor checks GitHub user ID 14277557 and signs a 30-day HTTP-only cookie. Use a separate OAuth app and `http://localhost:3000` for local testing. Leave publishing keys unset to test sign-in and review without posting. Outside local test mode, all environments with real credentials target the real master branch and X account. The master branch must permit direct writes and deploy automatically. Merge the editor before attempting a website post.

## Writing

- Drafts autosave in this browser's IndexedDB. They remain on this device after sign-out. Clearing site data removes drafts and local publishing progress. Use a trusted device. Opening the editor requires a connection.
- Blank lines separate paragraphs. Use **Bold** or *Italic* on a selection, or type Markdown emphasis and `## ` headings. Review renders the formatting.
- Place the cursor in the body and paste or pick photos, or drop them between words. Each JPEG, PNG or WebP can be up to 3 MB. The original file, including embedded location metadata if present, becomes public on website publication. Remove sensitive metadata before choosing a photo. The caption and alt fields apply to the website. The X preview lets you attach or detach the first photo.
- The X preview starts from the body alone. Editing the body rebuilds the thread. Counts are estimates for complex emoji and links. X can reject individual posts. Publishing uses paid requests, and posts containing URLs may cost more.
- Each accepted reply ID is saved locally. If a request times out, check X before resuming. A post may have succeeded without returning its ID. A partially published thread cannot be rolled back by the editor.
- Articles use `/w/<slug>`. Existing titles with the same slug are protected from overwrites. From **Published**, choose an article and **Edit article**. Review and publish changes to keep its URL and publication date. Revisions stay in local drafts until published. If another device publishes a revision first, the editor blocks the stale update.
- Published loads website articles from GitHub. Custom pages and Substack entries link to their originals. X history remains local. Use **Website** to go home or **Account** to sign out.

## Checks

Run `node tests/write.cjs` for mocked publishing, session, and thread tests, then `npm run build` and `node tests/write-local.cjs`. The tests use fake credentials and intercept outbound calls.
