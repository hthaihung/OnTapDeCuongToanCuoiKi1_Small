import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  BankDataFetchError,
  fetchBankJson,
  isBankManifest,
  isBankRecordArray,
} from '../bankFetch';

function makeResponse(body: string, init: { status?: number; contentType?: string; url?: string; redirected?: boolean } = {}): Response {
  const headers = new Headers();
  if (init.contentType !== undefined) {
    headers.set('content-type', init.contentType);
  }
  const res = new Response(body, { status: init.status ?? 200, headers });
  if (init.redirected !== undefined) {
    Object.defineProperty(res, 'redirected', { value: init.redirected });
  }
  if (init.url !== undefined) {
    Object.defineProperty(res, 'url', { value: init.url });
  }
  return res;
}

describe('fetchBankJson (Cloudflare Pages SPA fallback & Content-Type guards)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('parses valid JSON with application/json Content-Type', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      makeResponse(JSON.stringify({ shards: [{ id: 'word', file: '/bank-data/word.json', count: 210 }] }), {
        status: 200,
        contentType: 'application/json; charset=utf-8',
      })
    );
    const data = await fetchBankJson('/bank-data/manifest.json', 'manifest', isBankManifest);
    expect(data.shards).toHaveLength(1);
    expect(data.shards[0].count).toBe(210);
  });

  it('catches Cloudflare Pages SPA fallback (HTTP 200 text/html) with clear Vietnamese error', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      makeResponse('<!doctype html><html><body>SPA</body></html>', {
        status: 200,
        contentType: 'text/html; charset=utf-8',
      })
    );
    await expect(fetchBankJson('/bank-data/manifest.json', 'manifest.json')).rejects.toMatchObject({
      name: 'BankDataFetchError',
      code: 'html_fallback',
    });
    try {
      await fetchBankJson('/bank-data/manifest.json', 'manifest.json');
    } catch (e) {
      expect((e as Error).message).toContain('build:cloudflare');
      expect((e as Error).message).not.toContain("Unexpected token '<'");
    }
  });

  it('catches HTML body even if Content-Type header is misconfigured as application/json', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async () =>
      makeResponse('<!doctype html><html></html>', {
        status: 200,
        contentType: 'application/json',
      })
    );
    await expect(fetchBankJson('/bank-data/word.json', 'word.json')).rejects.toBeInstanceOf(BankDataFetchError);
    await expect(fetchBankJson('/bank-data/word.json', 'word.json')).rejects.toMatchObject({ code: 'html_fallback' });
  });

  it('rejects non-JSON Content-Type and HTTP 404', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      makeResponse('plain text', { status: 200, contentType: 'text/plain' })
    );
    await expect(fetchBankJson('/bank-data/word.json', 'word.json')).rejects.toMatchObject({ code: 'content_type' });

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      makeResponse('Not found', { status: 404, contentType: 'text/plain' })
    );
    await expect(fetchBankJson('/bank-data/word.json', 'word.json')).rejects.toMatchObject({ code: 'http', status: 404 });
  });

  it('detects Cloudflare Access login redirect and 401/403', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      makeResponse('', {
        status: 200,
        contentType: 'text/html',
        redirected: true,
        url: 'https://team.cloudflareaccess.com/cdn-cgi/access/login/app',
      })
    );
    await expect(fetchBankJson('/bank-data/manifest.json', 'manifest.json')).rejects.toMatchObject({ code: 'access_redirect' });

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      makeResponse('Forbidden', { status: 403, contentType: 'text/plain' })
    );
    await expect(fetchBankJson('/bank-data/manifest.json', 'manifest.json')).rejects.toMatchObject({ code: 'access_redirect', status: 403 });
  });

  it('validates shard array shape cleanly', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      makeResponse(JSON.stringify({ wrong: true }), { status: 200, contentType: 'application/json' })
    );
    await expect(
      fetchBankJson('/bank-data/exam101.json', 'exam101.json', (d): d is { id: string }[] => isBankRecordArray(d))
    ).rejects.toMatchObject({ code: 'invalid_shape' });
  });
});
