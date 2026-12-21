import { TopicId } from '../types';

export const TEACHER_CONFIRMED_ESSAYS = [
  {
    id: 'essay-1',
    question: 'Câu 19',
    title: 'Tìm giá trị lớn nhất và nhỏ nhất của hàm số lượng giác',
    score: '1 điểm',
    topicId: 'gtln' as TopicId,
  },
  {
    id: 'essay-2',
    question: 'Câu 20',
    title: 'Xét tính liên tục tại một điểm',
    score: '1 điểm',
    topicId: 'lim_cont' as TopicId,
  },
  {
    id: 'essay-3',
    question: 'Câu 21',
    title: 'Hình học không gian: Ý a chứng minh đường song song mặt phẳng; Ý b chứng minh hai mặt phẳng song song',
    score: '1 điểm (0,5 + 0,5)',
    topicId: 'geom' as TopicId,
  },
];

export const FORMAT_MATRIX = [
  { format: 'Chọn một đáp án', examCount: '12', bankCount: '120', commands: 12, points: 3 },
  { format: 'Đúng sai', examCount: '2 × 4 ý', bankCount: '20 × 4 ý', commands: 8, points: 2 },
  { format: 'Trả lời ngắn', examCount: '4', bankCount: '40', commands: 4, points: 2 },
  { format: 'Tự luận', examCount: '3 (câu cuối 2 ý)', bankCount: '30', commands: 4, points: 3 },
];

export const CHAPTER_WEIGHTS = [
  { name: 'Hàm số và phương trình lượng giác', points: 2.25, percent: 22.5, color: '#3164C8', topicIds: ['trig', 'gtln'] as TopicId[] },
  { name: 'Dãy số, cấp số cộng và cấp số nhân', points: 2.0, percent: 20, color: '#14675D', topicIds: ['csc', 'csn'] as TopicId[] },
  { name: 'Giới hạn và liên tục', points: 2.25, percent: 22.5, color: '#C2571A', topicIds: ['lim_cont'] as TopicId[] },
  { name: 'Quan hệ song song trong không gian', points: 3.5, percent: 35, color: '#7B4BB7', topicIds: ['geom'] as TopicId[] },
];

export const COGNITIVE_BREAKDOWN = [
  { level: 'Nhận biết', points: 4, note: 'Cả 12 câu chọn đáp án ở mức nhận biết' },
  { level: 'Thông hiểu', points: 3, note: 'Các ý thông hiểu ở Đ/S, câu 15, 19, 21a' },
  { level: 'Vận dụng', points: 3, note: 'Câu 16, 17, 18, 20, 21b' },
];

export interface QuestionMapRow {
  number: string;
  pattern: string;
  points: number;
  level: string;
  topicId: TopicId;
  milestone: 5 | 7 | 9 | 10;
}

export const QUESTION_MAP: QuestionMapRow[] = [
  { number: '1', pattern: 'Nhận công thức cộng, nhân đôi', points: 0.25, level: 'Nhận biết', topicId: 'trig', milestone: 5 },
  { number: '2', pattern: 'Tập xác định, chu kỳ, chẵn lẻ', points: 0.25, level: 'Nhận biết', topicId: 'trig', milestone: 5 },
  { number: '3', pattern: 'Nghiệm lượng giác cơ bản', points: 0.25, level: 'Nhận biết', topicId: 'trig', milestone: 5 },
  { number: '4', pattern: 'Số hạng, công sai cấp số cộng', points: 0.25, level: 'Nhận biết', topicId: 'csc', milestone: 5 },
  { number: '5', pattern: 'Số hạng, công bội cấp số nhân', points: 0.25, level: 'Nhận biết', topicId: 'csn', milestone: 5 },
  { number: '6', pattern: 'Giới hạn dãy số', points: 0.25, level: 'Nhận biết', topicId: 'lim_cont', milestone: 5 },
  { number: '7', pattern: 'Giới hạn hàm số', points: 0.25, level: 'Nhận biết', topicId: 'lim_cont', milestone: 5 },
  { number: '8', pattern: 'Điều kiện liên tục', points: 0.25, level: 'Nhận biết', topicId: 'lim_cont', milestone: 5 },
  { number: '9', pattern: 'Điểm, đường thẳng, mặt phẳng', points: 0.25, level: 'Nhận biết', topicId: 'geom', milestone: 5 },
  { number: '10', pattern: 'Hai đường thẳng song song', points: 0.25, level: 'Nhận biết', topicId: 'geom', milestone: 5 },
  { number: '11', pattern: 'Đường thẳng song song mặt phẳng', points: 0.25, level: 'Nhận biết', topicId: 'geom', milestone: 5 },
  { number: '12', pattern: 'Hai mặt phẳng song song', points: 0.25, level: 'Nhận biết', topicId: 'geom', milestone: 5 },
  { number: '13', pattern: 'Đúng sai cấp số cộng', points: 1, level: '2 ý NB, 2 ý TH', topicId: 'csc', milestone: 5 },
  { number: '14', pattern: 'Đúng sai hình học không gian', points: 1, level: '2 ý NB, 2 ý TH', topicId: 'geom', milestone: 9 },
  { number: '15', pattern: 'Đếm, tìm hoặc cộng nghiệm lượng giác', points: 0.5, level: 'Thông hiểu', topicId: 'trig', milestone: 7 },
  { number: '16', pattern: 'Liên tục, tìm hoặc đếm tham số', points: 0.5, level: 'Vận dụng', topicId: 'lim_cont', milestone: 10 },
  { number: '17', pattern: 'Cấp số nhân thực tế', points: 0.5, level: 'Vận dụng', topicId: 'csn', milestone: 9 },
  { number: '18', pattern: 'Song song, giao tuyến, độ dài, tỉ số', points: 0.5, level: 'Vận dụng', topicId: 'geom', milestone: 10 },
  { number: '19', pattern: 'GTLN, GTNN lượng giác', points: 1, level: 'Thông hiểu', topicId: 'gtln', milestone: 5 },
  { number: '20', pattern: 'Liên tục tại một điểm', points: 1, level: 'Vận dụng', topicId: 'lim_cont', milestone: 7 },
  { number: '21a', pattern: 'Đường thẳng song song mặt phẳng', points: 0.5, level: 'Thông hiểu', topicId: 'geom', milestone: 7 },
  { number: '21b', pattern: 'Hai mặt phẳng song song', points: 0.5, level: 'Vận dụng', topicId: 'geom', milestone: 9 },
];

