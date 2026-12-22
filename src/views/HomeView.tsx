import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, Play } from 'lucide-react';
import { LESSONS, LESSON_MAP } from '../data/lessons';
import {
  COGNITIVE_BREAKDOWN,
  FORMAT_MATRIX,
  QUESTION_MAP,
  SCORE_MILESTONES,
  SOURCE_CONTROL_NOTES,
  TEACHER_CONFIRMED_ESSAYS,
} from '../data/matrix';
import { parseNumericAnswer } from '../math/parser';
import { AppState, TopicId, TrackId } from '../types';
import { ProvenanceBadge } from '../components/Badge';
import { MathText } from '../components/MathText';
import { ExamCharts } from '../components/visuals/ExamCharts';

interface HomeViewProps {
  state: AppState;
  onSelectTrack: (track: TrackId) => void;
  onCompleteWarmup: () => void;
  onOpenTopic: (id: TopicId) => void;
  onStartExamTab: () => void;
  onOpenBankTab: () => void;
  onOpenFocusTab: () => void;
  onOpenErrorTab: () => void;
  onAddStudyMinutes: (minutes: number) => void;
}

const TRACKS: { id: TrackId; title: string; desc: string }[] = [
  { id: 'tu-dau', title: 'Học từ đầu', desc: 'Lộ trình đầy đủ 480 phút từ cơ bản tới nâng cao.' },
  { id: 'on-gap', title: 'Ôn gấp 4 giờ', desc: 'Tập trung 240 phút vào phần chắc điểm và tự luận.' },
  { id: 'thi-thu', title: 'Thi thử 90 phút', desc: 'Vào ngay Đề thử A (không gợi ý) để tự kiểm tra.' },
];

