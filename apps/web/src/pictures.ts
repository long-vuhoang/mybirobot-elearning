/** Hình minh họa theo tên ghi trong nội dung, ví dụ "arm". Tệp có mã băm nên lưu đệm được mãi. */
const FILES = import.meta.glob<string>('./pictures/*.webp', { eager: true, query: '?url', import: 'default' });

export const pictureUrl = (name: string): string => FILES[`./pictures/${name}.webp`] ?? name;
