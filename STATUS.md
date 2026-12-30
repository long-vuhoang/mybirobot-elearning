# Đang ở đâu

Cập nhật: 2026-12-30. Tệp này là bản bàn giao. Sửa nó mỗi khi xong một việc.

Demo đi giới thiệu, khóa Playground, thẻ lọc theo chủ đề, màn chờ có robot và bàn tay làm mẫu (V1 tới V7) đã duyệt và gộp vào `dev` ngày 2026-12-29. Phần lắp robot, lướt chương, cần gạt ảo và slide mới trong phần chào đã gộp vào `dev` ngày 2026-12-29. Nút Qua bài, gợi ý trong phòng thực hành, số liệu vỏ và pin (V8 tới V10) đã gộp cùng ngày. Âm thanh, hòm thư góp ý, tay cầm hai cần gạt và bố cục điện thoại (V13 tới V36) đã duyệt và gộp ngày 2026-12-30.

## Bắt đầu phiên sau từ đây

1. Chạy `npm ci`, rồi `npm run review` và mở http://localhost:4173.
2. Đọc mục "Vì sao phiên 2026-12-30 nhiều lỗi" trong [CONTRIBUTING.md](CONTRIBUTING.md) trước khi sửa giao diện.
3. Hỏi chủ dự án đã có góp ý nào từ người dùng thử chưa, và muốn làm việc nào. Mọi việc trong bảng đều **chưa được duyệt**, đừng tự làm.

**Bản đang cho người ngoài dùng thử:** https://gentle-wood-bc51.longvh1905.workers.dev, đăng ngày 2026-12-30, cùng mã với `dev`. Sửa xong thì chủ dự án thử ở cổng 4173 trước, duyệt rồi mới đăng lại bằng lệnh trong [README.md](README.md). Máy của chủ dự án đã đăng nhập Cloudflare. **Đừng kéo thả thư mục lên trang quản trị:** mất mã nhận góp ý.

Không còn nhánh nào chờ duyệt.

| Thứ tự đề xuất | Việc | Cần duyệt module | Ghi chú |
|---|---|---|---|
| 1 | Đọc góp ý của những người đang dùng thử bản demo | Không | Bản demo ở https://gentle-wood-bc51.longvh1905.workers.dev. Góp ý tới hòm thư của chủ dự án, chủ dự án chuyển lại điều cần sửa. Cách đăng bản mới ở [README.md](README.md) |
| 2 | Sửa ngân hàng câu ôn | `content/lop5`, `content/thcs`, `content/thpt` | Ở 145 trên 240 câu, đáp án đúng là câu dài nhất nên dễ đoán. Phải xong trước khi học sinh thật dùng. Xem thêm mục "Việc nhỏ" |
| 3 | Lệnh tạo trường, lớp, học sinh từ danh sách, và lệnh đặt lại mật khẩu | `api`, `rules` | Hiện chỉ có `--demo` tạo ba học sinh mẫu. Có lệnh này thì thử được với một lớp thật mà chưa cần làm màn giáo viên |
| 4 | Gói triển khai máy chủ thật | `api`, `grader`, `rules` | Xem mục "Triển khai" |
| 5 | Phần giáo viên | Chưa chia ticket | Chủ dự án bảo để sau. Bắt đầu bằng ảnh thiết kế |
| 6 | Ghi ba trò mới vào `docs/05` | `rules` | Vài dòng. Bản soạn sẵn ở `test-results/docs-p5.patch`, chỉ có trên máy này, áp bằng `git apply`. Mất tệp thì viết lại từ `game/play/src/rules`. Sửa kèm câu "bốn trò chơi" của `game/play` trong `modules.json` thành bảy |

Việc chỉ chủ dự án làm được, như chơi thử trên máy yếu hay train policy thứ hai, ở mục "Đang chờ chủ dự án".

**Phần giáo viên tạm dừng** theo ý chủ dự án ngày 2026-12-29, để sau. Khi làm lại thì bắt đầu bằng ảnh thiết kế: tiến độ lớp, đặt lại mật khẩu, chấm phần kết luận của bài kiểm định, nhập danh sách lớp. Chưa có phần này thì học sinh chưa lấy được sao thứ ba của bài kiểm định.

| Bạn là | Đọc tiếp |
|---|---|
| AI viết mã | Mục "Việc tiếp theo cho AI viết mã" bên dưới |
| AI kiểm tra, dựng, review bài học | [docs/10-soan-bai-hoc.md](docs/10-soan-bai-hoc.md) |
| AI kiểm định phần việc của AI khác | [docs/11-kiem-dinh.md](docs/11-kiem-dinh.md) |

## Đã xong

Mọi thứ nằm ở nhánh `dev`. Kho chưa có remote. Nhánh `main` chưa tạo: chỉ tạo khi chủ dự án duyệt bản hoạt động đầy đủ đầu tiên.

| Giai đoạn trong [docs/09](docs/09-ke-hoach-dung.md) | Trạng thái |
|---|---|
| 0. Nền móng | Xong. CI đã viết cho GitHub Actions nhưng chưa chạy lần nào |
| 1. Khung web và bài lý thuyết | Xong, chủ dự án đã duyệt một lượt |
| 2. Thực hành 2D | Xong, đã duyệt ảnh. Học bằng mạng nơ-ron, hình Gymnasium. Còn thiếu đo trên máy thật và so trên WebKit |
| 3. Thực hành 3D, phần 1 | Xong, đã duyệt ảnh. Khung 3D và bài viết code (3.1, 3.4) |
| 3. Thực hành 3D, phần 2 | Xong, đã duyệt ảnh. Ghép khối cho robot hai chân (1.2, 1.3, 1.4, 1.5, 2.1, 2.4, 2.5) |
| 3. Thực hành 3D, phần 3 | Xong, đã duyệt ảnh. Robot tay (T1 tới T5), thanh trượt làm khó robot (1.6, 2.7), tải trước robot. Còn thiếu đo trên máy thật |
| 4. Máy chủ và chấm lại | Xong mã, đã duyệt. Đủ sáu tiêu chí trên máy này. Chưa triển khai lên máy chủ thật |
| 5. Ôn chương, kiểm định, giáo viên | Ôn chương: máy chủ (O1) đã gộp, web (O2) đã gộp. Kiểm định: ảnh đã duyệt, máy chủ (K1) đã gộp, web (K2) đã gộp. Phần giáo viên tạm dừng |
| 6 | Chưa làm |
| Nội dung | 69 trên 74 bài. Chưa có người chuyên môn duyệt |

