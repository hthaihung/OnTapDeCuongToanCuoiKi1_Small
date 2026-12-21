export type VerificationStatus =
  | 'verified'
  | 'corrected'
  | 'ambiguous'
  | 'invalid'
  | 'needs_review';

export interface BankCorrectedVersion {
  prompt: string;
  options?: { label: string; text: string }[];
  answer: string;
  reasoning: string;
  note: string;
  verified?: boolean;
}

export interface BankCorrectionEntry {
  id: string;
  status: VerificationStatus;
  verifiedAnswer: string;
  method: string;
  note: string;
  examEligible: boolean;
  correctedVersion?: BankCorrectedVersion;
}

/**
 * Các bản ghi đã được kiểm chứng trực tiếp bằng tính toán độc lập và/hoặc
 * kiểm tra trực quan ảnh gốc trích xuất từ source-materials/Toan11-OnThi.html.
 * Không ghi đè dữ liệu gốc; mọi bản hiệu chỉnh được lưu tách biệt ở correctedVersion.
 */
export const BANK_CORRECTIONS: Record<string, BankCorrectionEntry> = {
  'word-g01-q03': {
    id: 'word-g01-q03',
    status: 'verified',
    verifiedAnswer: 'A',
    method: 'visual_and_table_audit',
    note: 'Bảng đối chiếu ghi nhầm mã 2.1 thay vì 1.3; đáp án đúng là A.',
    examEligible: true,
  },
  'word-g02-q06': {
    id: 'word-g02-q06',
    status: 'ambiguous',
    verifiedAnswer: 'A',
    method: 'algebraic_period_check',
    note: 'Chọn A theo quy ước chu kỳ dương nhỏ nhất (π). Về định nghĩa thuần tuý, −π cũng là một chu kỳ.',
    examEligible: true,
    correctedVersion: {
      prompt: 'Chu kỳ dương nhỏ nhất của hàm số đã cho là bao nhiêu?',
      answer: 'A (π)',
      reasoning: 'Theo quy ước SGK Toán 11, chu kỳ tuần hoàn là số dương T nhỏ nhất thỏa mãn f(x + T) = f(x).',
      note: 'Bổ sung cụm từ “chu kỳ dương nhỏ nhất” để tránh tranh cãi với chu kỳ âm.',
    },
  },
  'word-g03-q03': {
    id: 'word-g03-q03',
    status: 'invalid',
    verifiedAnswer: 'x = π/6 + k2π hoặc x = 5π/6 + k2π (k ∈ ℤ)',
    method: 'visual_png_and_exact_trig',
    note: 'Ảnh gốc cho sin x = 1/2. Phương án D chỉ ghi x = π/6 + k2π, thiếu họ nghiệm x = 5π/6 + k2π.',
    examEligible: false,
    correctedVersion: {
      prompt: 'Nghiệm của phương trình sin x = 1/2 là:',
      options: [
        { label: 'A', text: 'x = π/6 + k2π hoặc x = 5π/6 + k2π (k ∈ ℤ).' },
        { label: 'B', text: 'x = ±π/6 + k2π (k ∈ ℤ).' },
        { label: 'C', text: 'x = π/6 + kπ (k ∈ ℤ).' },
        { label: 'D', text: 'x = π/3 + k2π hoặc x = 2π/3 + k2π (k ∈ ℤ).' },
      ],
      answer: 'A',
      reasoning: 'sin x = 1/2 = sin(π/6) ⇔ x = π/6 + k2π hoặc x = π − π/6 + k2π = 5π/6 + k2π (k ∈ ℤ).',
      note: 'Đề đã hiệu chỉnh bổ sung đủ hai họ nghiệm ở phương án A.',
    },
  },
  'word-g03-q07': {
    id: 'word-g03-q07',
    status: 'invalid',
    verifiedAnswer: 'x = ±2π/3 + 2kπ (k ∈ ℤ)',
    method: 'exact_trig',
    note: 'Bảng tham khảo ghi D (±π/3 + 2kπ), nhưng cos(±π/3) = +1/2 ≠ −1/2. Cả 4 phương án A, B, C, D đều sai.',
    examEligible: false,
    correctedVersion: {
      prompt: 'Nghiệm của phương trình cos x = −1/2 là:',
      options: [
        { label: 'A', text: 'x = ±π/6 + kπ (k ∈ ℤ).' },
        { label: 'B', text: 'x = ±5π/6 + 2kπ (k ∈ ℤ).' },
        { label: 'C', text: 'x = ±π/3 + kπ (k ∈ ℤ).' },
        { label: 'D', text: 'x = ±2π/3 + 2kπ (k ∈ ℤ).' },
      ],
      answer: 'D',
      reasoning: 'cos x = −1/2 = cos(2π/3) ⇔ x = ±2π/3 + 2kπ (k ∈ ℤ).',
      note: 'Hiệu chỉnh phương án D thành ±2π/3 + 2kπ.',
    },
  },
  'word-g03-q08': {
    id: 'word-g03-q08',
    status: 'invalid',
    verifiedAnswer: 'x = π/6 + kπ (k ∈ ℤ)',
    method: 'visual_png_and_exact_trig',
    note: 'Ảnh gốc cho tan x = √3/3. Phương án C (bảng tham khảo chọn) ghi x = −π/6 + kπ — sai dấu!',
    examEligible: false,
    correctedVersion: {
      prompt: 'Nghiệm của phương trình tan x = √3/3 là:',
      options: [
        { label: 'A', text: 'x = π/3 + kπ (k ∈ ℤ).' },
        { label: 'B', text: 'x = π/6 + k2π (k ∈ ℤ).' },
        { label: 'C', text: 'x = π/6 + kπ (k ∈ ℤ).' },
        { label: 'D', text: 'x = −π/6 + kπ (k ∈ ℤ).' },
      ],
      answer: 'C',
      reasoning: 'tan x = √3/3 = tan(π/6) ⇔ x = π/6 + kπ (k ∈ ℤ).',
      note: 'Hiệu chỉnh dấu của phương án C từ −π/6 thành +π/6.',
    },
  },
  'word-g03-q10': {
    id: 'word-g03-q10',
    status: 'ambiguous',
    verifiedAnswer: 'D',
    method: 'exact_trig_units',
    note: 'D viết thống nhất theo độ. A trộn độ (30°, 150°) và radian (k2π); không chuẩn ký hiệu dù quy đổi 2π rad = 360°.',
    examEligible: false,
    correctedVersion: {
      prompt: 'Tập nghiệm của phương trình sin x = sin 30° là (viết thống nhất theo độ):',
      options: [
        { label: 'A', text: '{30° + k180°} ∪ {150° + k180°}.' },
        { label: 'B', text: '{±30° + k360°}.' },
        { label: 'C', text: '{30° + k360°} ∪ {150° + k360°}.' },
        { label: 'D', text: '{30° + k360°} ∪ {−30° + k360°}.' },
      ],
      answer: 'C',
      reasoning: 'sin x = sin 30° ⇔ x = 30° + k360° hoặc x = 180° − 30° + k360° = 150° + k360° (k ∈ ℤ).',
      note: 'Loại bỏ cách viết trộn đơn vị độ và radian.',
    },
  },
  'word-g04-q10': {
    id: 'word-g04-q10',
    status: 'ambiguous',
    verifiedAnswer: 'A và B đều đúng',
    method: 'visual_png_and_algebra',
    note: 'Khớp v2: Kiểm tra trực quan 4 ảnh PNG với uₙ = −3n + 1: A (d = −3) ĐÚNG, B (u₁ = −2) ĐÚNG, C (u₁₀ = −31) SAI (đúng là −29), D (S₅ = −35) SAI (đúng là −40). Không đủ điều kiện chấm một lựa chọn.',
    examEligible: false,
    correctedVersion: {
      prompt: 'Cấp số cộng (uₙ) có số hạng tổng quát là uₙ = −3n + 1 (n ≥ 1). Khẳng định nào sau đây là ĐÚNG?',
      options: [
        { label: 'A', text: 'd = 3.' },
        { label: 'B', text: 'u₁ = −2.' },
        { label: 'C', text: 'u₁₀ = −31.' },
        { label: 'D', text: 'S₅ = −35.' },
      ],
      answer: 'B',
      reasoning: 'u₁ = −3·1 + 1 = −2; d = u_{n+1} − uₙ = −3; u₁₀ = −29; S₅ = 5·(−2 − 14)/2 = −40.',
      note: 'Sửa phương án A thành d = 3 để chỉ còn duy nhất B đúng.',
    },
  },
  'word-g05-q09': {
    id: 'word-g05-q09',
    status: 'corrected',
    verifiedAnswer: 'D',
    method: 'visual_png_and_algebra',
    note: 'Ảnh gốc: u₂ = −3, u₃ = 6. Công bội q = u₃ / u₂ = 6 / (−3) = −2 (phương án D). Bảng tham khảo ghi nhầm A.',
    examEligible: true,
  },
  'exam101-q19': {
    id: 'exam101-q19',
    status: 'corrected',
    verifiedAnswer: 'TXĐ: D = ℝ; Max = 5, min = −1',
    method: 'independent_analytical_extrema',
    note: 'Đề hỏi cả TXĐ và GTLN, GTNN của y = 3sin(2x − π/4) + 2 nhưng đáp án gốc chỉ ghi Max 5, min −1 (bỏ sót TXĐ: D = ℝ).',
    examEligible: true,
  },
  'exam102-q19': {
    id: 'exam102-q19',
    status: 'corrected',
    verifiedAnswer: 'TXĐ: D = ℝ; Max = 3, min = −5',
    method: 'independent_analytical_extrema',
    note: 'Đề hỏi cả TXĐ và GTLN, GTNN của y = 4cos(x + π/3) − 1 nhưng đáp án gốc chỉ ghi Max 3, min −5 (bỏ sót TXĐ: D = ℝ).',
    examEligible: true,
  },
  'word-g06-q01': {
    id: 'word-g06-q01',
    status: 'ambiguous',
    verifiedAnswer: 'D (chỉ khi không giả thiết sẵn b ≠ 0)',
    method: 'visual_png_and_limit_laws',
    note: 'Ảnh PNG (lim uₙ = a, lim vₙ = b) không nêu giả thiết giới hạn hữu hạn a, b ∈ ℝ và phương án D (lim uₙ/vₙ = a/b) thiếu điều kiện b ≠ 0 (và vₙ ≠ 0).',
    examEligible: false,
    correctedVersion: {
      prompt: 'Cho lim uₙ = a và lim vₙ = b (a, b ∈ ℝ). Công thức nào sau đây là sai?',
      options: [
        { label: 'A', text: 'lim(uₙ + vₙ) = a + b' },
        { label: 'B', text: 'lim(uₙ − vₙ) = a − b' },
        { label: 'C', text: 'lim(uₙ · vₙ) = a · b' },
        { label: 'D', text: 'lim(uₙ / vₙ) = a / b (luôn đúng với mọi b ∈ ℝ)' },
      ],
      answer: 'D',
      reasoning: 'Quy tắc thương chỉ đúng khi b ≠ 0 và vₙ ≠ 0; khẳng định đúng với mọi b ∈ ℝ là sai.',
      note: 'Bổ sung điều kiện hữu hạn và làm rõ điều kiện b ≠ 0 ở phương án D.',
    },
  },
  'word-g08-q10': {
    id: 'word-g08-q10',
    status: 'corrected',
    verifiedAnswer: 'A',
    method: 'continuity_theorem',
    note: 'Hàm đa thức f(x) = x³ − 2x + 4 liên tục trên toàn bộ ℝ. Phương án B có chữ “chỉ” nên sai. Bảng tham khảo ghi nhầm B.',
    examEligible: true,
  },
  'word-g09-q09': {
    id: 'word-g09-q09',
    status: 'corrected',
    verifiedAnswer: 'A',
    method: 'synthetic_geometry',
    note: 'Hai mặt phẳng (ABC) và (ABD) cùng chứa A, B phân biệt nên giao tuyến là đường thẳng AB (chọn A). Bảng tham khảo ghi nhầm B.',
    examEligible: true,
  },
  'word-g09-q10': {
    id: 'word-g09-q10',
    status: 'corrected',
    verifiedAnswer: 'D',
    method: 'synthetic_geometry',
    note: 'Qua ba điểm thẳng hàng A, B, C có vô số mặt phẳng (chứa đường thẳng đó), chọn D. Bảng tham khảo ghi nhầm B.',
    examEligible: true,
  },
  'word-g10-q10': {
    id: 'word-g10-q10',
    status: 'corrected',
    verifiedAnswer: 'A',
    method: 'synthetic_geometry',
    note: 'Hai đường thẳng có duy nhất 1 điểm chung là hai đường thẳng cắt nhau (chọn A). Bảng tham khảo ghi nhầm D.',
    examEligible: true,
  },
  'word-g12-q10': {
    id: 'word-g12-q10',
    status: 'corrected',
    verifiedAnswer: 'C',
    method: 'synthetic_geometry',
    note: 'Qua điểm M không thuộc (P), có duy nhất một mặt phẳng song song với (P) (chọn C). Bảng tham khảo ghi nhầm B.',
    examEligible: true,
  },
  'word-g13-q08': {
    id: 'word-g13-q08',
    status: 'corrected',
    verifiedAnswer: 'ĐĐSĐ',
    method: 'sequence_check',
    note: 'Dãy 4, 10, 16, 22, 28,… có u₅ = 28 (không phải 38). Bảng nhanh ghi ý c đúng là sai.',
    examEligible: true,
  },
  'pdf-q148': {
    id: 'pdf-q148',
    status: 'corrected',
    verifiedAnswer: 'ĐĐSĐ',
    method: 'sequence_check',
    note: 'Bản trùng ref-148 của word-g13-q08: u₅ = 28 ≠ 38, nên đáp án đúng là ĐĐSĐ.',
    examEligible: true,
  },
  'word-g14-q05': {
    id: 'word-g14-q05',
    status: 'invalid',
    verifiedAnswer: 'Đ??Đ (thiếu giả thiết đáy)',
    method: 'geometry_audit',
    note: 'Thiếu giả thiết về đáy ABCD nên không đủ cơ sở chấm ý b, c. Nếu giả sử đáy là hình bình hành thì đáp án là ĐĐSĐ.',
    examEligible: false,
  },
  'pdf-q135': {
    id: 'pdf-q135',
    status: 'invalid',
    verifiedAnswer: 'Đ??Đ (thiếu giả thiết đáy)',
    method: 'geometry_audit',
    note: 'Bản trùng ref-135 của word-g14-q05: thiếu giả thiết đáy ABCD.',
    examEligible: false,
  },
  'word-g14-q07': {
    id: 'word-g14-q07',
    status: 'ambiguous',
    verifiedAnswer: 'SĐĐĐ*',
    method: 'geometry_audit',
    note: 'Ý d thừa chữ; kết luận chuẩn chỉ cần (ADF) ∥ (BCE).',
    examEligible: false,
  },
  'pdf-q137': {
    id: 'pdf-q137',
    status: 'ambiguous',
    verifiedAnswer: 'SĐĐĐ*',
    method: 'geometry_audit',
    note: 'Bản trùng ref-137 của word-g14-q07: ý d thừa chữ.',
    examEligible: false,
  },
  'word-g14-q08': {
    id: 'word-g14-q08',
    status: 'corrected',
    verifiedAnswer: 'ĐĐSS',
    method: 'geometry_audit',
    note: 'Bảng nhanh ghi ý c đúng nhưng MI không song song (ACD′); đáp án đúng là ĐĐSS.',
    examEligible: true,
  },
  'pdf-q138': {
    id: 'pdf-q138',
    status: 'corrected',
    verifiedAnswer: 'ĐĐSS',
    method: 'geometry_audit',
    note: 'Bản trùng ref-138 của word-g14-q08: MI không song song (ACD′).',
    examEligible: true,
  },
  'word-g14-q10': {
    id: 'word-g14-q10',
    status: 'invalid',
    verifiedAnswer: 'Đ?SS',
    method: 'geometry_audit',
    note: 'Ý b gọi hai điểm là mặt phẳng; ý d ghi “hai giao tuyến”. Nếu sửa cả hai lỗi chữ thì đáp án là ĐĐSĐ.',
    examEligible: false,
  },
  'pdf-q140': {
    id: 'pdf-q140',
    status: 'invalid',
    verifiedAnswer: 'Đ?SS',
    method: 'geometry_audit',
    note: 'Bản trùng ref-140 của word-g14-q10: lỗi diễn đạt ở ý b và ý d.',
    examEligible: false,
  },
  'word-g15-q09': {
    id: 'word-g15-q09',
    status: 'corrected',
    verifiedAnswer: '4',
    method: 'independent_enumeration',
    note: 'cos(x + π/3) = cos x ⇔ x = −π/6 + kπ. Trên (−π; 3π) có k ∈ {0, 1, 2, 3} → 4 nghiệm. Bảng nhanh ghi nhầm 3.',
    examEligible: true,
  },
  'word-g15-q10': {
    id: 'word-g15-q10',
    status: 'corrected',
    verifiedAnswer: '6',
    method: 'independent_enumeration',
    note: 'sin(2x)/cos x = 0 (cos x ≠ 0) ⇔ sin x = 0 ⇔ x = kπ. Trên [0; 5π] có k ∈ {0, 1, 2, 3, 4, 5} → 6 nghiệm. Bảng nhanh ghi nhầm 5.',
    examEligible: true,
  },
  'word-g16-q08': {
    id: 'word-g16-q08',
    status: 'ambiguous',
    verifiedAnswer: '7 (nếu lấy đoạn liên tục lớn nhất [−3; 4])',
    method: 'domain_analysis',
    note: 'Đề ghi “đoạn (a; b)” (lẫn ngoặc) và không nêu “lớn nhất”. Nếu lấy toàn tập xác định [−3; 4] thì T = 4 − (−3) = 7.',
    examEligible: false,
    correctedVersion: {
      prompt: 'Hàm số f(x) = √(3 + x) + √(4 − x) liên tục trên đoạn lớn nhất [a; b]. Tính T = −a + b.',
      answer: '7',
      reasoning: 'Tập xác định: 3 + x ≥ 0 và 4 − x ≥ 0 ⇔ −3 ≤ x ≤ 4. Đoạn lớn nhất là [−3; 4], nên T = −(−3) + 4 = 7.',
      note: 'Hiệu chỉnh ký hiệu đoạn [a; b] và thêm điều kiện “lớn nhất”.',
    },
  },
  'word-g17-q01': {
    id: 'word-g17-q01',
    status: 'corrected',
    verifiedAnswer: '285',
    method: 'exact_simulation',
    note: '1200 · 0,75⁵ = 284,765625 triệu đồng, làm tròn đến hàng đơn vị là 285. Bảng nhanh ghi nhầm 19696.',
    examEligible: true,
  },
  'word-g17-q04': {
    id: 'word-g17-q04',
    status: 'corrected',
    verifiedAnswer: '99,90234375 (25575/256)',
    method: 'exact_rational_sum',
    note: 'Tổng 10 ngày: 50·(1 − 0,5¹⁰)/(1 − 0,5) = 25575/256 = 99,90234375 mg. Đề không yêu cầu làm tròn nên không nên ghi 100 mg.',
    examEligible: true,
  },
  'word-g18-q07': {
    id: 'word-g18-q07',
    status: 'corrected',
    verifiedAnswer: '0,6 (3/5)',
    method: 'coordinate_3d_check',
    note: 'Kiểm chứng tọa độ với A(0,0,0), D(3,0,0), B(0,1,0), C(1,1,0), S(0,0,3): mp (ABM) là 2x − z = 0, cắt SC tại t = 3/5 = 0,6. Bảng nhanh ghi 0,4 là tỉ số NC/SC.',
    examEligible: true,
  },
  'word-g20-q10': {
    id: 'word-g20-q10',
    status: 'corrected',
    verifiedAnswer: 'm ≠ (−15 ± √237)/6',
    method: 'visual_webp_and_exact_limit',
    note: 'Ảnh gốc PDF 200: nhánh x > 1 là (√(4x+5)−3)/(x²−1) → 4/(2·6) = 1/3; nhánh x ≤ 1 là m² + 5m. Gián đoạn ⇔ 3m² + 15m − 1 ≠ 0 ⇔ m ≠ (−15 ± √237)/6. Tài liệu gốc giải nhầm nhánh trái thành 2m + 3.',
    examEligible: true,
  },
  'pdf-q200': {
    id: 'pdf-q200',
    status: 'corrected',
    verifiedAnswer: 'm ≠ (−15 ± √237)/6',
    method: 'visual_webp_and_exact_limit',
    note: 'Ảnh gốc: f(x) = (√(4x+5)−3)/(x²−1) khi x > 1 và m² + 5m khi x ≤ 1. Giới hạn phải bằng 1/3, nên gián đoạn khi 3m² + 15m − 1 ≠ 0.',
    examEligible: true,
  },
  'word-g21-q08': {
    id: 'word-g21-q08',
    status: 'invalid',
    verifiedAnswer: 'a, b đều sai theo đề gốc',
    method: 'visual_webp_and_3d_vector_check',
    note: 'Đề gốc: SM = SA/3, BN = BC/3, AP = AD/3 ⇒ AM/AS = 2/3 ≠ 1/3 = AP/AD nên MP không song song SD; cả a) MN ∥ (SCD) và b) (MNP) ∥ (SCD) đều sai.',
    examEligible: false,
    correctedVersion: {
      prompt: 'Cho hình chóp S.ABCD có đáy ABCD là hình bình hành. Trên cạnh SA, BC, AD lần lượt lấy M, N, P sao cho SM = 2SA/3, BN = BC/3, AP = AD/3. a) Chứng minh MN ∥ (SCD). b) Chứng minh (MNP) ∥ (SCD).',
      answer: 'a) và b) đều đúng sau khi sửa SM = 2SA/3.',
      reasoning: 'Khi SM = 2SA/3 thì AM/AS = 1/3 = AP/AD ⇒ MP ∥ SD. Lại có AP/AD = BN/BC = 1/3 và AD ∥ BC ⇒ PN ∥ CD. Suy ra (MNP) ∥ (SCD) và MN ∥ (SCD).',
      note: 'Hiệu chỉnh tỉ số SM = 2SA/3 để cả hai ý đều đúng.',
    },
  },
  'pdf-q208': {
    id: 'pdf-q208',
    status: 'invalid',
    verifiedAnswer: 'a, b đều sai theo đề gốc',
    method: 'visual_webp_and_3d_vector_check',
    note: 'Bản trùng ref-208 của word-g21-q08: cần sửa SM = 2SA/3.',
    examEligible: false,
    correctedVersion: {
      prompt: 'Cho hình chóp S.ABCD có đáy ABCD là hình bình hành. Trên cạnh SA, BC, AD lần lượt lấy M, N, P sao cho SM = 2SA/3, BN = BC/3, AP = AD/3. a) Chứng minh MN ∥ (SCD). b) Chứng minh (MNP) ∥ (SCD).',
      answer: 'a) và b) đều đúng sau khi sửa SM = 2SA/3.',
      reasoning: 'AM/AS = AP/AD = 1/3 ⇒ MP ∥ SD; AP/AD = BN/BC = 1/3 ⇒ PN ∥ CD ⇒ (MNP) ∥ (SCD) ⇒ MN ∥ (SCD).',
      note: 'Hiệu chỉnh tỉ số SM = 2SA/3.',
    },
  },
  'exam101-q21': {
    id: 'exam101-q21',
    status: 'invalid',
    verifiedAnswer: 'a) đúng; b) sai (S, G, M thẳng hàng)',
    method: 'synthetic_and_3d_geometry',
    note: 'Vì G là trọng tâm ΔSAD và M là trung điểm AD nên S, G, M thẳng hàng. Do đó (MGI) chứa điểm S ∈ (SCD) mà M ∉ (SCD), nên (MGI) cắt (SCD) tại giao tuyến qua S, KHÔNG thể song song với (SCD)!',
    examEligible: false,
    correctedVersion: {
      prompt: 'Cho hình chóp S.ABCD có đáy ABCD là hình thang với đáy lớn AD = 2BC. Gọi M, N lần lượt là trung điểm các cạnh AD, SA. a) Chứng minh BM ∥ (SCD). b) Chứng minh (BMN) ∥ (SCD).',
      answer: 'a) BM ∥ (SCD); b) (BMN) ∥ (SCD).',
      reasoning: 'a) Vì MD = AD/2 = BC và MD ∥ BC nên MBCD là hình bình hành ⇒ BM ∥ CD ⊂ (SCD), mà B ∉ (SCD) nên BM ∥ (SCD). b) Trong ΔSAD, MN là đường trung bình ⇒ MN ∥ SD (1). Kết hợp BM ∥ CD (2), hai đường MN, BM cắt nhau tại M trong (BMN), lần lượt song song SD, CD trong (SCD), hai mặt phẳng phân biệt vì M ∉ (SCD) ⇒ (BMN) ∥ (SCD).',
      note: 'Đề gốc 101 có ý b sai vì G là trọng tâm ΔSAD nên S, G, M thẳng hàng làm (MGI) chứa S ∈ (SCD). Bản hiệu chỉnh thay bằng N là trung điểm SA.',
    },
  },
  'exam102-q02': {
    id: 'exam102-q02',
    status: 'ambiguous',
    verifiedAnswer: 'A',
    method: 'algebraic_period_check',
    note: 'Theo quy ước chu kỳ dương nhỏ nhất thì đáp án là A (2π). Tuy nhiên 4π (phương án D) cũng là một chu kỳ của cos x.',
    examEligible: true,
    correctedVersion: {
      prompt: 'Hàm số y = cos x có chu kỳ dương nhỏ nhất bằng bao nhiêu?',
      options: [
        { label: 'A', text: '2π.' },
        { label: 'B', text: 'π.' },
        { label: 'C', text: 'π/2.' },
        { label: 'D', text: '4π.' },
      ],
      answer: 'A',
      reasoning: 'Chu kỳ dương nhỏ nhất của y = cos x là T = 2π.',
      note: 'Thêm cụm từ “dương nhỏ nhất” để câu hỏi chặt chẽ.',
    },
  },
};
