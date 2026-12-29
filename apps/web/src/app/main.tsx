import { QueryClientProvider } from '@tanstack/react-query';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import 'ui/styles.css';
import { App, applyLastTheme } from './App.tsx';
import { queryClient } from '../data/index.ts';

applyLastTheme();
// iPhone và iPad tự phóng to cả trang khi chạm vào một ô chữ nhỏ, rồi không thu lại, nên thanh trên cùng trôi ra ngoài màn. Dòng này chỉ tắt việc tự phóng đó: hai ngón vẫn phóng to được.
// Android thì hiểu dòng này là cấm phóng to hẳn, nên không đặt.
if (/iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.userAgent.includes('Macintosh') && navigator.maxTouchPoints > 1)) document.querySelector<HTMLMetaElement>('meta[name="viewport"]')!.content += ', maximum-scale=1';
createRoot(document.getElementById('root')!).render(<StrictMode><QueryClientProvider client={queryClient}><App /></QueryClientProvider></StrictMode>);
