import React from 'react';
import { CHAPTER_WEIGHTS, EXAM_TIMELINE_90 } from '../../data/matrix';
import { ProvenanceBadge } from '../Badge';

export const ExamCharts: React.FC = () => {
  return (
    <div className="two-col">
      <div className="panel stack-md">
        <div className="row-between">
          <h3>Phân bố điểm 3–2–2–3</h3>
          <ProvenanceBadge label="Theo ma trận" />
        </div>

        <div className="stack-xs">
          <div className="stacked-bar" role="img" aria-label="Cơ cấu điểm 3 trắc nghiệm, 2 đúng sai, 2 trả lời ngắn, 3 tự luận">
            <div className="stacked-seg" style={{ width: '30%', background: '#3164C8' }}>3đ TN</div>
            <div className="stacked-seg" style={{ width: '20%', background: '#14675D' }}>2đ Đ/S</div>
            <div className="stacked-seg" style={{ width: '20%', background: '#C2571A' }}>2đ TLN</div>
            <div className="stacked-seg" style={{ width: '30%', background: '#7B4BB7' }}>3đ TL</div>
          </div>
          <div className="row-between text-xs muted tabular">
            <span>12 câu (0,25đ)</span>
            <span>2×4 ý</span>
            <span>4 câu (0,5đ)</span>
            <span>3 câu (câu 21: 2 ý)</span>
          </div>
        </div>

        <div className="stack-sm">
          <strong className="text-sm">Trọng số theo chương (10 điểm)</strong>
          {CHAPTER_WEIGHTS.map((ch) => (
            <div key={ch.name} className="stack-xs">
              <div className="row-between text-xs">
                <span>{ch.name}</span>
                <strong className="tabular">{String(ch.points).replace('.', ',')}đ ({String(ch.percent).replace('.', ',')}%)</strong>
              </div>
              <div className="progress-track">
                <div
                  className="progress-fill"
                  style={{ width: `${ch.percent}%`, background: ch.color }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="panel stack-md">
        <div className="row-between">
          <h3>Phân bổ 90 phút phòng thi</h3>
          <ProvenanceBadge label="Dạng nên luyện" />
        </div>

        <div className="stacked-bar" role="img" aria-label="Biểu đồ 90 phút làm bài thi">
          {EXAM_TIMELINE_90.map((seg) => (
            <div
              key={seg.range}
              className="stacked-seg"
              title={`${seg.range} phút: ${seg.task}`}
              style={{ width: `${(seg.duration / 90) * 100}%`, background: seg.color }}
            >
              {seg.duration >= 12 ? `${seg.duration}′` : ''}
            </div>
          ))}
        </div>

        <div className="stack-xs">
          {EXAM_TIMELINE_90.map((seg) => (
            <div key={seg.range} className="row text-sm" style={{ alignItems: 'flex-start' }}>
              <span
                style={{
                  width: 10,
                  height: 10,
                  borderRadius: 3,
                  background: seg.color,
                  marginTop: 6,
                  flexShrink: 0,
                }}
              />
              <span className="mono text-xs muted" style={{ minWidth: 50 }}>{seg.range}</span>
              <span className="text-xs">{seg.task}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
