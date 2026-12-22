import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  HelpCircle,
  RefreshCw,
  Target,
  XCircle,
} from 'lucide-react';
import { MathText } from '../components/MathText';
import {
  DEDUPLICATION_MANIFEST,
  GEOMETRY_RATIO_EXERCISES,
  PRIORITY_7_17,
  PRIORITY_9_18,
  RADICAL_COMMON_MISTAKES,
  RADICAL_FOCUS_EXAMPLES,
  RADICAL_FOCUS_EXERCISES,
  RadicalFocusExercise,
} from '../data/finalFocusData';
import {
  GeneratedRadicalProblem,
  MixedRadicalMode,
  generateMixedRadicalProblem,
  generateQ17OddGroupedSum,
  generateQ18PlaneParallelRatio,
  generateQ18RatioSection,
} from '../math/finalFocusGenerators';
import { AnswerSpec, gradeAnswer } from '../math/grading';
import { seededRng } from '../math/rng';
import { TopicId } from '../types';

interface FinalFocusViewProps {
  onOpenBankTab: () => void;
  onOpenTopic: (id: TopicId) => void;
}

type FocusTab = 'hang-so-vang' | 'ti-so' | 'cau-7-17' | 'cau-9-18';
type RadicalFilter = 'all' | 'priority' | 'cu_sq' | 'k_gt_1' | 'param';

function checkInput(raw: string, spec: AnswerSpec) {
  return gradeAnswer(raw.trim(), spec);
}

