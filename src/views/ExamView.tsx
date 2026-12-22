import React, { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Clock, Flag, RefreshCw, Send } from 'lucide-react';
import { EXAM_A_QUESTIONS } from '../data/examA';
import { buildAuthenticExam, buildBankMatrixExam } from '../math/bankExamAdapter';
import { getQuestionCompletion, gradeExamSession } from '../math/examGrading';
import { generateVariantExam } from '../math/generators';
import { BankRecord } from '../types/bank';
import { AppState, ExamAnswerValue, ExamHistoryItem, ExamQuestion, ExamSession, MistakeEntry } from '../types';
import { ProvenanceBadge } from '../components/Badge';
import { MathText } from '../components/MathText';
import { SafeBankContent } from '../components/SafeBankContent';
import { Geometry3DVisualizer } from '../components/visuals/Geometry3DVisualizer';
import { fetchBankJson, isBankRecordArray } from '../utils/bankFetch';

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
  const [bankLoading, setBankLoading] = useState(false);
  const [bankLoadError, setBankLoadError] = useState<string | null>(null);

  const isRunning = Boolean(session && session.submittedAt === null);

  useEffect(() => {
    if (!isRunning || !session) return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [isRunning, session]);

  const remainingMs = session ? Math.max(0, session.deadlineAt - now) : EXAM_DURATION_MS;

  const doSubmit = (sess: ExamSession) => {
    const graded = gradeExamSession(sess);
    const mistakes: Omit<MistakeEntry, 'id' | 'timestamp' | 'resolved'>[] = [];
    for (const q of sess.questions) {
      if (q.part === 4) continue;
      if (!graded.details[q.id]?.correct) {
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
      autoScore: graded.autoScore,
      autoMax: 7,
      selfScore: graded.selfScore,
      selfMax: 3,
      allEssaysGraded: graded.allEssaysGraded,
      totalScore: graded.totalScore,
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

  const graded = useMemo(() => (session ? gradeExamSession(session) : null), [session]);

  const fetchShardRecords = async (shards: ('exam101' | 'exam102' | 'word' | 'pdf')[]): Promise<BankRecord[]> => {
    const out: BankRecord[] = [];
    for (const s of shards) {
      const data = await fetchBankJson<BankRecord[]>(
        `/bank-data/${s}.json`,
        `dữ liệu đề (${s}.json)`,
        (d): d is BankRecord[] => isBankRecordArray(d)
      );
      out.push(...data);
    }
    return out;
  };

  const startNew = async (kind: ExamSession['sourceKind']) => {
    setBankLoadError(null);
    const startedAt = Date.now();
    let questions: ExamQuestion[] = [];
    let title = 'Đề luyện mới đổi số (90 phút)';
    let durationMs = EXAM_DURATION_MS;
    let notice: string | undefined;

    // BUG-20 & BUG-21 FIX: Load real audited bank records for exam101, exam102, and bank modes.
    if (kind === 'exam101' || kind === 'exam102') {
      setBankLoading(true);
      try {
        const records = await fetchShardRecords([kind]);
        const built = buildAuthenticExam(records, kind);
        if (!built.ok) {
          setBankLoadError(built.message);
          return;
        }
        questions = built.questions;
        title = built.title;
        notice = built.notice;
      } catch (err) {
        setBankLoadError(
          `${err instanceof Error ? err.message : 'Không tải được dữ liệu đề gốc.'} Nếu đang dùng bản triển khai Cloudflare Pages, hãy build bằng "npm run build:cloudflare" để kèm thư mục bank-data/ và bank-media/ (hoặc chạy cục bộ có .local-bank). Ứng dụng KHÔNG tự thay bằng đề sinh ngẫu nhiên.`
        );
        return;
      } finally {
        setBankLoading(false);
      }
    } else if (kind === 'bank') {
      setBankLoading(true);
      try {
        const records = await fetchShardRecords(['word', 'pdf', 'exam101', 'exam102']);
        const built = buildBankMatrixExam(records, startedAt);
        if (!built.ok) {
          setBankLoadError(built.message);
          return;
        }
        questions = built.questions;
        title = built.title;
        notice = built.notice;
      } catch (err) {
        setBankLoadError(
          `${err instanceof Error ? err.message : 'Không tải được dữ liệu ngân hàng đề gốc.'} Nếu đang dùng bản triển khai Cloudflare Pages, hãy build bằng "npm run build:cloudflare" để kèm thư mục bank-data/ và bank-media/ (hoặc chạy cục bộ có .local-bank). Ứng dụng KHÔNG tự thay bằng Đề A hoặc đề sinh ngẫu nhiên.`
        );
        return;
      } finally {
        setBankLoading(false);
      }
    } else {
      const baseVariant = generateVariantExam(startedAt);
      questions = baseVariant;
      if (kind === 'examA') {
        questions = EXAM_A_QUESTIONS;
        title = 'Đề thử A (90 phút)';
      } else if (kind === 'weakness') {
        const sortedWeak = [...(['csc', 'gtln', 'lim_cont', 'geom', 'trig', 'csn'] as const)].sort((a, b) => {
          const sa = state.topicStats[a];
          const sb = state.topicStats[b];
          const ra = sa.attempts ? sa.correct / sa.attempts : 0;
          const rb = sb.attempts ? sb.correct / sb.attempts : 0;
          return ra - rb;
        });
        const weakSet = new Set(sortedWeak.slice(0, 3));
        const picked = baseVariant.filter((q) => weakSet.has(q.topicId) || q.part === 4);
        questions = picked.length >= 6 ? picked : baseVariant.slice(0, 10);
        title = `Đề tập trung điểm yếu (${sortedWeak.slice(0, 2).join(', ')})`;
        durationMs = 45 * 60 * 1000;
      } else if (kind === 'essay3') {
        questions = baseVariant.filter((q) => q.part === 4);
        title = 'Đề tự luận trọng tâm • 3 điểm (45 phút)';
        durationMs = 45 * 60 * 1000;
        notice = 'Tập trung hoàn toàn vào 3 câu giáo viên xác nhận: Câu 19 (GTLN/GTNN), Câu 20 (Liên tục tại điểm), Câu 21a/b (Song song 3D).';
      } else if (kind === 'quick') {
        questions = [
          ...baseVariant.filter((q) => q.part === 1).slice(0, 4),
          ...baseVariant.filter((q) => q.part === 3).slice(0, 2),
          ...baseVariant.filter((q) => q.part === 4).slice(0, 1),
        ];
        title = 'Đề rút gọn luyện nhanh (30 phút)';
        durationMs = 30 * 60 * 1000;
      }
    }

    onStartExam({
      examId: `${kind}-${startedAt}`,
      title,
      sourceKind: kind,
      startedAt,
      deadlineAt: startedAt + durationMs,
      submittedAt: null,
      questions,
      answers: {},
      flags: {},
      part2ScoringMode: 'linear',
      part4SelfScores: { q19: null, q20: null, q21a: null, q21b: null },
      notice,
    });
    setNow(startedAt);
    setReviewOnlyWrong(false);
  };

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

          {bankLoadError && (
            <div className="callout callout-warn text-sm" role="alert">
              <strong>Không tải được đề gốc:</strong> {bankLoadError}
            </div>
          )}

          <div className="two-col" style={{ marginTop: '0.5rem' }}>
            <div className="panel-muted stack-sm">
              <strong>1. Đề thử A · Bản chuẩn 90 phút</strong>
              <p className="text-sm muted">12 trắc nghiệm, 2 đúng sai, 4 trả lời ngắn, 3 tự luận (Câu 21 đáy HCN).</p>
              <button type="button" className="btn btn-primary" onClick={() => startNew('examA')}>
                Bắt đầu Đề thử A
              </button>
            </div>
            <div className="panel-muted stack-sm">
              <strong>2. Đề biến thể đổi số · 90 phút</strong>
              <p className="text-sm muted">Sinh đề 21 câu với số liệu mới và 10 mẫu hình học không gian 3D.</p>
              <button type="button" className="btn btn-secondary" onClick={() => startNew('variant')}>
                <RefreshCw size={15} /> Tạo đề đổi số mới
              </button>
            </div>
            <div className="panel-muted stack-sm">
              <strong>3. Đề 101 · Bản gốc đã kiểm chứng (90 phút)</strong>
              <p className="text-sm muted">Nạp đúng exam101-q01..q21 (giữ nguyên thứ tự Q16/Q17; riêng Q21b dùng bản hiệu chỉnh v2).</p>
              <button type="button" className="btn btn-secondary" disabled={bankLoading} onClick={() => startNew('exam101')}>
                {bankLoading ? 'Đang tải...' : 'Làm đề 101 gốc'}
              </button>
            </div>
            <div className="panel-muted stack-sm">
              <strong>4. Đề 102 · Bản gốc đã kiểm chứng (90 phút)</strong>
              <p className="text-sm muted">Nạp đúng exam102-q01..q21 (giữ nguyên thứ tự Q16/Q17; làm rõ chu kỳ dương nhỏ nhất Q2).</p>
              <button type="button" className="btn btn-secondary" disabled={bankLoading} onClick={() => startNew('exam102')}>
                {bankLoading ? 'Đang tải...' : 'Làm đề 102 gốc'}
              </button>
            </div>
            <div className="panel-muted stack-sm">
              <strong>5. Đề từ ngân hàng gốc (đủ ĐK thi)</strong>
              <p className="text-sm muted">Chọn ngẫu nhiên có seed 21 câu thật đã kiểm chứng, đúng trọng tâm tự luận, không trùng bài.</p>
              <button type="button" className="btn btn-secondary" disabled={bankLoading} onClick={() => startNew('bank')}>
                {bankLoading ? 'Đang tải...' : 'Sinh đề từ ngân hàng gốc'}
              </button>
            </div>
            <div className="panel-muted stack-sm">
              <strong>6. Đề tập trung điểm yếu (45 phút)</strong>
              <p className="text-sm muted">Tự chọn các chuyên đề em làm sai nhiều nhất để luyện bù ngay.</p>
              <button type="button" className="btn btn-secondary" onClick={() => startNew('weakness')}>
                Luyện điểm yếu của em
              </button>
            </div>
            <div className="panel-muted stack-sm">
              <strong>7. Đề tự luận trọng tâm • 3 điểm (45 phút)</strong>
              <p className="text-sm muted">Chỉ gồm Câu 19 (GTLN/GTNN), Câu 20 (Liên tục), Câu 21a/b (Song song 3D).</p>
              <button type="button" className="btn btn-secondary" onClick={() => startNew('essay3')}>
                Luyện riêng 3 điểm tự luận
              </button>
            </div>
            <div className="panel-muted stack-sm">
              <strong>8. Đề rút gọn luyện nhanh (30 phút)</strong>
              <p className="text-sm muted">4 trắc nghiệm + 2 trả lời ngắn + 1 tự luận để kiểm tra nhanh mỗi tối.</p>
              <button type="button" className="btn btn-secondary" onClick={() => startNew('quick')}>
                Bắt đầu đề nhanh 30′
              </button>
            </div>
          </div>
        </div>

        {state.examHistory.length > 0 && (
          <div className="panel stack-sm">
            <h3>Lịch sử bài thi luyện tập</h3>
            <p className="text-xs subtle">
              Lưu ý: Đây là điểm luyện tập tự theo dõi, không phải quy định chấm chính thức của trường.
            </p>
            <div className="lesson-table-wrap">
              <table className="lesson-table">
                <thead>
                  <tr>
                    <th>Đề thi</th>
                    <th>Thời gian nộp</th>
                    <th className="num">Tự động (/7)</th>
                    <th className="num">Tự luận (/3)</th>
                    <th className="num">Tổng (/10)</th>
                    <th className="num">Quy tắc Đ/S</th>
                  </tr>
                </thead>
                <tbody>
                  {state.examHistory.map((h) => (
                    <tr key={h.examId}>
                      <td><strong>{h.title}</strong></td>
                      <td className="text-xs muted">{new Date(h.submittedAt).toLocaleString('vi-VN')}</td>
                      <td className="num"><strong>{String(h.autoScore).replace('.', ',')}</strong></td>
                      <td className="num text-xs">
                        {h.selfScore === null
                          ? 'Chưa chấm'
                          : `${String(h.selfScore).replace('.', ',')}${h.allEssaysGraded ? '' : ' (tạm)'}`}
                      </td>
                      <td className="num">
                        {h.totalScore === null
                          ? '—'
                          : `${String(h.totalScore).replace('.', ',')}${h.allEssaysGraded ? '' : '*'}`}
                      </td>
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

  // BUG-13: classify unanswered / partial / completed
  const completionByQ = session.questions.map((q) => ({
    number: q.number,
    status: getQuestionCompletion(q, session.answers[q.id]),
  }));
  const completedCount = completionByQ.filter((x) => x.status === 'completed').length;
  const incompleteList = completionByQ.filter((x) => x.status !== 'completed');

  const shownQuestions =
    submitted && reviewOnlyWrong && graded
      ? session.questions.filter((q) => q.part !== 4 && !graded.details[q.id]?.correct)
      : session.questions;

  return (
    <div className="stack-md">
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

      {session.notice && (
        <div className="callout text-sm" role="note">
          {session.notice}
        </div>
      )}

      {warn10 && (
        <div className="callout callout-warn row" role="alert">
          <AlertTriangle size={16} />
          <strong>Cảnh báo: còn dưới 10 phút!</strong> Hãy rà lại dấu, điều kiện và các câu chưa hoàn tất.
        </div>
      )}
      {warn2 && (
        <div className="callout callout-warn row" role="alert">
          <AlertTriangle size={16} color="var(--err)" />
          <strong>Sắp hết giờ (còn dưới 2 phút)!</strong> Hệ thống sẽ tự động nộp khi đồng hồ về 00:00.
        </div>
      )}

      {submitted && graded && (
        <section className="panel stack-md">
          <div className="row-between">
            <div>
              <h2>Kết quả luyện tập</h2>
              <p className="text-xs muted">
                Điểm luyện tập tự theo dõi — giả định tính điểm KHÔNG phải quy định chính thức của trường.
              </p>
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
                  ? 'Giả định luyện: 0,25đ mỗi ý Đ/S đúng'
                  : 'Giả định bậc thang: 1→0,1 · 2→0,25 · 3→0,5 · 4→1'}
              </span>
            </div>
            <div className="score-tile">
              <span className="text-xs muted">Phần IV (Tự đánh giá đối chiếu)</span>
              <div className="score-value" style={{ color: 'var(--graph)' }}>
                {graded.selfScore === null ? '— / 3' : `${String(graded.selfScore).replace('.', ',')} / 3`}
              </div>
              <span className="text-xs subtle">
                {graded.allEssaysGraded
                  ? 'Đã tự chấm đủ 4 mục tự luận'
                  : 'Chưa chấm xong — các mục bỏ trống không bị tính là 0'}
              </span>
            </div>
            <div className="score-tile">
              <span className="text-xs muted">
                {graded.allEssaysGraded ? 'Tổng điểm luyện tập' : 'Tổng điểm luyện (tạm tính)'}
              </span>
              <div className="score-value">
                {graded.totalScore === null
                  ? '—'
                  : `${String(graded.totalScore).replace('.', ',')} / 10`}
              </div>
              <span className="text-xs subtle">
                {graded.allEssaysGraded
                  ? 'Đã đồng bộ vào lịch sử thi thử'
                  : 'Chỉ hoàn tất khi em đã tự chấm đủ 4 mục tự luận'}
              </span>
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

      <div className="exam-layout">
        <div className="stack-md">
          {shownQuestions.map((q) => {
            const ans = session.answers[q.id];
            const flagged = Boolean(session.flags[q.id]);
            const det = submitted && graded ? graded.details[q.id] : undefined;
            const completion = getQuestionCompletion(q, ans);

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
                    {q.sourceId && (
                      <span className="badge badge-suggested" title={q.sourceName || q.sourceId}>
                        Nguồn: {q.sourceId}
                      </span>
                    )}
                    {q.isUnscoredOriginal && (
                      <span className="badge badge-warn">Không tính điểm trừ</span>
                    )}
                    {!submitted && completion === 'partial' && (
                      <span className="badge badge-warn">Đang làm dở</span>
                    )}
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

                {q.correctedNotice && (
                  <div className="callout text-xs" role="note">
                    {q.correctedNotice}
                  </div>
                )}

                {q.mediaUrls?.length || q.promptParts?.some((p) => p.type === 'img') ? (
                  <SafeBankContent
                    promptParts={q.promptParts ?? []}
                    mediaUrls={q.mediaUrls ?? []}
                    altPrefix={q.sourceName || `Câu ${q.number}`}
                  />
                ) : (
                  <div><MathText text={q.prompt} /></div>
                )}

                {(q.geometryTemplateId || q.geometryScene === 'scene_examA_21') && (
                  <Geometry3DVisualizer
                    templateId={q.geometryTemplateId}
                    defaultScene="scene_examA_21"
                    allowSceneSwitch={false}
                    examMode={!submitted}
                  />
                )}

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
                  <div className="row">
                    <input
                      type="text"
                      className="input"
                      style={{ maxWidth: 260 }}
                      disabled={submitted}
                      value={typeof ans === 'string' ? ans : ''}
                      onChange={(e) => onUpdateAnswer(q.id, e.target.value)}
                      placeholder="Nhập đáp án chính xác..."
                      aria-label={`Đáp án câu ${q.number}`}
                    />
                    {q.unit && <span className="text-xs muted">{q.unit}</span>}
                  </div>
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
                    {det?.reason && !det.correct && (
                      <p className="text-xs" style={{ color: 'var(--warn)', fontWeight: 600 }}>{det.reason}</p>
                    )}
                    <div className="text-sm"><MathText text={q.solution} /></div>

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
                          <span className="text-xs"><strong>Tự chấm câu {q.number} (0–1đ):</strong></span>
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

        <aside className="exam-map panel stack-sm">
          <div className="row-between">
            <strong className="text-sm">Bản đồ câu hỏi</strong>
            <span className="text-xs muted tabular">
              {completedCount}/{session.questions.length} hoàn tất
            </span>
          </div>
          <div className="q-grid">
            {session.questions.map((q) => {
              const status = getQuestionCompletion(q, session.answers[q.id]);
              const flagged = Boolean(session.flags[q.id]);
              let cls = 'q-chip';
              if (submitted && graded && q.part !== 4) {
                cls += graded.details[q.id]?.correct ? ' correct' : ' wrong';
              } else {
                if (status === 'completed') cls += ' answered';
                else if (status === 'partial') cls += ' partial';
                if (flagged) cls += ' flagged';
              }
              return (
                <button
                  key={q.id}
                  type="button"
                  className={cls}
                  title={status === 'partial' ? `Câu ${q.number}: đang làm dở` : undefined}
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

      {confirmSubmit && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Xác nhận nộp bài">
          <div className="modal-panel stack-md">
            <h3>Xác nhận nộp bài?</h3>
            {incompleteList.length > 0 && (
              <div className="callout callout-warn text-sm stack-xs">
                <strong>Còn {incompleteList.length} câu chưa hoàn tất:</strong>
                <p>
                  {incompleteList
                    .map((x) => `Câu ${x.number}${x.status === 'partial' ? ' (đang làm dở)' : ''}`)
                    .join(', ')}
                </p>
              </div>
            )}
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
