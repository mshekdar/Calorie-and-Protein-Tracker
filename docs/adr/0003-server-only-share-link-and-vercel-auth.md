# Keep the share link server-side and protect every deployment

The GitHub repository is public and the workbook contains personal health data (weight, waist), so the OneDrive share link is never committed. It lives only in a server-side `SHARE_URL` environment variable (Vercel project env; a git-ignored `.env.local` for local development). Every deployment, including production, is protected with Vercel Authentication, which is free on the Hobby plan and covers the `/api/snapshot` route as well, so only Vercel accounts with project access can view the dashboard.

## Considered Options

- **Committing the link as a default** — would publish the share token in a public repo.
- **Leaving the deployment open** — anyone with the URL could read weight, waist and meal history.
- **Password Protection** — not available on Hobby; costs $20 per protected project on Pro.
- **Custom app passcode** — extra auth code to maintain when Vercel Authentication is built in.

## Consequences

- Local development needs a `.env.local` containing `SHARE_URL`; this file is git-ignored.
- Anyone who needs to view the app must have a Vercel account with access to the project.
