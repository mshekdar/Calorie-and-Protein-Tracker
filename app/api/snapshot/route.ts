import { NextResponse } from 'next/server';
import { downloadWorkbook, WorkbookFetchError } from '@/lib/onedrive';
import { parseWorkbook, SyncError } from '@/lib/parseWorkbook';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const NO_STORE = { 'Cache-Control': 'no-store, max-age=0' };

/**
 * GET /api/snapshot
 * Fetches the live OneDrive workbook server-side, parses it and returns the typed Snapshot.
 * Read-only: no query parameters, no raw workbook passthrough, no caching.
 */
export async function GET(): Promise<NextResponse> {
  const shareUrl = process.env.SHARE_URL?.trim();
  if (!shareUrl) {
    return NextResponse.json(
      { error: 'Server is not configured: SHARE_URL is missing.' },
      { status: 500, headers: NO_STORE },
    );
  }

  try {
    const download = await downloadWorkbook(shareUrl);
    const snapshot = parseWorkbook(download.buffer, {
      fetchedAt: new Date().toISOString(),
      fileName: download.fileName,
    });
    return NextResponse.json({ snapshot }, { headers: NO_STORE });
  } catch (err) {
    if (err instanceof WorkbookFetchError || err instanceof SyncError) {
      console.error('[api/snapshot]', err.name, err.message);
      return NextResponse.json(
        { error: err.message },
        { status: err instanceof SyncError ? 422 : 502, headers: NO_STORE },
      );
    }
    console.error('[api/snapshot] unexpected error', err);
    return NextResponse.json(
      { error: 'Unexpected error while reading the workbook.' },
      { status: 500, headers: NO_STORE },
    );
  }
}
