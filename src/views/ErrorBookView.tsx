import React, { useState } from 'react';
import { CheckCircle2, RefreshCw } from 'lucide-react';
import { LESSONS, LESSON_MAP } from '../data/lessons';
import { SCHEDULE_240, SCHEDULE_480 } from '../data/matrix';
import { generateTopicQuestion } from '../math/generators';
import { AppState, ErrorTag, MISTAKE_CAUSES, PracticeQuestion, TopicId } from '../types';
import { MathText } from '../components/MathText';
import { PracticeCard } from '../components/PracticeCard';

interface ErrorBookViewProps {
  state: AppState;
  onResolveError: (id: string, resolved: boolean) => void;
  onUpdateErrorTag: (id: string, errorTag: ErrorTag) => void;
  onToggleSchedule480: (id: string) => void;
  onToggleSchedule240: (id: string) => void;
  onOpenTopic: (topicId: TopicId) => void;
  onPracticeAttempt: (payload: {
    topicId: TopicId;
    groupId: string;
    variantHash: string;
    correct: boolean;
    usedHint: boolean;
    revealedSolution?: boolean;
    questionSummary: string;
    userAnswer: string;
    correctAnswer: string;
    errorTag?: ErrorTag;
    diagnostic?: string;
  }) => void;
}

const ERROR_TAGS: ErrorTag[] = MISTAKE_CAUSES;

