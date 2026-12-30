# Quyết định: điện thoại

Mới nhất ở dưới cùng. Mục lục: [DECISIONS.md](../../DECISIONS.md).

## Đợt 2026-12-29 và 2026-12-30

| Việc | Đã chọn | Vì sao |
|---|---|---|
| Màn hẹp dưới 370 px trong phòng thực hành | Ẩn nút đổi nền, nhường chỗ cho bóng đèn | Đổi nền còn có ở Tài khoản và mọi màn khác |
| iPhone không mở được bộ mô phỏng | Hạ trần bộ nhớ dùng chung của bộ chạy policy từ 4 GB xuống 64 MB, ở Worker của Playground và của phòng 3D | iPhone từ chối mức 4 GB, [lỗi 255103 của WebKit](https://bugs.webkit.org/show_bug.cgi?id=255103). Đo rồi: năm policy cùng mở chỉ dùng 19 MB. Máy tính không từ chối, nên `iphone.test.ts` đóng giả. Chủ dự án duyệt sửa `game/sim` ngày 2026-12-30 |
| iPhone tràn màn hình | Lớp mời vuốt lên, và thêm được vào Màn hình chính | Safari trên iPhone không có lệnh tràn màn cho trang web. Chưa thử trên iPhone thật |
| Thu hình trong bài lý thuyết | Đo chỗ trống rồi mới thu, `useFit.ts` | Làm bằng CSS thuần thì câu có thanh kéo bị chữ đè lên lựa chọn |
| Xưởng lắp ráp trên điện thoại | Một khung 3D ra hết màn, khay và nút nổi lên trên | Chủ dự án yêu cầu ngày 2026-12-30: chia ba vùng thì khung 3D quá nhỏ, ngón tay che hết chỗ lắp |
| Mảnh đang cầm bằng ngón tay | Nằm cao hơn ngón tay 70 px | Cùng lý do. Nhấc dần lên theo quãng kéo để mảnh không nhảy. Dùng chuột thì vẫn nằm ngay dưới con trỏ |
| Khung robot trên điện thoại | Nằm trên cùng và dính lại khi cuộn. Tay nắm kéo xuống thì thu khung lập trình và mở rộng khung robot | Bản đầu làm ngược: cuốn khung robot lên. Chủ dự án nói lại ngày 2026-12-30: muốn xem robot cho rộng |
| Thanh trên cùng bị khóa ngoài màn trên iPhone | Tắt việc tự phóng to khi chạm ô chữ, về đầu trang khi sang màn học, và ghim thanh trên cùng | Chưa tái hiện được trên máy này, vì Chrome không tự phóng to. Đây là hai lý do có thật của Safari khớp với mô tả, và ghim thanh thì đúng trong mọi trường hợp |
| Cột khối vẽ đè lên khung robot khi cuộn | Khung lập trình có lớp vẽ riêng | Blockly đặt cột khối ở lớp 20, cao hơn khung robot đang dính |