## Phiên 2026-12-30 đã làm gì

- **Âm thanh:** tiếng mới ở mọi khu, đi đúng nhịp với hình, tiếng quan trọng thì tiếng khác nhỏ dần. Có tiếng cho khối lệnh.
- **Tay cầm hai cần gạt** ở xưởng và Playground: lùi, đi ngang, nút X Y A B để dành cho đổi trạng thái và đổi policy.
- **Điện thoại:** làm lại bố cục bài lý thuyết, phòng 3D, xưởng lắp ráp, trang trí và các màn kết quả. Sửa các lỗi riêng của iPhone. Chủ dự án đã thử trên iPhone thật.
- **Phòng 3D:** xoay góc nhìn bằng khối vuông x, y, z, ở mọi cỡ màn.
- **Tên web** bằng Space Grotesk, bỏ logo.
- **Đưa bản demo lên Cloudflare,** góp ý tới hòm thư qua một đoạn mã trong tài khoản Google.

## Phiên 2026-12-29 đã làm gì

- **Ôn chương và kiểm định:** xong cả máy chủ lẫn web (O1, O2, K1, K2).
- **Học sinh mới:** 12 slide chào, mũi tên hướng dẫn bảy chỗ (N1 tới N5).
- **Robot của em:** tô màu, phụ kiện, sticker, cọ vẽ, lưu theo tài khoản (R1 tới R6). Chỉ vào từ Playground.
- **Playground:** bộ mô phỏng riêng ở `game/sim`, bảy trò ở `game/play` (P1 tới P6). Policy đi bộ có sẵn đi được tới 1,6 m/s, nhanh gấp ba mức phòng 3D đang cho.
- **Thanh trên:** thêm mục Playground và đo lại các mốc thu gọn, vừa từ 320 px.

## Phiên 2026-12-28 đã làm gì

- **Xong giai đoạn 3:** robot tay, thanh trượt làm khó robot, tải trước robot.
- **Làm lại phòng 2D** bằng mạng nơ-ron (DQN, PPO) và hình Gymnasium, thêm bài `thpt.c4.b4`.
- **Xong các ticket trải nghiệm bài học:** T1 tới T8 và F1 tới F9 bên dưới. Học sinh giờ có XP, bóng đèn gợi ý, ngưỡng qua bài, màn kết thúc, chuỗi ngày, bảng xếp hạng và hiệu ứng lên hạng.
- **Tách gói `grading`:** web và máy chấm dùng chung một cách tính sao. Cách chấm không đổi, Chrome và Firefox trùng từng số.

## Ticket: trải nghiệm bài học

Chủ dự án yêu cầu ngày 2026-12-28, theo mẫu Brilliant. Làm lần lượt, mỗi ticket một nhánh, duyệt xong mới sang ticket sau. Cột Module là phạm vi dự kiến, chưa phải phê duyệt.

