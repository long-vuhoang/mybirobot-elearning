import { useGrading } from '../../data/index.ts';
import type { ResultState } from './Result.tsx';

export interface Official {
  /** Còn đang chấm lại thì mọi số bên dưới là số tạm. */
  waiting: boolean;
  settled: boolean;
  stars: number;
  /** XP của mọi lần nộp từ lúc mở bài. */
  gained: number;
  /** Máy chủ chấm khác với trên máy học sinh. */
  changed: boolean;
  /** Câu của máy chấm, trống khi không có gì để nói. */
  message: string;
}
/** Sao và XP của bài vừa nộp: lấy số của máy chủ khi đã chấm xong, chưa xong thì lấy số tạm. */
export function useOfficial(state: Partial<ResultState> | null): Official {
  const submission = state?.submission, grading = useGrading(submission), official = grading?.state === 'settled' ? grading.submission : null;
  // Chấm hỏng thì máy chủ giữ sao tạm, nên với học sinh vẫn như chưa có gì đổi.
  const verified = official?.status === 'verified', shown = state?.result?.stars ?? 0, stars = verified ? official.stars : shown;
  return {
    waiting: grading?.state === 'waiting', settled: verified, stars, changed: verified && stars !== shown, message: verified ? official.message : '',
    gained: (state?.gained ?? 0) + (verified && submission ? official.gained - submission.gained : 0),
  };
}
