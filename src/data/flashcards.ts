import { Flashcard } from '../types';

export const FLASHCARDS: Flashcard[] = [
  // Cấp số cộng
  { id: 'fc-csc-1', topicId: 'csc', category: 'Cấp số cộng', kind: 'recognition', front: 'Số hạng thứ $n$ của cấp số cộng', back: '$u_n = u_1 + (n - 1)d$', condition: '$n \\ge 1, n \\in \\mathbb{N}^*$', tip: 'Chỉ có $(n - 1)$ khoảng cách từ $u_1$ đến $u_n$.', trap: 'Nhầm thành $u_1 + nd$.' },
  { id: 'fc-csc-2', topicId: 'csc', category: 'Cấp số cộng', kind: 'application', front: 'Tìm công sai khi biết $u_n$ và $u_m$ ($n \\ne m$)', back: '$d = \\dfrac{u_n - u_m}{n - m}$ ($n \\ne m$)', condition: '$n \\ne m$' },
  { id: 'fc-csc-3', topicId: 'csc', category: 'Cấp số cộng', kind: 'application', front: 'Tổng $n$ số hạng đầu cấp số cộng', back: '$S_n = \\dfrac{n(u_1 + u_n)}{2} = \\dfrac{n[2u_1 + (n-1)d]}{2}$', trap: 'Quên chia 2 hoặc nhầm $u_n$ với $S_n$.' },
  { id: 'fc-csc-4', topicId: 'csc', category: 'Cấp số cộng', kind: 'missing', front: 'Tính chất 3 số hạng liên tiếp của CSC', back: '$2u_n = u_{n-1} + u_{n+1}$', condition: '$n \\ge 2$' },
  { id: 'fc-csc-5', topicId: 'csc', category: 'Cấp số cộng', kind: 'quick_calc', front: 'Cho CSC có $u_1 = -2, d = 3$. Tính nhanh $u_5$.', back: '$u_5 = -2 + 4 \\cdot 3 = 10$' },

  // GTLN, GTNN
  { id: 'fc-gtln-1', topicId: 'gtln', category: 'Hàm số lượng giác', kind: 'recognition', front: 'GTLN, GTNN của $y = a\\sin(bx+c) + d$ ($b \\ne 0$)', back: '$\\min y = d - |a|,\\quad \\max y = d + |a|$', condition: '$x \\in \\mathbb{R}, b \\ne 0$', tip: 'Nếu $a < 0$, max đạt khi sin = $-1$.' },
  { id: 'fc-gtln-2', topicId: 'gtln', category: 'Hàm số lượng giác', kind: 'recognition', front: 'Miền giá trị của $\\sin^2 t$ và $\\cos^2 t$', back: '$0 \\le \\sin^2 t, \\cos^2 t \\le 1$', trap: 'Nhầm cận dưới là $-1$.' },
  { id: 'fc-gtln-3', topicId: 'gtln', category: 'Hàm số lượng giác', kind: 'application', front: 'Biên độ của $y = a\\sin x + b\\cos x + c$', back: '$R = \\sqrt{a^2 + b^2} \\Rightarrow c - R \\le y \\le c + R$', trap: 'Không cộng $|a| + |b|$.' },
  { id: 'fc-gtln-4', topicId: 'gtln', category: 'Phương trình lượng giác', kind: 'missing', front: '4 góc đạt biên đặc biệt ($k \\in \\mathbb{Z}$)', back: '$\\sin t = 1 \\Leftrightarrow t = \\pi/2+2k\\pi$; $\\sin t = -1 \\Leftrightarrow t = -\\pi/2+2k\\pi$; $\\cos t = 1 \\Leftrightarrow t = 2k\\pi$; $\\cos t = -1 \\Leftrightarrow t = \\pi+2k\\pi$' },

  // Giới hạn & liên tục
  { id: 'fc-lim-1', topicId: 'lim_cont', category: 'Giới hạn dãy số', kind: 'recognition', front: 'Giới hạn phân thức đa thức khi $n \\to +\\infty$', back: 'Bậc tử < mẫu $\\to 0$; bằng nhau $\\to$ tỉ số hệ số cao nhất; bậc tử > mẫu $\\to$ xét dấu $\\pm\\infty$.' },
  { id: 'fc-lim-2', topicId: 'lim_cont', category: 'Giới hạn hàm số', kind: 'mistake', front: '$\\sqrt{x^2}$ khi $x \\to -\\infty$', back: '$\\sqrt{x^2} = |x| = -x$', trap: 'Bỏ sót dấu trừ khi đưa $x$ ra khỏi căn.' },
  { id: 'fc-lim-3', topicId: 'lim_cont', category: 'Giới hạn hàm số', kind: 'application', front: 'Phép nhân liên hợp khử căn', back: '$(\\sqrt{A} - \\sqrt{B})(\\sqrt{A} + \\sqrt{B}) = A - B$' },
  { id: 'fc-lim-4', topicId: 'lim_cont', category: 'Hàm số liên tục', kind: 'true_false', front: 'Điều kiện hàm liên tục tại điểm $x = a$', back: 'Điểm trong khoảng: $\\lim_{x \\to a^-} f(x) = \\lim_{x \\to a^+} f(x) = f(a)$ (hữu hạn). Tại đầu mút của đoạn $[a,b]$: liên tục phải tại $a$ ($L_+ = f(a)$), liên tục trái tại $b$ ($L_- = f(b)$).' },
  { id: 'fc-lim-5', topicId: 'lim_cont', category: 'Giới hạn hàm số', kind: 'application', front: 'Phân tích $x^2 - (a+b)x + ab$', back: '$(x - a)(x - b)$' },
  { id: 'fc-lim-6', topicId: 'lim_cont', category: 'Giới hạn dãy số', kind: 'true_false', front: 'Đúng hay Sai: $\\lim \\dfrac{u_n}{v_n} = \\dfrac{a}{b}$ luôn đúng khi $\\lim u_n = a, \\lim v_n = b$?', back: 'SAI — bắt buộc có điều kiện $v_n \\ne 0$ và $b \\ne 0$.' },
  { id: 'fc-lim-7', topicId: 'lim_cont', category: 'Hàm số liên tục', kind: 'quick_calc', front: 'Đa thức bậc bất kỳ $P(x)$ liên tục trên tập nào?', back: 'Liên tục trên toàn bộ $\\mathbb{R}$.' },

  // Hình học không gian
  { id: 'fc-geom-1', topicId: 'geom', category: 'Quan hệ song song trong không gian', kind: 'geometry', front: 'Điều kiện chứng minh $d \\parallel (P)$', back: 'Tìm $a \\subset (P)$ sao cho $d \\parallel a$ và chỉ rõ $d \\not\\subset (P)$.' },
  { id: 'fc-geom-2', topicId: 'geom', category: 'Quan hệ song song trong không gian', kind: 'geometry', front: 'Điều kiện chứng minh $(P) \\parallel (Q)$', back: 'Hai đường $a, b$ cắt nhau trong $(P)$ lần lượt song song hai đường $a\', b\'$ trong $(Q)$, hai mặt phẳng phân biệt.' },
  { id: 'fc-geom-3', topicId: 'geom', category: 'Quan hệ song song trong không gian', kind: 'geometry', front: 'Định lý Thales đảo trong tam giác $ABC$ không suy biến', back: 'Nếu $M \\in AB$, $N \\in AC$ (khác đỉnh) và $\\dfrac{AM}{AB} = \\dfrac{AN}{AC}$ (đo từ cùng đỉnh $A$) thì $MN \\parallel BC$.', tip: '$AM = 2MB$ ($M$ nằm giữa $A, B$) $\\Rightarrow AM/AB = 2/3$.' },
  { id: 'fc-geom-4', topicId: 'geom', category: 'Quan hệ song song trong không gian', kind: 'geometry', front: 'Tỉ số trọng tâm $G$ của tam giác $ABC$', back: '$AG/AM = 2/3,\\quad AG = 2GM$ ($M$ là trung điểm $BC$).', trap: 'Nhầm $AG/AM = 1/2$ hoặc nhầm với trung điểm.' },
  { id: 'fc-geom-5', topicId: 'geom', category: 'Quan hệ song song trong không gian', kind: 'true_false', front: 'Hai đường phân biệt không giao nhau trong không gian có chắc song song?', back: 'KHÔNG — chúng có thể chéo nhau (không đồng phẳng).' },
  { id: 'fc-geom-6', topicId: 'geom', category: 'Quan hệ song song trong không gian', kind: 'true_false', front: 'Qua điểm $M \\notin (P)$ có bao nhiêu mặt phẳng song song với $(P)$?', back: 'Có duy nhất MỘT mặt phẳng.' },

  // Lượng giác
  { id: 'fc-trig-1', topicId: 'trig', category: 'Công thức lượng giác', kind: 'recognition', front: 'Công thức nhân đôi của sin', back: '$\\sin 2x = 2\\sin x\\cos x$' },
  { id: 'fc-trig-2', topicId: 'trig', category: 'Công thức lượng giác', kind: 'missing', front: 'Ba dạng của $\\cos 2x$', back: '$\\cos^2 x - \\sin^2 x = 2\\cos^2 x - 1 = 1 - 2\\sin^2 x$' },
  { id: 'fc-trig-3', topicId: 'trig', category: 'Công thức lượng giác', kind: 'recognition', front: 'Công thức cộng $\\sin(a \\pm b)$ và $\\cos(a \\pm b)$', back: '$\\sin(a\\pm b)=\\sin a\\cos b\\pm\\cos a\\sin b$; $\\cos(a\\pm b)=\\cos a\\cos b\\mp\\sin a\\sin b$' },
  { id: 'fc-trig-4', topicId: 'trig', category: 'Hàm số lượng giác', kind: 'application', front: 'Chu kỳ cơ bản của $y = \\sin(ax+b)$ và $y = \\tan(ax+b)$ ($a \\ne 0$)', back: 'Với $a \\ne 0$: Sin/Cos có $T = 2\\pi/|a|$; Tan/Cot có $T = \\pi/|a|$.' },
  { id: 'fc-trig-5', topicId: 'trig', category: 'Phương trình lượng giác', kind: 'recognition', front: 'Phương trình $\\tan u = \\tan v$ và $\\cot u = \\cot v$', back: '$u = v + k\\pi$ ($k \\in \\mathbb{Z}$, trong miền xác định).' },
  { id: 'fc-trig-6', topicId: 'trig', category: 'Phương trình lượng giác', kind: 'recognition', front: 'Phương trình $\\sin u = \\sin v$ và $\\cos u = \\cos v$', back: 'Sin: $u = v+2k\\pi$ hoặc $u = \\pi-v+2k\\pi$. Cos: $u = \\pm v+2k\\pi$.' },
  { id: 'fc-trig-7', topicId: 'trig', category: 'Hàm số lượng giác', kind: 'true_false', front: 'Hàm chẵn và hàm lẻ trong 4 hàm lượng giác', back: 'Chỉ $\\cos$ là hàm chẵn. Sin, tan, cot đều là hàm lẻ.' },
  { id: 'fc-trig-8', topicId: 'trig', category: 'Phương trình lượng giác', kind: 'mistake', front: 'Sửa lỗi: $\\cos x = -\\frac{1}{2} \\Rightarrow x = \\pm\\frac{\\pi}{3} + 2k\\pi$', back: 'SAI! $\\cos(\\pi/3) = +1/2$. Đúng phải là $x = \\pm\\frac{2\\pi}{3} + 2k\\pi$ ($k \\in \\mathbb{Z}$).' },

  // Cấp số nhân
  { id: 'fc-csn-1', topicId: 'csn', category: 'Cấp số nhân', kind: 'recognition', front: 'Số hạng thứ $n$ của cấp số nhân', back: '$u_n = u_1 q^{n-1}$', trap: 'Khi $q < 0$, chú ý tính chẵn/lẻ của số mũ $(n - 1)$.' },
  { id: 'fc-csn-2', topicId: 'csn', category: 'Cấp số nhân', kind: 'application', front: 'Tổng $n$ số hạng đầu cấp số nhân', back: '$S_n = u_1 \\dfrac{1 - q^n}{1 - q}$ ($q \\ne 1$); $q = 1: S_n = nu_1$.' },
  { id: 'fc-csn-3', topicId: 'csn', category: 'Cấp số nhân', kind: 'application', front: 'Công thức khấu hao / tăng trưởng $r\\%$ sau $n$ kỳ', back: 'Giảm: $A_0(1 - r/100)^n$; Tăng: $A_0(1 + r/100)^n$.', tip: 'Từ mốc 0 đến sau $n$ kỳ có đủ $n$ lần nhân.' },
  { id: 'fc-csn-4', topicId: 'csn', category: 'Cấp số nhân', kind: 'application', front: 'Quãng đường bóng thả từ $h$, nảy tỉ lệ $q$ vô hạn', back: '$S = h + \\dfrac{2hq}{1 - q}$ ($0 < q < 1$)' },
  { id: 'fc-csn-5', topicId: 'csn', category: 'Cấp số nhân', kind: 'missing', front: 'Tổng cấp số nhân lùi vô hạn ($|q| < 1$)', back: '$S = \\dfrac{u_1}{1 - q}$' },
  { id: 'fc-csn-6', topicId: 'csn', category: 'Cấp số nhân', kind: 'quick_calc', front: 'Cho CSN có $u_2 = -3, u_3 = 6$. Tính công bội $q$.', back: '$q = \\dfrac{u_3}{u_2} = \\dfrac{6}{-3} = -2$' },
];