| Ticket | Làm gì | Module | Trạng thái |
|---|---|---|---|
| T1. Viền xanh và rê chuột | Đúng thì viền xanh lá bao quanh bài. Nút ở đáy đổi khi rê chuột | `web/player` | Xong, đã duyệt |
| T2. Âm thanh trong bài | Chọn đáp án: "tạch" nhẹ. Sai: tiếng bụp mềm. Bấm Tiếp tục: búng tay nhẹ và trầm. Đúng: giữ ting ting | `web/celebrate`, `web/player`, `web/screens/lesson`, `rules` | Xong, đã duyệt |
| F1. Sửa: chuyển câu quá nhanh | Câu mới đang hiện ra khi tiếng búng tay chưa dứt. Cho câu cũ mờ đi trước, rồi câu mới trượt từ mép phải vào | `web/player` | Xong, đã duyệt |
| F2. Sửa: học ngay từ Trang chủ | Mỗi bài trong ngăn xếp chương có nút vào học hoặc học lại, không phải qua Lộ trình. Rê chuột hiện khung mô tả: hình động, bài để làm gì, học xong làm được gì | `web/screens/home`, `contracts`, `rules`, `content/lop5`, `content/thcs`, `content/thpt` | Xong, đã duyệt. Mới có ba bài có hình động, 71 bài còn lại dùng hình tĩnh. Mô tả chưa có người chuyên môn đọc lại |
| F3. Vào bài | Thanh tải bắt mắt và tiếng búng tay mỗi lần vào bài, bằng đường nào cũng vậy | `web/screens/lesson` | Xong, đã duyệt |
| F4. Hỏi trước khi thoát | Bấm X, Quay lại hoặc tải lại trang giữa bài thì hỏi lại có muốn thoát không | `web/screens/lesson` | Xong, đã duyệt |
| F5. Phần 3D tải sau câu hỏi | Màn câu hỏi hiện trọn rồi mới tải phần nặng. Phần 1: tải trước robot ở bài lý thuyết. Phần 2: khung 3D và robot trong chính bài 3D | Phần 1 `web/screens/lesson`, phần 2 thêm `web/lab3d` | Xong, đã duyệt |
| F6. Rê chuột vào bài | Chữ chuyển vàng, viền có hào quang nhạt dần. Áp dụng ở Trang chủ và Lộ trình | `web/screens/home`, `web/screens/path` | Xong, đã duyệt |
| T3. Tính XP | Công thức XP, chỗ lưu, API giả. Chưa có giao diện | `contracts`, `scoring`, `web/data`, `api`, `rules` | Xong, đã duyệt |
| T4. XP nhảy số trong bài | Góc phải, tăng từng 1 kèm tiếng domino. Lớp riêng, sang câu mới vẫn chạy tiếp | `web/celebrate`, `web/screens/lesson` | Xong, đã duyệt |
| F7. Bóng đèn gợi ý | Gợi ý mở bằng bóng đèn vàng ở góc phải màn hỏi. Nút Em chưa biết thành bỏ qua câu, không có XP | `web/player` | Xong, đã duyệt |
| F8. Ngưỡng qua bài, ôn lại không cộng XP thật | Đủ 50% điểm câu bắt buộc mới mở bài sau, người soạn đặt được ngưỡng riêng và câu hỏi thêm. Chưa đủ thì làm lại câu còn thiếu. Câu bỏ qua được ghi lại và không sáng vạch. Ôn lại bài đã xong: số vẫn nhảy, XP thật không đổi. Biểu tượng XP là ngôi sao bốn cánh màu xanh lá | `contracts`, `scoring`, `ui`, `rules`, `web/data`, `web/player`, `web/screens/lesson` | Xong, đã duyệt. Chưa bài nào dùng `bonus` hay `passPercent` |
| F9. Học lại thành Ôn lại | Đổi chữ ở mọi nút và câu nhắc | `web/screens/home`, `web/screens/path`, `web/screens/lesson` | Xong, đã duyệt |
| T5. Màn kết thúc bài | XP chạy lên, rồi một câu cổ vũ ngẫu nhiên. Dùng cho cả bài lý thuyết và thực hành. Ôn lại thì báo đã có XP | `web/screens/lesson`, `web/app` | Xong, đã duyệt |
| T6. Màn chuỗi ngày | Bài đầu tiên trong ngày: hiện chuỗi tăng 1 và các ngày trong tuần | `web/screens/lesson`, `web/data` | Xong, đã duyệt |
| T7. Bảng xếp hạng | Màn xem hạng theo XP | `contracts`, `web/data`, `api`, `rules`, `web/app`, `web/shell`, module mới `web/screens/rank` | Xong, đã duyệt. Bạn cùng lớp là dữ liệu giả ở `web/data/rank.ts`, bỏ khi có máy chủ |
| T8. Hiệu ứng lên hạng | Sau màn kết thúc bài, nếu lên hạng: khung nhìn lia theo tên học sinh đi lên | `web/rank` mới, `web/screens/rank`, `web/screens/lesson`, `web/celebrate`, `rules` | Xong, đã duyệt. Tới hạng mới thì có pháo giấy, hào quang vàng và câu cổ vũ |
| T9. Tài khoản admin | Tài khoản riêng, mở khóa mọi bài | `contracts`, `web/data`, `web/screens/login`, `api` | Chủ dự án bảo để sau |

Công thức XP ở `docs/06`, cách xếp hạng ở `docs/01`. Ticket nào có giao diện thì gửi ảnh hoặc cho chủ dự án thử ở http://localhost:4173 trước khi gộp.

## Ticket: học sinh mới, Robot của em, Playground

Chủ dự án yêu cầu và trả lời phỏng vấn ngày 2026-12-29, câu trả lời ghi ở cuối [DECISIONS.md](DECISIONS.md). Làm từ trên xuống, mỗi ticket một nhánh. Cột Module là phạm vi dự kiến, chưa phải phê duyệt.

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

Luật chơi và số đo đứng sau từng luật: `game/play/src/rules`, mục Playground trong [docs/05](docs/05-ui-ux.md) và cuối [DECISIONS.md](DECISIONS.md).

**Để sau, chờ điều kiện:**

- Mở khóa so sánh: chủ dự án train hai policy, một tốt một kém hơn. Khi đó làm cảnh có hai robot, trọng tài ảo, bảng kết quả, và máy chủ chấm lại để xếp hạng thật.
- Nét vẽ của học sinh: giáo viên thấy robot của em khi xem bài nộp, vẽ bậy thì nhắc nhở. Làm cùng phần giáo viên.
- Học sinh tự train policy trên máy chủ do ban tổ chức cấp. Thi đấu online, 10 bạn đá bóng, xếp hạng theo trường và tỉnh, MyBimanual.
- Trước khi phát hành cho trường: xin phép hoặc thay mọi clip báo chí.

## Ticket: lướt chương, joystick, lắp ráp robot

Chủ dự án yêu cầu ngày 2026-12-29. Ảnh mẫu và phạm vi module của L1 tới L6 được duyệt cùng ngày, làm chung ở nhánh `viec/lap-robot`.

