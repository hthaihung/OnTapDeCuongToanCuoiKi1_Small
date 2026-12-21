import React, { useState } from 'react';
import { CheckCircle2, Eye, EyeOff, Maximize2, Minimize2 } from 'lucide-react';
import { LESSONS } from '../data/lessons';
import { generateTopicQuestion } from '../math/generators';
import { answersEquivalent, parsePairAnswer, parseNumericAnswer } from '../math/parser';
import { AppState, ErrorTag, FixedDrill, PracticeQuestion, TopicId } from '../types';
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
  onToggleFocus: () => void;
  onMarkDrillDone: (topicId: TopicId, drillId: string) => void;
  onPracticeAttempt: (payload: {
    topicId: TopicId;
    groupId: string;
    variantHash: string;
    correct: boolean;
    usedHint: boolean;
    questionSummary: string;
    userAnswer: string;
    correctAnswer: string;
    errorTag?: ErrorTag;
    diagnostic?: string;
  }) => void;
}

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
    let ok = false;
    if (drill.kind === 'pair' && drill.expectedPair) {
      const pair = parsePairAnswer(`${pA}, ${pB}`);
      const e1 = parseNumericAnswer(drill.expectedPair[0]);
      const e2 = parseNumericAnswer(drill.expectedPair[1]);
      if (pair && e1 !== null && e2 !== null) {
        ok = Math.abs(pair[0] - e1) < 1e-4 && Math.abs(pair[1] - e2) < 1e-4;
      }
    } else {
      ok = answersEquivalent(val, drill.expected, 1e-4);
    }

    if (ok) {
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
  onToggleFocus,
  onMarkDrillDone,
  onPracticeAttempt,
}) => {
  const topicId = state.lastVisited.topicId;
  const lesson = LESSONS.find((l) => l.id === topicId) ?? LESSONS[0];
  const stat = state.topicStats[lesson.id];

  const [maskedExamples, setMaskedExamples] = useState<Record<string, boolean>>({});
  const [practiceMap, setPracticeMap] = useState<Record<string, PracticeQuestion>>({});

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
        return <Geometry3DVisualizer defaultScene="scene_1_21" allowSceneSwitch />;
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
