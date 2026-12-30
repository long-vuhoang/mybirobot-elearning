# Nhật ký ticket

Mọi ticket đã làm xong từ 2026-12-28 tới 2026-12-30, chuyển từ `STATUS.md` sang ngày 2026-12-30 cho tệp đó gọn lại. Chỉ mở khi cần tra một việc đã làm thế nào. Việc đang chờ thì ở [STATUS.md](../STATUS.md), lý do từng quyết định ở [DECISIONS.md](../DECISIONS.md).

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

Chủ dự án yêu cầu và trả lời phỏng vấn ngày 2026-12-29, câu trả lời ghi ở cuối [DECISIONS.md](../DECISIONS.md). Làm từ trên xuống, mỗi ticket một nhánh. Cột Module là phạm vi dự kiến, chưa phải phê duyệt.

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

Luật chơi và số đo đứng sau từng luật: `game/play/src/rules`, mục Playground trong [docs/05](05-ui-ux.md) và cuối [DECISIONS.md](../DECISIONS.md).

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
