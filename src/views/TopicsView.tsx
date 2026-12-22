import React, { useState } from 'react';
import { CheckCircle2, Eye, EyeOff, Maximize2, Minimize2 } from 'lucide-react';
import { LESSONS } from '../data/lessons';
import { generateTopicQuestion } from '../math/generators';
import { gradeAnswer } from '../math/grading';
import { GEOMETRY_TEMPLATES } from '../math/geometryTemplates';
import { GeometryTemplateId, AppState, ErrorTag, FixedDrill, PracticeQuestion, TopicId } from '../types';
import { ProvenanceBadge } from '../components/Badge';
import { MathText } from '../components/MathText';
import { PracticeCard } from '../components/PracticeCard';
import { ContinuityVisualizer } from '../components/visuals/ContinuityVisualizer';
import { Geometry3DVisualizer } from '../components/visuals/Geometry3DVisualizer';
import { SequenceVisualizer } from '../components/visuals/SequenceVisualizer';
import { TrigMinMaxVisualizer } from '../components/visuals/TrigMinMaxVisualizer';
import { TrigRootsVisualizer } from '../components/visuals/TrigRootsVisualizer';

interface TopicsViewProps {
  state: AppState;
  onSelectTopic: (id: TopicId) => void;
  onOpenFocusTab: () => void;
  onToggleFocus: () => void;
  onMarkDrillDone: (topicId: TopicId, drillId: string) => void;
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
  onSetGuidedStep: (topicId: string, step: number) => void;
}

const TEN_STEPS = [
  { step: 1, title: 'Nhận diện dạng', desc: 'Đọc từ khóa để gọi đúng tên dạng bài.' },
  { step: 2, title: 'Kiến thức cần nhớ', desc: 'Chỉ ôn đúng phần nền tảng đang dùng.' },
  { step: 3, title: 'Công thức', desc: 'Ghi rõ biến số và điều kiện áp dụng.' },
  { step: 4, title: 'Cách làm', desc: 'Các bước giải cố định có thể lặp lại.' },
  { step: 5, title: 'Ví dụ mẫu', desc: 'Theo dõi lời giải chi tiết từng bước.' },
  { step: 6, title: 'Tự làm có hướng dẫn', desc: 'Dùng gợi ý từng nấc nếu bị khựng.' },
  { step: 7, title: 'Đổi số', desc: 'Làm biến thể mới với số liệu khác.' },
  { step: 8, title: 'Đổi cách hỏi', desc: 'Đổi đại lượng cần tìm để không học vẹt.' },
  { step: 9, title: 'Làm độc lập', desc: 'Ẩn toàn bộ hỗ trợ và tự giải trọn vẹn.' },
  { step: 10, title: 'Kiểm tra thành thạo', desc: 'Đúng 3 biến thể khác nhau liên tiếp không gợi ý.' },
];

const FixedDrillItem: React.FC<{
  drill: FixedDrill;
  completed: boolean;
  onComplete: () => void;
}> = ({ drill, completed, onComplete }) => {
  const [val, setVal] = useState('');
  const [pA, setPA] = useState('');
  const [pB, setPB] = useState('');
  const [status, setStatus] = useState<'idle' | 'ok' | 'wrong'>(completed ? 'ok' : 'idle');
  const [showSol, setShowSol] = useState(completed);
  const [showHint, setShowHint] = useState(false);

  const check = (e: React.FormEvent) => {
    e.preventDefault();
    // BUG-03 & BUG-09 FIX: strict typed AnswerSpec grading with independent pair inputs
    const res =
      drill.kind === 'pair'
        ? gradeAnswer([pA, pB], drill.answerSpec)
        : gradeAnswer(val, drill.answerSpec);

    if (res.correct) {
      setStatus('ok');
      setShowSol(true);
      onComplete();
    } else {
      setStatus('wrong');
    }
  };

  return (
    <div className="panel-muted stack-sm">
      <div className="row-between">
        <div className="text-sm" style={{ fontWeight: 600 }}>
          <MathText text={drill.prompt} />
        </div>
        {status === 'ok' && <span className="badge badge-ok">Đã xong</span>}
      </div>

      {status !== 'ok' && (
        <form onSubmit={check} className="row-wrap">
          {drill.kind === 'pair' ? (
            <>
              <input
                type="text"
                className="input input-sm"
                placeholder={drill.pairLabels?.[0] ?? 'Số 1'}
                value={pA}
                onChange={(e) => { setPA(e.target.value); setStatus('idle'); }}
              />
              <input
                type="text"
                className="input input-sm"
                placeholder={drill.pairLabels?.[1] ?? 'Số 2'}
                value={pB}
                onChange={(e) => { setPB(e.target.value); setStatus('idle'); }}
              />
            </>
          ) : (
            <input
              type="text"
              className="input input-sm"
              style={{ maxWidth: 180 }}
              placeholder="Đáp án..."
              value={val}
              onChange={(e) => { setVal(e.target.value); setStatus('idle'); }}
            />
          )}
          <button type="submit" className="btn btn-primary btn-sm">Nộp</button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setShowHint((h) => !h)}>
            Gợi ý
          </button>
        </form>
      )}

      {showHint && status !== 'ok' && (
        <p className="text-xs muted"><MathText text={`Gợi ý: ${drill.hint}`} /></p>
      )}
      {status === 'wrong' && (
        <div className="row-wrap text-xs" style={{ color: 'var(--warn)', fontWeight: 600 }}>
          <span>Chưa đúng — hãy thử lại trước khi mở đáp án.</span>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setShowSol(true)}>
            Mở đáp án
          </button>
        </div>
      )}
      {showSol && (
        <div className="text-sm" style={{ color: 'var(--accent)', paddingTop: 2 }}>
          <MathText text={`Đáp án: ${drill.solution}`} />
        </div>
      )}
    </div>
  );
};

