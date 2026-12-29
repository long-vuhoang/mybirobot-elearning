/** Màn điện thoại, dựng đứng hay nằm ngang: khung 3D ra hết màn, khay và nút nổi lên trên. Cùng mốc với css. */
import { useSyncExternalStore } from 'react';

const list = matchMedia('(max-width: 760px), (max-height: 500px)');
const watch = (tell: () => void): (() => void) => { list.addEventListener('change', tell); return () => list.removeEventListener('change', tell); };
export const isPhone = (): boolean => list.matches;
export const usePhone = (): boolean => useSyncExternalStore(watch, isPhone);
