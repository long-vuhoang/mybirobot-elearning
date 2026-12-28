/** Màu trong khung 3D, theo bảng ở docs/08. Nền, cờ và vòng đích lấy từ biến CSS của ui.
 *  Những màu dưới đây chỉ three.js dùng và chưa có trong ui. */
export type Theme = 'dark' | 'light';
export const PALETTE = {
  dark: { shell: 0x59626b, motor: 0xa4adb6, table: 0x6e6252, grid: 0x4a565d, sky: 0xffffff, ground: 0x3a464d, shadow: 0.45 },
  light: { shell: 0x26282b, motor: 0x6d737b, table: 0xd8c6a8, grid: 0xa9bdd8, sky: 0xffffff, ground: 0xb9c4d0, shadow: 0.16 },
} as const;
export const TRAIL = 0x1187a0, POLE = 0x7b858d;
