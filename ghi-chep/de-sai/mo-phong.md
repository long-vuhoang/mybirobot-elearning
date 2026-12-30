# Dễ sai: mô phỏng, robot và Playground

Đọc trước khi sửa phòng 2D, phòng 3D, xưởng lắp robot, `game/` hoặc các Worker.

## Worker và phòng thực hành

- **`sin`, `cos`, `exp` trong `lab2d` tự viết có chủ đích.** Thay bằng `Math.sin` thì kết quả học khác nhau giữa các trình duyệt.
- **Worker chạy code học sinh phải có tên bắt đầu bằng `student-`.** `vite.config.ts` xếp nó vào `/student/`, nơi máy chủ gắn CSP chặn mạng. Đặt tên khác thì code học sinh gọi được mạng.
- **Worker mô phỏng phải có tên bắt đầu bằng `simulation`.** Nó nằm ở `/simulation/`, nơi CSP cho MuJoCo sinh mã. Nếu không, robot không nạp được.
- **`web/lab3d` chỉ được `import()` từ `players.tsx`.** Import thường thì mọi trang phải tải three.js và SDK.
- **Dọn khung 3D bằng `useLayoutEffect`.** Dọn bằng `useEffect` thì khung vẽ đã rời khỏi trang, và `OrbitControls` ở xưởng, màn trang trí giữ lại cả màn cũ. Kiểm tra bằng `node apps/web/tests/memory.ts`.
- **Tệp robot ở `web/scene3d/robots` được đóng gói từ SDK.** Đổi mô hình trong SDK thì chạy lại `node apps/web/tests/robot-files.ts`, kiểm thử sẽ nhắc. Thêm phụ kiện thì sửa `dress.ts`, thêm tên trong `text.ts` của màn Robot, rồi chạy `node apps/web/tests/wear-pictures.ts`.
- **Hai tệp `smallMemory.ts` giống nhau có chủ đích,** một ở `game/sim`, một ở `web/lab3d`. Bỏ đi thì iPhone không mở được mô phỏng, mà kiểm thử trên máy tính vẫn chạy bình thường nếu thiếu `iphone.test.ts`.
- **Khung 3D của bài học không nhận thao tác kéo.** Xoay bằng `viewCube.ts`. Thêm lại thì trên điện thoại sẽ không cuộn được trang.
- **`three` ghim ở 0.180.0** bằng `overrides` trong `package.json`.

## Playground và tay cầm

- **Trong `game/play`, luật và cảnh dùng chung một bộ số.** Cổng, bục, vạch đích vẽ theo hằng số của `rules`. Sửa số ở `rules` thì hình tự đổi theo, đừng ghi số riêng trong `scenery.ts`.
- **Worker của Playground xếp mọi việc thành một hàng.** Đụng tới mô phỏng ngoài hàm `queue` thì hai việc có thể chạy chồng nhau và robot giật.
- **`game/sim` đọc hướng thân trễ một nhịp vật lý, 2,5 ms.** Mã gốc lúc train cũng vậy. Gọi `refresh()` giữa hai bước để lấy số mới thì policy nghĩ khác bản gốc.
- **Đổi mô hình hay policy ở `game/sim`:** chạy lại `node game/sim/tools/import.ts <kho train>`, rồi `game/sim/tools/reference.py` để có lượt ghi mới cho kiểm thử.
- **Tay cầm dùng chung ở `game/build/src/pad`.** Playground chỉnh hình của nó qua `[data-sticks]`, `[data-hand]`, `[data-buttons]`, vì lớp css thuộc `game/build`.
- **Tốc độ của cần gạt ở hai nơi:** `throttle.ts` cho Playground, đầu `Build.tsx` cho xưởng. Các số đều đã đo, lý do ở [quyết định Playground](../quyet-dinh/playground.md).
