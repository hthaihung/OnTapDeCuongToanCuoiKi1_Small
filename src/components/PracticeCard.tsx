import React, { useEffect, useState } from 'react';
import { CheckCircle2, Eye, HelpCircle, RefreshCw, XCircle } from 'lucide-react';
import { formatAnswerCheck } from '../math/generators';
import { ErrorTag, PracticeQuestion, TopicStat } from '../types';
import { ProvenanceBadge } from './Badge';
import { MathText } from './MathText';

interface PracticeCardProps {
  question: PracticeQuestion;
  stat?: TopicStat;
  onNewVariant: () => void;
  onAttempt: (payload: {
    correct: boolean;
    usedHint: boolean;
    revealedSolution: boolean;
    userAnswer: string;
    correctAnswer: string;
    errorTag?: ErrorTag;
    diagnostic?: string;
  }) => void;
  compact?: boolean;
}

export const PracticeCard: React.FC<PracticeCardProps> = ({
  question,
  stat,
  onNewVariant,
  onAttempt,
  compact = false,
}) => {
  const [input, setInput] = useState('');
  const [pairA, setPairA] = useState('');
  const [pairB, setPairB] = useState('');
  const [tfMap, setTfMap] = useState<Record<string, boolean>>({});
  const [hintLevel, setHintLevel] = useState(0);
  const [status, setStatus] = useState<'idle' | 'wrong' | 'correct'>('idle');
  const [attemptsOnCard, setAttemptsOnCard] = useState(0);
  const [recordedCorrect, setRecordedCorrect] = useState(false);
  const [diag, setDiag] = useState<{ tag: ErrorTag; message: string } | null>(null);
  const [showSolution, setShowSolution] = useState(false);
  const [everRevealedSolution, setEverRevealedSolution] = useState(false);

  useEffect(() => {
    setInput('');
    setPairA('');
    setPairB('');
    setTfMap({});
    setHintLevel(0);
    setStatus('idle');
    setAttemptsOnCard(0);
    setRecordedCorrect(false);
    setDiag(null);
    setShowSolution(false);
    setEverRevealedSolution(false);
  }, [question.id]);

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    // Prevent double submission from inflating mastery/stats
    if (recordedCorrect) return;

    let userRaw: string | [string, string] | Record<string, boolean> = input;
    let userDisplay = input;
    let correctDisplay = question.expectedAnswer ?? '';

    if (question.kind === 'pair') {
      // BUG-09 FIX: Pass independent pair array (never comma-joined string)
      userRaw = [pairA, pairB];
      userDisplay = `(${pairA || '?'}, ${pairB || '?'})`;
      correctDisplay = `(${(question.expectedPair ?? ['', '']).join(', ')})`;
    } else if (question.kind === 'tf') {
      userRaw = tfMap;
      userDisplay = (question.tfItems ?? [])
        .map((it) => `${it.id}:${tfMap[it.id] === undefined ? '?' : tfMap[it.id] ? 'Đ' : 'S'}`)
        .join(', ');
      correctDisplay = (question.tfItems ?? []).map((it) => `${it.id}:${it.answer ? 'Đ' : 'S'}`).join(', ');
    } else if (question.kind === 'mcq') {
      const picked = question.choices?.find((c) => c.id === input);
      const ok = question.choices?.find((c) => c.correct);
      userDisplay = picked ? picked.label : '(chưa chọn)';
      correctDisplay = ok ? ok.label : '';
    }

    const res = formatAnswerCheck(question, userRaw);
    setAttemptsOnCard((n) => n + 1);

    if (res.correct) {
      setStatus('correct');
      setRecordedCorrect(true);
      setDiag(null);
      setShowSolution(true);
      onAttempt({
        correct: true,
        usedHint: hintLevel > 0,
        revealedSolution: everRevealedSolution,
        userAnswer: userDisplay,
        correctAnswer: correctDisplay,
      });
    } else {
      setStatus('wrong');
      setDiag(res.diagnostic ?? { tag: 'đọc sai yêu cầu', message: question.commonPitfall });
      onAttempt({
        correct: false,
        usedHint: hintLevel > 0,
        revealedSolution: everRevealedSolution,
        userAnswer: userDisplay,
        correctAnswer: correctDisplay,
        errorTag: res.diagnostic?.tag,
        diagnostic: res.diagnostic?.message,
      });
    }
  };

  const canRevealSolution = attemptsOnCard >= 1 || hintLevel >= 2 || status === 'correct';
  const streak = Math.min(3, stat?.streakNoHint ?? 0);

  return (
    <div className="practice-card">
      <div className="row-between">
        <div className="row-wrap">
          <strong className="text-sm">Tự làm · Đổi số chống học thuộc</strong>
          {question.questionNumber && (
            <span className="badge badge-matrix">Câu {question.questionNumber}</span>
          )}
          {question.provenance && <ProvenanceBadge label={question.provenance} />}
        </div>
        {stat && (
          <div className="row" title="Đúng 3 biến thể khác nhau liên tiếp không mở gợi ý hoặc lời giải để đạt thành thạo">
            {stat.needsReview && (
              <span className="badge badge-warn">Cần ôn lại</span>
            )}
            <span className="text-xs muted tabular">
              {stat.mastered ? 'Thành thạo' : `Chuỗi ${streak}/3`}
            </span>
            <span className="streak-dots" aria-hidden="true">
              {[0, 1, 2].map((i) => (
                <span key={i} className={`streak-dot ${stat.mastered && !stat.needsReview || i < streak ? 'filled' : ''}`} />
              ))}
            </span>
          </div>
        )}
      </div>

      <div style={{ fontSize: compact ? '0.96rem' : '1.02rem' }}>
        <MathText text={question.prompt} />
      </div>

      <form onSubmit={handleSubmit} className="stack-sm">
        {question.kind === 'mcq' && question.choices && (
          <div className="mcq-list">
            {question.choices.map((ch, idx) => {
              const keyChar = ['A', 'B', 'C', 'D'][idx] ?? String(idx + 1);
              const selected = input === ch.id;
              let cls = 'mcq-option';
              if (status === 'correct' && ch.correct) cls += ' correct';
              else if (status === 'wrong' && selected) cls += ' wrong';
              else if (selected) cls += ' selected';
              return (
                <button
                  key={ch.id}
                  type="button"
                  className={cls}
                  disabled={status === 'correct'}
                  onClick={() => {
                    setInput(ch.id);
                    if (status === 'wrong') setStatus('idle');
                  }}
                >
                  <span className="mcq-key">{keyChar}</span>
                  <span><MathText text={ch.label} /></span>
                </button>
              );
            })}
          </div>
        )}

        {question.kind === 'tf' && question.tfItems && (
          <div className="stack-xs">
            {question.tfItems.map((it) => {
              const val = tfMap[it.id];
              let rowCls = 'tf-row';
              if (status === 'correct') rowCls += ' correct';
              else if (status === 'wrong' && val !== it.answer) rowCls += ' wrong';
              else if (status === 'wrong' && val === it.answer) rowCls += ' correct';
              return (
                <div key={it.id} className={rowCls}>
                  <div>
                    <strong>{it.id}.</strong> <MathText text={it.statement} />
                  </div>
                  <div className="tf-toggle" role="group" aria-label={`Chọn đúng sai ý ${it.id}`}>
                    <button
                      type="button"
                      className={`tf-btn ${val === true ? 'active-true' : ''}`}
                      disabled={status === 'correct'}
                      onClick={() => {
                        setTfMap((m) => ({ ...m, [it.id]: true }));
                        if (status === 'wrong') setStatus('idle');
                      }}
                    >
                      Đúng
                    </button>
                    <button
                      type="button"
                      className={`tf-btn ${val === false ? 'active-false' : ''}`}
                      disabled={status === 'correct'}
                      onClick={() => {
                        setTfMap((m) => ({ ...m, [it.id]: false }));
                        if (status === 'wrong') setStatus('idle');
                      }}
                    >
                      Sai
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {question.kind === 'short' && (
          <div className="row">
            <input
              type="text"
              className="input"
              value={input}
              onChange={(e) => {
                setInput(e.target.value);
                if (status === 'wrong') setStatus('idle');
              }}
              placeholder="Nhập đáp án (hỗ trợ dấu phẩy, chấm, phân số, √, π hoặc pi)..."
              disabled={status === 'correct'}
              aria-label="Nhập đáp án"
            />
            {question.unit && <span className="text-sm muted" style={{ whiteSpace: 'nowrap' }}>{question.unit}</span>}
          </div>
        )}

        {question.kind === 'pair' && (
          <div className="row-wrap">
            <label className="row text-sm" style={{ flex: '1 1 130px' }}>
              <span style={{ fontWeight: 600, whiteSpace: 'nowrap' }}>{question.pairLabels?.[0] ?? 'Số 1:'}</span>
              <input
                type="text"
                className="input"
                value={pairA}
                onChange={(e) => {
                  setPairA(e.target.value);
                  if (status === 'wrong') setStatus('idle');
                }}
                disabled={status === 'correct'}
                placeholder="Nhập giá trị thứ nhất"
              />
            </label>
            <label className="row text-sm" style={{ flex: '1 1 130px' }}>
              <span style={{ fontWeight: 600, whiteSpace: 'nowrap' }}>{question.pairLabels?.[1] ?? 'Số 2:'}</span>
              <input
                type="text"
                className="input"
                value={pairB}
                onChange={(e) => {
                  setPairB(e.target.value);
                  if (status === 'wrong') setStatus('idle');
                }}
                disabled={status === 'correct'}
                placeholder="Nhập giá trị thứ hai"
              />
            </label>
          </div>
        )}

        <div className="row-between">
          <div className="row-wrap">
            {status !== 'correct' && (
              <button type="submit" className="btn btn-primary btn-sm">
                Kiểm tra
              </button>
            )}
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setHintLevel((h) => Math.min(3, h + 1))}
              disabled={hintLevel >= 3}
            >
              <HelpCircle size={15} />
              Gợi ý ({hintLevel}/3)
            </button>
            {canRevealSolution && (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => {
                  const next = !showSolution;
                  setShowSolution(next);
                  if (next && status !== 'correct') {
                    setEverRevealedSolution(true);
                  }
                }}
              >
                <Eye size={15} />
                {showSolution ? 'Ẩn lời giải' : 'Xem lời giải'}
              </button>
            )}
          </div>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onNewVariant}>
            <RefreshCw size={15} /> Đổi số
          </button>
        </div>
      </form>

      {hintLevel > 0 && (
        <div className="callout callout-graph stack-xs">
          <strong className="text-xs">Gợi ý tăng dần (mở gợi ý sẽ không tính chuỗi thành thạo)</strong>
          {question.hints.slice(0, hintLevel).map((h, i) => (
            <div key={i} className="text-sm">
              <strong>Bước {i + 1}:</strong> <MathText text={h} />
            </div>
          ))}
        </div>
      )}

      {status === 'wrong' && diag && (
        <div className="callout callout-warn stack-xs" role="status">
          <div className="row-wrap">
            <XCircle size={16} color="var(--err)" />
            <strong className="text-sm">Chưa đúng — hãy thử sửa lại trước khi mở lời giải</strong>
            <span className="badge badge-warn">{diag.tag}</span>
          </div>
          <p className="text-sm"><MathText text={diag.message} /></p>
        </div>
      )}

      {status === 'correct' && (
        <div className="callout stack-xs" role="status">
          <div className="row">
            <CheckCircle2 size={16} color="var(--ok)" />
            <strong className="text-sm">
              {hintLevel === 0 && !everRevealedSolution
                ? 'Chính xác! Đã cộng vào chuỗi thành thạo.'
                : 'Chính xác! Hãy thử thêm biến thể Đổi số không dùng gợi ý/lời giải.'}
            </strong>
          </div>
        </div>
      )}

      {showSolution && (
        <div className="panel-muted stack-xs">
          <strong className="text-sm">Lời giải từng bước</strong>
          <ul className="step-list text-sm">
            {question.solutionSteps.map((st, idx) => (
              <li key={idx}>
                <span className="step-num">{idx + 1}</span>
                <span><MathText text={st} /></span>
              </li>
            ))}
          </ul>
          <p className="text-xs muted">
            <strong>Lỗi cần tránh:</strong> <MathText text={question.commonPitfall} />
          </p>
        </div>
      )}
    </div>
  );
};
