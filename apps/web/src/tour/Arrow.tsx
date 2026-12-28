/** Mũi tên hoạt hình dẫn đường: có mắt biết chớp và nụ cười. Đầu nhọn ở góc trên trái của khung hình. */
export const Arrow = () => (
  <svg className="tour-figure" viewBox="0 0 100 100" aria-hidden="true">
    <path className="tour-body" d="M10 8 84 40q8 4 0 9L60 56 52 82q-4 10-10 2L8 14q-3-8 2-6z" />
    <g className="tour-eyes"><ellipse cx="36" cy="34" rx="6.500" ry="8" /><circle cx="35" cy="33" r="3.200" /><ellipse cx="53" cy="41" rx="6.500" ry="8" /><circle cx="52" cy="40" r="3.200" /></g>
    <path className="tour-smile" d="M36 50q5 8 13 5" />
  </svg>
);
