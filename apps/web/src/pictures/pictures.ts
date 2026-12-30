/** Hình minh họa theo tên ghi trong nội dung, ví dụ "arm". Tệp có mã băm nên lưu đệm được mãi. */
const FILES = import.meta.glob<string>('./*.webp', { eager: true, query: '?url', import: 'default' });

/** Hình có chuyển động. Không gộp vào mã, vì phải có địa chỉ riêng thì #still mới làm hình đứng yên được. */
const MOVING = import.meta.glob<string>('./*.svg', { eager: true, query: '?url&no-inline', import: 'default' });
export const movingUrl = (name: string, still: boolean): string => `${MOVING[`./${name}.svg`] ?? name}${still ? '#still' : ''}`;

export const pictureUrl = (name: string): string => FILES[`./${name}.webp`] ?? name;
