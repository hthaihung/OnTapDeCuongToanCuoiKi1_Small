// Safe JSON loader for static hosting (e.g. Cloudflare Pages).
// Validates HTTP status, Content-Type, and SPA HTML fallback BEFORE calling JSON.parse,
// preventing cryptic "Unexpected token '<', \"<!doctype \"... is not valid JSON" errors.

export class BankDataFetchError extends Error {
  readonly code: 'http' | 'html_fallback' | 'content_type' | 'access_redirect' | 'invalid_json' | 'invalid_shape' | 'network';
  readonly url: string;
  readonly status?: number;
  readonly contentType?: string;

  constructor(
    code: BankDataFetchError['code'],
    url: string,
    message: string,
    details?: { status?: number; contentType?: string }
  ) {
    super(message);
    this.name = 'BankDataFetchError';
    this.code = code;
    this.url = url;
    this.status = details?.status;
    this.contentType = details?.contentType;
  }
}

function isCloudflareAccessUrl(url: string): boolean {
  const lower = url.toLowerCase();
  return lower.includes('cloudflareaccess.com') || lower.includes('/cdn-cgi/access/');
}

function looksLikeHtml(text: string): boolean {
  const head = text.trimStart().slice(0, 64).toLowerCase();
  return head.startsWith('<!doctype') || head.startsWith('<html') || head.startsWith('<?xml');
}

function isJsonContentType(contentType: string): boolean {
  const lower = contentType.toLowerCase();
  return lower.includes('application/json') || lower.includes('+json') || lower.includes('text/json');
}

export async function fetchBankJson<T>(
  url: string,
  label: string,
  validate?: (data: unknown) => data is T
): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, {
      credentials: 'same-origin',
      headers: { Accept: 'application/json' },
    });
  } catch {
    throw new BankDataFetchError(
      'network',
      url,
      `Không thể kết nối để tải ${label} (${url}). Vui lòng kiểm tra mạng hoặc phiên đăng nhập Cloudflare Access.`
    );
  }

  if (res.redirected && isCloudflareAccessUrl(res.url)) {
    throw new BankDataFetchError(
      'access_redirect',
      url,
      `Phiên đăng nhập Cloudflare Access đã hết hạn hoặc bị chuyển hướng khi tải ${label}. Hãy tải lại trang và đăng nhập lại.`,
      { status: res.status }
    );
  }

  const contentType = res.headers.get('content-type') || '';

  if (res.status === 401 || res.status === 403) {
    throw new BankDataFetchError(
      'access_redirect',
      url,
      `Không có quyền truy cập ${label} (HTTP ${res.status}). Hãy đăng nhập Cloudflare Access và tải lại trang.`,
      { status: res.status, contentType }
    );
  }

  if (!res.ok) {
    throw new BankDataFetchError(
      'http',
      url,
      `Không tìm thấy hoặc không tải được ${label} (${url}, HTTP ${res.status}). Bản triển khai có thể đang thiếu thư mục bank-data/.`,
      { status: res.status, contentType }
    );
  }

  if (contentType.toLowerCase().includes('text/html')) {
    throw new BankDataFetchError(
      'html_fallback',
      url,
      `Máy chủ trả về trang HTML thay vì JSON khi tải ${label} (${url}, Content-Type: ${contentType || 'không có'}). Bản triển khai đang thiếu tệp bank-data/ nên bị SPA fallback chuyển về index.html — hãy build bằng "npm run build:cloudflare" trước khi triển khai.`,
      { status: res.status, contentType }
    );
  }

  if (!isJsonContentType(contentType)) {
    throw new BankDataFetchError(
      'content_type',
      url,
      `Định dạng phản hồi không hợp lệ khi tải ${label} (${url}, Content-Type: ${contentType || 'trống'}). Mong đợi application/json.`,
      { status: res.status, contentType }
    );
  }

  const rawText = await res.text();
  if (looksLikeHtml(rawText)) {
    throw new BankDataFetchError(
      'html_fallback',
      url,
      `Nội dung nhận được cho ${label} (${url}) là HTML thay vì JSON (SPA fallback). Hãy build bằng "npm run build:cloudflare" để kèm thư mục bank-data/ và bank-media/.`,
      { status: res.status, contentType }
    );
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new BankDataFetchError(
      'invalid_json',
      url,
      `Tệp dữ liệu ${label} (${url}) không phải JSON hợp lệ hoặc đã bị cắt giữa chừng.`,
      { status: res.status, contentType }
    );
  }

  if (validate && !validate(parsed)) {
    throw new BankDataFetchError(
      'invalid_shape',
      url,
      `Cấu trúc dữ liệu của ${label} (${url}) không đúng định dạng ngân hàng đề gốc.`,
      { status: res.status, contentType }
    );
  }

  return parsed as T;
}

export function isBankManifest(data: unknown): data is {
  shards: { id: string; file: string; count: number }[];
} {
  if (typeof data !== 'object' || data === null) return false;
  const obj = data as Record<string, unknown>;
  return (
    Array.isArray(obj.shards) &&
    obj.shards.every(
      (s) =>
        typeof s === 'object' &&
        s !== null &&
        typeof (s as Record<string, unknown>).id === 'string' &&
        typeof (s as Record<string, unknown>).file === 'string'
    )
  );
}

export function isBankRecordArray(data: unknown): boolean {
  return (
    Array.isArray(data) &&
    data.every((r) => typeof r === 'object' && r !== null && typeof (r as Record<string, unknown>).id === 'string')
  );
}