export const HomeView: React.FC<HomeViewProps> = ({
  state,
  onSelectTrack,
  onCompleteWarmup,
  onOpenTopic,
  onStartExamTab,
  onOpenBankTab,
  onOpenFocusTab,
  onOpenErrorTab,
  onAddStudyMinutes,
}) => {
  const [warmupInput, setWarmupInput] = useState('');
  const [warmupState, setWarmupState] = useState<'idle' | 'wrong' | 'done'>(
    state.warmupCompleted ? 'done' : 'idle'
  );
  const [milestoneFilter, setMilestoneFilter] = useState<number>(0);
  const [selectedPreset, setSelectedPreset] = useState<number>(30);

  const masteredCount = Object.values(state.topicStats).filter((s) => s.mastered).length;
  const totalAttempts = Object.values(state.topicStats).reduce((s, x) => s + x.attempts, 0);
  const totalCorrect = Object.values(state.topicStats).reduce((s, x) => s + x.correct, 0);
  const bankCompleted = Object.values(state.bankProgress).filter(
    (p) => p.status === 'done' || p.status === 'mastered'
  ).length;
  const unresolvedErrors = state.errorLog.filter((e) => !e.resolved).length;
  const estimatedScore =
    totalAttempts > 0 ? Math.min(10, Math.max(0, Number(((totalCorrect / totalAttempts) * 10).toFixed(1)))) : null;
  const weakestTopic = [...LESSONS].sort((a, b) => {
    const sa = state.topicStats[a.id];
    const sb = state.topicStats[b.id];
    const ra = sa.attempts ? sa.correct / sa.attempts : 0;
    const rb = sb.attempts ? sb.correct / sb.attempts : 0;
    return ra - rb;
  })[0];
  const lastLesson = LESSON_MAP[state.lastVisited.topicId] ?? LESSONS[0];

  const handleWarmupSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const v = parseNumericAnswer(warmupInput);
    if (v !== null && Math.abs(v - 4) < 1e-6) {
      setWarmupState('done');
      onCompleteWarmup();
    } else {
      setWarmupState('wrong');
    }
  };

  const handleTrackAction = () => {
    if (state.selectedTrack === 'thi-thu') {
      onStartExamTab();
    } else {
      onOpenTopic(state.onboardingDone ? state.lastVisited.topicId : 'csc');
    }
  };

  const filteredQuestions =
    milestoneFilter === 0 ? QUESTION_MAP : QUESTION_MAP.filter((q) => q.milestone <= milestoneFilter);

  return (
    <div className="stack-lg">
      {/* Primary Hero: Next Lesson + Immediate Interactive Warm-up */}
      <section className="hero-grid">
        <div className="panel stack-md">
          <div className="row-wrap">
            <span className="badge badge-suggested">Toán 11 · Học kỳ I · 2026–2027</span>
            <span className="badge badge-matrix">90 phút · 10 điểm</span>
          </div>

          <div className="stack-xs">
            <h1 className="hero-title">
              {state.onboardingDone ? `Tiếp tục bài ${lastLesson.shortTitle}` : 'Sổ tay học & luyện đề cho Thái Hưng'}
            </h1>
            <p className="muted" style={{ maxWidth: '58ch' }}>
              Mục tiêu 8–9 điểm, mở rộng 9,5+. Mức sẵn sàng chỉ dựa vào kết quả tự làm bài khi đề đổi số — học hiểu từng bước, không học vẹt.
            </p>
          </div>

          <div className="track-grid" role="radiogroup" aria-label="Chọn chế độ học">
            {TRACKS.map((t) => (
              <button
                key={t.id}
                type="button"
                role="radio"
                aria-checked={state.selectedTrack === t.id}
                className={`track-card ${state.selectedTrack === t.id ? 'selected' : ''}`}
                onClick={() => onSelectTrack(t.id)}
              >
                <span className="track-card-title">{t.title}</span>
                <span className="track-card-desc">{t.desc}</span>
              </button>
            ))}
          </div>

          <div className="row-wrap">
            <button type="button" className="btn btn-primary btn-lg" onClick={handleTrackAction}>
              <Play size={16} />
              {state.selectedTrack === 'thi-thu'
                ? 'Vào thi thử 90 phút'
                : state.onboardingDone
                ? `Tiếp tục học · ${lastLesson.shortTitle}`
                : 'Bắt đầu học ngay'}
            </button>
            <button type="button" className="btn btn-secondary btn-lg" onClick={onStartExamTab}>
              Thi thử 90 phút
            </button>
            <button type="button" className="btn btn-secondary btn-lg" onClick={onOpenFocusTab}>
              Trọng tâm thi cuối kỳ
            </button>
            <button type="button" className="btn btn-secondary btn-lg" onClick={onOpenBankTab}>
              Ngân hàng đề gốc
            </button>
            <button type="button" className="btn btn-secondary btn-lg" onClick={() => onOpenTopic('gtln')}>
              Tự luận trọng tâm • 3 điểm
            </button>
            <button type="button" className="btn btn-secondary btn-lg" onClick={onOpenErrorTab}>
              Ôn lỗi sai ({unresolvedErrors})
            </button>
          </div>

          {/* Study session presets */}
          <div className="row-wrap" style={{ gap: 6 }}>
            <span className="text-xs subtle" style={{ fontWeight: 600 }}>Thời lượng buổi học:</span>
            {[15, 30, 60, 90, 180].map((mins) => (
              <button
                key={mins}
                type="button"
                className={`btn btn-sm ${selectedPreset === mins ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setSelectedPreset(mins)}
              >
                {mins} phút
              </button>
            ))}
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => onAddStudyMinutes(selectedPreset)}
            >
              + Ghi nhận {selectedPreset}′
            </button>
          </div>

          {/* Real Progress Summary (zero fake data) */}
          <div className="panel-muted stack-xs">
            <div className="row-between text-sm" style={{ flexWrap: 'wrap', gap: 6 }}>
              <strong>Tiến độ thật trên thiết bị</strong>
              <span className="tabular muted">
                Thành thạo {masteredCount}/6 · Đề gốc {bankCompleted}/422 · Đã học {state.studyMinutesTotal} phút
              </span>
            </div>
            <div className="progress-track">
              <div className="progress-fill" style={{ width: `${(masteredCount / 6) * 100}%` }} />
            </div>
            <div className="row-between text-xs muted" style={{ flexWrap: 'wrap', gap: 6 }}>
              <span>
                Ưu tiên ôn yếu nhất: <strong>{weakestTopic.shortTitle}</strong>
              </span>
              <span>
                {estimatedScore !== null
                  ? `Điểm tham khảo (từ tỉ lệ đúng thật ${totalCorrect}/${totalAttempts}): ~${estimatedScore}/10 — chỉ mang tính ước lượng.`
                  : 'Làm bài để hiện ước lượng tham khảo (không bịa số).'}
              </span>
            </div>
          </div>
        </div>

        {/* Immediate interactive warm-up question from Section 1 */}
        <div className="warmup-box stack-md">
          <div className="row-between">
            <strong className="text-sm">Thử ngay · Câu khởi động</strong>
            <span className="badge badge-suggested">Cấp số cộng</span>
          </div>

          <p style={{ fontSize: '1.04rem', fontWeight: 600 }}>
            Dãy số <span className="tabular">3, 7, 11, 15</span> tăng bao nhiêu sau mỗi bước?
          </p>

          <div className="warmup-terms" aria-label="Minh họa dãy 3, 7, 11, 15">
            {[3, 7, 11, 15].map((num, idx) => (
              <React.Fragment key={num}>
                <span className={`term-node ${warmupState === 'done' ? 'active' : ''}`}>{num}</span>
                {idx < 3 && (
                  <span
                    className={`term-jump ${warmupState === 'done' ? 'show' : ''}`}
                    style={{ transitionDelay: `${idx * 120}ms` }}
                  >
                    <span>+4</span>
                    <ArrowRight size={14} />
                  </span>
                )}
              </React.Fragment>
            ))}
          </div>

          {warmupState !== 'done' ? (
            <form onSubmit={handleWarmupSubmit} className="row">
              <input
                type="text"
                className="input"
                value={warmupInput}
                onChange={(e) => {
                  setWarmupInput(e.target.value);
                  if (warmupState === 'wrong') setWarmupState('idle');
                }}
                placeholder="Nhập số tăng mỗi bước..."
                aria-label="Nhập mức tăng mỗi bước"
              />
              <button type="submit" className="btn btn-primary">
                Trả lời
              </button>
            </form>
          ) : (
            <div className="callout stack-xs">
              <div className="row">
                <CheckCircle2 size={16} color="var(--ok)" />
                <strong>Chính xác! Có 3 bước +4 từ số thứ nhất đến số thứ tư.</strong>
              </div>
              <p className="text-sm">
                Con số không đổi này gọi là <strong>công sai</strong>{' '}
                <MathText text="$d = 4$, với $u_1 = 3$ và $u_4 = 3 + 3\cdot 4 = 15$." />
              </p>
              <div>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => onOpenTopic('csc')}>
                  Học tiếp bài Cấp số cộng
                </button>
              </div>
            </div>
          )}

          {warmupState === 'wrong' && (
            <div className="callout callout-warn text-sm">
              Lấy số sau trừ số ngay trước: <span className="tabular">7 − 3 = ?</span>
            </div>
          )}
        </div>
      </section>

      {/* Teacher-confirmed Essay Topics */}
      <section className="stack-sm">
        <div className="section-head">
          <h2>Ba chủ đề tự luận giáo viên đã giới hạn</h2>
          <ProvenanceBadge label="Giáo viên xác nhận" />
        </div>
        <div className="three-col">
          {TEACHER_CONFIRMED_ESSAYS.map((item) => (
            <button
              key={item.id}
              type="button"
              className="panel stack-xs"
              style={{ textAlign: 'left', border: '1px solid var(--border-strong)', cursor: 'pointer' }}
              onClick={() => onOpenTopic(item.topicId)}
            >
              <div className="row-between">
                <span className="badge badge-confirmed">{item.question}</span>
                <span className="text-xs muted tabular">{item.score}</span>
              </div>
              <strong style={{ fontSize: '0.96rem', lineHeight: 1.4 }}>{item.title}</strong>
              <span className="text-xs" style={{ color: 'var(--accent)', fontWeight: 600 }}>
                Mở chuyên đề &amp; hình minh họa
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* Matrix Charts (after learning actions) */}
      <section className="stack-sm">
        <div className="section-head">
          <h2>Cơ cấu đề thi &amp; chiến lược 90 phút</h2>
          <span className="text-xs muted">Trọng số điểm tách biệt với tiến độ cá nhân</span>
        </div>
        <ExamCharts />
      </section>

      {/* Format Matrix + Cognitive Breakdown */}
      <section className="two-col">
        <div className="panel stack-sm">
          <div className="row-between">
            <h3>Ma trận hình thức</h3>
            <ProvenanceBadge label="Theo ma trận" />
          </div>
          <div className="lesson-table-wrap">
            <table className="lesson-table">
              <thead>
                <tr>
                  <th>Hình thức</th>
                  <th className="num">Số câu thi</th>
                  <th className="num">Ngân hàng gốc</th>
                  <th className="num">Điểm</th>
                </tr>
              </thead>
              <tbody>
                {FORMAT_MATRIX.map((r) => (
                  <tr key={r.format}>
                    <td>{r.format}</td>
                    <td className="num">{r.examCount}</td>
                    <td className="num">{r.bankCount}</td>
                    <td className="num"><strong>{r.points}</strong></td>
                  </tr>
                ))}
                <tr>
                  <td><strong>Tổng</strong></td>
                  <td className="num"><strong>21 câu lớn, 28 lệnh hỏi</strong></td>
                  <td className="num"><strong>210</strong></td>
                  <td className="num"><strong>10</strong></td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div className="panel stack-sm">
          <div className="row-between">
            <h3>Mức độ &amp; Thứ tự tích lũy điểm</h3>
            <ProvenanceBadge label="Theo ma trận" />
          </div>
          <div className="three-col">
            {COGNITIVE_BREAKDOWN.map((c) => (
              <div key={c.level} className="panel-muted stack-xs">
                <span className="text-xs muted">{c.level}</span>
                <strong className="tabular" style={{ fontSize: '1.25rem' }}>{c.points} điểm</strong>
                <span className="text-xs subtle">{c.note}</span>
              </div>
            ))}
          </div>
          <div className="stack-xs">
            {SCORE_MILESTONES.map((m) => (
              <div key={m.target} className="row text-sm">
                <span className="badge badge-matrix" style={{ minWidth: 66, justifyContent: 'center' }}>{m.label}</span>
                <span className="muted">{m.items}</span>
              </div>
            ))}
          </div>
          <p className="text-xs subtle">
            Đây là tổng điểm tối đa nếu làm đúng các nhóm tương ứng. Câu 16 có thể làm ngay sau câu 20 vì cùng kỹ thuật.
          </p>
        </div>
      </section>

      {/* Interactive 21-Question Map */}
      <section className="panel stack-sm">
        <div className="row-between">
          <div>
            <h3>Bản đồ 21 câu hỏi</h3>
            <p className="text-xs muted">Lọc theo mốc điểm hoặc nhấn vào từng câu để mở đúng chuyên đề.</p>
          </div>
          <div className="segmented">
            <button type="button" className={`seg-btn ${milestoneFilter === 0 ? 'active' : ''}`} onClick={() => setMilestoneFilter(0)}>
              Tất cả
            </button>
            {SCORE_MILESTONES.map((m) => (
              <button
                key={m.target}
                type="button"
                className={`seg-btn ${milestoneFilter === m.target ? 'active' : ''}`}
                onClick={() => setMilestoneFilter(m.target)}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        <div className="lesson-table-wrap">
          <table className="lesson-table">
            <thead>
              <tr>
                <th>Câu</th>
                <th>Dạng nên luyện</th>
                <th className="num">Điểm tối đa</th>
                <th>Mức theo ma trận</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {filteredQuestions.map((row) => (
                <tr key={row.number}>
                  <td className="tabular"><strong>{row.number}</strong></td>
                  <td>{row.pattern}</td>
                  <td className="num">{String(row.points).replace('.', ',')}</td>
                  <td><span className="badge badge-suggested">{row.level}</span></td>
                  <td style={{ textAlign: 'right' }}>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => onOpenTopic(row.topicId)}
                    >
                      Học bài
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Source control transparency */}
      <section className="panel-muted stack-xs">
        <strong className="text-sm">Ghi chú kiểm soát nguồn tài liệu</strong>
        <ul className="text-xs muted stack-xs">
          {SOURCE_CONTROL_NOTES.map((note, idx) => (
            <li key={idx}>{note}</li>
          ))}
        </ul>
      </section>
    </div>
  );
};
