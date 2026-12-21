import React, { useRef, useState } from 'react';
import { Download, Trash2, Upload, X } from 'lucide-react';

interface DataModalProps {
  open: boolean;
  onClose: () => void;
  onExportJson: () => string;
  onImportJson: (text: string) => { ok: boolean; message: string };
  onResetAll: () => void;
}

export const DataModal: React.FC<DataModalProps> = ({
  open,
  onClose,
  onExportJson,
  onImportJson,
  onResetAll,
}) => {
  const fileRef = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState<{ ok: boolean; message: string } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  if (!open) return null;

  const handleDownload = () => {
    const content = onExportJson();
    const blob = new Blob([content], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `toan11-tien-do-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatus({ ok: true, message: 'Đã xuất tệp sao lưu JSON xuống máy.' });
  };

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const res = onImportJson(text);
    setStatus(res);
    e.target.value = '';
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Quản lý dữ liệu học tập" onClick={onClose}>
      <div className="modal-panel stack-md" onClick={(e) => e.stopPropagation()}>
        <div className="row-between">
          <div>
            <h3>Dữ liệu cục bộ trên thiết bị</h3>
            <p className="text-sm muted">Mọi tiến độ, sổ lỗi và bài thi được lưu riêng trên trình duyệt này. Không gửi dữ liệu đi nơi khác.</p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Đóng">
            <X size={18} />
          </button>
        </div>

        <div className="row-wrap">
          <button type="button" className="btn btn-primary" onClick={handleDownload}>
            <Download size={16} /> Xuất JSON sao lưu
          </button>
          <button type="button" className="btn btn-secondary" onClick={() => fileRef.current?.click()}>
            <Upload size={16} /> Nhập JSON
          </button>
          <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={handleFile} />
        </div>

        {status && (
          <div className={`callout ${status.ok ? '' : 'callout-warn'}`}>
            {status.message}
          </div>
        )}

        <div className="panel-muted stack-sm">
          <strong className="text-sm">Xóa toàn bộ tiến độ</strong>
          {!confirmReset ? (
            <div className="row-between">
              <span className="text-sm muted">Đưa tất cả bài học, sổ lỗi và lịch sử thi về trạng thái ban đầu.</span>
              <button type="button" className="btn btn-warn btn-sm" onClick={() => setConfirmReset(true)}>
                <Trash2 size={15} /> Xóa dữ liệu
              </button>
            </div>
          ) : (
            <div className="stack-sm">
              <p className="text-sm" style={{ color: 'var(--err)', fontWeight: 600 }}>
                Xác nhận xóa vĩnh viễn toàn bộ dữ liệu trên trình duyệt này?
              </p>
              <div className="row">
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  onClick={() => {
                    onResetAll();
                    setConfirmReset(false);
                    setStatus({ ok: true, message: 'Đã xóa toàn bộ dữ liệu học tập.' });
                  }}
                >
                  Xác nhận xóa
                </button>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => setConfirmReset(false)}>
                  Hủy
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
