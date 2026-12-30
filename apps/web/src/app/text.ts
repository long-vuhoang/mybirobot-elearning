import { COMMON, type Voice } from '../lang/index.ts';

export const TEXT = {
  ...COMMON,
  backHome: 'Về Trang chủ',
  gate: { title: (v: Voice) => `Robot đang ra đón ${v.you}`, note: 'Chờ một chút nhé' },
  survey: {
    /** Lời mở đầu do chủ dự án viết, xem docs/16. */
    title: (v: Voice) => `${v.You} có thích thú với bài học vừa rồi không, dành 1 phút góp ý nhé!`,
    facts: [
      (v: Voice) => `Câu trả lời của ${v.you} sẽ giúp cải thiện bài học tốt và hiệu quả hơn nữa.`,
      () => 'Tất cả đều ẩn danh, thầy cô không biết ai trả lời, chúng mình cứ mạnh dạn nhé.',
      () => '3 Không: Không chấm điểm, Không đánh giá và Không có đúng sai.',
    ],
    skip: 'Bỏ qua', start: 'Trả lời', later: 'Để sau', never: 'Không trả lời phiếu này', back: 'Câu trước', next: 'Tiếp', send: 'Gửi', many: 'Chọn bao nhiêu cũng được.',
    other: 'Khác...', otherLabel: 'Viết ý khác', otherNote: 'Thầy cô đọc được chữ ở đây. Đừng ghi tên hay số điện thoại.',
    step: (at: number, all: number) => `Câu ${at} trên ${all}`,
    asks: {
      fit: { ask: (v: Voice) => `Chương này với ${v.you} thế nào?`, options: { too_easy: 'Quá dễ', right: 'Vừa sức', hard: 'Hơi khó', too_hard: 'Quá khó' } },
      liking: { ask: (v: Voice) => `${v.You} có thích chương này không?`, options: { love: 'Rất thích', like: 'Thích', neutral: 'Bình thường', dislike: 'Không thích' } },
      more: { ask: (v: Voice) => `${v.You} có muốn học tiếp về robot không?`, options: { yes: 'Có', maybe: 'Để xem đã', no: 'Không' } },
      helps: { ask: (v: Voice) => `Chương này có giúp ${v.you} hiểu hơn bài ở lớp không?`, options: { a_lot: 'Giúp nhiều', a_little: 'Giúp một ít', not_yet: 'Chưa giúp', not_taught: (v: Voice) => `${v.Me} chưa học phần này ở lớp` } },
    },
  },
  poll: {
    begging: 'Giúp thầy cô 1 phút nha, năn nỉ đó!', asking: 'Giúp thầy cô 1 phút nhé!',
    about: 'Phiếu', count: (n: number) => `, ${n} câu hỏi. Ẩn danh, không chấm điểm.`,
  },
  invite: { title: (v: Voice) => `${v.You} học xong hết rồi!`, ask: (v: Voice) => `Playground vừa mở. ${v.You} có muốn vào chơi với robot không?`, yes: 'Vào chơi luôn', later: 'Để sau' },
} as const;
