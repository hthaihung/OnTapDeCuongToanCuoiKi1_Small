import React, { useState } from 'react';
import { X, ZoomIn } from 'lucide-react';
import { BankPromptPart } from '../types/bank';

interface SafeBankContentProps {
  promptParts: BankPromptPart[];
  mediaUrls?: string[];
  altPrefix: string;
}

/**
 * Hiển thị nội dung câu hỏi ngân hàng đề gốc an toàn tuyệt đối:
 * Không dùng dangerouslySetInnerHTML, không dùng iframe.
 * Chỉ render văn bản thuần và thẻ <img> lazy-load.
 */
export const SafeBankContent: React.FC<SafeBankContentProps> = ({
  promptParts,
  mediaUrls = [],
  altPrefix,
}) => {
  const [zoomSrc, setZoomSrc] = useState<string | null>(null);

  return (
    <div className="bank-content">
      {promptParts.length > 0 && mediaUrls.length === 0 && (
        <div className="bank-prompt-text" style={{ whiteSpace: 'pre-wrap', lineHeight: 1.75 }}>
          {promptParts.map((part, idx) =>
            part.type === 'text' ? (
              <React.Fragment key={idx}>{part.value}</React.Fragment>
            ) : (
              <img
                key={idx}
                src={part.value}
                alt={`${altPrefix} công thức ${idx + 1}`}
                loading="lazy"
                className="bank-eq-img"
                style={{
                  width: part.width ? `${Math.min(part.width, 360)}px` : undefined,
                  maxWidth: '100%',
                  height: 'auto',
                  verticalAlign: 'middle',
                  margin: '2px 4px',
                  background: '#ffffff',
                  borderRadius: 4,
                  padding: '2px 4px',
                  display: 'inline-block',
                }}
              />
            )
          )}
        </div>
      )}

      {mediaUrls.length > 0 && (
        <div className="stack-sm">
          {mediaUrls.map((url, idx) => (
            <div key={`${url}-${idx}`} className="bank-media-frame">
              <button
                type="button"
                className="bank-media-zoom-btn"
                onClick={() => setZoomSrc(url)}
                aria-label={`Phóng to ảnh ${altPrefix}`}
              >
                <img
                  src={url}
                  alt={`${altPrefix} · trang ${idx + 1}`}
                  loading="lazy"
                  style={{
                    width: '100%',
                    height: 'auto',
                    display: 'block',
                    borderRadius: 8,
                    background: '#ffffff',
                    border: '1px solid var(--border)',
                  }}
                />
                <span className="bank-zoom-hint">
                  <ZoomIn size={14} /> Chạm để phóng to
                </span>
              </button>
            </div>
          ))}
        </div>
      )}

      {zoomSrc && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Xem ảnh phóng to"
          onClick={() => setZoomSrc(null)}
        >
          <div
            className="modal-panel"
            style={{ maxWidth: 'min(96vw, 1100px)', padding: 14 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="row-between" style={{ marginBottom: 10 }}>
              <strong className="text-sm">{altPrefix}</strong>
              <button type="button" className="icon-btn" onClick={() => setZoomSrc(null)} aria-label="Đóng ảnh phóng to">
                <X size={18} />
              </button>
            </div>
            <div style={{ overflow: 'auto', maxHeight: '80vh', background: '#fff', borderRadius: 8, padding: 8 }}>
              <img src={zoomSrc} alt={altPrefix} style={{ width: '100%', height: 'auto', display: 'block' }} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
