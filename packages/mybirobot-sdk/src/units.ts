/** Độ sang radian. */
export const deg = (degrees: number): number => (degrees * Math.PI) / 180;
/** Xentimét sang mét. */
export const cm = (centimeters: number): number => centimeters / 100;
export const toDegrees = (radians: number): number => (radians * 180) / Math.PI;
/** Đưa góc về khoảng (-π, π]. */
export const wrapAngle = (angle: number): number => Math.atan2(Math.sin(angle), Math.cos(angle));