export const SCORE_MILESTONES = [
  { target: 5, label: 'Mốc 5', items: '12 câu chọn đáp án, câu 13 và 19' },
  { target: 7, label: 'Mốc 7', items: 'Thêm câu 20, 21a và 15' },
  { target: 9, label: 'Mốc 9', items: 'Thêm câu 14, 21b và 17' },
  { target: 10, label: 'Mốc 10', items: 'Thêm câu 16 và 18' },
];

export const SCHEDULE_480 = [
  { id: 's1', session: '1. Cấp số cộng', minutes: 40, goal: 'Từ hai số hạng tìm công sai và xét 4 ý', topicId: 'csc' as TopicId },
  { id: 's2', session: '2. GTLN, GTNN', minutes: 40, goal: 'Viết đủ cận và điều kiện đạt cho sin, cos hệ số âm', topicId: 'gtln' as TopicId },
  { id: 's3', session: '3. Giới hạn, liên tục', minutes: 80, goal: 'Tính hai phía, khử vô định, giải tham số', topicId: 'lim_cont' as TopicId },
  { id: 's4', session: '4. Hình học cơ bản', minutes: 100, goal: 'Tự vẽ hình, trình bày 21a và 21b', topicId: 'geom' as TopicId },
  { id: 's5', session: '5. Lượng giác', minutes: 55, goal: 'Nhớ công thức, giải và lọc nghiệm', topicId: 'trig' as TopicId },
  { id: 's6', session: '6. Cấp số nhân', minutes: 45, goal: 'Chọn số mũ và phân biệt số hạng với tổng', topicId: 'csn' as TopicId },
  { id: 's7', session: '7. Hình nâng cao', minutes: 30, goal: 'Tìm giao tuyến, tỉ số', topicId: 'geom' as TopicId },
  { id: 's8', session: '8. Thi thử', minutes: 90, goal: 'Làm đề thử A, không mở gợi ý', topicId: 'csc' as TopicId },
];

export const SCHEDULE_240 = [
  { id: 'c1', session: 'Cấp số cộng', minutes: 35, goal: 'Chắc câu 4 và câu 13 đúng sai', topicId: 'csc' as TopicId },
  { id: 'c2', session: 'GTLN và GTNN', minutes: 30, goal: 'Chắc câu 19 tự luận (đủ cận và điều kiện đạt)', topicId: 'gtln' as TopicId },
  { id: 'c3', session: 'Liên tục', minutes: 55, goal: 'Chắc câu 20 và câu 16 tham số', topicId: 'lim_cont' as TopicId },
  { id: 'c4', session: 'Hình cơ bản', minutes: 60, goal: 'Tự trình bày 21a và 21b (bài 1.21, mẫu chữ nhật)', topicId: 'geom' as TopicId },
  { id: 'c5', session: 'Trắc nghiệm nhận biết', minutes: 40, goal: 'Quét nhanh 12 câu đầu (3 điểm)', topicId: 'trig' as TopicId },
  { id: 'c6', session: 'Làm lại câu sai', minutes: 20, goal: 'Rà sổ lỗi và làm biến thể đổi số mới', topicId: 'csc' as TopicId },
];

export const EXAM_TIMELINE_90 = [
  { range: '00–15', start: 0, duration: 15, task: '12 câu chọn đáp án', color: '#3164C8' },
  { range: '15–25', start: 15, duration: 10, task: 'Đúng sai cấp số cộng', color: '#14675D' },
  { range: '25–37', start: 25, duration: 12, task: 'Tự luận lượng giác & câu 15', color: '#2B7A78' },
  { range: '37–52', start: 37, duration: 15, task: 'Tự luận liên tục & câu 16', color: '#C2571A' },
  { range: '52–64', start: 52, duration: 12, task: 'Tự luận hình học', color: '#7B4BB7' },
  { range: '64–82', start: 64, duration: 18, task: 'Đúng sai hình, câu 17 và 18', color: '#5A67D8' },
  { range: '82–90', start: 82, duration: 8, task: 'Kiểm tra dấu, điều kiện, đơn vị, tô đáp án', color: '#4C606B' },
];

export const SOURCE_CONTROL_NOTES = [
  'Bảng đáp án tham khảo và lời giải chi tiết trong tài liệu gốc có một vài chỗ chưa khớp: 9.15 có 4 nghiệm, 10.15 có 6 nghiệm, 1.17 xấp xỉ 285 triệu, 7.18 cho 0,6 theo lời giải chi tiết, 3.13c ghi đúng ở phần giải.',
  'Số bài dạng 9.19 nghĩa là bài thứ 9 của nhóm 19 trong bộ tổng hợp. Đề thật có thể đảo thứ tự.',
  'Ứng dụng hiện tích hợp trọn bộ kiến thức, Đề thử A (21 câu tự biên soạn có đối chiếu đáp án) và bộ sinh biến thể đổi số đã kiểm tra.',
];