const RadicalPracticeCard: React.FC<{
  item: RadicalFocusExercise;
}> = ({ item }) => {
  const [input, setInput] = useState('');
  const [choice, setChoice] = useState<string | null>(null);
  const [status, setStatus] = useState<'idle' | 'ok' | 'bad'>('idle');
  const [feedback, setFeedback] = useState<string>('');
  const [hintLevel, setHintLevel] = useState(0);
  const [showSolution, setShowSolution] = useState(false);

  const handleCheck = (e?: React.FormEvent) => {
    e?.preventDefault();
    const val = item.taskType === 'continuity' ? choice ?? '' : input;
    if (!val.trim()) {
      setStatus('bad');
      setFeedback(item.taskType === 'continuity' ? 'Hãy chọn Liên tục hoặc Gián đoạn.' : 'Hãy nhập đáp án trước khi kiểm tra.');
      return;
    }
    const res = checkInput(val, item.answerSpec);
    setStatus(res.correct ? 'ok' : 'bad');
    setFeedback(res.correct ? 'Chính xác!' : res.reason || 'Chưa đúng — kiểm tra lại dấu, k và bước rút gọn.');
  };

  return (
    <article className="card stack-sm" style={item.isPriority ? { borderColor: 'color-mix(in srgb, var(--accent) 45%, var(--border))' } : undefined}>
      <div className="row-between" style={{ gap: 8 }}>
        <div className="row-wrap" style={{ gap: 6 }}>
          <strong style={{ fontSize: '0.98rem' }}>{item.label}</strong>
          {item.isPriority && <span className="badge badge-accent">Ưu tiên ôn tập</span>}
          {item.order === 'cu_sq' && <span className="badge badge-warn">Đảo căn (∛ trước √)</span>}
          {item.k > 1 && <span className="badge">k = {item.k}</span>}
          {item.taskType === 'param' && <span className="badge badge-ok">Tìm tham số m</span>}
        </div>
        <span className="text-xs subtle">
          {item.taskType === 'limit' ? 'Giới hạn' : item.taskType === 'continuity' ? 'Xét liên tục' : 'Tìm m'}
        </span>
      </div>

      <div className="text-sm" style={{ lineHeight: 1.7 }}>
        <MathText text={item.prompt} />
      </div>

      {item.taskType === 'continuity' ? (
        <div className="row-wrap" style={{ gap: 8 }}>
          <button
            type="button"
            className={`btn btn-sm ${choice === 'cont' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => {
              setChoice('cont');
              setStatus('idle');
            }}
          >
            Liên tục tại x = {item.x0}
          </button>
          <button
            type="button"
            className={`btn btn-sm ${choice === 'discont' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => {
              setChoice('discont');
              setStatus('idle');
            }}
          >
            Gián đoạn tại x = {item.x0}
          </button>
          <button type="button" className="btn btn-sm btn-primary" onClick={() => handleCheck()}>
            Kiểm tra
          </button>
        </div>
      ) : (
        <form className="row-wrap" onSubmit={handleCheck} style={{ gap: 8 }}>
          <input
            type="text"
            className="input"
            value={input}
            onChange={(e) => {
              setInput(e.target.value);
              setStatus('idle');
            }}
            placeholder={item.taskType === 'param' ? 'Nhập m (vd: 3/2 hoặc 1,5)' : 'Nhập L (vd: -1/6 hoặc 1)'}
            style={{ maxWidth: 260 }}
            aria-label={`Đáp án ${item.label}`}
          />
          <button type="submit" className="btn btn-sm btn-primary">
            Kiểm tra
          </button>
        </form>
      )}

      {status !== 'idle' && (
        <div
          className="panel-muted row"
          style={{
            gap: 8,
            borderColor: status === 'ok' ? 'var(--ok)' : 'var(--warn)',
            padding: '0.6rem 0.85rem',
          }}
          role="status"
        >
          {status === 'ok' ? (
            <CheckCircle2 size={16} style={{ color: 'var(--ok)', flexShrink: 0 }} />
          ) : (
            <XCircle size={16} style={{ color: 'var(--warn)', flexShrink: 0 }} />
          )}
          <span className="text-sm">{feedback}</span>
        </div>
      )}

      <div className="row-wrap" style={{ gap: 6 }}>
        <button
          type="button"
          className="btn btn-sm btn-ghost"
          onClick={() => setHintLevel((h) => Math.min(3, h + 1))}
          disabled={hintLevel >= 3}
        >
          <HelpCircle size={14} />
          Gợi ý ({hintLevel}/3)
        </button>
        <button
          type="button"
          className="btn btn-sm btn-ghost"
          onClick={() => setShowSolution((s) => !s)}
        >
          {showSolution ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          {showSolution ? 'Ẩn lời giải' : 'Xem lời giải chi tiết'}
        </button>
      </div>

      {hintLevel > 0 && (
        <div className="panel-muted stack-xs" style={{ padding: '0.7rem 0.9rem' }}>
          {item.hints.slice(0, hintLevel).map((h, i) => (
            <p key={i} className="text-xs">
              <strong>Gợi ý {i + 1}:</strong> <MathText text={h} />
            </p>
          ))}
        </div>
      )}

      {showSolution && (
        <div className="panel-muted stack-xs" style={{ padding: '0.85rem 1rem' }}>
          <div className="text-sm">
            <strong>Đáp số chuẩn: </strong>
            <MathText text={item.answerLabel} />
          </div>
          {item.steps.map((s, i) => (
            <p key={i} className="text-sm" style={{ lineHeight: 1.6 }}>
              <MathText text={s} />
            </p>
          ))}
          <p className="text-xs muted">
            <strong>Kiểm tra nhanh (nháp): </strong>
            <MathText text={item.quickCheck} />
          </p>
          <p className="text-xs" style={{ color: 'var(--warn)' }}>
            <strong>Lỗi dễ mắc: </strong>
            <MathText text={item.trapNote} />
          </p>
        </div>
      )}
    </article>
  );
};

export const FinalFocusView: React.FC<FinalFocusViewProps> = ({
  onOpenBankTab,
  onOpenTopic,
}) => {
  const [tab, setTab] = useState<FocusTab>('hang-so-vang');
  const [radFilter, setRadFilter] = useState<RadicalFilter>('priority');
  const [showExamples, setShowExamples] = useState(false);
  const [showMistakes, setShowMistakes] = useState(false);

  // Random mixed radical generator
  const [radSeed, setRadSeed] = useState(101);
  const [radMode, setRadMode] = useState<MixedRadicalMode>('cont_k2_k3');
  const [radGenInput, setRadGenInput] = useState('');
  const [radGenChoice, setRadGenChoice] = useState<string | null>(null);
  const [radGenRes, setRadGenRes] = useState<'idle' | 'ok' | 'bad'>('idle');
  const [radGenShow, setRadGenShow] = useState(false);
  const radGen: GeneratedRadicalProblem = useMemo(
    () => generateMixedRadicalProblem(seededRng(radSeed), radMode),
    [radSeed, radMode]
  );

  // Geometry ratio cards state
  const [geoInputs, setGeoInputs] = useState<Record<string, string>>({});
  const [geoStatus, setGeoStatus] = useState<Record<string, 'ok' | 'bad'>>({});
  const [geoOpen, setGeoOpen] = useState<Record<string, boolean>>({});
  const [geoHintLvl, setGeoHintLvl] = useState<Record<string, number>>({});

  // Random geometry ratio generator (Type 1 / Type 2)
  const [geoSeed, setGeoSeed] = useState(202);
  const [geoGenType, setGeoGenType] = useState<1 | 2>(1);
  const [geoGenIn, setGeoGenIn] = useState('');
  const [geoGenRes, setGeoGenRes] = useState<'idle' | 'ok' | 'bad'>('idle');
  const [geoGenShow, setGeoGenShow] = useState(false);
  const geoGen = useMemo(() => generateQ18RatioSection(seededRng(geoSeed), geoGenType), [geoSeed, geoGenType]);

  // 7.17 state
  const [p717In, setP717In] = useState('');
  const [p717Res, setP717Res] = useState<'idle' | 'ok' | 'bad'>('idle');
  const [p717Show, setP717Show] = useState(false);
  const [s717, setS717] = useState(303);
  const [g717In, setG717In] = useState('');
  const [g717Res, setG717Res] = useState<'idle' | 'ok' | 'bad'>('idle');
  const [g717Show, setG717Show] = useState(false);
  const g717 = useMemo(() => generateQ17OddGroupedSum(seededRng(s717)), [s717]);

  // 9.18 state
  const [p918In, setP918In] = useState('');
  const [p918Res, setP918Res] = useState<'idle' | 'ok' | 'bad'>('idle');
  const [p918Show, setP918Show] = useState(false);
  const [s918, setS918] = useState(404);
  const [g918In, setG918In] = useState('');
  const [g918Res, setG918Res] = useState<'idle' | 'ok' | 'bad'>('idle');
  const [g918Show, setG918Show] = useState(false);
  const g918 = useMemo(() => generateQ18PlaneParallelRatio(seededRng(s918)), [s918]);

  const filteredRadicals = useMemo(() => {
    switch (radFilter) {
      case 'priority':
        return RADICAL_FOCUS_EXERCISES.filter((x) => x.isPriority);
      case 'cu_sq':
        return RADICAL_FOCUS_EXERCISES.filter((x) => x.order === 'cu_sq');
      case 'k_gt_1':
        return RADICAL_FOCUS_EXERCISES.filter((x) => x.k > 1);
      case 'param':
        return RADICAL_FOCUS_EXERCISES.filter((x) => x.taskType === 'param');
      default:
        return RADICAL_FOCUS_EXERCISES;
    }
  }, [radFilter]);

  return (
    <div className="stack-md">
      {/* Header + Honest non-guarantee notice */}
      <section className="card stack-sm">
        <div className="row-between" style={{ gap: 8 }}>
          <div className="row" style={{ gap: 8 }}>
            <Target size={20} style={{ color: 'var(--accent)', flexShrink: 0 }} />
            <h1 style={{ fontSize: '1.35rem', lineHeight: 1.25 }}>Trọng tâm thi cuối kỳ</h1>
          </div>
          <span className="badge badge-accent">25 bài mới + 2 câu ưu tiên</span>
        </div>

        <div
          className="panel-muted row"
          style={{ gap: 8, borderColor: 'var(--warn)', padding: '0.7rem 0.9rem', alignItems: 'flex-start' }}
          role="note"
        >
          <AlertTriangle size={16} style={{ color: 'var(--warn)', flexShrink: 0, marginTop: 2 }} />
          <p className="text-xs" style={{ lineHeight: 1.55 }}>
            <strong>Lưu ý quan trọng:</strong> Danh mục này là <strong>gợi ý ưu tiên ôn tập</strong> theo tài liệu mới bổ sung, <strong>không phải cam kết hay đảm bảo</strong> đề thi chính thức sẽ ra đúng các câu này. Hãy học chắc phương pháp và luyện đổi số để làm tốt mọi biến thể.
          </p>
        </div>

        <div className="row-wrap" role="tablist" aria-label="Chọn phần trọng tâm" style={{ gap: 6 }}>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'hang-so-vang'}
            className={`btn btn-sm ${tab === 'hang-so-vang' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setTab('hang-so-vang')}
          >
            Hằng số vắng (20 bài · Ưu tiên 11–20)
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'ti-so'}
            className={`btn btn-sm ${tab === 'ti-so' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setTab('ti-so')}
          >
            Tỉ số đoạn thẳng (5 bài mới)
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'cau-7-17'}
            className={`btn btn-sm ${tab === 'cau-7-17' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setTab('cau-7-17')}
          >
            Câu 7.17 · CSN nhóm lẻ
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'cau-9-18'}
            className={`btn btn-sm ${tab === 'cau-9-18' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setTab('cau-9-18')}
          >
            Câu 9.18 · Song song tỉ số
          </button>
        </div>
      </section>

      {/* TAB 1: Hằng số vắng */}
      {tab === 'hang-so-vang' && (
        <div className="stack-md">
          <section className="card stack-sm">
            <div className="row-between">
              <strong style={{ fontSize: '1rem' }}>Công thức & quy trình 7 chữ: NHÌN – THAY – THÊM – TÁCH – NHÂN – RÚT – SO</strong>
              <div className="row-wrap" style={{ gap: 6 }}>
                <button type="button" className="btn btn-sm btn-secondary" onClick={() => setShowExamples((v) => !v)}>
                  <BookOpen size={14} /> {showExamples ? 'Ẩn 3 ví dụ mẫu' : 'Xem 3 ví dụ mẫu'}
                </button>
                <button type="button" className="btn btn-sm btn-secondary" onClick={() => setShowMistakes((v) => !v)}>
                  {showMistakes ? 'Ẩn 8 lỗi dễ mắc' : '8 lỗi dễ mắc'}
                </button>
              </div>
            </div>

            <div className="text-sm stack-xs">
              <p>
                <MathText text="**Nhận diện:** Giới hạn dạng $\dfrac{0}{0}$ có hiệu **căn bậc 2 và căn bậc 3** (hoặc ngược lại) cùng tiến về một hằng số $k > 0$ tại $x = x_0$." />
              </p>
              <p>
                <MathText text="**Liên hợp căn bậc 2:** $\sqrt{A} - k = \dfrac{A - k^2}{\sqrt{A} + k}$ (thay $x_0$ vào mẫu được **$2k$**). &nbsp; **Liên hợp căn bậc 3:** $\sqrt[3]{B} - k = \dfrac{B - k^3}{\sqrt[3]{B^2} + k\sqrt[3]{B} + k^2}$ (thay $x_0$ vào mẫu được **$3k^2$**)." />
              </p>
              <p>
                <MathText text="**Kiểm tra nhanh (nháp, KHÔNG thay cho liên hợp khi làm tự luận):** Dạng $\sqrt{ax+b} - \sqrt[3]{cx+d} \implies L = \dfrac{a}{2k} - \dfrac{c}{3k^2}$. Dạng ĐẢO $\sqrt[3]{ax+b} - \sqrt{cx+d} \implies L = \dfrac{a}{3k^2} - \dfrac{c}{2k}$." />
              </p>
            </div>

            {showMistakes && (
              <div className="panel-muted stack-xs">
                {RADICAL_COMMON_MISTAKES.map((m) => (
                  <p key={m.title} className="text-xs" style={{ lineHeight: 1.55 }}>
                    <strong><MathText text={m.title} />:</strong> <MathText text={m.detail} />
                  </p>
                ))}
              </div>
            )}

            {showExamples && (
              <div className="stack-sm">
                {RADICAL_FOCUS_EXAMPLES.map((ex) => (
                  <RadicalPracticeCard key={ex.id} item={ex} />
                ))}
              </div>
            )}
          </section>

          {/* Interactive Variant Generator */}
          <section className="card stack-sm" style={{ borderColor: 'color-mix(in srgb, var(--accent) 35%, var(--border))' }}>
            <div className="row-between" style={{ gap: 8 }}>
              <strong>Luyện đổi số vô hạn · Hằng số vắng</strong>
              <div className="row-wrap" style={{ gap: 6 }}>
                <select
                  className="input"
                  style={{ width: 'auto', padding: '0.3rem 0.6rem', fontSize: '0.82rem' }}
                  value={radMode}
                  onChange={(e) => {
                    setRadMode(e.target.value as MixedRadicalMode);
                    setRadSeed((s) => s + 1);
                    setRadGenInput('');
                    setRadGenChoice(null);
                    setRadGenRes('idle');
                    setRadGenShow(false);
                  }}
                  aria-label="Chọn dạng biến thể căn trộn"
                >
                  <option value="cont_k2_k3">Liên tục (k = 2, 3)</option>
                  <option value="cont_cu_sq">Bẫy đảo căn (∛ trước √)</option>
                  <option value="cont_sq_cu">Liên tục (√ trước ∛)</option>
                  <option value="param_m">Tìm tham số m</option>
                  <option value="param_linear">Tìm tham số (2m ± 1 / 3m ± 2)</option>
                  <option value="limit">Chỉ tính giới hạn L</option>
                </select>
                <button
                  type="button"
                  className="btn btn-sm btn-secondary"
                  onClick={() => {
                    setRadSeed((s) => s + 7);
                    setRadGenInput('');
                    setRadGenChoice(null);
                    setRadGenRes('idle');
                    setRadGenShow(false);
                  }}
                >
                  <RefreshCw size={14} /> Đổi số mới
                </button>
              </div>
            </div>

            <div className="text-sm" style={{ lineHeight: 1.7 }}>
              <MathText text={radGen.prompt} />
            </div>

            {radGen.taskType === 'continuity' ? (
              <div className="row-wrap" style={{ gap: 8 }}>
                <button
                  type="button"
                  className={`btn btn-sm ${radGenChoice === 'cont' ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => { setRadGenChoice('cont'); setRadGenRes('idle'); }}
                >
                  Liên tục
                </button>
                <button
                  type="button"
                  className={`btn btn-sm ${radGenChoice === 'discont' ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => { setRadGenChoice('discont'); setRadGenRes('idle'); }}
                >
                  Gián đoạn
                </button>
                <button
                  type="button"
                  className="btn btn-sm btn-primary"
                  onClick={() => setRadGenRes(checkInput(radGenChoice ?? '', radGen.answerSpec).correct ? 'ok' : 'bad')}
                >
                  Kiểm tra
                </button>
                <button type="button" className="btn btn-sm btn-ghost" onClick={() => setRadGenShow((v) => !v)}>
                  {radGenShow ? 'Ẩn lời giải' : 'Xem lời giải'}
                </button>
              </div>
            ) : (
              <form
                className="row-wrap"
                style={{ gap: 8 }}
                onSubmit={(e) => {
                  e.preventDefault();
                  setRadGenRes(checkInput(radGenInput, radGen.answerSpec).correct ? 'ok' : 'bad');
                }}
              >
                <input
                  type="text"
                  className="input"
                  style={{ maxWidth: 240 }}
                  value={radGenInput}
                  onChange={(e) => { setRadGenInput(e.target.value); setRadGenRes('idle'); }}
                  placeholder="Nhập phân số tối giản hoặc số nguyên"
                  aria-label="Đáp án biến thể căn trộn"
                />
                <button type="submit" className="btn btn-sm btn-primary">Kiểm tra</button>
                <button type="button" className="btn btn-sm btn-ghost" onClick={() => setRadGenShow((v) => !v)}>
                  {radGenShow ? 'Ẩn lời giải' : 'Xem lời giải'}
                </button>
              </form>
            )}

            {radGenRes !== 'idle' && (
              <div className="text-sm" style={{ color: radGenRes === 'ok' ? 'var(--ok)' : 'var(--warn)', fontWeight: 600 }}>
                {radGenRes === 'ok' ? 'Chính xác! Em đã làm chủ được biến thể này.' : 'Chưa đúng — hãy xem lại k, thứ tự hai căn và dấu trừ.'}
              </div>
            )}

            {radGenShow && (
              <div className="panel-muted stack-xs">
                <div className="text-sm"><strong>Đáp án: </strong><MathText text={radGen.answerLabel} /></div>
                {radGen.steps.map((s, i) => (
                  <p key={i} className="text-sm"><MathText text={s} /></p>
                ))}
              </div>
            )}
          </section>

          {/* Filter pills */}
          <div className="row-wrap" style={{ gap: 6 }}>
            {(
              [
                ['priority', 'Ưu tiên Bài 11–20 (10)'],
                ['all', 'Tất cả 20 bài'],
                ['cu_sq', 'Bẫy đảo căn (4)'],
                ['k_gt_1', 'Hằng số k ≠ 1 (5)'],
                ['param', 'Tìm tham số m (2)'],
              ] as [RadicalFilter, string][]
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                className={`btn btn-sm ${radFilter === id ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setRadFilter(id)}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="stack-sm">
            {filteredRadicals.map((item) => (
              <RadicalPracticeCard key={item.id} item={item} />
            ))}
          </div>
        </div>
      )}

      {/* TAB 2: Tỉ số đoạn thẳng */}
      {tab === 'ti-so' && (
        <div className="stack-md">
          <section className="card stack-sm">
            <strong style={{ fontSize: '1rem' }}>Phương pháp 3 bước: Giao điểm đường thẳng &amp; mặt phẳng + Menelaus</strong>
            <div className="text-sm stack-xs">
              <p><MathText text="**Bước 1:** Chọn mặt phẳng phụ chứa cạnh bên cần tìm giao điểm (đi qua đường chéo đáy và tâm $O$)." /></p>
              <p><strong>Bước 2:</strong> Tìm giao tuyến của mặt phẳng phụ với mặt phẳng đã cho → giao điểm cần tìm nằm trên giao tuyến đó.</p>
              <p><strong>Bước 3:</strong> Áp dụng định lý Menelaus cho tam giác tạo bởi đỉnh, tâm đáy và chân cạnh bên để suy ra tỉ số từ đỉnh.</p>
              <p className="muted text-xs">
                <MathText text="**Kiểm tra nhanh:** Dạng 1 (hai điểm cùng tỉ lệ $r$ trên 2 cạnh đối $SF, SH$): $\dfrac{SX}{SG} = \dfrac{r}{2 - r}$. Dạng 2 ($A, B$ trung điểm 2 cạnh kề, $SP/SI = s$): $\dfrac{SH}{SM} = \dfrac{s}{3 - 2s}$." />
              </p>
            </div>
          </section>

          {/* Random generator */}
          <section className="card stack-sm" style={{ borderColor: 'color-mix(in srgb, var(--accent) 35%, var(--border))' }}>
            <div className="row-between" style={{ gap: 8 }}>
              <strong>Luyện đổi số · Tỉ số đoạn thẳng</strong>
              <div className="row-wrap" style={{ gap: 6 }}>
                <button
                  type="button"
                  className={`btn btn-sm ${geoGenType === 1 ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => { setGeoGenType(1); setGeoSeed((s) => s + 1); setGeoGenIn(''); setGeoGenRes('idle'); setGeoGenShow(false); }}
                >
                  Dạng 1 (như Câu 1–3)
                </button>
                <button
                  type="button"
                  className={`btn btn-sm ${geoGenType === 2 ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => { setGeoGenType(2); setGeoSeed((s) => s + 1); setGeoGenIn(''); setGeoGenRes('idle'); setGeoGenShow(false); }}
                >
                  Dạng 2 (như Câu 4–5)
                </button>
                <button
                  type="button"
                  className="btn btn-sm btn-secondary"
                  onClick={() => { setGeoSeed((s) => s + 7); setGeoGenIn(''); setGeoGenRes('idle'); setGeoGenShow(false); }}
                >
                  <RefreshCw size={14} /> Đổi số mới
                </button>
              </div>
            </div>
            <div className="text-sm" style={{ lineHeight: 1.7 }}>
              <MathText text={geoGen.prompt} />
            </div>
            <form
              className="row-wrap"
              style={{ gap: 8 }}
              onSubmit={(e) => {
                e.preventDefault();
                setGeoGenRes(checkInput(geoGenIn, geoGen.answerSpec).correct ? 'ok' : 'bad');
              }}
            >
              <input
                type="text"
                className="input"
                style={{ maxWidth: 240 }}
                value={geoGenIn}
                onChange={(e) => { setGeoGenIn(e.target.value); setGeoGenRes('idle'); }}
                placeholder="Làm tròn 2 chữ số (vd: 0,20)"
                aria-label="Đáp án biến thể tỉ số đoạn thẳng"
              />
              <button type="submit" className="btn btn-sm btn-primary">Kiểm tra</button>
              <button type="button" className="btn btn-sm btn-ghost" onClick={() => setGeoGenShow((v) => !v)}>
                {geoGenShow ? 'Ẩn lời giải' : 'Xem lời giải'}
              </button>
            </form>
            {geoGenRes !== 'idle' && (
              <div className="text-sm" style={{ color: geoGenRes === 'ok' ? 'var(--ok)' : 'var(--warn)', fontWeight: 600 }}>
                {geoGenRes === 'ok' ? 'Chính xác!' : `Chưa đúng — hãy làm tròn đến hàng phần trăm (vd: ${geoGen.expectedAnswer.replace('.', ',')}).`}
              </div>
            )}
            {geoGenShow && (
              <div className="panel-muted stack-xs">
                {geoGen.solutionSteps.map((s, i) => (
                  <p key={i} className="text-sm"><MathText text={s} /></p>
                ))}
              </div>
            )}
          </section>

          {/* 5 New exercises */}
          {GEOMETRY_RATIO_EXERCISES.map((ex) => {
            const hl = geoHintLvl[ex.id] ?? 0;
            const st = geoStatus[ex.id];
            return (
              <article key={ex.id} className="card stack-sm">
                <div className="row-between">
                  <div className="row-wrap" style={{ gap: 6 }}>
                    <strong>{ex.label} (Mới)</strong>
                    <span className="badge badge-accent">Dạng {ex.type}</span>
                  </div>
                  <span className="text-xs subtle">Làm tròn 2 chữ số thập phân</span>
                </div>
                <div className="text-sm" style={{ lineHeight: 1.7 }}>
                  <MathText text={ex.prompt} />
                </div>
                <p className="text-xs muted">
                  <strong>Nhận diện: </strong><MathText text={ex.recognition} />
                </p>
                <form
                  className="row-wrap"
                  style={{ gap: 8 }}
                  onSubmit={(e) => {
                    e.preventDefault();
                    const res = checkInput(geoInputs[ex.id] ?? '', ex.answerSpec);
                    setGeoStatus((prev) => ({ ...prev, [ex.id]: res.correct ? 'ok' : 'bad' }));
                  }}
                >
                  <input
                    type="text"
                    className="input"
                    style={{ maxWidth: 220 }}
                    value={geoInputs[ex.id] ?? ''}
                    onChange={(e) => {
                      setGeoInputs((prev) => ({ ...prev, [ex.id]: e.target.value }));
                      setGeoStatus((prev) => {
                        const copy = { ...prev };
                        delete copy[ex.id];
                        return copy;
                      });
                    }}
                    placeholder="Nhập kết quả (vd: 0,25)"
                    aria-label={`Đáp án ${ex.label}`}
                  />
                  <button type="submit" className="btn btn-sm btn-primary">Kiểm tra</button>
                  <button
                    type="button"
                    className="btn btn-sm btn-ghost"
                    onClick={() => setGeoHintLvl((prev) => ({ ...prev, [ex.id]: Math.min(3, hl + 1) }))}
                    disabled={hl >= 3}
                  >
                    Gợi ý ({hl}/3)
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-ghost"
                    onClick={() => setGeoOpen((prev) => ({ ...prev, [ex.id]: !prev[ex.id] }))}
                  >
                    {geoOpen[ex.id] ? 'Ẩn lời giải' : 'Xem lời giải'}
                  </button>
                </form>
                {st && (
                  <p className="text-sm" style={{ color: st === 'ok' ? 'var(--ok)' : 'var(--warn)', fontWeight: 600 }}>
                    {st === 'ok' ? `Chính xác! (Làm tròn: ${ex.rounded2})` : 'Chưa đúng — kiểm tra lại tỉ lệ từ đỉnh và bước Menelaus.'}
                  </p>
                )}
                {hl > 0 && (
                  <div className="panel-muted stack-xs">
                    {ex.hints.slice(0, hl).map((h, i) => (
                      <p key={i} className="text-xs"><strong>Gợi ý {i + 1}:</strong> <MathText text={h} /></p>
                    ))}
                  </div>
                )}
                {geoOpen[ex.id] && (
                  <div className="panel-muted stack-xs">
                    <div className="text-sm">
                      <strong>Đáp số: </strong>
                      <MathText text={`${ex.targetRatioLatex} = \\dfrac{${ex.ansNum}}{${ex.ansDen}} \\approx ${ex.rounded2}`} />
                    </div>
                    {ex.steps.map((s, i) => (
                      <p key={i} className="text-sm" style={{ lineHeight: 1.6 }}><MathText text={s} /></p>
                    ))}
                    <p className="text-xs" style={{ color: 'var(--warn)' }}>
                      <strong>Lưu ý: </strong><MathText text={ex.trapNote} />
                    </p>
                  </div>
                )}
              </article>
            );
          })}

          {/* Deduplication notice */}
          <section className="card stack-sm">
            <div className="row-between">
              <strong>Đối chiếu chống trùng lặp với Ngân hàng đề gốc</strong>
              <button type="button" className="btn btn-sm btn-secondary" onClick={onOpenBankTab}>
                Mở Ngân hàng đề gốc
              </button>
            </div>
            <p className="text-xs muted">
              10 bài tự luận Câu 21 và 4 câu Đúng/Sai Câu 14 trong PDF thứ nhất trùng hoàn toàn về mặt toán học với Ngân hàng đề gốc nên <strong>không được nhân bản</strong>. Bản hiệu chỉnh của câu <strong>8.21</strong> (<code>word-g21-q08</code>: <MathText text="$SM = \frac{2}{3}SA, BN = \frac{1}{3}BC, AP = \frac{1}{3}AD$" />) vẫn được giữ nguyên.
            </p>
            <div className="stack-xs">
              {DEDUPLICATION_MANIFEST.map((d) => (
                <div key={d.sourceLabel} className="panel-muted stack-xs" style={{ padding: '0.6rem 0.85rem' }}>
                  <div className="row-between text-xs">
                    <strong>{d.sourceLabel}</strong>
                    <span className="badge badge-ok">{d.verdict}</span>
                  </div>
                  <p className="text-xs muted">Mã hiện có: <code>{d.existingIds}</code> — {d.note}</p>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* TAB 3: Câu 7.17 */}
      {tab === 'cau-7-17' && (
        <div className="stack-md">
          <article className="card stack-sm">
            <div className="row-between">
              <strong>{PRIORITY_7_17.label} · {PRIORITY_7_17.title}</strong>
              <span className="badge badge-accent">Mã gốc: {PRIORITY_7_17.bankId}</span>
            </div>
            <p className="text-xs muted"><strong>Nhận diện: </strong><MathText text={PRIORITY_7_17.recognition} /></p>
            <div className="text-sm" style={{ lineHeight: 1.7 }}><MathText text={PRIORITY_7_17.prompt} /></div>
            <form
              className="row-wrap"
              style={{ gap: 8 }}
              onSubmit={(e) => {
                e.preventDefault();
                setP717Res(checkInput(p717In, PRIORITY_7_17.answerSpec).correct ? 'ok' : 'bad');
              }}
            >
              <input
                type="text"
                className="input"
                style={{ maxWidth: 240 }}
                value={p717In}
                onChange={(e) => { setP717In(e.target.value); setP717Res('idle'); }}
                placeholder="Nhập số nguyên (hộp)"
                aria-label="Đáp án câu 7.17"
              />
              <button type="submit" className="btn btn-sm btn-primary">Kiểm tra</button>
              <button type="button" className="btn btn-sm btn-ghost" onClick={() => setP717Show((v) => !v)}>
                {p717Show ? 'Ẩn lời giải' : 'Xem lời giải'}
              </button>
            </form>
            {p717Res !== 'idle' && (
              <p className="text-sm" style={{ color: p717Res === 'ok' ? 'var(--ok)' : 'var(--warn)', fontWeight: 600 }}>
                {p717Res === 'ok' ? 'Chính xác! Đáp số là 420 hộp.' : 'Chưa đúng — hãy lập tỉ số S2/S1 để tìm q^3 trước.'}
              </p>
            )}
            {p717Show && (
              <div className="panel-muted stack-xs">
                {PRIORITY_7_17.steps.map((s, i) => (
                  <p key={i} className="text-sm"><MathText text={s} /></p>
                ))}
                <p className="text-xs" style={{ color: 'var(--warn)' }}>
                  <strong>Lỗi dễ mắc: </strong><MathText text={PRIORITY_7_17.trapNote} />
                </p>
              </div>
            )}
          </article>

          <section className="card stack-sm">
            <div className="row-between">
              <strong>Luyện đổi số · Dạng 7.17</strong>
              <button
                type="button"
                className="btn btn-sm btn-secondary"
                onClick={() => { setS717((s) => s + 11); setG717In(''); setG717Res('idle'); setG717Show(false); }}
              >
                <RefreshCw size={14} /> Đổi số mới
              </button>
            </div>
            <div className="text-sm" style={{ lineHeight: 1.7 }}><MathText text={g717.prompt} /></div>
            <form
              className="row-wrap"
              style={{ gap: 8 }}
              onSubmit={(e) => {
                e.preventDefault();
                setG717Res(checkInput(g717In, g717.answerSpec).correct ? 'ok' : 'bad');
              }}
            >
              <input
                type="text"
                className="input"
                style={{ maxWidth: 240 }}
                value={g717In}
                onChange={(e) => { setG717In(e.target.value); setG717Res('idle'); }}
                placeholder="Nhập số nguyên (hộp)"
                aria-label="Đáp án biến thể 7.17"
              />
              <button type="submit" className="btn btn-sm btn-primary">Kiểm tra</button>
              <button type="button" className="btn btn-sm btn-ghost" onClick={() => setG717Show((v) => !v)}>
                {g717Show ? 'Ẩn lời giải' : 'Xem lời giải'}
              </button>
            </form>
            {g717Res !== 'idle' && (
              <p className="text-sm" style={{ color: g717Res === 'ok' ? 'var(--ok)' : 'var(--warn)', fontWeight: 600 }}>
                {g717Res === 'ok' ? `Chính xác! Đáp số là ${g717.expectedAnswer} hộp.` : 'Chưa đúng — thử tính lại q, u1 và u1(1 + q² + q⁴).'}
              </p>
            )}
            {g717Show && (
              <div className="panel-muted stack-xs">
                {g717.solutionSteps.map((s, i) => (
                  <p key={i} className="text-sm"><MathText text={s} /></p>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB 4: Câu 9.18 */}
      {tab === 'cau-9-18' && (
        <div className="stack-md">
          <article className="card stack-sm">
            <div className="row-between">
              <strong>{PRIORITY_9_18.label} · {PRIORITY_9_18.title}</strong>
              <span className="badge badge-accent">Mã gốc: {PRIORITY_9_18.bankId}</span>
            </div>
            <p className="text-xs muted"><strong>Nhận diện: </strong><MathText text={PRIORITY_9_18.recognition} /></p>
            <div className="text-sm" style={{ lineHeight: 1.7 }}><MathText text={PRIORITY_9_18.prompt} /></div>
            <form
              className="row-wrap"
              style={{ gap: 8 }}
              onSubmit={(e) => {
                e.preventDefault();
                setP918Res(checkInput(p918In, PRIORITY_9_18.answerSpec).correct ? 'ok' : 'bad');
              }}
            >
              <input
                type="text"
                className="input"
                style={{ maxWidth: 240 }}
                value={p918In}
                onChange={(e) => { setP918In(e.target.value); setP918Res('idle'); }}
                placeholder="Nhập phân số hoặc số thập phân (vd: 3/4)"
                aria-label="Đáp án câu 9.18"
              />
              <button type="submit" className="btn btn-sm btn-primary">Kiểm tra</button>
              <button type="button" className="btn btn-sm btn-ghost" onClick={() => setP918Show((v) => !v)}>
                {p918Show ? 'Ẩn lời giải' : 'Xem lời giải'}
              </button>
              <button type="button" className="btn btn-sm btn-secondary" onClick={() => onOpenTopic('geom')}>
                Mở mô hình 3D
              </button>
            </form>
            {p918Res !== 'idle' && (
              <p className="text-sm" style={{ color: p918Res === 'ok' ? 'var(--ok)' : 'var(--warn)', fontWeight: 600 }}>
                {p918Res === 'ok' ? 'Chính xác! SJ/SC = 3/4 = 0,75.' : 'Chưa đúng — kiểm tra lại I là trung điểm SC và J là trung điểm IC.'}
              </p>
            )}
            {p918Show && (
              <div className="panel-muted stack-xs">
                {PRIORITY_9_18.steps.map((s, i) => (
                  <p key={i} className="text-sm"><MathText text={s} /></p>
                ))}
                <p className="text-xs" style={{ color: 'var(--warn)' }}>
                  <strong>Lỗi dễ mắc: </strong><MathText text={PRIORITY_9_18.trapNote} />
                </p>
              </div>
            )}
          </article>

          <section className="card stack-sm">
            <div className="row-between">
              <strong>Luyện đổi số · Dạng 9.18</strong>
              <button
                type="button"
                className="btn btn-sm btn-secondary"
                onClick={() => { setS918((s) => s + 13); setG918In(''); setG918Res('idle'); setG918Show(false); }}
              >
                <RefreshCw size={14} /> Đổi số mới
              </button>
            </div>
            <div className="text-sm" style={{ lineHeight: 1.7 }}><MathText text={g918.prompt} /></div>
            <form
              className="row-wrap"
              style={{ gap: 8 }}
              onSubmit={(e) => {
                e.preventDefault();
                setG918Res(checkInput(g918In, g918.answerSpec).correct ? 'ok' : 'bad');
              }}
            >
              <input
                type="text"
                className="input"
                style={{ maxWidth: 240 }}
                value={g918In}
                onChange={(e) => { setG918In(e.target.value); setG918Res('idle'); }}
                placeholder="Nhập phân số hoặc số thập phân"
                aria-label="Đáp án biến thể 9.18"
              />
              <button type="submit" className="btn btn-sm btn-primary">Kiểm tra</button>
              <button type="button" className="btn btn-sm btn-ghost" onClick={() => setG918Show((v) => !v)}>
                {g918Show ? 'Ẩn lời giải' : 'Xem lời giải'}
              </button>
            </form>
            {g918Res !== 'idle' && (
              <p className="text-sm" style={{ color: g918Res === 'ok' ? 'var(--ok)' : 'var(--warn)', fontWeight: 600 }}>
                {g918Res === 'ok' ? `Chính xác! Đáp số là ${g918.expectedAnswer}.` : 'Chưa đúng — nhớ kiểm tra công thức nhanh SJ/SC = 1 / (2 − r).'}
              </p>
            )}
            {g918Show && (
              <div className="panel-muted stack-xs">
                {g918.solutionSteps.map((s, i) => (
                  <p key={i} className="text-sm"><MathText text={s} /></p>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
};

export default FinalFocusView;