| Ticket | Làm gì | Module | Trạng thái |
|---|---|---|---|
| H1 | Trang chủ: mũi tên, hàng chấm, phím mũi tên và vuốt ngang để lướt thẻ của từng chương. Nút Xem các bài mở đúng chương đó ở danh sách bên dưới | `web/screens/home` | Xong, đã duyệt |
| P7 | Playground: phím mũi tên và WASD, nút trên màn có ghi phím và sáng theo phím. Máy cảm ứng thì hiện cần gạt ảo và nút Chạy. Đẩy nhẹ rẽ ít, đẩy mạnh rẽ nhiều | `game/play` | Xong, đã duyệt |
| N6 | Slide Playground trong phần chào: phim quay từ chính trò Thi chạy, Sân bóng, Trượt patin, bỏ nhãn "Sắp mở". Quay lại phim: `node apps/web/tests/playground-films.ts` | `web/welcome` | Xong, đã duyệt |
| N7 | Phần chào: thêm slide Tự tay lắp robot trước slide Playground, ba phim quay từ chính màn lắp ráp. Quay lại phim: `node apps/web/tests/build-films.ts` | `web/welcome` | Xong, đã duyệt |
| L1 | Lắp robot: ảnh thiết kế các màn lắp vỏ, lắp mạch, bật thử. Ảnh ở `test-results/lap-robot/anh`, chỉ có trên máy này | Không sửa mã | Xong, đã duyệt |
| L2 | Luật của phần lắp ráp: thứ tự, chỗ hút vào, mạch thiếu gì thì ra kết quả nào. Hàm thuần, có kiểm thử | `game/build` mới, `rules` | Xong, đã duyệt |
| L3 | Bước 1, lắp vỏ: kéo khối 3D, thẻ thông tin, bản vẽ | `game/build`, `web/scene3d` | Xong, đã duyệt |
| L4 | Bước 2, lắp mạch và bỏ mạch vào robot | `game/build` | Xong, đã duyệt |
| L5 | Bước 3, pin và bật thử: đứng vững, ngã, nổ, tay cầm. Ngã và bước đi dùng mô phỏng thật | `game/build`, `game/sim`, `web/celebrate` | Xong, đã duyệt |
| L6 | Nhớ ở tài khoản là đã lắp xong, khóa phần trang trí và Playground cho tới lúc đó | `contracts`, `api`, `web/data`, `game/play`, `rules` | Xong, đã duyệt |
| L7 | Góp ý ngày 2026-12-29 sau khi thử: tải trước một lần, khay hình 3D, tự tìm chỗ và được lắp sai, bản vẽ phóng to, khay mạch trong khung, pin vào từ sau lưng, nút Bước trước, bảng lỗi giữa màn, sàn hết nhấp nháy, cảnh giá đỡ, phím WASD. Mục 1.5 chủ dự án cho bỏ vì gõ nhầm | `game/build` | Xong, đã duyệt |
| L8 | Đổi pin: pin cũ ra khỏi màn, pin mới là cục khác hẳn. Tách tay cầm và bàn phím thành hai phần | `game/build` | Xong, đã duyệt |
| L9 | Giá đỡ: chân đế sắt vuông dài hơn, bốn bánh xe lăn thật. Thả khối quanh hông thì vào đúng chỗ của nó | `game/build` | Xong, đã duyệt |
| L10 | Khối đang kéo không chui qua sàn, không ra khỏi tầm nhìn | `game/build` | Xong, đã duyệt |
| L11 | Lắp cả năm động cơ của chân trái vào đúng khớp, lưới thật của RS02, RS00, RS05. Vỏ trong mờ khi cần thấy động cơ | `game/build` | Xong, đã duyệt |
| L12 | Giá đỡ có hai thanh chống xiên. Nổ xong thì lửa cháy, khói bốc cho tới khi robot được nhấc lên | `game/build` | Xong, đã duyệt |
| L13 | Màn chuyển từ lắp ráp sang trang trí: robot bước đi trên thanh tải | `game/play` | Xong, đã duyệt |

## Ticket: demo đi giới thiệu, khóa Playground, lọc theo chủ đề

Chủ dự án yêu cầu và duyệt phạm vi ngày 2026-12-29.

