# Write

Open `/write` on the canonical site host. Website posts and X posts are separate actions. A title is optional for X. Review shows the article template or an editable thread. Use the X preview for **Publish to both**, which commits the website first and then posts to X. An accepted commit still needs a successful production deployment.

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

The editor checks GitHub user ID 14277557 and signs a 30-day HTTP-only cookie. Use a separate OAuth app and `http://localhost:3000` for local testing. Leave publishing keys unset to test sign-in and review without posting. All environments with real credentials target the real master branch and X account. The master branch must permit direct writes and deploy automatically. Merge the editor before attempting a website post.

## Writing

- Drafts autosave in this browser's IndexedDB. They remain on this device after sign-out. Clearing site data removes drafts and local publishing progress. Use a trusted device. Opening the editor requires a connection.
- Blank lines separate paragraphs. Use **Bold** or *Italic* on a selection, or type Markdown emphasis and `## ` headings. Review renders the formatting.
- Drop, paste or pick one JPEG, PNG or WebP up to 3 MB. The original file, including embedded location metadata if present, becomes public on website publication. Remove sensitive metadata before choosing a photo. The caption and alt fields apply to the website. Choose its paragraph position and attach or detach it on the X preview separately.
- The X preview starts from the body alone. Editing the body rebuilds the thread. Counts are estimates for complex emoji and links. X can reject individual posts. Publishing uses paid requests, and posts containing URLs may cost more.
- Each accepted reply ID is saved locally. If a request times out, check X before resuming. A post may have succeeded without returning its ID. A partially published thread cannot be rolled back by the editor.
- Articles use `/w/<slug>`. Existing titles with the same slug are protected from overwrites. For corrections to published articles, edit their files in GitHub.

## Checks

Run `node tests/write.cjs` for mocked publishing, session, and thread tests, then `npm run build`. The tests use fake credentials and intercept outbound calls.