export const ErrorBookView: React.FC<ErrorBookViewProps> = ({
  state,
  onResolveError,
  onUpdateErrorTag,
  onToggleSchedule480,
  onToggleSchedule240,
  onOpenTopic,
  onPracticeAttempt,
}) => {
  const [tagFilter, setTagFilter] = useState<ErrorTag | 'all'>('all');
  const [topicFilter, setTopicFilter] = useState<TopicId | 'all'>('all');
  const [showResolved, setShowResolved] = useState(false);
  const [retryState, setRetryState] = useState<{ errId: string; question: PracticeQuestion } | null>(null);
  const [scheduleTab, setScheduleTab] = useState<'480' | '240'>('480');

  const filteredErrors = state.errorLog.filter((e) => {
    if (!showResolved && e.resolved) return false;
    if (tagFilter !== 'all' && e.errorTag !== tagFilter) return false;
    if (topicFilter !== 'all' && e.topicId !== topicFilter) return false;
    return true;
  });

  const done480 = SCHEDULE_480.filter((s) => state.scheduleChecks480[s.id]).reduce((sum, s) => sum + s.minutes, 0);
  const done240 = SCHEDULE_240.filter((s) => state.scheduleChecks240[s.id]).reduce((sum, s) => sum + s.minutes, 0);

  return (
    <div className="stack-lg">
      {/* Mastery Grid */}
      <section className="stack-sm">
        <div className="section-head">
          <h2>Mức thành thạo theo chuyên đề</h2>
          <span className="text-xs muted">Đạt thành thạo khi đúng 3 biến thể khác nhau liên tiếp không mở gợi ý</span>
        </div>
        <div className="three-col">
          {LESSONS.map((l) => {
            const st = state.topicStats[l.id];
            const pct = st.mastered ? 100 : (Math.min(3, st.streakNoHint) / 3) * 100;
            return (
              <div key={l.id} className="panel stack-xs">
                <div className="row-between">
                  <strong>{l.shortTitle}</strong>
                  <div className="row">
                    {st.needsReview && <span className="badge badge-warn">Cần ôn lại</span>}
                    <span className={`badge ${st.mastered ? 'badge-ok' : 'badge-suggested'}`}>
                      {st.mastered ? 'Thành thạo' : `${st.streakNoHint}/3`}
                    </span>
                  </div>
                </div>
                <div className="progress-track">
                  <div className="progress-fill" style={{ width: `${pct}%`, background: st.mastered ? 'var(--ok)' : 'var(--accent)' }} />
                </div>
                <div className="row-between text-xs muted tabular">
                  <span>{st.correct}/{st.attempts} lượt đúng</span>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => onOpenTopic(l.id)}>
                    Luyện tiếp
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Error Log */}
      <section className="panel stack-md">
        <div className="row-between">
          <div>
            <h2>Sổ lỗi &amp; làm lại biến thể</h2>
            <p className="text-xs muted">Mọi câu sai khi luyện tập hoặc thi thử được lưu lại kèm nhãn nguyên nhân.</p>
          </div>
          <label className="row text-xs" style={{ cursor: 'pointer' }}>
            <input type="checkbox" checked={showResolved} onChange={(e) => setShowResolved(e.target.checked)} />
            <span>Hiện lỗi đã sửa</span>
          </label>
        </div>

        <div className="row-wrap">
          <div className="segmented">
            <button type="button" className={`seg-btn ${tagFilter === 'all' ? 'active' : ''}`} onClick={() => setTagFilter('all')}>
              Mọi loại lỗi
            </button>
            {ERROR_TAGS.map((t) => (
              <button key={t} type="button" className={`seg-btn ${tagFilter === t ? 'active' : ''}`} onClick={() => setTagFilter(t)}>
                {t}
              </button>
            ))}
          </div>
          <select
            className="input input-sm"
            style={{ maxWidth: 190 }}
            value={topicFilter}
            onChange={(e) => setTopicFilter(e.target.value as TopicId | 'all')}
            aria-label="Lọc lỗi theo chuyên đề"
          >
            <option value="all">Tất cả chuyên đề</option>
            {LESSONS.map((l) => (
              <option key={l.id} value={l.id}>{l.shortTitle}</option>
            ))}
          </select>
        </div>

        {retryState && (
          <div className="stack-xs">
            <div className="row-between">
              <strong className="text-sm">Biến thể mới để sửa lỗi</strong>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setRetryState(null)}>
                Đóng
              </button>
            </div>
            <PracticeCard
              compact
              question={retryState.question}
              stat={state.topicStats[retryState.question.topicId]}
              onNewVariant={() =>
                setRetryState({
                  errId: retryState.errId,
                  question: generateTopicQuestion(retryState.question.topicId),
                })
              }
              onAttempt={(payload) => {
                onPracticeAttempt({
                  topicId: retryState.question.topicId,
                  groupId: retryState.question.groupId,
                  variantHash: retryState.question.variantHash,
                  questionSummary: retryState.question.prompt.slice(0, 140),
                  ...payload,
                });
                if (payload.correct) {
                  onResolveError(retryState.errId, true);
                }
              }}
            />
          </div>
        )}

        {filteredErrors.length === 0 ? (
          <div className="panel-muted text-sm muted">
            {state.errorLog.length === 0
              ? 'Chưa có lỗi nào được ghi lại. Khi làm bài ở mục Chuyên đề hoặc Thi thử, các câu sai sẽ tự xuất hiện ở đây.'
              : 'Không có lỗi nào khớp bộ lọc hiện tại.'}
          </div>
        ) : (
          <div className="stack-sm">
            {filteredErrors.map((err) => (
              <div key={err.id} className="panel-muted stack-xs">
                <div className="row-between">
                  <div className="row-wrap">
                    <span className="badge badge-warn">{err.errorTag}</span>
                    <span className="badge badge-suggested">{LESSON_MAP[err.topicId]?.shortTitle ?? err.topicId}</span>
                    {err.resolved && <span className="badge badge-ok">Đã sửa</span>}
                  </div>
                  <span className="text-xs subtle">{new Date(err.timestamp).toLocaleDateString('vi-VN')}</span>
                </div>
                <div className="text-sm"><MathText text={err.questionSummary} /></div>
                <div className="row-wrap text-xs">
                  <span style={{ color: 'var(--err)' }}>Em nhập: <MathText text={err.userAnswer} /></span>
                  <span style={{ color: 'var(--ok)' }}>Đúng: <MathText text={err.correctAnswer} /></span>
                </div>
                <p className="text-xs muted"><MathText text={err.diagnostic} /></p>
                <div className="row-wrap">
                  <select
                    className="input input-sm"
                    style={{ maxWidth: 210 }}
                    value={err.errorTag}
                    onChange={(e) => onUpdateErrorTag(err.id, e.target.value as ErrorTag)}
                    aria-label="Chọn nguyên nhân sai"
                  >
                    {!MISTAKE_CAUSES.includes(err.errorTag) && (
                      <option value={err.errorTag}>{err.errorTag}</option>
                    )}
                    {MISTAKE_CAUSES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => setRetryState({ errId: err.id, question: generateTopicQuestion(err.topicId) })}
                  >
                    <RefreshCw size={13} /> Đổi số / biến thể mới
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => onOpenTopic(err.topicId)}
                  >
                    Xem lại bài học
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => onResolveError(err.id, !err.resolved)}
                  >
                    <CheckCircle2 size={13} /> {err.resolved ? 'Đánh dấu chưa xong' : 'Đánh dấu đã hiểu'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Study Schedules: 480m & 240m */}
      <section className="panel stack-md">
        <div className="row-between">
          <div>
            <h2>Lịch học &amp; đánh dấu hoàn thành</h2>
            <p className="text-xs muted">
              Gợi ý phân bổ ngoài thi thử: 20% thẻ nhớ công thức · 60% giải giấy · 20% chữa lỗi.
            </p>
          </div>
          <div className="segmented">
            <button
              type="button"
              className={`seg-btn ${scheduleTab === '480' ? 'active' : ''}`}
              onClick={() => setScheduleTab('480')}
            >
              Lịch 480 phút ({done480}/480′)
            </button>
            <button
              type="button"
              className={`seg-btn ${scheduleTab === '240' ? 'active' : ''}`}
              onClick={() => setScheduleTab('240')}
            >
              Ôn gấp 240 phút ({done240}/240′)
            </button>
          </div>
        </div>

        {scheduleTab === '480' ? (
          <div className="stack-xs">
            {SCHEDULE_480.map((s) => {
              const checked = Boolean(state.scheduleChecks480[s.id]);
              return (
                <label key={s.id} className={`check-row ${checked ? 'done' : ''}`}>
                  <input type="checkbox" checked={checked} onChange={() => onToggleSchedule480(s.id)} />
                  <div style={{ flex: 1 }}>
                    <div className="row-between">
                      <strong className="text-sm">{s.session}</strong>
                      <span className="badge badge-suggested tabular">{s.minutes} phút</span>
                    </div>
                    <p className="text-xs muted">{s.goal}</p>
                  </div>
                </label>
              );
            })}
          </div>
        ) : (
          <div className="stack-xs">
            {SCHEDULE_240.map((s) => {
              const checked = Boolean(state.scheduleChecks240[s.id]);
              return (
                <label key={s.id} className={`check-row ${checked ? 'done' : ''}`}>
                  <input type="checkbox" checked={checked} onChange={() => onToggleSchedule240(s.id)} />
                  <div style={{ flex: 1 }}>
                    <div className="row-between">
                      <strong className="text-sm">{s.session}</strong>
                      <span className="badge badge-suggested tabular">{s.minutes} phút</span>
                    </div>
                    <p className="text-xs muted">{s.goal}</p>
                  </div>
                </label>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