| Ticket | Làm gì | Module | Trạng thái |
|---|---|---|---|
| V1 | Nút Vào chơi cạnh nút Lưu ở màn trang trí, lưu xong mới sáng | `web/screens/robot`, `game/play` | Xong, đã duyệt |
| V2 | Khóa Playground tới khi học hết lộ trình, ổ khóa trên thanh trên | `game/play`, `web/shell`, `web/data` | Xong, đã duyệt |
| V3 | Thẻ lọc theo chủ đề ở Trang chủ, có Học tăng cường | `web/screens/home` | Xong, đã duyệt. Bảng bài nào thuộc chủ đề nào nên được người chuyên môn đọc lại |
| V4 | Ba tài khoản demo trọn vẹn, học ba bài, bài thứ ba chọn 2D hoặc 3D, và lời mời vào chơi khi học xong | `web/data`, `web/screens/login`, `web/app`, `contracts`, `api` | Xong, đã duyệt |
| V5 | Màn chờ có robot bước đi mỗi lần vào Playground, nút Tháo ra lắp lại từ đầu | `web/shell`, `web/app`, `game/play`, `web/screens/robot` | Xong, đã duyệt |
| V6 | Lắp pin thì kêu tách đúng lúc pin vào khớp | `game/build` | Xong, đã duyệt |
| V7 | Bàn tay làm mẫu kéo thả ở bàn lắp vỏ và bàn lắp mạch, lặp tới khi học sinh bấm vào màn hình. | `game/build`, `rules` | Xong, đã duyệt |
| V8 | Nút Qua bài trong bài 2D, 3D và kiểm định, chỉ cho tài khoản demo | `web/screens/lesson`, `web/data` | Xong, đã duyệt |
| V9 | Bóng đèn gợi ý hai nấc cho 22 bài thực hành, không trừ sao hay XP | `contracts`, `web/screens/lesson`, `web/player`, ba bộ nội dung, `rules` | Xong, đã duyệt. Câu gợi ý chưa có người chuyên môn đọc lại |
| V10 | Ghi vật liệu vỏ (nhựa ABS, in 3D) và pin (lithium-ion 36 V, 5 Ah) | `game/build` | Xong, đã duyệt |
| V11 | Bộ kiểm thử lùi, tiến cho mọi màn, và sửa các lỗi nó tìm ra | `web/shell`, `web/screens/lesson`, `game/play`, `web/screens/robot`, `rules` | Xong, đã duyệt |
| V12 | Gói đưa bản demo lên Cloudflare Pages | `rules` | Xong, đã duyệt |
| V13 | Bản vẽ ghi mã động cơ và mũi tên chỉ chỗ lắp | `game/build` | Xong, đã duyệt |
| V14 | Đổi robot ở màn trang trí bằng mũi tên hai bên | `web/screens/robot`, `web/scene3d` | Xong, đã duyệt |
| V15 | Bàn tay làm mẫu tô màu | `web/screens/robot`, `web/shell` | Xong, đã duyệt |
| V16 | Âm thanh mới ở 17 chỗ, vỗ tay thật khi có pháo giấy, và sửa lỗi tắt âm thanh mà phần lắp robot, Playground vẫn kêu | `web/celebrate` và các màn phát tiếng | Xong, chủ dự án đã nghe và chọn từng tiếng, đã duyệt |
| V17 | Âm thanh đúng nhịp với hiệu ứng, tiếng quan trọng thì tiếng khác nhỏ dần nhường loa, chỉ vỗ tay khi lên hạng | `web/celebrate` và các màn phát tiếng | Xong, đã duyệt |
| V18 | Phần chào và hướng dẫn có tiếng, bàn tay trắng dùng chung, robot trượt ngang | `web/welcome`, `web/tour`, `web/scene3d`, `web/shell` | Xong, đã duyệt |
| V19 | Hòm thư góp ý ở mọi màn, gửi qua Cloudflare | `web/shell`, `mailbox` mới, `contracts` và các màn | Xong, đã duyệt. Chưa gửi thư thật lần nào vì cần tài khoản Cloudflare và tên miền của chủ dự án |
| V20 | Tiếng giấy xẹt khi kéo khối lệnh, tiếng ghép, tách và bỏ thùng rác | `web/lab3d`, `web/celebrate` | Xong, đã duyệt |
| V21 | iPhone không mở được Playground và phòng 3D | `game/sim`, `game/build`, `game/play`, `web/lab3d` | Xong, đã duyệt. Chủ dự án đã thử trên iPhone thật |
| V22 | Lên hạng: bỏ vỗ tay, trở lại "ting ting". Biểu tượng thẻ trình duyệt thành chữ M | `web/celebrate`, `web/screens/lesson`, `rules` | Xong, đã duyệt |
| V23 | Bỏ logo trong trang, tên web bằng Space Grotesk cỡ to | `ui`, `web/shell`, `web/screens/login`, `rules` | Xong, đã duyệt |
| V24 | Playground: phím bấm đúng lúc ván bắt đầu không còn bị nhả mất trên máy chậm | `game/play` | Xong, đã duyệt |
| V25 | Lắp vỏ kiểm tra đạt thì khóa thao tác | `game/build` | Xong, đã duyệt |
| V26 | Tay cầm hai cần gạt, lùi, đi ngang, nút X Y A B để dành, quay nhanh hơn, cần gạt có tốc độ tối đa riêng | `game/build`, `game/play` | Xong, đã duyệt |
| V27 | Nút tràn màn hình khi nằm ngang, thêm được vào Màn hình chính | `web/shell`, `game/build`, `game/play`, `web/screens/lesson`, `rules` | Xong, đã duyệt. Chủ dự án đã thử trên iPhone thật |
| V28 | Phòng 2D, 3D trên điện thoại: vuốt đâu cũng cuộn được, chạy đúng thì tự cuộn tới nút Nộp bài | `web/lab2d`, `web/lab3d`, `web/celebrate` | Xong, đã duyệt |
| V29 | Tải lại trang trên iPhone không còn bị hỏi tải tệp về | `rules` | Xong, đã duyệt. Đã thử trên bản giả lập Cloudflare bằng nhân Safari |
| V30 | Bài lý thuyết trên điện thoại: nút không che lựa chọn | `web/player` | Xong, đã duyệt |
| V31 | Xưởng lắp ráp trên điện thoại: một khung 3D ra hết màn, hai ngón dời góc nhìn, mảnh nằm trên đầu ngón tay, tay cầm trong suốt | `game/build` | Xong, đã duyệt |
| V32 | Phòng 3D của bài học: khối vuông x, y, z để xoay góc nhìn, khung robot dính trên cùng và cuốn lên được | `web/lab3d` | Xong, đã duyệt |
| V33 | Tay nắm mở rộng khung robot và thu khung lập trình, cột khối hết đè lên robot | `web/lab3d` | Xong, đã duyệt |
| V34 | Thanh trên cùng luôn bấm được, hết bị khóa ngoài màn | `web/app`, `web/player`, `web/lab2d`, `web/lab3d`, `web/screens/lesson`, `web/screens/robot` | Xong, đã duyệt. Chủ dự án đã thử trên iPhone thật, hết lỗi |
| V35 | Chấm xong ở màn nào cũng thấy ngay nút đi tiếp | `web/lab2d`, `web/lab3d`, `web/screens/lesson` | Xong, đã duyệt |
| V36 | Màn trang trí trên điện thoại gọn lại, phần chọn đồ rộng ra | `web/screens/robot` | Xong, đã duyệt |
| V37 | Gửi góp ý không cần tên miền, đăng bản demo bằng lệnh | `mailbox` | Đã đăng lên https://gentle-wood-bc51.longvh1905.workers.dev ngày 2026-12-30. Đã gắn đoạn mã Google và gửi thử một góp ý thật, Google báo đã gửi. Đã duyệt |

## Triển khai

Kiểm ngày 2026-12-30.

**Bản demo: đang chạy** ở địa chỉ ghi đầu tệp. Mỗi người xem có dữ liệu riêng trong trình duyệt của họ.

- Bốn phim của China Daily trong phần chào chưa xin phép, xem `apps/web/src/welcome/films/sources.json`. Chủ dự án quyết định ngày 2026-12-30: giữ trong bản demo. Bản cho học sinh thật thì phải xin phép hoặc thay phim.

**Bản cho học sinh thật: chưa đưa lên được.** Còn thiếu:

- [ ] Gói chạy máy chủ: proxy ngược có HTTPS (cookie đăng nhập bắt buộc HTTPS), CSP, container cho API và máy chấm, tự chạy lại khi hỏng.
- [ ] Lệnh tạo trường, lớp, học sinh, và đặt lại mật khẩu. Hiện quên mật khẩu là không vào lại được.
- [ ] Sao lưu cơ sở dữ liệu hằng ngày và thử khôi phục.
- [ ] Máy chấm phải nằm trên máy riêng, theo `docs/02`. Chưa đo trên máy nhỏ, và chưa thử trên máy ARM xem kết quả chấm có trùng từng số không.
- [ ] Người chuyên môn duyệt bài học, sửa ngân hàng câu ôn, xin phép phim báo chí.
- [ ] Người phụ trách pháp lý xem phần dữ liệu trẻ em. Đặt máy ở nước ngoài thì có thể phải lập hồ sơ chuyển dữ liệu ra nước ngoài.
- [ ] Thử trên laptop yếu và máy tính bảng thật. iPhone thật đã thử bản demo, chưa thử bản nối máy chủ.
- [ ] Đường nhận góp ý cho bản có máy chủ. Hiện chỉ bản demo có phong bì.

## Việc tiếp theo cho AI viết mã

Làm theo thứ tự. Mỗi phần có giao diện thì chụp ảnh gửi chủ dự án duyệt trước khi gộp vào `dev`.

### 1. Phòng 2D: chuyển sang mạng nơ-ron

Mã đã xong và đã gộp vào `dev`: DQN cho con lắc, PPO cho xe đẩy, hình Gymnasium, ba núm chỉnh, bài mới `thpt.c4.b4`. Còn lại:

- [ ] **Đo trên máy thật:** cần chủ dự án, xem mục cuối.

### 2. Giai đoạn 3, phần 3

Mã đã xong và đã gộp vào `dev`. Còn lại:

- [ ] **So trên WebKit, tức Safari:** kết quả phòng 2D và 3D có trùng từng số với Chrome và Firefox không. Máy này không cài được WebKit, nhưng ảnh Docker `mcr.microsoft.com/playwright:v1.66.1-noble` chạy được, cần sửa `apps/web/tests/browsers.ts` để dùng nó.
- [ ] **Đo trên máy thật:** cần chủ dự án, xem mục cuối.

### 3. Giai đoạn 4: máy chủ và chấm lại

Mỗi ticket một nhánh, duyệt xong mới sang ticket sau. Mọi ticket đã làm xong. Tiêu chí xong ở [docs/09](docs/09-ke-hoach-dung.md).

| Ticket | Làm gì | Module | Trạng thái |
|---|---|---|---|
| M1 | PostgreSQL, đăng nhập, đăng xuất, đổi mật khẩu, cài đặt, giới hạn số lần nhập sai mật khẩu | `api`, `rules` | Xong, đã duyệt. Cách chạy ở [README.md](README.md) |
| M2 | Tiến độ, lượt trả lời, qua bài, XP, chuỗi ngày, xếp hạng. Nhận bài thực hành với sao tạm. Bỏ qua lượt gửi trùng, bài đang khóa trả `403` | `api`, `rules` | Xong, đã duyệt |
| M3 | Web gọi máy chủ thật thay `fake.ts`. Mỗi yêu cầu phải kèm `X-User-Id`, máy chủ đã biết từ chối khi khác người đang đăng nhập. Mất mạng vẫn học tiếp, có mạng thì tự gửi lại | `web/data`, `web/shell`, `rules` | Xong, đã duyệt. Thử với máy chủ thật: xem [README.md](README.md) |
| M3b | Bắt đổi mật khẩu ở lần đăng nhập đầu | `contracts`, `api`, `web/data`, `web/app`, `web/screens/login`, `rules` | Xong, đã duyệt |
| M4 | Máy chấm tính sao chính thức, ghi XP của sao vào `xp_awards`, chạy code học sinh trong container không có mạng | `grader`, `api`, `rules` | Xong, đã duyệt. Cách chạy ở [README.md](README.md) |
| M5 | Web hiện "Đang chấm lại" rồi cập nhật sao chính thức. Thử 40 bài nộp cùng lúc | `web/data`, `web/screens/lesson`, `rules` | Xong, đã duyệt. 40 bài cùng lúc đã đo ở M4: 32 và 53 giây |

Đã nói với chủ dự án:

- Bản dùng thử ở cổng 4173 vẫn dùng dữ liệu giả, để xem giao diện mà không cần bật máy chủ.
- Giai đoạn này chỉ dùng tài khoản mẫu, không có dữ liệu học sinh thật.
- M1 thêm bốn thư viện, chỉ dùng ở máy chủ: `hono`, `@hono/node-server`, `postgres`, `@node-rs/argon2`.

Máy của chủ dự án có Docker và Podman, chưa cài PostgreSQL. `fake.ts` đang đóng vai máy chủ và có đủ các luật cần chép lại: qua bài, XP, chuỗi ngày, xếp hạng.

Lỗi tìm thấy khi review mã, phải xử lý trong lúc dựng máy chủ:

- [ ] Máy chủ tĩnh phải gửi CSP riêng cho `/student/` và `/simulation/`, chép từ `apps/web/vite.config.ts`.

### 4. Giai đoạn 5: ôn chương, kiểm định, giáo viên

| Ticket | Làm gì | Module | Trạng thái |
|---|---|---|---|
| O1 | Máy chủ chọn 8 câu, xáo lựa chọn, chấm từng câu, tính điểm chương | `contracts`, `api`, `rules` | Xong, đã duyệt |
| O2 | Hai màn trên web: làm 8 câu, và điểm chương. Bản dùng thử có dữ liệu giả | `web/player`, `web/data`, `web/screens/lesson`, `api`, `rules` | Xong, đã duyệt |
| K1 | Máy chủ chấm bài kiểm định: giấu đáp án khỏi tệp gửi xuống trình duyệt, tính sao 1 và 2, giữ phần kết luận chờ giáo viên | `contracts`, `api`, `rules` | Xong, đã duyệt |
| K2 | Màn Kiểm định trên web: bảng, xem lại, ba câu hỏi, kết quả | `web/lab3d`, `web/data`, `web/screens/lesson`, `api`, `rules` | Xong, đã duyệt |