export const TopicsView: React.FC<TopicsViewProps> = ({
  state,
  onSelectTopic,
  onOpenFocusTab,
  onToggleFocus,
  onMarkDrillDone,
  onPracticeAttempt,
  onSetGuidedStep,
}) => {
  const topicId = state.lastVisited.topicId;
  const lesson = LESSONS.find((l) => l.id === topicId) ?? LESSONS[0];
  const stat = state.topicStats[lesson.id];
  const currentStep = state.guidedStepByTopic?.[lesson.id] ?? 1;

  const [maskedExamples, setMaskedExamples] = useState<Record<string, boolean>>({});
  const [practiceMap, setPracticeMap] = useState<Record<string, PracticeQuestion>>({});
  const [selectedGeomTpl, setSelectedGeomTpl] = useState<GeometryTemplateId>('pyramid_parallelogram');

  const currentQuestion =
    practiceMap[lesson.id] ?? generateTopicQuestion(lesson.id);

  const regenQuestion = () => {
    const next = generateTopicQuestion(lesson.id);
    setPracticeMap((m) => ({ ...m, [lesson.id]: next }));
  };

  const renderVisualizer = () => {
    switch (lesson.id) {
      case 'csc':
        return <SequenceVisualizer defaultMode="csc" />;
      case 'csn':
        return <SequenceVisualizer defaultMode="csn" />;
      case 'gtln':
        return <TrigMinMaxVisualizer />;
      case 'lim_cont':
        return <ContinuityVisualizer />;
      case 'geom':
        return (
          <div className="stack-sm">
            <div className="row-wrap" style={{ gap: 6 }}>
              {GEOMETRY_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  className={`btn btn-sm ${selectedGeomTpl === tpl.id ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => setSelectedGeomTpl(tpl.id)}
                >
                  {tpl.shortTitle}
                </button>
              ))}
            </div>
            <Geometry3DVisualizer key={selectedGeomTpl} templateId={selectedGeomTpl} allowSceneSwitch={false} />
          </div>
        );
      case 'trig':
        return <TrigRootsVisualizer />;
    }
  };

  return (
    <div className="stack-sm">
      {/* Mobile / Tablet Topic Pill Strip */}
      <div className="topic-pill-strip" role="tablist" aria-label="Chọn chuyên đề">
        {LESSONS.map((l) => (
          <button
            key={l.id}
            type="button"
            className={`topic-pill ${l.id === lesson.id ? 'active' : ''}`}
            onClick={() => onSelectTopic(l.id)}
          >
            {l.order}. {l.shortTitle}
          </button>
        ))}
      </div>

      <div className="topics-layout" data-focus={state.focusMode ? 'true' : 'false'}>
        {/* Left TOC */}
        <aside className="topics-toc" aria-label="Mục lục chuyên đề">
          <strong className="text-xs muted" style={{ padding: '0 0.78rem 0.25rem' }}>
            6 chuyên đề trọng tâm
          </strong>
          {LESSONS.map((l) => {
            const st = state.topicStats[l.id];
            return (
              <button
                key={l.id}
                type="button"
                className={`toc-item ${l.id === lesson.id ? 'active' : ''}`}
                onClick={() => onSelectTopic(l.id)}
              >
                <span className="toc-title">
                  {l.order}. {l.shortTitle}
                </span>
                <span className="toc-meta tabular">
                  <span>{l.scoreLabel}</span>
                  {st.mastered ? (
                    <span style={{ color: 'var(--ok)', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 2 }}>
                      <CheckCircle2 size={12} /> Đạt
                    </span>
                  ) : st.streakNoHint > 0 ? (
                    <span>{st.streakNoHint}/3</span>
                  ) : null}
                </span>
              </button>
            );
          })}
        </aside>

        {/* Center Study Column */}
        <article className="topics-content">
          {/* Teacher-confirmed 3-point essay quick jump banner */}
          <div className="panel-muted row-between" style={{ flexWrap: 'wrap', gap: 8, marginBottom: '0.75rem' }}>
            <div>
              <strong className="text-sm">Tự luận trọng tâm • 3 điểm (Giáo viên xác nhận)</strong>
              <p className="text-xs muted">Câu 19 (GTLN/GTNN) · Câu 20 (Liên tục tại điểm) · Câu 21a/b (Song song 3D · 10 mẫu hình)</p>
            </div>
            <div className="row" style={{ gap: 6, flexWrap: 'wrap' }}>
              <button type="button" className={`btn btn-sm ${lesson.id === 'gtln' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => onSelectTopic('gtln')}>Câu 19</button>
              <button type="button" className={`btn btn-sm ${lesson.id === 'lim_cont' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => onSelectTopic('lim_cont')}>Câu 20</button>
              <button type="button" className={`btn btn-sm ${lesson.id === 'geom' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => onSelectTopic('geom')}>Câu 21a/b</button>
              <button type="button" className="btn btn-sm btn-secondary" onClick={onOpenFocusTab}>Trọng tâm mới</button>
            </div>
          </div>

          {/* 10-step "Học từ mất gốc" progress strip */}
          <div className="panel stack-xs" style={{ marginBottom: '0.75rem' }}>
            <div className="row-between" style={{ flexWrap: 'wrap', gap: 6 }}>
              <strong className="text-sm">Học từ mất gốc · Bước {currentStep}/10: {TEN_STEPS[currentStep - 1].title}</strong>
              <span className="text-xs muted">{TEN_STEPS[currentStep - 1].desc}</span>
            </div>
            <div className="row" style={{ gap: 4, flexWrap: 'wrap' }}>
              {TEN_STEPS.map((s) => (
                <button
                  key={s.step}
                  type="button"
                  className={`btn btn-sm ${s.step === currentStep ? 'btn-primary' : s.step < currentStep ? 'btn-secondary' : 'btn-ghost'}`}
                  style={{ minWidth: 32, padding: '2px 8px' }}
                  title={`${s.step}. ${s.title}`}
                  onClick={() => onSetGuidedStep(lesson.id, s.step)}
                >
                  {s.step}
                </button>
              ))}
            </div>
          </div>

          <header className="panel stack-sm">
            <div className="row-between">
              <div className="row-wrap">
                {lesson.provenance && <ProvenanceBadge label={lesson.provenance} />}
                <span className="badge badge-suggested">{lesson.examRef}</span>
                <span className="badge badge-matrix">{lesson.scoreLabel}</span>
              </div>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={onToggleFocus}
                aria-pressed={state.focusMode}
              >
                {state.focusMode ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
                {state.focusMode ? 'Hiện hình & mục lục' : 'Chế độ tập trung'}
              </button>
            </div>

            <h1 style={{ fontSize: '1.65rem' }}>{lesson.title}</h1>
            <p className="muted"><MathText text={`**Mục tiêu:** ${lesson.goal}`} /></p>
            <div className="row-wrap text-xs subtle">
              <span>Thời lượng gợi ý: <strong>{lesson.minutesFull} phút</strong> (ôn gấp: {lesson.minutesCrash} phút)</span>
            </div>
          </header>

          {/* Inline visualizer on narrow screens */}
          {!state.focusMode && (
            <div className="inline-visual-slot">{renderVisualizer()}</div>
          )}

          {/* Core concepts */}
          {lesson.concepts.map((c, idx) => (
            <section key={idx} className="panel stack-sm">
              <h2>{c.heading}</h2>
              {c.paragraphs.map((p, pi) => (
                <p key={pi}><MathText text={p} /></p>
              ))}
              {c.displayFormulas?.map((f, fi) => (
                <div key={fi} className="panel-muted">
                  <MathText text={`$$${f}$$`} />
                </div>
              ))}
              {c.bullets && c.bullets.length > 0 && (
                <ul className="stack-xs">
                  {c.bullets.map((b, bi) => (
                    <li key={bi}><MathText text={b} /></li>
                  ))}
                </ul>
              )}
              {c.table && (
                <div className="lesson-table-wrap">
                  <table className="lesson-table">
                    <thead>
                      <tr>
                        {c.table.headers.map((h, hi) => (
                          <th key={hi}><MathText text={h} /></th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {c.table.rows.map((row, ri) => (
                        <tr key={ri}>
                          {row.map((cell, ci) => (
                            <td key={ci}><MathText text={cell} /></td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              {c.callout && (
                <div className={`callout ${c.callout.tone === 'warn' ? 'callout-warn' : c.callout.tone === 'graph' ? 'callout-graph' : ''}`}>
                  <MathText text={c.callout.text} />
                </div>
              )}
            </section>
          ))}

          {/* Formula table */}
          {lesson.formulaTable && (
            <section className="panel stack-sm">
              <h2>Bảng công thức nhanh</h2>
              <div className="lesson-table-wrap">
                <table className="lesson-table">
                  <thead>
                    <tr>
                      <th>Khi đề cho hoặc hỏi</th>
                      <th>Công thức</th>
                    </tr>
                  </thead>
                  <tbody>
                    {lesson.formulaTable.map((row, ri) => (
                      <tr key={ri}>
                        <td><MathText text={row.situation} /></td>
                        <td><MathText text={row.formula} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* Worked examples with hide/reveal toggle */}
          {lesson.workedExamples.map((ex) => {
            const masked = maskedExamples[ex.id] ?? false;
            return (
              <section key={ex.id} className="panel stack-sm">
                <div className="row-between">
                  <h3><MathText text={ex.title} /></h3>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => setMaskedExamples((m) => ({ ...m, [ex.id]: !masked }))}
                  >
                    {masked ? <Eye size={14} /> : <EyeOff size={14} />}
                    {masked ? 'Hiện lời giải' : 'Che lời giải'}
                  </button>
                </div>
                <p style={{ fontWeight: 500 }}><MathText text={ex.prompt} /></p>
                {masked ? (
                  <div className="solution-cover">
                    <span className="text-sm muted">Lời giải đang được che để em tự trình bày ra giấy trước.</span>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => setMaskedExamples((m) => ({ ...m, [ex.id]: false }))}
                    >
                      Đối chiếu lời giải
                    </button>
                  </div>
                ) : (
                  <>
                    <ul className="step-list text-sm">
                      {ex.steps.map((st, si) => (
                        <li key={si}>
                          <span className="step-num">{si + 1}</span>
                          <span><MathText text={st} /></span>
                        </li>
                      ))}
                    </ul>
                    <div className="callout text-sm">
                      <strong>Kết luận:</strong> <MathText text={ex.conclusion} />
                    </div>
                  </>
                )}
                {ex.note && <p className="text-xs subtle"><MathText text={ex.note} /></p>}
              </section>
            );
          })}

          {/* Fixed Drills from markdown (hidden answers until submit) */}
          <section className="panel stack-sm">
            <h3>Bài đổi số tự luyện trong bài học</h3>
            <p className="text-xs muted">Đáp án chỉ hiện sau khi em nộp đúng hoặc tự chọn mở.</p>
            <div className="stack-sm">
              {lesson.fixedDrills.map((d) => (
                <FixedDrillItem
                  key={d.id}
                  drill={d}
                  completed={stat.completedDrillIds.includes(d.id)}
                  onComplete={() => onMarkDrillDone(lesson.id, d.id)}
                />
              ))}
            </div>
          </section>

          {/* Controlled infinite PracticeCard */}
          <PracticeCard
            question={currentQuestion}
            stat={stat}
            onNewVariant={regenQuestion}
            onAttempt={(payload) =>
              onPracticeAttempt({
                topicId: lesson.id,
                groupId: currentQuestion.groupId,
                variantHash: currentQuestion.variantHash,
                questionSummary: currentQuestion.prompt.slice(0, 140),
                ...payload,
              })
            }
          />

          {/* Original bank roadmap notes */}
          {lesson.bankNotes && (
            <div className="panel-muted stack-xs">
              <strong className="text-xs">Gợi ý nếu em có đề cương gốc</strong>
              {lesson.bankNotes.map((n, i) => (
                <p key={i} className="text-xs muted">{n}</p>
              ))}
            </div>
          )}
        </article>

        {/* Right Sticky Interactive Visualizer */}
        <aside className="topics-visual" aria-label="Hình minh họa tương tác">
          {renderVisualizer()}
        </aside>
      </div>
    </div>
  );
};
