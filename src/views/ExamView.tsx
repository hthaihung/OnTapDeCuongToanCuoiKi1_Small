import React, { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Clock, Flag, RefreshCw, Send } from 'lucide-react';
import { EXAM_A_QUESTIONS } from '../data/examA';
import { generateVariantExam } from '../math/generators';
import { answersEquivalent } from '../math/parser';
import { AppState, ExamAnswerValue, ExamHistoryItem, ExamQuestion, ExamSession, MistakeEntry } from '../types';
import { ProvenanceBadge } from '../components/Badge';
import { MathText } from '../components/MathText';
import { Geometry3DVisualizer } from '../components/visuals/Geometry3DVisualizer';

interface ExamViewProps {
  state: AppState;
  onStartExam: (session: ExamSession) => void;
  onUpdateAnswer: (qId: string, val: ExamAnswerValue) => void;
  onToggleFlag: (qId: string) => void;
  onSetScoringMode: (mode: 'linear' | 'moet') => void;
  onSetSelfScore: (key: 'q19' | 'q20' | 'q21a' | 'q21b', val: number | null) => void;
  onSubmitExam: (historyItem: ExamHistoryItem, mistakes: Omit<MistakeEntry, 'id' | 'timestamp' | 'resolved'>[]) => void;
  onClearExam: () => void;
  onJumpToTopic: (topicId: ExamQuestion['topicId']) => void;
}

const EXAM_DURATION_MS = 90 * 60 * 1000;

