import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Bookmark,
  CheckCircle2,
  Eye,
  EyeOff,
  Search,
  Shuffle,
  Sparkles,
  Upload,
} from 'lucide-react';
import {
  BankChapter,
  BankManifest,
  BankOrigin,
  BankProgressStatus,
  BankQuestionProgress,
  BankRecord,
  VerificationStatus,
} from '../types/bank';
import { ErrorTag, TopicId } from '../types';
import { SafeBankContent } from '../components/SafeBankContent';
import { canPenalizeBankRecord, isAutoGradableBankRecord } from '../math/bankEligibility';
import { fetchBankJson, isBankManifest, isBankRecordArray } from '../utils/bankFetch';
import { parseBankHtmlLocally } from '../utils/htmlBankParser';

interface BankViewProps {
  bankProgress: Record<string, BankQuestionProgress>;
  lastBankQuestionId: string | null;
  onRecordAttempt: (payload: {
    id: string;
    status: BankProgressStatus;
    lastAnswer?: string;
    isCorrect?: boolean;
    skipPenalty?: boolean;
    topicId?: TopicId;
    questionSummary?: string;
    correctAnswer?: string;
    errorTag?: ErrorTag;
    diagnostic?: string;
  }) => void;
  onToggleBookmark: (id: string) => void;
  onSetLastId: (id: string | null) => void;
  onOpenTopic: (topicId: TopicId) => void;
}

const CHAPTER_LABELS: Record<BankChapter | 'all', string> = {
  all: 'Tất cả chương',
  trig: 'Lượng giác',
  seq: 'Cấp số cộng / nhân',
  lim: 'Giới hạn & liên tục',
  geom: 'Hình học không gian',
};

const STATUS_BADGE: Record<VerificationStatus, { label: string; cls: string }> = {
  verified: { label: 'Đáp án đã kiểm chứng', cls: 'badge-ok' },
  corrected: { label: 'Đã hiệu chỉnh đáp án', cls: 'badge-accent' },
  ambiguous: { label: 'Thiếu giả thiết / mơ hồ', cls: 'badge-warn' },
  invalid: { label: 'Đề gốc có lỗi', cls: 'badge-err' },
  needs_review: { label: 'Cần kiểm tra thêm', cls: 'badge-suggested' },
};

function mapChapterToTopic(rec: BankRecord): TopicId {
  if (rec.group === 19) return 'gtln';
  if (rec.group === 4 || rec.group === 13) return 'csc';
  if (rec.group === 5 || rec.group === 17) return 'csn';
  if (rec.chapter === 'trig') return 'trig';
  if (rec.chapter === 'seq') return 'csc';
  if (rec.chapter === 'lim') return 'lim_cont';
  return 'geom';
}

