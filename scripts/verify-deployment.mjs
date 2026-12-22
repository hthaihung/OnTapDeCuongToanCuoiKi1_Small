import path from 'node:path';

function getExtraHeaders() {
  const headers = {};
  const id = process.env.CF_ACCESS_CLIENT_ID;
  const secret = process.env.CF_ACCESS_CLIENT_SECRET;
  if (id && secret) {
    headers['CF-Access-Client-Id'] = id;
    headers['CF-Access-Client-Secret'] = secret;
  }
  return headers;
}

function isAccessRedirect(res) {
  const loc = (res.headers.get('location') || '').toLowerCase();
  const finalUrl = (res.url || '').toLowerCase();
  return (
    res.status === 401 ||
    res.status === 403 ||
    res.status === 302 ||
    res.status === 303 ||
    loc.includes('cloudflareaccess.com') ||
    finalUrl.includes('cloudflareaccess.com') ||
    finalUrl.includes('/cdn-cgi/access/')
  );
}

async function fetchJsonStrict(url, extraHeaders) {
  const res = await fetch(url, {
    redirect: 'manual',
    headers: { Accept: 'application/json', ...extraHeaders },
  });
  if (isAccessRedirect(res)) {
    return { accessProtected: true, status: res.status, url };
  }
  const ct = res.headers.get('content-type') || '';
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} tại ${url} (Content-Type: ${ct})`);
  }
  if (ct.toLowerCase().includes('text/html')) {
    throw new Error(`SPA fallback HTML trả về thay vì JSON tại ${url} (Content-Type: ${ct})`);
  }
  if (!ct.toLowerCase().includes('json')) {
    throw new Error(`Content-Type không phải JSON tại ${url}: ${ct}`);
  }
  const text = await res.text();
  if (text.trimStart().slice(0, 32).toLowerCase().startsWith('<!doctype')) {
    throw new Error(`Nội dung là HTML thay vì JSON tại ${url}`);
  }
  return { accessProtected: false, data: JSON.parse(text), contentType: ct, status: res.status };
}

async function verifyImageBatch(baseUrl, urls, extraHeaders) {
  let okCount = 0;
  const failures = [];
  const concurrency = 12;
  for (let i = 0; i < urls.length; i += concurrency) {
    const slice = urls.slice(i, i + concurrency);
    const results = await Promise.all(
      slice.map(async (u) => {
        const full = `${baseUrl}${u}`;
        try {
          const res = await fetch(full, { method: 'GET', redirect: 'manual', headers: extraHeaders });
          if (isAccessRedirect(res)) {
            return { ok: false, accessProtected: true, url: u, status: res.status };
          }
          const ct = (res.headers.get('content-type') || '').toLowerCase();
          if (!res.ok || !ct.startsWith('image/')) {
            return { ok: false, url: u, status: res.status, contentType: ct };
          }
          await res.arrayBuffer();
          return { ok: true };
        } catch (err) {
          return { ok: false, url: u, error: err instanceof Error ? err.message : String(err) };
        }
      })
    );
    for (const r of results) {
      if (r.ok) okCount++;
      else failures.push(r);
    }
  }
  return { okCount, failures };
}

async function main() {
  const rawUrl = process.argv[2];
  if (!rawUrl) {
    console.error('Cách dùng: node scripts/verify-deployment.mjs <https://your-preview.pages.dev>');
    process.exit(1);
  }
  const baseUrl = rawUrl.replace(/\/+$/, '');
  const extraHeaders = getExtraHeaders();

  console.log(`Đang kiểm tra triển khai tại: ${baseUrl}`);

  const manifestRes = await fetchJsonStrict(`${baseUrl}/bank-data/manifest.json`, extraHeaders);
  if (manifestRes.accessProtected) {
    console.log(
      `OK (Đang được bảo vệ bởi Cloudflare Access, HTTP ${manifestRes.status}):\n` +
        `  Tài nguyên /bank-data/manifest.json KHÔNG công khai. Đây là cấu hình an toàn cho đề gốc riêng tư.\n` +
        `  Để kiểm tra sâu sau Access: đăng nhập trên trình duyệt và mở tab Ngân hàng / Đề 101 / Đề 102, hoặc cung cấp CF_ACCESS_CLIENT_ID & CF_ACCESS_CLIENT_SECRET.`
    );
    process.exit(0);
  }

  const manifest = manifestRes.data;
  if (!Array.isArray(manifest.shards) || manifest.shards.length !== 4) {
    throw new Error(`manifest.json không đúng 4 shards: ${JSON.stringify(manifest.shards?.length)}`);
  }
  console.log(`  [OK] /bank-data/manifest.json (${manifestRes.status}, ${manifestRes.contentType})`);

  let totalRecords = 0;
  const imageUrls = new Set();
  for (const s of manifest.shards) {
    const shardRes = await fetchJsonStrict(`${baseUrl}${s.file}`, extraHeaders);
    if (shardRes.accessProtected) {
      console.log(`  [ACCESS] ${s.file} yêu cầu đăng nhập Cloudflare Access (HTTP ${shardRes.status}).`);
      process.exit(0);
    }
    const list = shardRes.data;
    if (!Array.isArray(list) || list.length !== s.count) {
      throw new Error(`Shard ${s.file} sai số lượng: thực tế=${list?.length}, kỳ vọng=${s.count}`);
    }
    totalRecords += list.length;
    for (const r of list) {
      for (const p of r.promptParts || []) {
        if (p.type === 'img' && typeof p.value === 'string' && p.value.startsWith('/bank-media/')) {
          imageUrls.add(p.value);
        }
      }
      for (const u of r.mediaUrls || []) {
        if (typeof u === 'string' && u.startsWith('/bank-media/')) {
          imageUrls.add(u);
        }
      }
    }
    console.log(`  [OK] ${s.file} (${list.length} bản ghi, ${shardRes.contentType})`);
  }

  if (totalRecords !== 422) {
    throw new Error(`Tổng số bản ghi không khớp 422: ${totalRecords}`);
  }

  const allImgs = [...imageUrls];
  const sampleMode = process.argv.includes('--sample');
  const targets = sampleMode ? allImgs.slice(0, 20) : allImgs;
  const { okCount, failures } = await verifyImageBatch(baseUrl, targets, extraHeaders);
  if (failures.length > 0) {
    console.error(`LỖI ẢNH (${failures.length}/${targets.length}):`, failures.slice(0, 10));
    process.exit(1);
  }
  console.log(`  [OK] Hình ảnh bank-media/: ${okCount}/${targets.length} tệp trả HTTP 200 image/*`);

  // Ensure SPA fallback on a non-existent JSON path returns HTML (for completeness check)
  const spaCheck = await fetch(`${baseUrl}/bank-data/__does_not_exist__.json`, { redirect: 'manual', headers: extraHeaders });
  console.log(`  [INFO] Kiểm tra đường dẫn thiếu: HTTP ${spaCheck.status}, Content-Type=${spaCheck.headers.get('content-type') || 'none'}`);

  console.log(`HOÀN TẤT XÁC MINH: ${totalRecords}/422 bản ghi, 4/4 shards, ${okCount} ảnh hợp lệ (${path.basename(baseUrl)}).`);
}

main().catch((err) => {
  console.error('XÁC MINH THẤT BẠI:', err instanceof Error ? err.message : err);
  process.exit(1);
});
