# Read the OneDrive workbook through a server-side redeem fetch

The dashboard must always show what is currently in a personal OneDrive share link. Microsoft Graph's anonymous `/shares` endpoint returns `401` for this link, and OneDrive responses carry no CORS headers, so the browser cannot fetch it. A Next.js route handler downloads it server-side instead: the short link redirects to an `onedrive.live.com` redeem URL, visiting that URL yields a `FedAuth` cookie, and `download.aspx` then returns the `.xlsx`. No Microsoft sign-in or OAuth app is required, and the share link never leaves the server.

## Considered Options

- **Microsoft Graph anonymous shares API** — returned `401 InvalidAuthenticationToken` for this link; would have meant no proxy.
- **Browser-direct fetch** — blocked by missing CORS headers on OneDrive responses.
- **Mirroring the sheet to Google Sheets (published CSV)** — would add a second copy to maintain.

## Consequences

- The link works only while the OneDrive share stays active; if it is revoked or the token expires, `SHARE_URL` must be updated.
- OneDrive occasionally answers `503` on the download hop; the route retries the whole flow up to 3 times with backoff.
- Responses are parsed server-side and sent as JSON; the raw workbook is never exposed to the client.
