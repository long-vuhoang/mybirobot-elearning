# Ticket: học sinh mới, Robot của em, Playground

Mục lục: [docs/12](../12-nhat-ky-ticket.md).

Chủ dự án yêu cầu và trả lời phỏng vấn ngày 2026-12-29, câu trả lời ghi ở [quyết định Học sinh mới](../../ghi-chep/quyet-dinh/hoc-sinh-moi.md). Làm từ trên xuống, mỗi ticket một nhánh. Cột Module là phạm vi dự kiến, chưa phải phê duyệt.

**N. Chào học sinh mới và hướng dẫn**

| Ticket | Làm gì | Module | Trạng thái |
|---|---|---|---|
| N1 | Ảnh thiết kế khoảng 12 slide chào và lớp hướng dẫn có mũi tên hoạt hình | Không sửa mã | Xong, đã duyệt |
| N2 | Phim cho slide. MyBipedal thật: `~/LongVH34/Mybipedal-deploy/doc/gifs`. MyBimanual mới có phim mô phỏng: `mybimanual_isaac_lab/doc/gifs`. Kỹ năng mới: `mybipedal_rl_lab3/videos`. Chuyển sang MP4 nhỏ, bản mẫu ở `test-results/chao-moi/phim`, cả bộ 2,5 MB. Phim đại hội robot Bắc Kinh 2025 cắt từ [China Daily](https://www.chinadaily.com.cn/a/202508/18/WS68a29582a310b236346f227a.html), kỷ lục 100 m năm 2026 theo [beijing.gov.cn](https://english.beijing.gov.cn/beijinginfo/sci/latesttrends/202608/t20260828_4840947.html). Clip báo chí: mỗi clip ghi nguồn, đường dẫn và tình trạng xin phép vào một tệp | `web/welcome` mới, `rules` | Xong, đã duyệt |
| N3 | Máy chủ nhớ học sinh đã xem phần nào, vì máy trường dùng chung | `contracts`, `api`, `web/data`, `rules` | Xong, đã duyệt |
| N4 | Các slide, hiện sau lần đăng nhập đầu. Bỏ qua được, xem lại từ Tài khoản | `web/welcome`, `web/app`, `web/screens/account`, `rules` | Xong, đã duyệt |
| N5 | Hướng dẫn: mũi tên chạy tới sáu chỗ trên Trang chủ, ít chữ, hai nút Đã hiểu và Bỏ qua. Xong thì mời sang Robot của em | `web/tour` mới, `web/app`, `web/shell`, `web/screens/home`, `rules` | Xong, đã duyệt |

**R. Robot của em**

| Ticket | Làm gì | Module | Trạng thái |
|---|---|---|---|
| R1 | Ảnh thiết kế: hai tab robot chân và robot tay, bảng màu, sticker, phụ kiện, cọ vẽ | Không sửa mã | Xong, đã duyệt |
| R2 | Phần vẽ robot kèm đồ trang trí, để nhiều màn dùng chung | `web/scene3d` mới, `rules` | Xong, đã duyệt |
| R3 | Lưu bộ trang trí theo tài khoản | `contracts`, `api`, `web/data`, `rules` | Xong, đã duyệt |
| R4 | Tô màu từng khớp, động cơ, pin | `web/screens/robot` mới, `web/app`, `web/shell`, `web/tour`, `rules` | Xong, đã duyệt |
| R5 | Sticker và phụ kiện, mỗi loại 3 tới 5 mẫu: sừng, kính, râu, mũ, tóc | `web/screens/robot`, `web/scene3d` | Xong, đã duyệt |
| R6 | Cọ vẽ: chiếu mỗi tam giác theo sáu hướng để có tọa độ ảnh | `web/screens/robot`, `web/scene3d` | Xong, đã duyệt |

Đường vào chỉ ở Playground, khi vào lần đầu. Phần học không mời trang trí, để học sinh khỏi hụt hẫng khi vào bài lý thuyết. Trang trí chỉ là phần vẽ, không đưa vào mô phỏng, nên khối lượng và quán tính bằng 0.

**P. MyBiRobot Playground**

Là một trò chơi tách hẳn khỏi phần học: bộ mô phỏng riêng, không dùng SDK bài học, không có ghép khối hay viết code, không dính tới tiến độ, sao hay XP. Module đặt dưới `game/`.

| Ticket | Làm gì | Module | Trạng thái |
|---|---|---|---|
| P1 | Thử kỹ thuật: chạy `hop`, `gap_jump`, `skate` của `mybipedal_rl_lab3` trên trình duyệt bằng bộ mô phỏng mới trên MuJoCo, so với `eval_policy.py` | `game/sim` mới, `rules` | Xong, đã duyệt. Kết quả ở ngay dưới bảng |
| P2 | Ảnh thiết kế: chọn robot, chọn cảnh, màn chơi, bảng xếp hạng | Không sửa mã | Xong, đã duyệt |
| P3 | Màn chọn robot (MyBimanual ghi Sắp mở) và cảnh thi chạy. Vào lần đầu thì qua màn trang trí robot trước, các lần sau vào thẳng, có nút đổi trang trí | `game/play` mới, `game/sim`, `web/scene3d`, `web/screens/robot`, `web/app`, `rules` | Xong, đã duyệt |
| P4 | Nhảy cao, nhảy qua khe, trượt patin | `game/play`, `game/sim` | Xong, đã duyệt |
| P5 | Leo dốc, vượt địa hình, sân bóng bằng policy đi bộ. Cả ba chơi được nên đều mở. Mục Playground trên thanh trên sáng ở cả các màn con | `game/sim`, `game/play`, `web/shell` | Xong, đã duyệt |
| P6 | Bảng xếp hạng trong lớp bằng dữ liệu mẫu, ghi rõ là mẫu, chỉ có ở bản dùng thử. Nút thi đấu bị khóa. Kỷ lục nằm trong máy | `game/play` | Xong, đã duyệt |

**Kết quả P1, đo ngày 2026-12-29:**

- **Đúng:** cùng chỗ bắt đầu, chạy liền ba giây thì góc khớp và vị trí lệch bản gốc dưới 0,0001 (rad hoặc mét) ở mọi bước, đo thử thì chỉ cỡ 0,000005, dù bản gốc dùng MuJoCo 3.12 còn web dùng 4.2. Trung bình 100 lượt của mỗi trường hợp cũng trùng bảng gốc.
- **Nhanh:** mỗi giây mô phỏng tốn 13 tới 33 ms trên máy này, Chrome và Firefox như nhau. Mở xong trong khoảng 0,3 giây khi tệp có sẵn trong máy.
- **Tải lần đầu:** khoảng 7 MB: MuJoCo 1,8 MB, máy chạy policy 3,8 MB, mỗi policy 1,4 MB. Học sinh đã mở phòng 3D thì có sẵn hai tệp đầu.
- **Policy trượt patin yếu ở hai mức:** đặt 0,3 m/s thì chỉ đi 0,14, đặt 1,0 thì chỉ đi 0,77. Bản gốc cũng vậy. Trò chơi dùng ba mức 0,6, 0,8 và 1,05.
- **Nhảy qua khe:** robot tự chạy đà và nhảy, không biết đứng chờ. Người chơi chỉ chọn được bề rộng khe và chỗ xuất phát.
- **Chưa đo:** máy yếu thật và Safari.

Luật chơi và số đo đứng sau từng luật: `game/play/src/rules`, mục Playground trong [docs/05](../05-ui-ux/playground.md) và [quyết định Playground](../../ghi-chep/quyet-dinh/playground.md).