export const BankView: React.FC<BankViewProps> = ({
  bankProgress,
  lastBankQuestionId,
  onRecordAttempt,
  onToggleBookmark,
  onSetLastId,
  onOpenTopic,
}) => {
  const [manifest, setManifest] = useState<BankManifest | null>(null);
  const [records, setRecords] = useState<BankRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Filters
  const [originFilter, setOriginFilter] = useState<BankOrigin | 'all'>('all');
  const [chapterFilter, setChapterFilter] = useState<BankChapter | 'all'>('all');
  const [groupFilter, setGroupFilter] = useState<number | 'all'>('all');
  const [difficultyFilter, setDifficultyFilter] = useState<0 | 1 | 2 | 3>(0);
  const [stateFilter, setStateFilter] = useState<'all' | 'unseen' | 'done' | 'wrong' | 'review' | 'mastered' | 'bookmarked' | 'flagged' | 'focus'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [jumpInput, setJumpInput] = useState('');

  const [selectedId, setSelectedId] = useState<string | null>(lastBankQuestionId);
  const [showAnswer, setShowAnswer] = useState(false);
  const [showCorrected, setShowCorrected] = useState(false);
  const [pickedOption, setPickedOption] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setLoadError(null);
      try {
        const mf = await fetchBankJson<BankManifest>(
          '/bank-data/manifest.json',
          'danh mục ngân hàng đề gốc (manifest.json)',
          (d): d is BankManifest => isBankManifest(d)
        );
        if (!active) return;
        setManifest(mf);
        const loaded = await Promise.all(
          mf.shards.map((s) =>
            fetchBankJson<BankRecord[]>(
              s.file,
              `dữ liệu ${s.label || s.id}`,
              (d): d is BankRecord[] => isBankRecordArray(d)
            )
          )
        );
        if (!active) return;
        const flat = loaded.flat();
        setRecords(flat);
        setSelectedId((prev) => prev || lastBankQuestionId || flat[0]?.id || null);
      } catch (err) {
        if (!active) return;
        setLoadError(err instanceof Error ? err.message : 'Chưa có dữ liệu ngân hàng đề gốc.');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleLocalImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = parseBankHtmlLocally(String(reader.result || ''));
        setRecords(parsed);
        setLoadError(null);
        setSelectedId(parsed[0]?.id ?? null);
      } catch (err) {
        setLoadError(err instanceof Error ? err.message : 'Không thể đọc tệp HTML nguồn.');
      }
    };
    reader.readAsText(file, 'utf-8');
  };

  // Real counts derived from loaded records
  const stats = useMemo(() => {
    const uniqueSet = new Set(records.map((r) => r.duplicateGroupId || r.id));
    return {
      total: records.length,
      unique: uniqueSet.size,
      verified: records.filter((r) => r.verificationStatus === 'verified').length,
      corrected: records.filter((r) => r.verificationStatus === 'corrected').length,
      ambiguous: records.filter((r) => r.verificationStatus === 'ambiguous').length,
      invalid: records.filter((r) => r.verificationStatus === 'invalid').length,
      needsReview: records.filter((r) => r.verificationStatus === 'needs_review').length,
      autoGradable: records.filter((r) => isAutoGradableBankRecord(r)).length,
      completed: records.filter((r) => {
        const st = bankProgress[r.id]?.status;
        return st === 'done' || st === 'mastered';
      }).length,
    };
  }, [records, bankProgress]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return records.filter((r) => {
      if (originFilter !== 'all' && r.origin !== originFilter) return false;
      if (chapterFilter !== 'all' && r.chapter !== chapterFilter) return false;
      if (groupFilter !== 'all' && r.group !== groupFilter) return false;
      if (difficultyFilter !== 0 && r.difficulty !== difficultyFilter) return false;
      const prog = bankProgress[r.id];
      const st = prog?.status ?? 'unseen';
      if (stateFilter === 'unseen' && st !== 'unseen') return false;
      if (stateFilter === 'done' && st !== 'done' && st !== 'mastered') return false;
      if (stateFilter === 'wrong' && st !== 'wrong') return false;
      if (stateFilter === 'review' && st !== 'review' && r.verificationStatus !== 'needs_review') return false;
      if (stateFilter === 'mastered' && st !== 'mastered') return false;
      if (stateFilter === 'bookmarked' && !prog?.bookmarked) return false;
      if (stateFilter === 'flagged' && !r.flag && r.verificationStatus !== 'invalid' && r.verificationStatus !== 'ambiguous' && r.verificationStatus !== 'corrected') return false;
      if (stateFilter === 'focus' && !r.isFocusEssay) return false;
      if (q) {
        const hay = `${r.id} ${r.name} ${r.topic} ${r.originalNumber} ${r.rawPromptText}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [records, originFilter, chapterFilter, groupFilter, difficultyFilter, stateFilter, searchQuery, bankProgress]);

  const activeIndex = useMemo(() => {
    if (!filtered.length) return -1;
    const idx = filtered.findIndex((r) => r.id === selectedId);
    return idx >= 0 ? idx : 0;
  }, [filtered, selectedId]);

  const activeRecord = activeIndex >= 0 ? filtered[activeIndex] : null;

  const selectQuestion = useCallback(
    (rec: BankRecord) => {
      setSelectedId(rec.id);
      onSetLastId(rec.id);
      setShowAnswer(false);
      setShowCorrected(false);
      setPickedOption(null);
    },
    [onSetLastId]
  );

  // Keyboard navigation: Left/Right arrows, Space toggles answer when not typing in an input
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (!filtered.length || activeIndex < 0) return;
      if (e.key === 'ArrowRight' && activeIndex < filtered.length - 1) {
        e.preventDefault();
        selectQuestion(filtered[activeIndex + 1]);
      } else if (e.key === 'ArrowLeft' && activeIndex > 0) {
        e.preventDefault();
        selectQuestion(filtered[activeIndex - 1]);
      } else if (e.key.toLowerCase() === 'a') {
        setShowAnswer((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [filtered, activeIndex, selectQuestion]);

  const handleJump = () => {
    const needle = jumpInput.trim().toLowerCase();
    if (!needle) return;
    const found = records.find(
      (r) => r.id.toLowerCase() === needle || String(r.originalNumber) === needle || r.name.toLowerCase().includes(needle)
    );
    if (found) {
      setOriginFilter('all');
      setChapterFilter('all');
      setGroupFilter('all');
      setStateFilter('all');
      setSearchQuery('');
      selectQuestion(found);
      setJumpInput('');
    }
  };

  const handlePickMcq = (rec: BankRecord, label: string) => {
    setPickedOption(label);
    // BUG-22: centralized eligibility & penalty check
    const isUnsafe = !canPenalizeBankRecord(rec);
    const expected = rec.verifiedAnswer.trim().toUpperCase();
    const isExactLetter = /^[ABCD]$/.test(expected);
    const isCorrect = !isUnsafe && isExactLetter ? label === expected : undefined;
    onRecordAttempt({
      id: rec.id,
      status: isUnsafe ? 'review' : isCorrect ? 'done' : 'wrong',
      lastAnswer: label,
      isCorrect,
      skipPenalty: isUnsafe || !isExactLetter,
      topicId: mapChapterToTopic(rec),
      questionSummary: rec.name,
      correctAnswer: rec.verifiedAnswer,
      diagnostic: rec.reasoning || 'Kiểm tra lại lời giải.',
    });
    if (!isUnsafe && isExactLetter) {
      setShowAnswer(true);
    }
  };

  if (loading) {
    return (
      <section className="card stack-sm">
        <h2>Ngân hàng đề gốc</h2>
        <p className="muted">Đang tải dữ liệu đề cương Word, PDF, Đề 101 và Đề 102...</p>
      </section>
    );
  }

  if (loadError && records.length === 0) {
    return (
      <section className="card stack-md">
        <h2>Ngân hàng đề gốc</h2>
        <div className="callout callout-warn">
          <p>{loadError}</p>
          <p className="text-sm muted" style={{ marginTop: 6 }}>
            Nếu đang mở bản triển khai Cloudflare Pages, hãy đảm bảo bản deploy được tạo bằng <code>npm run build:cloudflare</code> (có đủ thư mục <code>bank-data/</code> và <code>bank-media/</code>) và đã đăng nhập Cloudflare Access nếu bật bảo vệ. Khi dùng trên máy cá nhân, em cũng có thể nạp trực tiếp tệp HTML nguồn (chỉ xử lý cục bộ, không gửi lên mạng):
          </p>
        </div>
        <label className="btn btn-primary" style={{ alignSelf: 'flex-start', cursor: 'pointer' }}>
          <Upload size={16} /> Nạp tệp nguồn HTML cục bộ
          <input type="file" accept=".html,.htm" onChange={handleLocalImport} hidden />
        </label>
      </section>
    );
  }

  const prog = activeRecord ? bankProgress[activeRecord.id] : undefined;
  const stBadge = activeRecord ? STATUS_BADGE[activeRecord.verificationStatus] : null;
  const isFlaggedInvalid = activeRecord ? !canPenalizeBankRecord(activeRecord) : false;

  return (
    <div className="stack-lg">
      {/* Header & Real Counts */}
      <section className="card stack-sm">
        <div className="row-between" style={{ flexWrap: 'wrap', gap: 10 }}>
          <div>
            <h2>Ngân hàng đề gốc</h2>
            <p className="text-sm muted">
              Tích hợp gốc từ Word, PDF, Đề 101 và Đề 102 · Không nhúng iframe · Phím tắt: ← → chuyển câu, A ẩn/hiện đáp án.
            </p>
          </div>
          <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
            {lastBankQuestionId && (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  const found = records.find((r) => r.id === lastBankQuestionId);
                  if (found) selectQuestion(found);
                }}
              >
                Tiếp tục câu trước
              </button>
            )}
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => {
                if (!filtered.length) return;
                const r = filtered[Math.floor(Math.random() * filtered.length)];
                selectQuestion(r);
              }}
            >
              <Shuffle size={14} /> Câu ngẫu nhiên
            </button>
          </div>
        </div>

        <div className="kpi-grid">
          <div className="kpi-item">
            <span className="kpi-label">Bản ghi nguồn</span>
            <strong className="kpi-value tabular">{stats.total}</strong>
          </div>
          <div className="kpi-item">
            <span className="kpi-label">Bài duy nhất</span>
            <strong className="kpi-value tabular">{stats.unique}</strong>
          </div>
          <div className="kpi-item">
            <span className="kpi-label">Đã kiểm chứng / Hiệu chỉnh</span>
            <strong className="kpi-value tabular">{stats.verified} / {stats.corrected}</strong>
          </div>
          <div className="kpi-item">
            <span className="kpi-label">Mơ hồ / Đề lỗi</span>
            <strong className="kpi-value tabular">{stats.ambiguous} / {stats.invalid}</strong>
          </div>
          <div className="kpi-item">
            <span className="kpi-label">Cần kiểm tra thêm</span>
            <strong className="kpi-value tabular">{stats.needsReview}</strong>
          </div>
          <div className="kpi-item">
            <span className="kpi-label">Đã hoàn thành</span>
            <strong className="kpi-value tabular">{stats.completed}/{stats.total}</strong>
          </div>
        </div>
        {manifest && (
          <p className="text-xs subtle">
            Tự chấm được (MCQ rõ ràng, không lỗi): {stats.autoGradable} câu · Liên kết Word ↔ PDF trùng nguồn: {manifest.counts.sharedRefPairs} cặp.
          </p>
        )}
      </section>

      {/* Filters */}
      <section className="card stack-sm">
        <div className="segmented" role="tablist" aria-label="Lọc theo nguồn">
          {([
            ['all', `Tất cả (${stats.total})`],
            ['word', 'Đề cương Word'],
            ['pdf', 'Đề cương PDF'],
            ['exam101', 'Đề 101'],
            ['exam102', 'Đề 102'],
          ] as [BankOrigin | 'all', string][]).map(([id, label]) => (
            <button
              key={id}
              type="button"
              className={`seg-btn ${originFilter === id ? 'active' : ''}`}
              onClick={() => setOriginFilter(id)}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="bank-filter-grid">
          <div className="bank-search-wrap">
            <Search size={15} className="subtle" />
            <input
              type="search"
              className="input"
              placeholder="Tìm số câu, dạng toán, từ khóa..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Tìm câu hỏi"
            />
          </div>

          <select className="input" value={chapterFilter} onChange={(e) => setChapterFilter(e.target.value as BankChapter | 'all')} aria-label="Lọc theo chương">
            {Object.entries(CHAPTER_LABELS).map(([k, v]) => (
              <option key={k} value={k}>{v}</option>
            ))}
          </select>

          <select className="input" value={groupFilter} onChange={(e) => setGroupFilter(e.target.value === 'all' ? 'all' : Number(e.target.value))} aria-label="Lọc theo vị trí câu thi">
            <option value="all">Tất cả vị trí (Câu 1–21)</option>
            {Array.from({ length: 21 }, (_, idx) => idx + 1).map((g) => (
              <option key={g} value={g}>Nhóm / Câu {g}</option>
            ))}
          </select>

          <select className="input" value={difficultyFilter} onChange={(e) => setDifficultyFilter(Number(e.target.value) as 0 | 1 | 2 | 3)} aria-label="Lọc theo độ khó">
            <option value={0}>Mọi độ khó</option>
            <option value={1}>Cơ bản</option>
            <option value={2}>Thông hiểu</option>
            <option value={3}>Vận dụng / Tự luận</option>
          </select>

          <div className="row" style={{ gap: 6 }}>
            <input
              type="text"
              className="input"
              placeholder="Nhảy câu (VD: 200)"
              value={jumpInput}
              onChange={(e) => setJumpInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleJump()}
              style={{ minWidth: 110 }}
              aria-label="Nhảy nhanh tới câu"
            />
            <button type="button" className="btn btn-secondary btn-sm" onClick={handleJump}>Đi</button>
          </div>
        </div>

        <div className="row" style={{ gap: 6, flexWrap: 'wrap' }}>
          {([
            ['all', 'Tất cả'],
            ['unseen', 'Chưa làm'],
            ['done', 'Đã làm'],
            ['wrong', 'Làm sai'],
            ['review', 'Cần ôn lại'],
            ['mastered', 'Đã thành thạo'],
            ['bookmarked', 'Đã lưu'],
            ['flagged', 'Đề có lỗi / hiệu chỉnh'],
            ['focus', 'Tự luận trọng tâm'],
          ] as const).map(([key, label]) => (
            <button
              key={key}
              type="button"
              className={`btn btn-sm ${stateFilter === key ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setStateFilter(key)}
            >
              {label}
            </button>
          ))}
        </div>
      </section>

      {/* Main Split: Question List + Active Viewer */}
      <div className="bank-layout">
        <aside className="card bank-list-panel" aria-label="Danh sách câu hỏi">
          <div className="row-between" style={{ marginBottom: 8 }}>
            <strong className="text-sm tabular">Kết quả: {filtered.length} câu</strong>
          </div>
          <div className="bank-list-scroll">
            {filtered.slice(0, 120).map((r) => {
              const p = bankProgress[r.id];
              const active = activeRecord?.id === r.id;
              return (
                <button
                  key={r.id}
                  type="button"
                  className={`bank-list-item ${active ? 'active' : ''}`}
                  onClick={() => selectQuestion(r)}
                >
                  <div className="row-between" style={{ gap: 6 }}>
                    <span className="text-sm" style={{ fontWeight: 600 }}>{r.name}</span>
                    {p?.bookmarked && <Bookmark size={13} />}
                  </div>
                  <div className="row" style={{ gap: 4, flexWrap: 'wrap', marginTop: 4 }}>
                    <span className="badge badge-suggested" style={{ fontSize: '0.68rem' }}>C{r.group}</span>
                    {r.verificationStatus === 'invalid' && <span className="badge badge-err" style={{ fontSize: '0.68rem' }}>Đề lỗi</span>}
                    {r.verificationStatus === 'corrected' && <span className="badge badge-accent" style={{ fontSize: '0.68rem' }}>Đã sửa</span>}
                    {r.verificationStatus === 'ambiguous' && <span className="badge badge-warn" style={{ fontSize: '0.68rem' }}>Mơ hồ</span>}
                    {p?.status === 'done' && <span className="badge badge-ok" style={{ fontSize: '0.68rem' }}>Đã làm</span>}
                    {p?.status === 'wrong' && <span className="badge badge-err" style={{ fontSize: '0.68rem' }}>Sai</span>}
                  </div>
                </button>
              );
            })}
            {filtered.length > 120 && (
              <p className="text-xs muted" style={{ padding: 8 }}>
                Đang hiển thị 120/{filtered.length} câu đầu để mượt trang. Hãy lọc thêm theo chương hoặc nguồn.
              </p>
            )}
            {filtered.length === 0 && (
              <p className="text-sm muted" style={{ padding: 12 }}>Không tìm thấy câu hỏi phù hợp bộ lọc.</p>
            )}
          </div>
        </aside>

        <section className="card stack-md">
          {!activeRecord ? (
            <p className="muted">Chọn một câu hỏi bên trái để bắt đầu luyện.</p>
          ) : (
            <>
              <div className="row-between" style={{ flexWrap: 'wrap', gap: 8 }}>
                <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
                  <span className="badge badge-suggested">{activeRecord.id}</span>
                  <span className="badge badge-suggested">{activeRecord.topic || CHAPTER_LABELS[activeRecord.chapter]}</span>
                  {stBadge && <span className={`badge ${stBadge.cls}`}>{stBadge.label}</span>}
                  {activeRecord.isFocusEssay && <span className="badge badge-accent">Tự luận trọng tâm</span>}
                </div>
                <div className="row" style={{ gap: 6 }}>
                  <button
                    type="button"
                    className={`btn btn-sm ${prog?.bookmarked ? 'btn-warn' : 'btn-secondary'}`}
                    onClick={() => onToggleBookmark(activeRecord.id)}
                  >
                    <Bookmark size={14} /> {prog?.bookmarked ? 'Đã lưu' : 'Lưu câu'}
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => onOpenTopic(mapChapterToTopic(activeRecord))}
                  >
                    <Sparkles size={14} /> Đổi số / học dạng
                  </button>
                </div>
              </div>

              <div>
                <h3 style={{ marginBottom: 4 }}>{activeRecord.name}</h3>
                {activeRecord.relatedIds.length > 0 && (
                  <p className="text-xs muted">
                    Trùng nguồn với: {activeRecord.relatedIds.join(', ')} (đã khử trùng khi đếm bài duy nhất)
                  </p>
                )}
              </div>

              {/* Warning banner for flagged/invalid/ambiguous */}
              {(activeRecord.flag || activeRecord.correctionNote) && (
                <div className={`callout ${isFlaggedInvalid ? 'callout-warn' : ''}`}>
                  <div className="row" style={{ gap: 6, marginBottom: 4 }}>
                    <AlertTriangle size={15} />
                    <strong className="text-sm">
                      {activeRecord.verificationStatus === 'invalid'
                        ? 'Đề gốc có lỗi — không trừ điểm khi luyện'
                        : activeRecord.verificationStatus === 'ambiguous'
                        ? 'Thiếu giả thiết / cần làm rõ quy ước — không trừ điểm'
                        : 'Lưu ý hiệu chỉnh đáp án tham khảo'}
                    </strong>
                  </div>
                  <p className="text-sm">{activeRecord.correctionNote || activeRecord.flag}</p>
                </div>
              )}

              {/* Original vs Corrected Toggle */}
              {activeRecord.correctedVersion && (
                <div className="segmented" role="tablist" aria-label="Chọn bản đề">
                  <button
                    type="button"
                    className={`seg-btn ${!showCorrected ? 'active' : ''}`}
                    onClick={() => setShowCorrected(false)}
                  >
                    Đề gốc
                  </button>
                  <button
                    type="button"
                    className={`seg-btn ${showCorrected ? 'active' : ''}`}
                    onClick={() => setShowCorrected(true)}
                  >
                    Đề đã hiệu chỉnh
                  </button>
                </div>
              )}

              {/* Question Body */}
              {!showCorrected ? (
                <div className="stack-sm">
                  <span className="text-xs subtle" style={{ fontWeight: 600 }}>ĐỀ GỐC</span>
                  <SafeBankContent
                    promptParts={activeRecord.promptParts}
                    mediaUrls={activeRecord.mediaUrls}
                    altPrefix={activeRecord.name}
                  />
                  {activeRecord.options && activeRecord.autoGradable && (
                    <div className="mcq-grid" style={{ marginTop: 8 }}>
                      {activeRecord.options.map((opt) => {
                        const selected = pickedOption === opt.label;
                        const revealOk = showAnswer && activeRecord.verifiedAnswer.trim().toUpperCase() === opt.label;
                        const revealBad = showAnswer && selected && !revealOk && /^[ABCD]$/.test(activeRecord.verifiedAnswer.trim().toUpperCase());
                        return (
                          <button
                            key={opt.label}
                            type="button"
                            className={`mcq-btn ${selected ? 'selected' : ''} ${revealOk ? 'ok' : ''} ${revealBad ? 'bad' : ''}`}
                            onClick={() => handlePickMcq(activeRecord, opt.label)}
                          >
                            <strong>{opt.label}.</strong> {opt.text}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              ) : (
                activeRecord.correctedVersion && (
                  <div className="stack-sm">
                    <span className="badge badge-accent" style={{ alignSelf: 'flex-start' }}>Đề đã hiệu chỉnh</span>
                    <p style={{ lineHeight: 1.75 }}>{activeRecord.correctedVersion.prompt}</p>
                    {activeRecord.correctedVersion.options && (
                      <div className="mcq-grid">
                        {activeRecord.correctedVersion.options.map((opt) => (
                          <div key={opt.label} className="mcq-btn" style={{ cursor: 'default' }}>
                            <strong>{opt.label}.</strong> {opt.text}
                          </div>
                        ))}
                      </div>
                    )}
                    <p className="text-sm muted">{activeRecord.correctedVersion.note}</p>
                  </div>
                )
              )}

              {/* Controls: Show Answer / Self-mark */}
              <div className="row-between" style={{ flexWrap: 'wrap', gap: 8 }}>
                <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
                  <button type="button" className="btn btn-primary btn-sm" onClick={() => setShowAnswer((v) => !v)}>
                    {showAnswer ? <EyeOff size={15} /> : <Eye size={15} />}
                    {showAnswer ? 'Ẩn đáp án' : 'Xem đáp án & giải thích'}
                  </button>
                  {!isFlaggedInvalid && (
                    <>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() =>
                          onRecordAttempt({
                            id: activeRecord.id,
                            status: 'done',
                            isCorrect: true,
                          })
                        }
                      >
                        <CheckCircle2 size={15} /> Đánh dấu đã làm đúng
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() =>
                          onRecordAttempt({
                            id: activeRecord.id,
                            status: 'wrong',
                            isCorrect: false,
                            topicId: mapChapterToTopic(activeRecord),
                            questionSummary: activeRecord.name,
                            correctAnswer: activeRecord.verifiedAnswer,
                          })
                        }
                      >
                        Đánh dấu cần sửa
                      </button>
                    </>
                  )}
                </div>

                <div className="row" style={{ gap: 6 }}>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={activeIndex <= 0}
                    onClick={() => selectQuestion(filtered[activeIndex - 1])}
                  >
                    <ArrowLeft size={14} /> Trước
                  </button>
                  <span className="text-xs muted tabular">{activeIndex + 1}/{filtered.length}</span>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={activeIndex >= filtered.length - 1}
                    onClick={() => selectQuestion(filtered[activeIndex + 1])}
                  >
                    Sau <ArrowRight size={14} />
                  </button>
                </div>
              </div>

              {/* Answer & Explanation */}
              {showAnswer && (
                <div className="callout stack-sm">
                  <div className="row" style={{ gap: 12, flexWrap: 'wrap' }}>
                    <div>
                      <span className="text-xs subtle">Đáp án tham khảo gốc:</span>{' '}
                      <strong>{activeRecord.originalAnswer || '(không có)'}</strong>
                    </div>
                    <div>
                      <span className="text-xs subtle">
                        {activeRecord.verificationStatus === 'verified' || activeRecord.verificationStatus === 'corrected'
                          ? 'Đáp án đã kiểm chứng:'
                          : 'Ghi nhận kiểm chứng:'}
                      </span>{' '}
                      <strong>{showCorrected && activeRecord.correctedVersion ? activeRecord.correctedVersion.answer : activeRecord.verifiedAnswer}</strong>
                    </div>
                  </div>
                  {(showCorrected && activeRecord.correctedVersion ? activeRecord.correctedVersion.reasoning : activeRecord.reasoning) && (
                    <p className="text-sm" style={{ whiteSpace: 'pre-wrap' }}>
                      {showCorrected && activeRecord.correctedVersion
                        ? activeRecord.correctedVersion.reasoning
                        : activeRecord.reasoning}
                    </p>
                  )}
                </div>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
};

export default BankView;
