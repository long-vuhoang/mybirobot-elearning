/** Bóng đèn gợi ý ở góc phải màn hỏi. Sáng hơn khi gợi ý đang mở. */
import { IconButton } from 'ui';
import { TEXT } from './text.ts';

export function HintButton({ lit, disabled, inline, expanded, onClick }: { lit: boolean; disabled: boolean; /** Nằm trong hàng nút, không neo vào góc màn hỏi. */ inline?: boolean; /** Nút này đang mở một bảng gợi ý. */ expanded?: boolean; onClick(): void }) {
  return (
    <IconButton className="hint-button" label={TEXT.showHint} data-lit={lit || undefined} data-inline={inline || undefined} aria-expanded={expanded} disabled={disabled} onClick={onClick}>
      <svg width={28} height={28} viewBox="0 0 28 28" fill="none" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path className="hint-rays" d="M14 1.500v2.200M4.800 5.300l1.600 1.600M23.200 5.300l-1.600 1.600M1.500 14h2.200M24.300 14h2.200" />
        <path className="hint-bulb" d="M14 6.200a7.300 7.300 0 0 0-4.400 13.100c.8.6 1.200 1.400 1.200 2.300h6.400c0-.9.4-1.700 1.200-2.300A7.300 7.300 0 0 0 14 6.200z" />
        <path className="hint-base" d="M11.500 24.200h5M12.700 26.500h2.600" />
      </svg>
    </IconButton>
  );
}