function formatTimer(ms: number): string {
  const safe = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function gradeTfQuestion(q: ExamQuestion, ans: ExamAnswerValue | undefined, mode: 'linear' | 'moet'): {
  score: number;
  rightCount: number;
} {
  const map = typeof ans === 'object' && ans ? ans : {};
  const items = q.tfItems ?? [];
  const rightCount = items.filter((it) => map[it.id] === it.answer).length;
  if (mode === 'moet') {
    const table = [0, 0.1, 0.25, 0.5, 1];
    return { score: table[rightCount] ?? 0, rightCount };
  }
  return { score: Number((rightCount * 0.25).toFixed(2)), rightCount };
}

function isQuestionAnswered(q: ExamQuestion, ans: ExamAnswerValue | undefined): boolean {
  if (ans === undefined) return false;
  if (q.kind === 'tf') {
    const m = typeof ans === 'object' ? ans : {};
    return Object.keys(m).length > 0;
  }
  return String(ans).trim().length > 0;
}

function evaluateAutoScore(session: ExamSession): {
  autoScore: number;
  details: Record<string, { correct: boolean; score: number; rightCount?: number }>;
} {
  let total = 0;
  const details: Record<string, { correct: boolean; score: number; rightCount?: number }> = {};

  for (const q of session.questions) {
    const ans = session.answers[q.id];
    if (q.part === 1) {
      const picked = q.choices?.find((c) => c.id === ans);
      const ok = Boolean(picked?.correct);
      const sc = ok ? 0.25 : 0;
      total += sc;
      details[q.id] = { correct: ok, score: sc };
    } else if (q.part === 2) {
      const { score, rightCount } = gradeTfQuestion(q, ans, session.part2ScoringMode);
      total += score;
      details[q.id] = { correct: rightCount === 4, score, rightCount };
    } else if (q.part === 3) {
      const ok = typeof ans === 'string' && ans.trim() !== '' && answersEquivalent(ans, q.expectedAnswer ?? '', q.tolerance ?? 0.01);
      const sc = ok ? 0.5 : 0;
      total += sc;
      details[q.id] = { correct: ok, score: sc };
    }
  }
  return { autoScore: Number(total.toFixed(2)), details };
}

export const ExamView: React.FC<ExamViewProps> = ({
  state,
  onStartExam,
  onUpdateAnswer,
  onToggleFlag,
  onSetScoringMode,
  onSetSelfScore,
  onSubmitExam,
  onClearExam,
  onJumpToTopic,
}) => {
  const session = state.activeExam;
  const [now, setNow] = useState(Date.now());
  const [reviewOnlyWrong, setReviewOnlyWrong] = useState(false);
  const [confirmSubmit, setConfirmSubmit] = useState(false);

  const isRunning = Boolean(session && session.submittedAt === null);

  useEffect(() => {
    if (!isRunning || !session) return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [isRunning, session]);

  const remainingMs = session ? Math.max(0, session.deadlineAt - now) : EXAM_DURATION_MS;

  const doSubmit = (sess: ExamSession) => {
    const { autoScore, details } = evaluateAutoScore(sess);
    const mistakes: Omit<MistakeEntry, 'id' | 'timestamp' | 'resolved'>[] = [];
    for (const q of sess.questions) {
      if (q.part === 4) continue;
      if (!details[q.id]?.correct) {
        let correctText = q.expectedAnswer ?? '';
        if (q.kind === 'mcq') correctText = q.choices?.find((c) => c.correct)?.label ?? '';
        if (q.kind === 'tf') correctText = (q.tfItems ?? []).map((i) => `${i.id}:${i.answer ? 'Đ' : 'S'}`).join(', ');
        const raw = sess.answers[q.id];
        mistakes.push({
          groupId: `exam-${q.number}`,
          topicId: q.topicId,
          questionSummary: `Câu ${q.number} (${sess.title}): ${q.prompt.slice(0, 110)}`,
          userAnswer: typeof raw === 'object' ? JSON.stringify(raw) : String(raw ?? '(bỏ trống)'),
          correctAnswer: correctText,
          errorTag: 'đọc sai yêu cầu',
          diagnostic: q.solution.slice(0, 160),
        });
      }
    }
    const hist: ExamHistoryItem = {
      examId: sess.examId,
      title: sess.title,
      submittedAt: Date.now(),
      autoScore,
      autoMax: 7,
      selfScore: null,
      selfMax: 3,
      part2ScoringMode: sess.part2ScoringMode,
    };
    setConfirmSubmit(false);
    onSubmitExam(hist, mistakes);
  };

  // Auto-submit when timer expires
  useEffect(() => {
    if (isRunning && session && now >= session.deadlineAt) {
      doSubmit(session);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [now, isRunning, session?.deadlineAt]);

  const graded = useMemo(() => (session ? evaluateAutoScore(session) : null), [session]);

  const startNew = (kind: 'examA' | 'variant') => {
    const startedAt = Date.now();
    const questions = kind === 'examA' ? EXAM_A_QUESTIONS : generateVariantExam(startedAt);
    onStartExam({
      examId: `${kind}-${startedAt}`,
      title: kind === 'examA' ? 'Đề thử A (90 phút)' : 'Đề luyện mới đổi số (90 phút)',
      sourceKind: kind,
      startedAt,
      deadlineAt: startedAt + EXAM_DURATION_MS,
      submittedAt: null,
      questions,
      answers: {},
      flags: {},
      part2ScoringMode: 'linear',
      part4SelfScores: { q19: null, q20: null, q21a: null, q21b: null },
    });
    setNow(startedAt);
    setReviewOnlyWrong(false);
  };

  // Start Screen
  if (!session) {
    return (
      <div className="stack-lg">
        <div className="panel stack-sm">
          <div className="row-wrap">
            <ProvenanceBadge label="Bài tự biên soạn" />
            <span className="badge badge-matrix">90 phút · 21 câu lớn · 10 điểm</span>
          </div>
          <h1 style={{ fontSize: '1.75rem' }}>Phòng thi thử 90 phút</h1>
          <p className="muted" style={{ maxWidth: '66ch' }}>
            Trong khi thi, toàn bộ gợi ý và đáp án được khóa hoàn toàn. Đề bài và thời gian còn lại được giữ nguyên nếu em tải lại trang. Sau khi nộp bài, phần chấm tự động (7 điểm) và phần tự đánh giá tự luận (3 điểm) sẽ được tách riêng rõ ràng.
          </p>

          <div className="two-col" style={{ marginTop: '0.5rem' }}>
            <div className="panel-muted stack-sm">
              <strong>Đề thử A · Bản chuẩn từ tài liệu</strong>
              <p className="text-sm muted">
                Đúng cấu trúc 12 trắc nghiệm, 2 đúng sai, 4 trả lời ngắn, 3 tự luận (có hình 3D riêng cho câu 21 đáy hình chữ nhật).
              </p>
              <button type="button" className="btn btn-primary" onClick={() => startNew('examA')}>
                Bắt đầu Đề thử A
              </button>
            </div>
            <div className="panel-muted stack-sm">
              <strong>Đề luyện mới · Đổi số tự động</strong>
              <p className="text-sm muted">
                Sinh đề 21 câu tương đương với số liệu mới để kiểm tra khả năng tự giải chống học thuộc.
              </p>
              <button type="button" className="btn btn-secondary" onClick={() => startNew('variant')}>
                <RefreshCw size={15} /> Tạo đề đổi số mới
              </button>
            </div>
          </div>
        </div>

        {state.examHistory.length > 0 && (
          <div className="panel stack-sm">
            <h3>Lịch sử bài thi luyện tập</h3>
            <p className="text-xs subtle">Lưu ý: Đây là điểm luyện tập tự theo dõi, không phải điểm chính thức.</p>
            <div className="lesson-table-wrap">
              <table className="lesson-table">
                <thead>
                  <tr>
                    <th>Đề thi</th>
                    <th>Thời gian nộp</th>
                    <th className="num">Điểm chấm tự động</th>
                    <th className="num">Quy tắc Đ/S</th>
                  </tr>
                </thead>
                <tbody>
                  {state.examHistory.map((h) => (
                    <tr key={h.examId}>
                      <td><strong>{h.title}</strong></td>
                      <td className="text-xs muted">{new Date(h.submittedAt).toLocaleString('vi-VN')}</td>
                      <td className="num"><strong>{String(h.autoScore).replace('.', ',')} / {h.autoMax}</strong></td>
                      <td className="num text-xs">{h.part2ScoringMode === 'linear' ? '0,25/ý' : 'Bậc thang'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    );
  }

  const submitted = session.submittedAt !== null;
  const minsLeft = remainingMs / 60000;
  const warn10 = isRunning && minsLeft <= 10 && minsLeft > 2;
  const warn2 = isRunning && minsLeft <= 2;

  const selfSum =
    session.part4SelfScores.q19 !== null ||
    session.part4SelfScores.q20 !== null ||
    session.part4SelfScores.q21a !== null ||
    session.part4SelfScores.q21b !== null
      ? Number(
          (
            (session.part4SelfScores.q19 ?? 0) +
            (session.part4SelfScores.q20 ?? 0) +
            (session.part4SelfScores.q21a ?? 0) +
            (session.part4SelfScores.q21b ?? 0)
          ).toFixed(2)
        )
      : null;

  const allSelfGraded =
    session.part4SelfScores.q19 !== null &&
    session.part4SelfScores.q20 !== null &&
    session.part4SelfScores.q21a !== null &&
    session.part4SelfScores.q21b !== null;

  const shownQuestions =
    submitted && reviewOnlyWrong && graded
      ? session.questions.filter((q) => q.part !== 4 && !graded.details[q.id]?.correct)
      : session.questions;

  return (
    <div className="stack-md">
      {/* Sticky Exam Status Bar */}
      <div className="exam-bar">
        <div className="row-wrap">
          <strong>{session.title}</strong>
          <ProvenanceBadge label="Bài tự biên soạn" />
          {!submitted && (
            <span className="text-xs muted">Không hiển thị gợi ý &amp; đáp án khi đang thi</span>
          )}
        </div>
        <div className="row">
          {!submitted ? (
            <>
              <span className={`exam-timer ${warn2 ? 'crit' : warn10 ? 'warn' : ''}`} aria-live="polite">
                <Clock size={15} style={{ verticalAlign: -2, marginRight: 6 }} />
                {formatTimer(remainingMs)}
              </span>
              <button type="button" className="btn btn-primary btn-sm" onClick={() => setConfirmSubmit(true)}>
                <Send size={14} /> Nộp bài
              </button>
            </>
          ) : (
            <button type="button" className="btn btn-secondary btn-sm" onClick={onClearExam}>
              Làm đề khác
            </button>
          )}
        </div>
      </div>

      {/* Time alerts */}
      {warn10 && (
        <div className="callout callout-warn row" role="alert">
          <AlertTriangle size={16} />
          <strong>Cảnh báo: còn dưới 10 phút!</strong> Hãy rà lại dấu, điều kiện và câu bỏ trống.
        </div>
      )}
      {warn2 && (
        <div className="callout callout-warn row" role="alert">
          <AlertTriangle size={16} color="var(--err)" />
          <strong>Sắp hết giờ (còn dưới 2 phút)!</strong> Hệ thống sẽ tự động nộp khi đồng hồ về 00:00.
        </div>
      )}

      {/* Post-submission Score Breakdown */}
      {submitted && graded && (
        <section className="panel stack-md">
          <div className="row-between">
            <div>
              <h2>Kết quả luyện tập</h2>
              <p className="text-xs muted">Điểm luyện tập tự theo dõi — KHÔNG phải điểm thi chính thức.</p>
            </div>
            <div className="row-wrap">
              <span className="text-xs muted">Cách tính Đúng/Sai:</span>
              <div className="segmented">
                <button
                  type="button"
                  className={`seg-btn ${session.part2ScoringMode === 'linear' ? 'active' : ''}`}
                  onClick={() => onSetScoringMode('linear')}
                >
                  Tuyến tính 0,25đ/ý
                </button>
                <button
                  type="button"
                  className={`seg-btn ${session.part2ScoringMode === 'moet' ? 'active' : ''}`}
                  onClick={() => onSetScoringMode('moet')}
                >
                  Bậc thang (0,1–0,25–0,5–1)
                </button>
              </div>
            </div>
          </div>

          <div className="score-grid">
            <div className="score-tile">
              <span className="text-xs muted">Phần I–III (Chấm tự động)</span>
              <div className="score-value" style={{ color: 'var(--accent)' }}>
                {String(graded.autoScore).replace('.', ',')} / 7
              </div>
              <span className="text-xs subtle">
                {session.part2ScoringMode === 'linear'
                  ? 'Giả định mặc định: 0,25đ mỗi ý Đ/S đúng'
                  : 'Giả định bậc thang: 1→0,1 · 2→0,25 · 3→0,5 · 4→1'}
              </span>
            </div>
            <div className="score-tile">
              <span className="text-xs muted">Phần IV (Tự đánh giá đối chiếu)</span>
              <div className="score-value" style={{ color: 'var(--graph)' }}>
                {selfSum === null ? '— / 3' : `${String(selfSum).replace('.', ',')} / 3`}
              </div>
              <span className="text-xs subtle">
                {allSelfGraded ? 'Đã tự chấm đủ 4 mục tự luận' : 'Chưa tự chấm đủ — hãy đối chiếu bên dưới'}
              </span>
            </div>
            <div className="score-tile">
              <span className="text-xs muted">Tổng điểm luyện (tạm tính)</span>
              <div className="score-value">
                {selfSum === null
                  ? '—'
                  : `${String(Number((graded.autoScore + selfSum).toFixed(2))).replace('.', ',')} / 10`}
              </div>
              <span className="text-xs subtle">Chỉ cộng khi em đã đối chiếu phần tự luận</span>
            </div>
          </div>

          <div className="row-wrap">
            <label className="row text-sm" style={{ cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={reviewOnlyWrong}
                onChange={(e) => setReviewOnlyWrong(e.target.checked)}
              />
              <span>Chỉ hiện câu chưa đúng ở Phần I–III</span>
            </label>
          </div>
        </section>
      )}

      {/* Main Exam Layout */}
      <div className="exam-layout">
        <div className="stack-md">
          {shownQuestions.map((q) => {
            const ans = session.answers[q.id];
            const flagged = Boolean(session.flags[q.id]);
            const det = submitted && graded ? graded.details[q.id] : undefined;

            return (
              <section
                key={q.id}
                id={`exam-q-${q.number}`}
                className="panel stack-sm"
                style={{
                  borderColor:
                    submitted && q.part !== 4
                      ? det?.correct
                        ? 'var(--ok)'
                        : 'var(--err)'
                      : flagged
                      ? 'var(--warn)'
                      : undefined,
                }}
              >
                <div className="row-between">
                  <div className="row-wrap">
                    <strong>Câu {q.number}</strong>
                    <span className="badge badge-suggested">
                      Phần {['I', 'II', 'III', 'IV'][q.part - 1]} · {String(q.maxScore).replace('.', ',')} điểm
                    </span>
                    {submitted && q.part !== 4 && (
                      <span className={`badge ${det?.correct ? 'badge-ok' : 'badge-err'}`}>
                        {q.part === 2
                          ? `Đúng ${det?.rightCount ?? 0}/4 ý · ${String(det?.score ?? 0).replace('.', ',')}đ`
                          : det?.correct
                          ? `Đúng · ${String(det.score).replace('.', ',')}đ`
                          : 'Chưa đúng · 0đ'}
                      </span>
                    )}
                  </div>
                  {!submitted && (
                    <button
                      type="button"
                      className={`btn btn-sm ${flagged ? 'btn-warn' : 'btn-ghost'}`}
                      onClick={() => onToggleFlag(q.id)}
                    >
                      <Flag size={13} /> {flagged ? 'Đã đánh dấu' : 'Đánh dấu'}
                    </button>
                  )}
                </div>

                <div><MathText text={q.prompt} /></div>

                {/* Distinct geometry figure for Đề A Câu 21 (rectangle base, M on SC) */}
                {q.geometryScene === 'scene_examA_21' && (
                  <Geometry3DVisualizer
                    defaultScene="scene_examA_21"
                    allowSceneSwitch={false}
                    examMode={!submitted}
                  />
                )}

                {/* Answer controls */}
                {q.kind === 'mcq' && q.choices && (
                  <div className="mcq-list">
                    {q.choices.map((ch, idx) => {
                      const keyChar = ['A', 'B', 'C', 'D'][idx] ?? String(idx + 1);
                      const selected = ans === ch.id;
                      let cls = 'mcq-option';
                      if (submitted && ch.correct) cls += ' correct';
                      else if (submitted && selected && !ch.correct) cls += ' wrong';
                      else if (selected) cls += ' selected';
                      return (
                        <button
                          key={ch.id}
                          type="button"
                          className={cls}
                          disabled={submitted}
                          onClick={() => onUpdateAnswer(q.id, ch.id)}
                        >
                          <span className="mcq-key">{keyChar}</span>
                          <span><MathText text={ch.label} /></span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {q.kind === 'tf' && q.tfItems && (
                  <div className="stack-xs">
                    {q.tfItems.map((it) => {
                      const map = typeof ans === 'object' && ans ? ans : {};
                      const val = map[it.id];
                      const ok = val === it.answer;
                      return (
                        <div key={it.id} className={`tf-row ${submitted ? (ok ? 'correct' : 'wrong') : ''}`}>
                          <div>
                            <strong>{it.id}.</strong> <MathText text={it.statement} />
                            {submitted && (
                              <div className="text-xs muted" style={{ marginTop: 3 }}>
                                Đáp án: <strong>{it.answer ? 'Đúng' : 'Sai'}</strong> — <MathText text={it.reason} />
                              </div>
                            )}
                          </div>
                          <div className="tf-toggle">
                            <button
                              type="button"
                              className={`tf-btn ${val === true ? 'active-true' : ''}`}
                              disabled={submitted}
                              onClick={() => onUpdateAnswer(q.id, { ...map, [it.id]: true })}
                            >
                              Đúng
                            </button>
                            <button
                              type="button"
                              className={`tf-btn ${val === false ? 'active-false' : ''}`}
                              disabled={submitted}
                              onClick={() => onUpdateAnswer(q.id, { ...map, [it.id]: false })}
                            >
                              Sai
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {q.kind === 'short' && (
                  <input
                    type="text"
                    className="input"
                    style={{ maxWidth: 260 }}
                    disabled={submitted}
                    value={typeof ans === 'string' ? ans : ''}
                    onChange={(e) => onUpdateAnswer(q.id, e.target.value)}
                    placeholder="Nhập đáp án ngắn..."
                    aria-label={`Đáp án câu ${q.number}`}
                  />
                )}

                {q.kind === 'essay' && (
                  <div className="stack-sm">
                    <textarea
                      className="textarea"
                      disabled={submitted}
                      value={typeof ans === 'string' ? ans : ''}
                      onChange={(e) => onUpdateAnswer(q.id, e.target.value)}
                      placeholder="Ghi tóm tắt các bước làm hoặc làm ra giấy rồi đối chiếu sau khi nộp..."
                      aria-label={`Bài làm câu ${q.number}`}
                    />
                  </div>
                )}

                {/* Unlocked solution ONLY after submission */}
                {submitted && (
                  <div className="panel-muted stack-xs">
                    <div className="row-between">
                      <strong className="text-sm">Hướng dẫn &amp; đáp án</strong>
                      {q.part !== 4 && !det?.correct && (
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => onJumpToTopic(q.topicId)}
                        >
                          Làm lại biến thể đổi số
                        </button>
                      )}
                    </div>
                    <div className="text-sm"><MathText text={q.solution} /></div>

                    {/* Part IV explicit self-grading (never auto-awarded) */}
                    {q.part === 4 && !q.subParts && (
                      <div className="stack-xs" style={{ marginTop: '0.4rem' }}>
                        {q.rubricSteps && (
                          <ul className="text-xs muted">
                            {q.rubricSteps.map((rs, i) => (
                              <li key={i}><MathText text={rs} /></li>
                            ))}
                          </ul>
                        )}
                        <div className="row-wrap">
                          <span className="text-xs"><strong>Tự chấm câu {q.number}:</strong></span>
                          {[0, 0.25, 0.5, 0.75, 1].map((sc) => {
                            const key = q.number === '19' ? 'q19' : 'q20';
                            const cur = session.part4SelfScores[key];
                            return (
                              <button
                                key={sc}
                                type="button"
                                className={`btn btn-sm ${cur === sc ? 'btn-primary' : 'btn-secondary'}`}
                                onClick={() => onSetSelfScore(key, sc)}
                              >
                                {String(sc).replace('.', ',')}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {q.part === 4 && q.subParts && (
                      <div className="stack-sm" style={{ marginTop: '0.4rem' }}>
                        {q.subParts.map((sp) => {
                          const cur = session.part4SelfScores[sp.key];
                          return (
                            <div key={sp.key} className="stack-xs">
                              <strong className="text-xs"><MathText text={sp.label} /></strong>
                              <p className="text-xs muted"><MathText text={sp.solution} /></p>
                              <div className="row-wrap">
                                {[0, 0.25, 0.5].map((sc) => (
                                  <button
                                    key={sc}
                                    type="button"
                                    className={`btn btn-sm ${cur === sc ? 'btn-primary' : 'btn-secondary'}`}
                                    onClick={() => onSetSelfScore(sp.key, sc)}
                                  >
                                    {String(sc).replace('.', ',')}
                                  </button>
                                ))}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </section>
            );
          })}
        </div>

        {/* Question Jump Map */}
        <aside className="exam-map panel stack-sm">
          <div className="row-between">
            <strong className="text-sm">Bản đồ câu hỏi</strong>
            <span className="text-xs muted tabular">
              {session.questions.filter((q) => isQuestionAnswered(q, session.answers[q.id])).length}/{session.questions.length}
            </span>
          </div>
          <div className="q-grid">
            {session.questions.map((q) => {
              const answered = isQuestionAnswered(q, session.answers[q.id]);
              const flagged = Boolean(session.flags[q.id]);
              let cls = 'q-chip';
              if (submitted && graded && q.part !== 4) {
                cls += graded.details[q.id]?.correct ? ' correct' : ' wrong';
              } else {
                if (answered) cls += ' answered';
                if (flagged) cls += ' flagged';
              }
              return (
                <button
                  key={q.id}
                  type="button"
                  className={cls}
                  onClick={() => {
                    document.getElementById(`exam-q-${q.number}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                  }}
                >
                  {q.number}
                </button>
              );
            })}
          </div>
          {!submitted && (
            <button type="button" className="btn btn-primary" onClick={() => setConfirmSubmit(true)}>
              Nộp bài thi
            </button>
          )}
        </aside>
      </div>

      {/* Confirm Submit Modal */}
      {confirmSubmit && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Xác nhận nộp bài">
          <div className="modal-panel stack-md">
            <h3>Xác nhận nộp bài?</h3>
            <p className="text-sm muted">
              Sau khi nộp, hệ thống sẽ khóa bài làm, chấm tự động Phần I–III và mở hướng dẫn giải Phần IV để em tự đối chiếu.
            </p>
            <div className="row">
              <button type="button" className="btn btn-primary" onClick={() => doSubmit(session)}>
                Nộp bài ngay
              </button>
              <button type="button" className="btn btn-secondary" onClick={() => setConfirmSubmit(false)}>
                Tiếp tục làm
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
