/** Viết lại tệp mẫu của màn Nhập danh sách: node apps/web/tests/roster-template.ts
 *  Chỉ có dòng tiêu đề. Có dòng ví dụ thì thế nào cũng có trường quên xóa và tạo tài khoản cho học sinh không có thật. */
import { writeFileSync } from 'node:fs';
import { xlsxOf } from './xlsx.ts';

writeFileSync(new URL('../src/screens/admin/mau-danh-sach.xlsx', import.meta.url), xlsxOf({ 'Danh sách': [['Họ tên', 'Khối', 'Lớp']] }, [34, 10, 12]));