- Câu ôn ở bản dùng thử mượn từ bài lý thuyết, không phải câu thật. Muốn thử câu thật thì chạy `npm run review:server`, xem [README.md](README.md).
- **Bản phát hành không còn trống nữa.** Đã có màn ôn chương nên những chương đủ nội dung sẽ hiện ra: 4 chương lớp 5, 3 chương THCS, 3 chương THPT. Nội dung các chương đó chưa có người chuyên môn duyệt, nên chưa triển khai cho học sinh thật.

Phần còn lại của giai đoạn 5 và giai đoạn 6 theo `docs/09`.

### 5. Lỗi tìm thấy khi thử trường hợp ngoại lệ

Đã sửa hết. Lỗi mới mà chưa sửa thì viết kiểm thử tái hiện, đánh dấu `todo`, và ghi vào đây.

### 6. Việc nhỏ, làm khi tiện

- [ ] Lộ trình ở màn 320 px: tên bài dài như "Phần thưởng của robot hai chân" làm trang tràn ngang 2 px. Sửa ở `web/screens/path`.
- [ ] Trang chủ ở màn 320 px, cỡ chữ Lớn: dòng "Bước 2 trên 4" thò ra 5 px. Sửa ở `web/screens/home`.
- [ ] Học sinh đã về Lộ trình rồi máy chủ mới chấm ít sao hơn: sao tự đổi nhưng không có lời giải thích ở đó. Cần thiết kế và duyệt `web/screens/path`.
- [ ] Câu của máy chấm cho bài khối dùng tên lệnh, ví dụ "cần dùng: wave". Web có sẵn bảng đổi sang chữ trên khối, ở `web/lab3d`.
- [ ] Bài chuyển sang `failed` chỉ có một dòng log có `gaveUp`. Cần cách báo người vận hành, và lệnh cho chấm lại những bài đó.
- [ ] Vài luật nằm ở cả web và máy chủ: chuỗi ngày, xếp hạng, xét đúng sai một câu, loại bài đã có màn. Đã so 2.916 lần bằng thao tác ngẫu nhiên và trùng khớp, nhưng nên đưa vào một gói chung để sau này không lệch. Cần duyệt gói đó, `web/data` và `web/player`.
- [ ] Nộp bài thực hành khi đã đăng xuất ở tab khác: web nhắc "Kiểm tra mạng", nên nói rõ là đã đăng xuất. Bài làm không mất. Sửa ở `web/lab2d` và `web/lab3d`.
- [ ] Quay hình động cho 71 bài còn lại: `apps/web/tests/demos.ts`. Nên chờ giao diện bài học ổn định.
- [ ] `check:scope` bỏ qua chính `approvals.json`, nên một nhánh tự thêm phê duyệt mà không bị báo. Sửa ở `tools/modules.ts`, cần duyệt `rules`.
- [ ] Khung phòng 2D và 3D có phần CSS giống nhau, và màu robot nằm ở `web/lab3d/palette.ts`. Nên đưa vào `ui`, cần duyệt `ui`.
- [ ] **Sửa ngân hàng câu ôn trước khi cho học sinh thật dùng:** ở 145 trên 240 câu, đáp án đúng là lựa chọn dài nhất, nên cứ chọn câu dài nhất là đúng khoảng 60%. Nặng nhất: `lop5.c5`, `thcs.c5`, `thpt.c3`, `thpt.c4`, `thpt.c5`. Việc của AI bài học. Vị trí đáp án thì máy chủ đã xáo.
- [ ] Bộ kiểm tra nội dung chưa bắt câu ôn dễ đoán: đáp án đúng luôn dài nhất. Nên thêm vào `content/validate.mjs` sau khi AI bài học sửa xong ngân hàng, cần duyệt `rules`.
- [ ] Tên thứ trong tuần (CN, T2...) đang nằm ở cả `web/screens/home` và `web/screens/lesson`. Nên đưa vào `web/lang`, cần duyệt module đó.
- [ ] Điểm chương chỉ thấy ngay sau khi nộp bài ôn. Lộ trình và Trang chủ chưa hiện điểm các chương đã xong. Cần thiết kế, duyệt `web/screens/path`.
- [ ] Khi trình duyệt chặn bộ nhớ trang thì bản duyệt không đăng nhập được, vì API giả lưu ở đó. Hết khi có máy chủ thật.

## Những điều dễ mất thời gian

