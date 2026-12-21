import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, RotateCw, X, Check } from 'lucide-react';
import { FLASHCARDS } from '../data/flashcards';
import { LESSON_MAP } from '../data/lessons';
import { FlashcardCategory, TopicId } from '../types';
import { MathText } from './MathText';

const CATEGORY_LIST: FlashcardCategory[] = [
  'Công thức lượng giác',
  'Hàm số lượng giác',
  'Phương trình lượng giác',
  'Cấp số cộng',
  'Cấp số nhân',
  'Giới hạn dãy số',
  'Giới hạn hàm số',
  'Hàm số liên tục',
  'Quan hệ song song trong không gian',
];

const KIND_LABELS: Record<string, string> = {
  recognition: 'Nhận diện → Công thức',
  application: 'Công thức → Áp dụng',
  missing: 'Điền phần thiếu',
  true_false: 'Đúng / Sai định lý',
  mistake: 'Sửa lỗi thường gặp',
  geometry: 'Nhận diện hình học',
  quick_calc: 'Tính nhanh',
};

interface FlashcardsModalProps {
  open: boolean;
  onClose: () => void;
  knownMap: Record<string, boolean>;
  onSetKnown: (id: string, known: boolean) => void;
  initialTopic?: TopicId | 'all';
}

export const FlashcardsModal: React.FC<FlashcardsModalProps> = ({
  open,
  onClose,
  knownMap,
  onSetKnown,
  initialTopic = 'all',
}) => {
  const [filter, setFilter] = useState<TopicId | 'all'>(initialTopic);
  const [categoryFilter, setCategoryFilter] = useState<FlashcardCategory | 'all'>('all');
  const [idx, setIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);

  if (!open) return null;

  const cards = FLASHCARDS.filter((c) => {
    if (filter !== 'all' && c.topicId !== filter) return false;
    if (categoryFilter !== 'all' && c.category !== categoryFilter) return false;
    return true;
  });
  const safeIdx = cards.length ? idx % cards.length : 0;
  const card = cards[safeIdx];
  const knownCount = cards.filter((c) => knownMap[c.id]).length;

  const go = (delta: number) => {
    setFlipped(false);
    setIdx((prev) => (prev + delta + cards.length) % cards.length);
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Thẻ nhớ công thức" onClick={onClose}>
      <div className="modal-panel stack-md" onClick={(e) => e.stopPropagation()}>
        <div className="row-between">
          <div>
            <h3>Thẻ nhớ công thức</h3>
            <p className="text-sm muted tabular">Đã nhớ {knownCount}/{cards.length} thẻ</p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Đóng">
            <X size={18} />
          </button>
        </div>

        <div className="segmented" role="tablist" aria-label="Lọc theo chuyên đề">
          <button
            type="button"
            className={`seg-btn ${filter === 'all' ? 'active' : ''}`}
            onClick={() => { setFilter('all'); setIdx(0); setFlipped(false); }}
          >
            Tất cả
          </button>
          {(['csc', 'gtln', 'lim_cont', 'geom', 'trig', 'csn'] as TopicId[]).map((id) => (
            <button
              key={id}
              type="button"
              className={`seg-btn ${filter === id ? 'active' : ''}`}
              onClick={() => { setFilter(id); setIdx(0); setFlipped(false); }}
            >
              {LESSON_MAP[id].shortTitle}
            </button>
          ))}
        </div>

        <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
          <select
            className="input input-sm"
            style={{ maxWidth: 280 }}
            value={categoryFilter}
            onChange={(e) => { setCategoryFilter(e.target.value as FlashcardCategory | 'all'); setIdx(0); setFlipped(false); }}
            aria-label="Lọc theo 9 nhóm công thức"
          >
            <option value="all">Tất cả 9 nhóm công thức</option>
            {CATEGORY_LIST.map((cat) => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>
        </div>

        {card && (
          <div className="flashcard-stage stack-sm">
            <button
              type="button"
              className={`flashcard-btn ${flipped ? 'flipped' : ''}`}
              onClick={() => setFlipped((f) => !f)}
              aria-label={flipped ? 'Xem mặt trước' : 'Lật xem công thức'}
            >
              <div className="row" style={{ gap: 6, flexWrap: 'wrap', justifyContent: 'center' }}>
                <span className="badge badge-suggested">
                  {card.category || LESSON_MAP[card.topicId].shortTitle} · {safeIdx + 1}/{cards.length}
                </span>
                {card.kind && KIND_LABELS[card.kind] && (
                  <span className="badge badge-accent">{KIND_LABELS[card.kind]}</span>
                )}
              </div>
              <div style={{ fontSize: flipped ? '1.12rem' : '1.08rem', fontWeight: flipped ? 500 : 600 }}>
                <MathText text={flipped ? card.back : card.front} />
              </div>
              {flipped && card.condition && (
                <div className="text-sm muted">
                  <MathText text={`Điều kiện: ${card.condition}`} />
                </div>
              )}
              {flipped && card.tip && (
                <div className="text-sm muted">
                  <MathText text={`Mẹo: ${card.tip}`} />
                </div>
              )}
              {flipped && card.trap && (
                <div className="text-sm" style={{ color: 'var(--warn)' }}>
                  <MathText text={`Bẫy hay mắc: ${card.trap}`} />
                </div>
              )}
              <span className="row text-xs subtle">
                <RotateCw size={13} />
                {flipped ? 'Nhấn để quay về câu hỏi' : 'Nhấn để lật xem đáp án'}
              </span>
            </button>

            <div className="row-between">
              <div className="row">
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => go(-1)}>
                  <ChevronLeft size={16} /> Trước
                </button>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => go(1)}>
                  Sau <ChevronRight size={16} />
                </button>
              </div>
              <div className="row">
                <button
                  type="button"
                  className={`btn btn-sm ${knownMap[card.id] === false ? 'btn-warn' : 'btn-secondary'}`}
                  onClick={() => { onSetKnown(card.id, false); go(1); }}
                >
                  Cần xem lại
                </button>
                <button
                  type="button"
                  className={`btn btn-sm ${knownMap[card.id] ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => { onSetKnown(card.id, true); go(1); }}
                >
                  <Check size={15} /> Đã nhớ
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
