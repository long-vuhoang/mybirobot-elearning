/** Màu để trang trí robot. Đây là màu học sinh chọn, không phải màu của giao diện, nên không nằm trong ui. */
const hex = (value: number): string => `#${value.toString(16).padStart(6, '0').toUpperCase()}`;
export const PAINTS: { name: string; color: string }[] = ([['Trắng', 0xf4f6f8], ['Xám', 0x9aa5ae], ['Xám đậm', 0x3a4249], ['Đen', 0x15181b], ['Đỏ', 0xe5383b], ['Cam', 0xf3722c], ['Cam vàng', 0xf9a826], ['Vàng', 0xffd93d], ['Xanh lá', 0x7ac74f], ['Xanh lục', 0x1f9d6b], ['Xanh ngọc', 0x2ec4b6], ['Xanh trời', 0x3aa0e8], ['Xanh dương', 0x2f5bd0], ['Tím', 0x7b4fd6], ['Hồng', 0xe85d9e], ['Nâu', 0x8b5a3c]] as const).map(([name, value]) => ({ name, color: hex(value) }));
/** Màu robot khi chưa trang trí. */
export const SHELL = hex(0xc9d0d6), MOTOR = hex(0x4a535b);

/** Bốn màu theo thứ tự: thân, điểm nhấn, chân tay, khớp. */
export const PRESETS: { name: string; colors: readonly [string, string, string, string] }[] = ([['Lửa', 0xe5383b, 0xffd93d, 0xf3722c, 0x15181b], ['Biển', 0x2f5bd0, 0xf4f6f8, 0x3aa0e8, 0x2ec4b6], ['Rừng', 0x1f9d6b, 0xf9a826, 0x7ac74f, 0x8b5a3c], ['Kẹo', 0xe85d9e, 0xf4f6f8, 0x7b4fd6, 0x2ec4b6]] as const).map(([name, ...colors]) => ({ name, colors: colors.map(hex) as [string, string, string, string] }));
const ROLE: Record<string, 0 | 1 | 2 | 3> = { base: 0, battery: 1, motor: 1, wrist_motor: 1, hip_pitch: 3, hip_roll: 3, wrist: 3, hip_yaw: 2, knee: 2, ankle: 0, hand: 0, fingers: 1 };
export const paintAll = (parts: readonly string[], colors: readonly [string, string, string, string]): Record<string, string> => Object.fromEntries(parts.map((part) => [part, colors[ROLE[part.replace(/^(left|right)_/, '')] ?? 0]]));
