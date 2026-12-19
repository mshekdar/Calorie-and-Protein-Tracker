const UA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

const REQUEST_TIMEOUT_MS = 20_000;
const MAX_ATTEMPTS = 3;
const MAX_REDIRECTS = 6;

/** A failure to obtain the workbook bytes. Messages are safe to show to the client. */
export class WorkbookFetchError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'WorkbookFetchError';
  }
}

export interface WorkbookDownload {
  buffer: Buffer;
  fileName: string | null;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** Node fetch with timeout. cache: 'no-store' also opts out of Next.js fetch caching. */
function request(url: string, init: RequestInit = {}): Promise<Response> {
  return fetch(url, {
    ...init,
    cache: 'no-store',
    redirect: 'manual',
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    headers: {
      'user-agent': UA,
      ...(init.headers ?? {}),
    },
  });
}

function collectCookies(res: Response, jar: Map<string, string>): void {
  const headers = res.headers as Headers & { getSetCookie?: () => string[] };
  const cookies = headers.getSetCookie?.() ?? [];
  if (cookies.length === 0) return;
  for (const c of cookies) {
    const [kv] = c.split(';');
    const i = kv.indexOf('=');
    if (i <= 0) continue;
    jar.set(kv.slice(0, i).trim(), kv.slice(i + 1).trim());
  }
}

function cookieHeader(jar: Map<string, string>): string {
  return [...jar.entries()].map(([k, v]) => `${k}=${v}`).join('; ');
}

function parseFileName(res: Response): string | null {
  const cd = res.headers.get('content-disposition');
  if (!cd) return null;
  const star = cd.match(/filename\*\s*=\s*(?:UTF-8'')?([^;]+)/i);
  if (star?.[1]) {
    try {
      return decodeURIComponent(star[1].trim().replace(/^"|"$/g, ''));
    } catch {
      return star[1].trim().replace(/^"|"$/g, '');
    }
  }
  const plain = cd.match(/filename\s*=\s*"?([^";]+)"?/i);
  return plain?.[1]?.trim() || null;
}

/**
 * The share short link redirects to an onedrive.live.com URL, which redirects to a
 * Doc.aspx URL (setting FedAuth on the way). Doc.aspx is the HTML viewer; the same
 * item's bytes come from the sibling download.aspx?UniqueId=<guid> endpoint using that cookie.
 */
function downloadUrlFromDocPage(docUrl: URL): string | null {
  const m = docUrl.pathname.match(/^(\/personal\/[^/]+)\/_layouts\/15\/Doc\.aspx$/i);
  const sourcedoc = docUrl.searchParams.get('sourcedoc');
  if (!m || !sourcedoc) return null;
  const guid = sourcedoc.replace(/[{}]/g, '').trim();
  if (!/^[0-9a-f-]{36}$/i.test(guid)) return null;
  return `${docUrl.origin}${m[1]}/_layouts/15/download.aspx?UniqueId=${encodeURIComponent(guid)}&Translate=false`;
}

async function downloadOnce(shareUrl: string): Promise<WorkbookDownload> {
  const jar = new Map<string, string>();
  let current = shareUrl;
  let downloadUrl: string | null = null;

  for (let hop = 0; hop < MAX_REDIRECTS; hop += 1) {
    const res = await request(current, jar.size ? { headers: { cookie: cookieHeader(jar) } } : {});
    collectCookies(res, jar);

    // A direct binary answer is possible if the link already points at the download endpoint.
    const contentType = res.headers.get('content-type') ?? '';
    if (res.status === 200 && contentType.includes('spreadsheetml')) {
      const buffer = Buffer.from(await res.arrayBuffer());
      return { buffer, fileName: parseFileName(res) };
    }

    if (res.status >= 500 || res.status === 429) {
      throw new WorkbookFetchError(`OneDrive returned HTTP ${res.status}.`);
    }

    const location = res.headers.get('location');
    if (res.status >= 300 && res.status < 400 && location) {
      const next = new URL(location, current);
      const path = next.pathname.toLowerCase();
      if (path.includes('download.aspx')) {
        downloadUrl = next.toString();
        break;
      }
      if (path.includes('doc.aspx')) {
        const derived = downloadUrlFromDocPage(next);
        if (!derived) {
          throw new WorkbookFetchError('OneDrive returned an unexpected document link.');
        }
        downloadUrl = derived;
        break;
      }
      if (next.hostname === 'login.live.com' || next.hostname === 'login.microsoftonline.com') {
        throw new WorkbookFetchError('The OneDrive link now requires a Microsoft sign-in. Update SHARE_URL with a fresh share link.');
      }
      current = next.toString();
      continue;
    }

    if (res.status === 401 || res.status === 403) {
      throw new WorkbookFetchError('OneDrive denied access. The share link may have expired or been revoked.');
    }
    if (res.status === 404) {
      throw new WorkbookFetchError('OneDrive could not find the workbook. The share link may have been removed.');
    }
    throw new WorkbookFetchError(`OneDrive responded with an unexpected HTTP ${res.status}.`);
  }

  if (!downloadUrl) {
    throw new WorkbookFetchError('OneDrive did not redirect to a downloadable workbook.');
  }

  const res = await request(downloadUrl, { headers: { cookie: cookieHeader(jar) } });
  if (res.status >= 500 || res.status === 429) {
    throw new WorkbookFetchError(`OneDrive returned HTTP ${res.status}.`);
  }
  if (res.status === 401 || res.status === 403) {
    throw new WorkbookFetchError('OneDrive denied the download. The share link may have expired or been revoked.');
  }
  if (res.status !== 200) {
    throw new WorkbookFetchError(`OneDrive returned HTTP ${res.status} for the download.`);
  }
  const contentType = res.headers.get('content-type') ?? '';
  if (contentType.includes('text/html') || contentType.includes('application/json')) {
    throw new WorkbookFetchError('OneDrive returned a web page instead of the workbook. The share link may have expired.');
  }
  const buffer = Buffer.from(await res.arrayBuffer());
  if (buffer.length < 4 || buffer[0] !== 0x50 || buffer[1] !== 0x4b) {
    throw new WorkbookFetchError('The file returned by OneDrive is not an Excel workbook (.xlsx).');
  }
  return { buffer, fileName: parseFileName(res) };
}

/**
 * Downloads the live workbook from a OneDrive share link, without any Microsoft sign-in.
 * Retries transient 5xx/429 and network failures up to 3 times with backoff.
 */
export async function downloadWorkbook(shareUrl: string): Promise<WorkbookDownload> {
  let parsed: URL;
  try {
    parsed = new URL(shareUrl);
  } catch {
    throw new WorkbookFetchError('SHARE_URL is not a valid URL.');
  }
  if (parsed.protocol !== 'https:') {
    throw new WorkbookFetchError('SHARE_URL must be an https:// link.');
  }

  let lastError: WorkbookFetchError | null = null;
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
    try {
      return await downloadOnce(shareUrl);
    } catch (err) {
      const wrapped =
        err instanceof WorkbookFetchError
          ? err
          : new WorkbookFetchError('Could not reach OneDrive. Check the server network and try again.');
      lastError = wrapped;
      // 4xx-style problems (expired link, wrong file) will not fix themselves on retry.
      if (!/HTTP 5\d\d|HTTP 429|Could not reach OneDrive/.test(wrapped.message)) {
        throw wrapped;
      }
      if (attempt < MAX_ATTEMPTS) await sleep(800 * attempt);
    }
  }
  throw lastError ?? new WorkbookFetchError('Could not download the workbook from OneDrive.');
}