- **Chạy đủ bộ kiểm thử một lần đạt chưa chắc là sạch.** Kiểm thử mới thì chạy lặp 5 tới 10 lần, cả lúc máy bận, rồi mới commit.
- **Kiểm thử trong bài học phải chờ:** `entered(page)` cho màn tải, `arrived(page)` cho câu mới trượt vào, `leave(page)` để thoát. Đo vị trí hay độ tương phản khi còn đang chuyển động là sai.
- **Lệnh của Playwright được tính là thao tác của người dùng.** Thử chuyện "chưa bấm gì" như chặn âm thanh thì phải để yên trang.
- **Bước nào trong `npm run ci` cũng độc lập,** trừ kiểm thử trình duyệt phải chờ hai bản build và phải tránh `test:api`, `test:server`, `test:grader`. Chạy song song thì xong trong khoảng một phút trên máy 20 nhân.
- **Đừng chạy `test:api`, `test:server` hay `test:grader` cùng lúc với kiểm thử trình duyệt khác.** Docker mở hay tắt container thì mạng của máy đổi, Chrome ngắt các tải đang dở và báo `ERR_NETWORK_CHANGED`.
- **Kiểm thử trình duyệt đọc bản build,** nên sửa mã xong phải chạy `npm run build:review` trước, nếu không là thử mã cũ.
- **Thử Safari mà không cần cài thư viện:** ảnh Docker `mcr.microsoft.com/playwright:v1.66.1-noble` có sẵn WebKit. Nó không có các giới hạn bộ nhớ của iPhone, nên mở được ở đó chưa chắc iPhone mở được.
- **Vẽ 3D trong máy kiểm thử rất chậm** vì chạy bằng CPU. Kiểm thử về luồng học nên tắt WebGL, xem `apps/web/tests/robot-lab.ts`.
- **Đừng chạy việc nặng khác trong lúc chạy `test:build`,** kể cả `npm test`. Các trang 3D mở quá giờ và báo lỗi oan. Bài nào chỉ đo chữ và nút ở màn 3D thì tắt phần tô hình, xem `withoutDrawing` trong `apps/web/tests/game.test.ts`.
- **`sync.test.ts` và `lab2d.test.ts` đo thời gian thật** nên `test:build` chạy chúng sau cùng, từng tệp một. Viết kiểm thử mới có đo thời gian thì xếp vào đợt đó.
- **Đóng một màn thì dùng `UpLink` hoặc `leaveTo` của `web/shell`,** đừng dùng `navigate` hay `Link` thường, nếu không bấm Quay lại sẽ mở lại màn vừa đóng. `back.test.ts` bắt lỗi này.
- **Làm trò chơi thì đo trước, đặt luật sau.** Cho người chơi giả lái chậm tay chừng 0,2 giây, và thử cả cách lười nhất. Cách đó đã bắt được trò bóng cứ giữ nút là ghi bàn, và cổng patin đặt gần quá không ai qua nổi.
- **`docs/**` và `modules.json` thuộc `rules`.** Việc nào có sửa tài liệu thì xin duyệt `rules` luôn từ đầu.
- **Xem ảnh cả lúc chưa bấm gì.** Lỗi robot vẽ dồn một chỗ từng lọt qua vì chỉ xem ảnh sau khi chạy.
- **Đo chuyển động thì bấm và ghi ngay trong trang** bằng `page.evaluate`. Gọi từ ngoài vào thì lúc máy bận, chuyển động đã xong trước khi lệnh tới nơi.
- **Học xong một bài thì có thể qua thêm hai màn:** chuỗi ngày và lên hạng. Kiểm thử dùng `onward(page)` để về Lộ trình.
- **`apps/web/tests/browsers.ts` không nằm trong CI,** nên dễ cũ đi mà không ai biết. Chạy mất vài phút, đặt chạy ở nền.
- Các chỗ dễ sai khác ở cuối [ARCHITECTURE.md](ARCHITECTURE.md). Lý do từng quyết định ở [DECISIONS.md](DECISIONS.md).

## Duyệt nội dung

AI phụ trách bài học ghi vào bảng này. Chuẩn và mẫu phiếu ở [docs/10](docs/10-soan-bai-hoc.md). Bài không có trong bảng là chưa ai review.

Bài mới `thpt.c4.b4`, và phần vừa sửa theo mạng nơ-ron ở `thpt.c3.b3`, `thpt.c3.b5` (câu q11), cần được review trước.

| Bài | Ngày | Kết luận | Người review | Còn lại |
|---|---|---|---|---|

## Kiểm định

AI kiểm định ghi vào bảng này. Cách kiểm, mức lỗi và việc đang chờ ở [docs/11](docs/11-kiem-dinh.md).

| Phần | Nhánh hoặc commit | Ngày | Kết luận | Lỗi còn lại |
|---|---|---|---|---|

## Đang chờ chủ dự án

- **Xác nhận thư góp ý đã vào hộp chính,** không nằm trong Spam. Thư thử có tiêu đề "[MyBiRobot] Trải nghiệm: Kiểm tra hòm thư".
- **Chuyển góp ý của người dùng thử** cho phiên sau.
- **Đối chiếu số liệu động cơ Robstride** trong `game/build/src/parts.ts` với tài liệu của hãng.
- **Thử phòng 3D trên một laptop yếu và một máy tính bảng thật.** Bấm Chạy rồi ghi lại số hình mỗi giây ở góc khung 3D. Thử luôn kéo khối bằng tay. Đây là tiêu chí còn thiếu của giai đoạn 3.
- **Đo phòng 2D trên cùng hai máy đó:** mở `thpt.c4.b3`, chọn 64 nơ-ron và 300 ván, bấm Huấn luyện rồi bấm giờ. Cần dưới 30 giây.
- **Chơi thử Playground trên cùng hai máy đó,** xem có giật không. Hai máy cùng mạng Wi-Fi thì mở `http://<IP máy chạy web>:4173`.
- **Train thêm một policy khác hẳn** cho cùng một trò, một tốt một kém hơn, để mở khóa thi đấu hai robot.
- Người có chuyên môn đọc lại bài học: `npm run content:print`, và mô tả của 74 bài trong `content/course.<cấp>.json`.
- Ba việc còn lại trong [SDK-CHANGES.md](SDK-CHANGES.md).
- Các màn chưa có thiết kế ở cuối `docs/05`.
- Đưa kho lên GitHub, để CI chạy và `/code-review` tự đọc [REVIEW.md](REVIEW.md).

## Chạy trên máy mới

Cần Node từ 22.18 và Git.

Kho cũ kéo bản mới về cũng phải chạy lại `npm ci`, vì có thêm gói `packages/grading`, `game/sim`, `game/play` và `apps/mailbox`.

```bash
npm ci
npx playwright-core install chromium   # nếu máy chưa có Chrome
export CHROME_PATH=...                 # đường dẫn tới tệp chrome, nếu không nằm ở /usr/bin
npm run ci
npm run review                         # http://localhost:4173
```

Kết quả đúng khi bàn giao: `npm test` đạt 254, `npm run test:build` đạt 465 (hai đợt cộng lại), `npm run test:server` đạt 20, `npm run test:api` đạt 98, `npm run test:grader` đạt 90, `npm run test:sdk` đạt 119. So kết quả giữa ba trình duyệt: `node apps/web/tests/browsers.ts`. Đo rò bộ nhớ phòng 3D: `node apps/web/tests/memory.ts`. Thiếu `CHROME_PATH` thì phần trình duyệt của SDK tự bỏ qua.
