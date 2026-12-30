# Quyết định khi dựng

Ghi những chỗ tài liệu không nói tới, hoặc bản dựng khác tài liệu. Mới nhất ở dưới cùng.

## Giai đoạn 0

| Việc | Đã chọn | Vì sao |
|---|---|---|
| Nơi đặt kho mã | Cùng chỗ với tài liệu | `AGENTS.md`, `docs/`, `reference/` luôn nằm cạnh mã |
| Đặt SDK | Năm gói ở `packages/`, chép nguyên. Kiểm thử, công cụ, web mẫu và tài liệu của SDK ở `sdk/` | `docs/02` yêu cầu gói nằm ở `packages/`. Trong `sdk/packages` có năm liên kết tượng trưng tới đúng năm gói đó, `sdk/node_modules` cũng là liên kết, nên bộ kiểm thử SDK chạy được mà không sửa dòng nào. Trên Windows cần bật `git config core.symlinks true` |
| Bản `three` | Ghim 0.180.0 bằng `overrides` | `viewer-adapter` nhận từ 0.160 trở lên nên npm tự lấy 0.188, khác bản `docs/02` đã khóa |
| `contracts` dùng Zod | Có, là phụ thuộc duy nhất | `docs/02` ghi không phụ thuộc gì, nhưng `contracts.ts` yêu cầu schema lúc chạy. Kiểu và schema lệch nhau thì `npm run typecheck` báo lỗi |
| `scoring`, `lab2d` | Giữ tệp `.mjs` gốc, thêm khai báo kiểu `.d.mts` | Phần đã chạy đúng thì không viết lại |
| Nội dung công khai | Danh sách cho phép: `course.*.json`, `lessons/`, `labs/` | Thư mục mới thêm vào `content/` mặc định không bị lộ |
| Phông | Gói `@fontsource`, phát từ máy chủ của mình | Đúng `docs/02`. Đặt `assetsInlineLimit: 0` để phông không thành `data:` và bị CSP chặn |
| Lựa chọn nền sáng/tối | Chưa lưu, tải lại thì về nền tối | `docs/05` yêu cầu lưu theo tài khoản, phần đó có ở giai đoạn 1 và 4 |
| CI | GitHub Actions, ba việc song song | Tài liệu không chỉ định nơi chạy. Mọi bước đều là lệnh npm nên đổi nơi khác dễ |
| `apps/api` | Mới có lược đồ và `package.json` | API dựng ở giai đoạn 4 |
| `apps/grader` | Đã đặt sẵn `regrade` và sáu kiểm thử | Phần này chạy được rồi, để CI canh từ đầu |

## Giai đoạn 1

| Việc | Đã chọn | Vì sao |
|---|---|---|
| Màn Đăng nhập | Dựng sớm, dùng API giả | Màn đã duyệt hình, và người duyệt cần chỗ đổi giữa ba cấp học |
| Ba bản dựng | `dev`, `duyet`, phát hành | Bản phát hành ẩn chương chưa đủ nội dung nên hiện chưa có gì để xem. Bản duyệt hiện hết |
| Thư viện | `wouter` cho đường dẫn, React Query cho dữ liệu | Nhỏ. Cả web khoảng 106 KB nén, dưới mức 300 KB |
| Hình đang để thử, chưa phải câu trả lời | Kéo thì dải phản hồi vẫn giữ | Gợi ý bảo học sinh kéo và đọc số, nên không được biến mất khi đang kéo |
| Câu đoán trả lời sai | Vẫn đổi lựa chọn được | Bảng trong `docs/06` không loại trừ câu đoán |
| Khớp trên robot | Chưa chọn thì chưa khoanh | Màn mẫu khoanh sẵn khớp hông, đúng vào đáp án |
| Laptop màn thấp | Dưới 760 px thì thu hình lại | Ở 1366 × 650 các lựa chọn bị khuất, học sinh không biết phải cuộn |
| Lộ trình trên điện thoại | Khung nổi dính đáy màn hình | Màn mẫu đặt ở cuối trang, phải cuộn qua 25 bài mới thấy nút Học tiếp |
| Màu chữ trên vật nặng | Thêm `--on-force` trong `packages/ui/src/base.css` | Màn mẫu có dùng, `tokens.css` thiếu |

Chỗ khác ảnh mẫu, ngoài những chỗ `docs/05` đã nêu:

| Màn | Khác | Lý do |
|---|---|---|
| Mọi màn có thanh trên, Trang chủ | Thêm ngọn lửa và khung chuỗi ngày học | Chủ dự án yêu cầu sau khi duyệt lần một |
| Trang chủ | Thêm chữ "đang soạn" dưới tên bài | `docs/04` yêu cầu ở bản phát triển |
| Trang chủ, Lộ trình THPT | Bài thực hành không có "Bước 2 trên 3" | Bài thực hành không chia bước trong hợp đồng dữ liệu |
| Bài lý thuyết THPT, bước 2 | Cánh tay ngắn hơn, vai ở giữa khung | Theo màn mẫu thì tay bị cắt mất khi góc vượt khoảng 110° |
| Đăng nhập | Có khung "Bản duyệt" | Chỉ ở bản duyệt, bản phát hành không có |
| Tài khoản | Tên trường là "Trường dùng thử" | Màn mẫu để trống tên trường |

Còn lại của giai đoạn 1: chưa thử trên máy tính bảng thật, Firefox và Safari. Cảm ứng mới thử bằng giả lập trong Chrome.

## Sau lần duyệt thứ nhất

| Việc | Đã chọn | Vì sao |
|---|---|---|
| Ngày nào được tính vào chuỗi | Có một câu trả lời đúng hoặc một bài nộp | Dễ đạt trong một tiết học. Bắt xong cả bài thì em học chậm dễ nản |
| Âm thanh | Tạo bằng Web Audio, không dùng tệp. Mặc định bật | Không phải tải thêm. Phòng máy đông thì tắt trong Tài khoản |
| Bài lý thuyết | 29 bài mới, mỗi bài 4 đến 5 bước, có bước kéo thử | Theo nhịp ở `docs/04`. Số liệu robot lấy từ cấu hình trong SDK và `mybirobot-docs` |
| Liên kết PhET | Đổi sang trang mô phỏng Cân bằng | Liên kết tìm kiếm cũ mở ra trang trống |
| Nguồn số hạng phần thưởng hai chân | Phụ lục B.1 của arXiv 2602.02481 | Bài báo chỉ liệt kê tên số hạng, không có trọng số, nên bài học cũng không nêu trọng số |
| Ngân hàng ôn chương | 15 chương, mỗi chương 16 câu | Đúng mức tối thiểu ở `docs/04`. Vị trí đáp án đúng được xáo |
| Mốc sao bài 3D | Đo bằng lời giải của SDK chạy trong mô phỏng | Bảo đảm ba sao là làm được |
| Bản phát hành | Ẩn thêm chương có loại bài chưa dựng màn | Nếu không, học sinh sẽ gặp màn trống. Danh sách ở `BUILT_KINDS` trong `apps/web/src/data/course.ts` |
| Nút "Bỏ qua để học bài sau" | Chỉ ở bản duyệt | Để người duyệt đi hết lộ trình khi phòng thực hành chưa dựng |

Năm bài chưa có nội dung vì cần công cụ chưa có:

| Bài | Cần |
|---|---|
| Giữ thăng bằng cây gậy, Tự tay giữ con lắc | Chế độ điều khiển bằng tay, và một luật sao mới, ví dụ giữ được bao nhiêu giây |
| Viết PD cho con lắc | Chế độ `pd` với con lắc thả gần đỉnh |
| Bác sĩ robot, Đồ án: thế giới lạ | Bài 2.8 và 3.8 của SDK mới ở mức ý tưởng, ghi ở `SDK-CHANGES.md` |

## Tách module và bàn giao

| Việc | Đã chọn | Vì sao |
|---|---|---|
| Nơi khai báo module | Một tệp `modules.json`, công cụ và tài liệu đều đọc từ đó | Khai báo ở nhiều nơi thì sớm muộn cũng lệch nhau |
| Lint | Biome cho lỗi mã, `tools/modules.ts` cho ranh giới | Biome nhanh và không phụ thuộc TypeScript 7. Luật về cổng vào, CSS và phạm vi sửa thì không công cụ có sẵn nào làm đủ |
| Không bật định dạng tự động | Tắt phần formatter của Biome | Bật lên sẽ đổi gần hết các dòng, khó xem lại thay đổi. Muốn bật thì làm thành một việc riêng |
| Câu chữ và CSS | Tách theo module | Trước đó 15 tệp dùng chung một tệp câu chữ, mọi màn dùng chung một tệp CSS |
| Trình phát bài | Không còn biết dữ liệu, âm thanh, đường dẫn | Dùng lại được cho màn ôn chương |
| Duyệt sửa lan | `approvals.json` theo nhánh, kiểm tra ở git hook và CI | Có dấu vết ai duyệt gì, và hết hiệu lực khi nhánh xong |

## Máy chấm chịu được code phá

| Việc | Đã chọn | Vì sao |
|---|---|---|
| Kênh với tiến trình chạy code học sinh | Kênh riêng ở `apps/grader/src/channel.ts`, không dùng `fork` và `process.send`. Khác bản gốc trong `reference/sdk` | Một dòng `process.send(null)` hoặc vài byte rác làm tắt cả máy chấm. Node ném lỗi khi tự giải mã tin nên không bắt được |
| Mã hóa tin | `node:v8`, không dùng JSON | JSON đổi `NaN` thành `null`, khi đó SDK lấy giá trị mặc định và bài sai có thể thành đạt |
| Lệnh gọi liền nhau | Gửi chung một lần | Trước đó cùng một bài quên `await` được chấm lúc báo lỗi, lúc không |
| Máy chấm hỏng | `regrade` ném lỗi, không trả kết quả | Không mở được tiến trình con là lỗi của máy, không tính cho học sinh. Nơi gọi để bài đó chấm lại |

## Sửa sau lần review mã

| Việc | Đã chọn | Vì sao |
|---|---|---|
| Để web mở qua nửa đêm | Tiến độ tải từ hôm trước coi là cũ. Tải lại khi mở màn khác, khi quay lại trang, hoặc khi có câu đúng đầu tiên của ngày | Không cần hẹn giờ lúc nửa đêm. Trước đó web vẫn ghi "Hôm nay đã học" và không tăng chuỗi |
| Tải lại tiến độ bị lỗi | Dùng tiếp bản đang có | Mạng trường chập chờn không được đẩy học sinh ra khỏi bài đang học |

## Giai đoạn 2: con lắc 2D

| Việc | Đã chọn | Vì sao |
|---|---|---|
| CSP của Worker chạy code học sinh | Tệp Worker có tên `student-*` được dựng vào `/student/`. Máy chủ gắn CSP chặn mạng cho cả thư mục đó | Gắn theo thư mục thì không phụ thuộc mã băm trong tên tệp. Lúc phát triển (`npm run dev`) không có CSP, giống trang chính |
| Kết quả huấn luyện | Đổi phần thưởng thì sao cũ mất hiệu lực, phải huấn luyện lại mới nộp được. Đường cong cũ vẫn còn để so | Nếu không, học sinh nộp một phần thưởng khác với cái đang thấy |
| Bản nháp | Giữ trong `sessionStorage` theo tài khoản và bài | Bấm Làm lại hay tải lại trang không mất code. Đóng trình duyệt là hết, vì trường dùng máy chung |
| Màn Kết quả | Số liệu đi theo lịch sử trình duyệt, ở `/hoc/:id/ket-qua` | Hợp đồng `Submission` chỉ có số sao và một câu, không có từng điều kiện. Mở thẳng đường dẫn khi chưa nộp thì vào bài |
| Hàm chấm từng điều kiện sao | `apps/web/src/lab2d/stars.ts` | `docs/04` yêu cầu web và máy chấm dùng chung. Tới giai đoạn 4 phải chuyển sang gói chung, cùng với việc thay `Math.sin`, `Math.cos` |
| Tiếng ting ting | Kêu khi huấn luyện xong mà có ít nhất một sao | `docs/05`: đúng thì có tiếng. Không có sao thì không kêu |
| Bài nhiều seed chưa đủ ba sao | Thêm câu "Sao tính theo lần kém nhất trong ba lần huấn luyện" | Mười vòng tròn là của seed đầu, có thể đẹp hơn số sao |

Chỗ khác ảnh mẫu:

| Màn | Khác | Lý do |
|---|---|---|
| Thực hành 2D, Kết quả | "Mô-men trung bình", "không quá 0,9 N·m" thay cho "Lực trung bình", "dưới 0,9 N·m" | `docs/06` ghi như vậy, và N·m là đơn vị của mô-men |
| Thực hành 2D | Lúc mới mở chưa có kết quả | `docs/05` đã nêu |
| Laptop màn thấp | Thu nhỏ ô code, thanh trượt và đồ thị | Để thấy đường cong học mà không phải cuộn |

## Giai đoạn 3, phần 1: khung 3D và bài viết code

| Việc | Đã chọn | Vì sao |
|---|---|---|
| CSP của Worker mô phỏng | Nằm ở `/simulation/`, CSP riêng có thêm `'unsafe-eval'` | MuJoCo tự sinh hàm bằng `new Function`, dưới CSP của trang chính thì không nạp được. Worker này chỉ chạy mã của SDK. Trang chính vẫn cấm |
| Tải phòng 3D | `import()` riêng, trình soạn code lại tách thêm một lần | Trang chủ và bài lý thuyết không nặng thêm. Tải hỏng thì mời tải lại trang, không để màn trắng |
| Engine | Một robot dùng chung cho cả phiên, giải phóng sau 5 phút rời khu 3D | Đúng `docs/08`. Vào bài thứ hai không tải lại |
| Thanh tiến trình tải | Đếm byte trong Worker, trước khi nạp SDK | SDK không báo tiến trình, và không được sửa SDK |
| Chấm sao 2, sao 3 | Chạy lại cùng code trong cảnh khác, nhanh gấp 20 lần, không vẽ ra khung | Vẽ ra thì robot nhảy qua lại, và mất hình ảnh của lần chạy học sinh vừa xem |
| Hàm chấm | `apps/web/src/lab3d/grade.ts`, nhận bằng chứng từ ngoài | Máy chấm dùng lại được. Tới giai đoạn 4 thì chuyển sang gói chung, cùng với hàm của bài 2D |
| Trình soạn code | CodeMirror 6. Phím Tab để di chuyển, không thụt dòng | `docs/08` cần tô màu, gợi ý lệnh, tô dòng lỗi. Bắt phím Tab thì người dùng bàn phím bị kẹt trong khung code |
| Cảnh báo của SDK | Gộp các cảnh báo cùng loại, kèm số lần | Bài 3.4 có 82 cảnh báo vượt giới hạn trong một lần chạy |
| Màu robot, lưới, vệt đi | Số ở `apps/web/src/lab3d/palette.ts` | Chỉ three.js dùng và `ui` chưa có. Nên chuyển vào `ui` khi được duyệt sửa `ui` |
| Khung phòng 2D và 3D | Mỗi module một bộ CSS riêng, có phần giống nhau | Lớp CSS chỉ có một chủ. Muốn dùng chung thì phải đưa vào `ui` |

Chỗ khác ảnh mẫu:

| Màn | Khác | Lý do |
|---|---|---|
| Thực hành 3D, viết code | Không có tab "Bản đã sửa" | `docs/05` đã nêu |
| | Thêm số dòng, khung tin nhắn dưới code, nút tốc độ, đồng hồ | Lỗi được báo theo số dòng. Lời giải bài 3.1 dài 46 giây, không tăng tốc thì phải ngồi chờ |
| | Có hàng ba sao khi đã đạt | Bài có tới ba mức sao, học sinh cần biết còn thiếu gì |
| | Số hình mỗi giây | Chỉ ở bản duyệt, để đo trên máy thật |
| | Đường vận tốc thật mượt hơn | Lấy trung bình từng đoạn, vì robot rung theo bước chân |

## Giai đoạn 3, phần 2: ghép khối lệnh

| Việc | Đã chọn | Vì sao |
|---|---|---|
| Màu khối | Gán từ phía web ở `apps/web/src/lab3d/blockColors.ts`, không sửa SDK | Mã màu cứng trong SDK thì không đổi được theo nền sáng, tối. Chủ dự án đã cho sửa SDK nhưng không cần dùng tới |
| Khối lặp, nếu, so sánh, cảm biến | Hai màu xanh ngọc đậm có sẵn trong token | Thiết kế chỉ có ba nhóm: khởi động, đi, xoay |
| Hình của Blockly | Chép vào `apps/web/public/blockly/`, bỏ tệp âm thanh | Không gọi ra máy chủ ngoài. `docs/05` chỉ cho tiếng khi trả lời đúng |
| Số khối | Đếm mọi khối, trừ ô số gắn sẵn | Đúng cách lời giải mẫu đếm: khởi động, đi, xoay, đi là 4 khối |
| Góc nhìn | Camera tự lùi tới khi thấy trọn robot và cờ | Mỗi bài đặt cờ một chỗ, và khung có thể rất hẹp |

Chỗ khác ảnh mẫu:

| Màn | Khác | Lý do |
|---|---|---|
| Thực hành 3D, khối lệnh | Vùng ghép kéo thả thay cho bốn khối cố định | `docs/05` đã nêu |
| | Khung bên trái rộng hơn, và rộng theo bài | Phải chứa cả cột khối để kéo lẫn chỗ ghép |

## Giai đoạn 3, phần 3: robot tay và thanh trượt làm khó robot

| Việc | Đã chọn | Vì sao |
|---|---|---|
| Chấm bài có thanh trượt | Lần chạy học sinh xem dùng cảnh đã làm khó. Sao thì chạy lại ngầm trong cảnh gốc | Bài nộp không ghi giá trị thanh trượt, nên máy chấm chỉ biết cảnh gốc. Hai nơi phải ra cùng số sao |
| Robot ngã ở hai bài này | Dải đáy vẫn xanh, ghi "Robot bị ngã ở giây…" và mức vừa thử | Tìm ra chỗ robot ngã là mục đích của bài, không phải làm sai |
| Đổi nhiều thanh cùng lúc | Vẫn cho, nhưng nhắc thử từng thứ một | Đúng ý bài 2.7, và học sinh tự thấy vì sao |
| Chưa kéo thanh nào vẫn được ba sao | Tạm giữ, chủ dự án đồng ý ngày 2026-12-28 | Muốn bắt buộc thì bài nộp phải ghi giá trị thanh trượt, tức là sửa `contracts` |
| Giá trị thanh trượt | Không lưu vào bản nháp | Bản nháp cùng khuôn với bài nộp, khuôn đó chưa có chỗ |
| Camera robot tay | Lùi tới khi thấy trọn hai tay giơ cao và phần bàn đặt vật | Số lấy từ đo lúc chạy lời giải năm bài. Lúc vẫy, tay cao tới 1,54 m |
| Mặt bàn | Hai màu theo nền, ở `palette.ts` | Màu gỗ của SDK là mảng sáng nhất màn ở nền tối, lấn át vật cần nhìn |
| Thiếu khối bắt buộc | Nhắc bằng chữ trên khối, ví dụ "vẫy tay" | SDK nhắc bằng tên lệnh như `wave`, học sinh ghép khối không thấy tên đó |
| Khoảng cách đo được | Một chữ số lẻ | Làm tròn hẳn thì có lúc báo "cách cờ 10 cm" mà chưa đạt "dưới 10 cm" |
| Tải trước | Nạp cả robot, không chỉ tải tệp, khi bài sau là bài 3D và máy rảnh. Rời bài 5 phút mà không vào phòng 3D thì giải phóng | Nạp MuJoCo cũng mất thời gian, không riêng việc tải |

Sửa một lỗi có từ phần 1: bấm Dừng ngay sau Chạy, lúc cảnh còn đang dựng, thì lệnh dừng bị bỏ qua và robot chạy hết chương trình.

## Phòng 2D bằng mạng nơ-ron

| Việc | Đã chọn | Vì sao |
|---|---|---|
| Tốc độ học của DQN | Giảm dần về 0, khác `dqn.py` và khác bản thiết kế | Không giảm thì mô-men trung bình lúc cuối là chuyện may rủi, kéo theo sao thứ ba |
| Phần thưởng của xe đẩy | Nhân 0,02 sau khi chuẩn hóa | Thử 8 seed: từ 392 tới 500 bước thành gần 500 ở mọi seed |
| Sao 1, sao 2 của xe đẩy | Trung bình của cả ba seed | Thiết kế chỉ ghi "trung bình". Sao 3 mới xét seed kém nhất |
| Hàm của xe đẩy | Gọi sau mỗi bước, với trạng thái mới | Giống Gymnasium: phần thưởng tính sau khi xe đã di chuyển |
| Ván đủ 500 bước | Vẫn cộng giá trị ước lượng của phần sau | Hết giờ không phải là đổ. Coi như đổ thì mạng học sai |
| Vùng "Đích" | Một dòng chữ xanh trên hình, không vẽ vào hình | Hình phải giống hệt Gymnasium |
| Ba núm chỉnh | Thanh trượt đi qua các mức cho sẵn, dùng thanh trượt của `ui` | Không phải thêm thành phần mới |
| Đường sai số | Không ghi số trên trục | Độ lớn tùy hàm phần thưởng, so hai hàm bằng con số này là sai |
| Trạng thái mở bài xe đẩy | 4 nơ-ron, 50 ván | Gậy đổ sau khoảng 10 bước ở cả ba seed, có chỗ để cải thiện |
| Câu ôn `q11` chương 3 THPT | Đổi từ đếm số ô bảng Q sang hỏi đầu ra của mạng | Con lắc trong bài không còn dùng bảng |

## Sao rơi ở Lộ trình

Chủ dự án yêu cầu ngày 2026-12-28.

| Việc | Đã chọn | Vì sao |
|---|---|---|
| Trình tự | Sao rơi 1 giây trên trục dọc của chỗ nó sẽ nằm, pháo giấy khi chạm chỗ, đường chảy 1,1 giây, rồi bài sau mới sáng | Đúng thứ tự chủ dự án mô tả |
| Bài cuối chương | Đứng ở chương cũ xem sao rơi, nghỉ một nhịp, rồi cuộn sang bài đầu chương sau | Hai chương không có đường nối |
| Khi nào diễn | Chỉ lần đầu xong bài. Học lại thì chỉ có pháo giấy như cũ | Học lại không có ngôi sao mới |
| Cuộn trang lúc đang diễn | Khóa, mở lại khi bài sau đã sáng | Chủ dự án yêu cầu. Cuộn giữa chừng thì ngôi sao trôi khỏi màn |
| Bớt chuyển động | Hiện ngay trạng thái cuối | Cùng luật với các hiệu ứng khác |

## Trải nghiệm bài học, T1

| Việc | Đã chọn | Vì sao |
|---|---|---|
| Viền xanh | Viền khung bài và ánh tỏa ra mép màn, đổi trong 0,25 giây | Theo mẫu chủ dự án gửi |
| Trả lời sai | Khung giữ nguyên | Chủ dự án chỉ muốn tiếng trầm nhẹ, không gây khó chịu |
| Rê chuột vào nút chính | Trộn với màu chữ của nền: nền tối sáng lên, nền sáng đậm lên | Làm nhạt ở nền sáng thì chữ trắng khó đọc |
| Phạm vi | Chỉ các nút ở đáy trình phát bài | Áp dụng cho mọi nút phải sửa `ui` |

## Trải nghiệm bài học, T2: âm thanh

| Việc | Đã chọn | Vì sao |
|---|---|---|
| Cách làm | Tạo bằng Web Audio, không dùng tệp | Không phải tải thêm, không vướng bản quyền |
| Em chưa biết, Kiểm tra | Nút không có tiếng riêng, chỉ nghe tiếng đúng hoặc sai | Chủ dự án chốt sau khi nghe thử |
| Tiếp tục | Búng tay nhẹ và trầm. Hoàn thành bài thì không | Chủ dự án chỉ nêu nút Tiếp tục |
| Tiếng sai | Tiếng bụp mềm | Chủ dự án nghe bản đầu (lốp xì) rồi đổi |
| Câu đoán trả lời sai | Cũng có tiếng bụp | Cùng một thao tác thì cùng một phản hồi |
| Kéo thanh trượt | Không có tiếng | Kéo liên tục mà kêu thì ồn |
| Phòng 2D, 3D | Giữ như cũ, chỉ có chuông khi được sao | Yêu cầu nói về màn học có đáp án |

## Trải nghiệm bài học, F1: chuyển câu

| Việc | Đã chọn | Vì sao |
|---|---|---|
| Nhịp chuyển | Câu cũ mờ đi 0,28 giây, câu mới trượt từ mép phải vào trong 0,55 giây | Tiếng búng tay dài 0,18 giây, chủ dự án muốn nghe hết tiếng rồi mới thấy câu mới |
| Mở bài lần đầu | Không trượt | Chưa bấm gì mà hình đã chạy thì rối |
| Bớt chuyển động | Vẫn chờ cùng một nhịp, chỉ không trượt | Tiếng vẫn kêu nên câu mới vẫn phải chờ |

## F2: học ngay từ Trang chủ

| Việc | Đã chọn | Vì sao |
|---|---|---|
| Khung mô tả | Màn từ 1280 px: nằm cạnh ngăn xếp. Hẹp hơn: đè lên bài bên dưới và không chắn chuột | Không che danh sách, và rê sang bài khác vẫn được |
| Lúc hiện | Dừng chuột 0,18 giây mới hiện | Lướt chuột qua cả danh sách thì không nhấp nháy |
| Hình động | Tệp riêng ở `content/demos`, chỉ tải khi mở khung | Trang chủ không nặng thêm. Người soạn bài tự thay được |
| Định dạng | GIF, WebP, MP4, WebM, tối đa 1.500 KB | Chủ dự án yêu cầu GIF. Bài 3D quay bằng GIF nặng 3,9 MB, MP4 chỉ 0,1 MB |
| Địa chỉ hình động | Gắn phiên bản nội dung lúc phát ra trình duyệt | Đổi hình là thấy ngay |
| Bài chưa có demo | Dùng hình của bài | 71 bài chưa có vẫn hiện đủ khung |

## F6: rê chuột vào bài học

| Việc | Đã chọn | Vì sao |
|---|---|---|
| Màu chữ | Nền tối: vàng của ngôi sao. Nền sáng: vàng sẫm | Vàng tươi trên nền sáng không đủ tương phản để đọc |
| Hào quang | Viền vàng, tỏa hai lớp nhạt dần. Ở Lộ trình thì tỏa theo hình ngôi sao | Chủ dự án yêu cầu |
| Chọn bằng bàn phím | Cũng như rê chuột | Người không dùng chuột vẫn thấy mình đang ở bài nào |
## F3: vào bài

| Việc | Đã chọn | Vì sao |
|---|---|---|
| Chỗ đặt | Ở cửa vào màn học, không đặt ở từng nút | Mọi đường vào bài đều đi qua đó, thêm nút mới cũng tự có |
| Thời gian | Chạy ít nhất 1,1 giây, lâu hơn nếu bài chưa tải xong | Bài thường tải gần như ngay, không giữ nhịp thì chỉ thấy màn hình chớp |
| Trong lúc chạy | Bài đã nằm sẵn bên dưới nhưng chưa bấm được | Tải song song nên không mất thêm thời gian |
| Tiếng búng tay | Kêu lúc vào bài. Gõ thẳng địa chỉ hoặc tải lại trang thì không | Trình duyệt chặn tiếng khi chưa có cú bấm, rồi phát muộn ở lần bấm sau |
| Bớt chuyển động | Không giữ nhịp, tải xong là vào | Cùng luật với các hiệu ứng khác |

## F4: hỏi trước khi thoát

| Việc | Đã chọn | Vì sao |
|---|---|---|
| Bấm X | Hộp hỏi của web, nói rõ phần đang làm có mất không | Học sinh biết chuyện gì xảy ra rồi mới chọn |
| Nút chọn sẵn | Học tiếp. Phím Esc và bấm ra ngoài cũng là ở lại | Lỡ tay thì không mất gì |
| Tải lại, đóng trang | Hộp hỏi của trình duyệt | Trình duyệt không cho web tự vẽ hộp này hay đổi câu chữ. Nó chỉ hiện khi đã có thao tác trên trang |
| Nút Quay lại của trình duyệt | Hỏi bằng hộp của web. Vào bài thì đặt thêm một mốc cùng địa chỉ trong lịch sử | Bấm Quay lại chỉ lùi khỏi mốc đó, bài còn nguyên trên màn để hỏi. Chưa bấm gì trong bài thì Chrome bỏ qua mốc và lùi hẳn ra |

## F5: phần 3D tải sau câu hỏi

| Việc | Đã chọn | Vì sao |
|---|---|---|
| Tải trước robot | Bắt đầu khi màn tải đã đi hẳn và máy rảnh | Trước đó bắt đầu ngay lúc bấm vào bài, tranh máy với màn câu hỏi |
| Bài 3D | Đề bài và khung soạn chương trình hiện trọn, máy rảnh, rồi mới dựng khung 3D và nạp robot | CPU chậm 4 lần: lúc thanh tải chạy, khựng lâu nhất giảm từ 0,27 xuống 0,07 tới 0,13 giây. Đổi lại, robot sẵn sàng sau khi màn mở khoảng 1 giây thay vì có sẵn |
| Phòng 2D | Không đổi | Đo trên CPU chậm 4 lần: không tải gì nặng, không khựng |

## T3: tính XP

| Việc | Đã chọn | Vì sao |
|---|---|---|
| Một nửa của số lẻ | Làm tròn lên: 5 còn 3, 15 còn 8 | XP nhảy từng 1 ở T4 nên phải là số nguyên. Làm tròn lên thì có lợi cho học sinh |
| Câu đoán trả lời sai | Được một nửa, tức 3 XP | Câu đoán sai vẫn đi tiếp, và bảng ở `docs/06` ghi "đã trả lời sai thì một nửa" |
| Ôn chương | Chưa có XP | Bảng ở `docs/06` không nói tới |
| Ranh giới giữa hai lần làm | Trả lời đúng, hoặc đã sang câu khác | Chỉ cần nhật ký trả lời là tính được. Thoát ra vào lại không xóa được lần sai |
| Chỗ lưu | Sổ `xp_awards`, mỗi lần cộng một dòng có giờ | Xếp hạng theo tuần cần biết kiếm lúc nào. Đổi công thức thì XP cũ còn nguyên. Khóa chính chặn cộng trùng |
| Số hiện trên web | Lấy từ câu trả lời của máy chủ, trình duyệt không tự tính | Chỉ một nơi tính. Riêng XP từ sao tạm là số tạm |
| Học sinh mẫu | Bắt đầu từ 0 XP | Các bài đã xong của học sinh mẫu không có nhật ký trả lời |

## T4: XP nhảy số trong bài

| Việc | Đã chọn | Vì sao |
|---|---|---|
| Số nào | XP của các câu vừa làm, bắt đầu từ 0 | Học sinh thấy ngay câu vừa rồi được bao nhiêu |
| Lúc chưa có XP | Không hiện gì | Màn học không có gì thừa. Học lại mà không hơn lần trước thì cũng không hiện số 0 |
| Chỗ đặt | Góc phải khung bài, bên trái bóng đèn gợi ý | Ở mọi cỡ màn đã thử đều không đè lên câu hỏi |
| Nhịp | Chờ hai nốt chuông xong rồi tăng 1 mỗi 0,07 giây, câu 15 XP mất khoảng 1 giây | Đếm ngay thì tiếng domino lẫn vào chuông |
| Tiếng domino | Bốn độ cao xoay vòng, nhỏ hơn tiếng chuông | Mọi quân kêu y hệt thì nghe như máy đếm |
| Bớt chuyển động | Hiện ngay số cuối, một tiếng domino | Cùng luật với các hiệu ứng khác |
| Phòng thực hành | Chưa có số nhảy | XP ở đó chỉ có khi nộp bài, lúc đã sang màn Kết quả. Để T5 |

## F7: bóng đèn gợi ý, Em chưa biết là bỏ qua

| Việc | Đã chọn | Vì sao |
|---|---|---|
| Xem gợi ý | Vẫn còn một nửa XP như trước | Chủ dự án chỉ đổi chỗ bấm |
| Lúc nào bấm được | Khi chưa trả lời. Đã đúng hoặc đang sai thì đèn mờ đi | Lúc đó dải phản hồi đã nói cùng nội dung |
| Em chưa biết | Sang câu sau ngay, không hiện đáp án. Câu cuối thì xong bài | Chủ dự án bảo bỏ qua |
| Tiếng | Bỏ qua thì có tiếng búng tay, gợi ý thì không | Búng tay là tiếng của việc sang câu |
| Bỏ qua cả bài | Chưa qua bài, xem F8 | Chủ dự án chốt: 0 điểm thì không được |

## F8: ngưỡng qua bài, ôn lại

| Việc | Đã chọn | Vì sao |
|---|---|---|
| Đo bằng gì | Phần trăm XP của các câu bắt buộc | Đã có sẵn, và phân biệt được đúng ngay với đúng sau khi thử lại |
| Ngưỡng mặc định | 50% | Chủ dự án chọn mức trung bình. Ở mức này, trả lời đúng hết là luôn qua |
| Câu đoán mở bài | Không tính vào ngưỡng | Trên màn đã ghi "câu này không tính điểm" |
| Chưa đủ thì sao | Chỉ làm lại những câu còn thiếu, không làm lại cả bài | Đỡ nản. Câu chưa trả lời được làm trước |
| Câu hỏi thêm | Tối đa 2 câu mỗi bài | Bài lý thuyết cần giữ ngắn |
| Câu bỏ qua | Ghi một lượt trả lời có `answer` là null | Máy chủ và ôn chương biết câu nào học sinh chưa biết |
| Số XP khi ôn lại | Máy chủ trả riêng `worth` để hiện và `gained` là phần cộng thật | Số trên màn vẫn vui mà XP thật không sai |
| Màu XP | Biểu tượng màu `--xp`, xanh lá. Số màu `--text`: trắng ở nền tối, chữ đậm ở nền sáng | Biểu tượng theo ảnh chủ dự án gửi. Chủ dự án xem rồi đổi số sang trắng. Nền sáng mà để số trắng thì không đọc được |

## T5: màn kết thúc bài

| Việc | Đã chọn | Vì sao |
|---|---|---|
| Chỗ đặt | Đường dẫn riêng `/hoc/<mã bài>/xong`, trước khi về Lộ trình | Tải lại trang vẫn còn, và T6, T8 nối tiếp được vào đó |
| Bài thực hành | Màn Kết quả trước, rồi tới màn kết thúc | Học sinh xem sao và chỗ chưa đạt trước, còn muốn làm lại thì làm ngay |
| Làm lại từ màn Kết quả | XP của các lần nộp liền nhau được cộng dồn vào màn kết thúc | Được 2 sao rồi làm lại thành 3 sao thì thấy đủ 60 XP |
| Số XP hiện ra | XP thật được cộng từ lúc mở bài | Khác với ô ở góc màn học, ô đó đếm cả khi ôn lại |
| Hình | Hình của bài | Dự án chưa có nhân vật riêng như ảnh mẫu của Brilliant |
| Số lớn | Đếm nhanh hơn, dài nhất khoảng 2 giây, tiếng domino thưa bớt | 60 XP mà đếm chậm thì phải chờ hơn 4 giây |

## T6: màn chuỗi ngày

| Việc | Đã chọn | Vì sao |
|---|---|---|
| Lúc hiện | Sau màn XP của bài đầu tiên trong ngày làm chuỗi dài thêm | Mỗi ngày một lần thì mới đáng chờ. Ôn lại bài cũ cũng tính |
| Nhớ đã xem | Trên máy, theo tên đăng nhập | Đổi máy thì cùng lắm thấy lại một lần. Không cần thêm dữ liệu ở máy chủ |
| Các ngày trong tuần | Bảy ngày gần nhất, hôm nay ở cuối | Giống khung chuỗi ngày ở Trang chủ |
| Chuyển động | Hiện số cũ 0,75 giây, rồi tăng 1, lửa bùng sáng kèm tiếng chuông | Thấy số cũ rồi mới thấy nó tăng |
| Câu chữ | "Mai gặp lại nhé", không nói gì về mất chuỗi | `docs/06` cấm nhắc kiểu dọa |

## T7: bảng xếp hạng

| Việc | Đã chọn | Vì sao |
|---|---|---|
| Chưa có XP tuần này | Không có hạng, hiện dấu gạch | Sáng thứ Hai cả lớp đều 0 XP, để vậy thì ai cũng hạng nhất |
| Bằng XP | Cùng hạng, hạng sau nhảy cách, xếp theo tên | Cách xếp hạng quen thuộc ở trường |
| Dữ liệu về bạn khác | Chỉ tên gọi và số XP, không có mã | Trình duyệt không cần biết thêm |
| Dòng của mình | Dính ở mép màn khi cuộn | Lớp đông vẫn thấy ngay mình ở đâu |
| Tải lại | Mỗi lần mở màn hoặc quay lại trang | Bạn cùng lớp học thêm lúc nào không biết |
| Bạn cùng lớp ở bản dùng thử | 15 tên giả, XP cố định theo lớp và theo tuần | Mở lại không nhảy lung tung, vẫn thử được việc sang tuần |
| Thanh trên | Từ 640 px trở xuống chỉ còn biểu tượng, từ 900 px thì ẩn tên lớp | Thêm một mục thì chữ không vừa |

## T8: hiệu ứng lên hạng

| Việc | Đã chọn | Vì sao |
|---|---|---|
| Hạng cũ | Bảng hiện tại trừ đi XP của bài vừa xong | Không phải tải bảng lúc mở bài, và bạn khác học thêm cùng lúc cũng không làm sai |
| Bằng XP | Trước bài thì đứng sau bạn đó, sau bài thì đứng trước | Thấy được mình vượt lên |
| Chưa tải kịp bảng | Bỏ qua màn này | Mạng chậm thì không bắt học sinh chờ một hiệu ứng |
| Vượt nhiều bạn | Mỗi bạn trượt nhanh hơn, cả đoạn không quá khoảng 3,5 giây | Vượt 14 bạn mà trượt chậm thì phải chờ hơn 6 giây |
| Chỗ đặt mã | Module mới `web/rank`, chỉ vẽ | Màn học và màn Xếp hạng không được import lẫn nhau |
| Xuống hạng | Không bao giờ báo | Màn này để vui, không để gây áp lực |
| Ăn mừng | Chỉ bắt đầu khi dòng của mình đã tới hạng mới | Chủ dự án yêu cầu pháo giấy, hào quang vàng rồi vụt tắt, và câu "rất cừ, tiếp tục cố gắng nhé". Đang trượt mà đã nổ thì không nhìn được mình vượt ai |

## Gói `grading`

| Việc | Đã chọn | Vì sao |
|---|---|---|
| Chuyển những gì | Hàm tính sao 2D và 3D, cùng phần huấn luyện và dịch hàm phần thưởng của bài 2D | Máy chủ phải tập lại y hệt thì mới ra cùng số đo, rồi mới ra cùng số sao |
| Hai cửa vào | `grading/lab2d` và `grading/lab3d`, không có cửa chung | Phòng 2D không phải tải SDK của phòng 3D |
| Thay `Math.sin`, `Math.cos` | Thành hàm `shareTrig()`, nơi nào cần thì gọi | Trước đây chỉ có trong Worker của web, máy chấm rất dễ quên |
| Để lại ở web | Bản nháp, thanh trượt làm khó robot, câu nhận xét | Thuộc về giao diện, không ảnh hưởng tới số sao |

## Kiểm thử trường hợp ngoại lệ

| Việc | Đã chọn | Vì sao |
|---|---|---|
| Lỗi tìm thấy mà chưa sửa | Kiểm thử tái hiện đánh dấu `todo`, để cùng nhánh | `docs/11` bảo để nhánh riêng vì CI sẽ hỏng. Có `todo` thì CI không hỏng, mà lần chạy nào cũng nhắc lỗi còn đó |
| Phạm vi | `grader` và `apps/web/tests` | Thêm kiểm thử vào `scoring`, `web/data` hay `grading` là sửa module Chung, phải duyệt trước |
| Thử quyền của code học sinh với máy chấm | Chỉ gửi tín hiệu 0 và chỉ xem tệp có đọc được không | Biết được lỗ hổng mà không tắt máy chấm, không in biến môi trường ra |
| Tin hỏng từ Worker phòng 2D | Dừng huấn luyện và báo "Code gửi ra dữ liệu lạ" | Bỏ qua thì học sinh không biết vì sao kết quả lạ. Vẽ ra thì cả màn trắng |
| Tin giả nhưng đúng khuôn | Cho qua | Sao ở trình duyệt chỉ là sao tạm, máy chủ chấm lại |
| Promise hỏng bị bỏ quên trong bài nộp | Máy chấm bỏ qua, như trình duyệt | Trình duyệt cho 3 sao mà máy chấm đánh trượt thì học sinh mất sao không hiểu vì sao. Kết quả vẫn đo trong mô phỏng nên không ai lợi dụng được |
| Không hoàn thành được bài | Màn "Chưa lưu được bài" ghép từ khung màn kết thúc, có nút Thử lại | Trước đây bấm Hoàn thành bài mà không có gì xảy ra |
| Đã đăng xuất ở tab khác | Mở Đăng nhập ở tab mới, tab đang học giữ nguyên | Chuyển ngay tab này thì mất câu trả lời chưa lưu |
| Lượt trả lời gửi hỏng | Giữ lại, gửi lần lượt ở lần sau. Giữa bài thì không báo | XP tính theo thứ tự các lượt. Báo giữa bài làm học sinh phân tâm mà không làm gì được |
| Bạn khác đăng nhập ở tab khác | API từ chối mọi việc của trang cũ, coi như đã đăng xuất | Câu trả lời và XP không được ghi vào tài khoản của bạn khác. Kiểm ngay lúc ghi, không kiểm trước rồi mới ghi |

## M1: máy chủ và đăng nhập

| Việc | Đã chọn | Vì sao |
|---|---|---|
| Khung API | Hono trên Node | Không kéo theo gói nào, gọi thẳng được trong kiểm thử mà không cần mở cổng |
| Truy vấn | Viết SQL thẳng bằng `postgres` | Lược đồ đã viết sẵn bằng SQL. Thêm một lớp ánh xạ là thêm một nơi phải sửa theo |
| Phiên | Đúng 8 giờ từ lúc đăng nhập, không gia hạn khi dùng | `docs/01` ghi 8 giờ. Máy dùng chung mà tự gia hạn thì phiên bỏ quên sống mãi |
| Bạn sau đăng nhập đè lên | Hủy phiên của bạn trước | Máy trường dùng chung |
| Đếm lần nhập sai | Ghi trước khi so mật khẩu, trong cơ sở dữ liệu | Đếm sau thì gửi 100 lần cùng lúc là lọt cả 100. Đếm trong bộ nhớ thì khởi động lại là mất |
| Tên không có thật | Cũng đếm, cũng khóa, cũng băm một lần | Nếu khác đi thì dò được tên nào có thật |
| Dò mật khẩu cũ ở màn đổi mật khẩu | Đếm riêng với đăng nhập | Kẻ ngồi vào máy bỏ quên không khóa được đường đăng nhập của chủ tài khoản |
| Sai mật khẩu trả mã 400, không phải 401 | `INVALID` | `401` để dành cho "phiên đã hết", web gặp nó thì mời đăng nhập lại |
| Mật khẩu mới | Từ 8 tới 200 ký tự, phải khác mật khẩu cũ | Bắt đổi ở lần đầu mà cho đặt lại y cũ thì vô nghĩa |
| Tài khoản mẫu | Chỉ thêm khi cơ sở dữ liệu chưa có trường nào | Mật khẩu mẫu nằm trong mã nguồn, không được lọt vào nơi có học sinh thật |
| `api` dùng `scoring` | Lấy cấp học theo khối lớp | M2 cũng cần gói này để tính XP |

## M2: tiến độ và XP trên máy chủ

| Việc | Đã chọn | Vì sao |
|---|---|---|
| Nhận ra lượt gửi trùng | Cùng học sinh, bài, câu và giờ trả lời | Web gửi lại y nguyên lô cũ. Không phụ thuộc vào việc web có nhớ khóa hay không |
| `Idempotency-Key` | Nhớ cả câu trả lời, giữ bảy ngày | Chỉ bỏ qua lượt trùng thì lần gửi lại nhận về 0 XP, màn kết thúc báo sai |
| Đồng hồ máy học sinh | Tin trong bảy ngày gần nhất, ngoài khoảng đó dùng giờ máy chủ | Máy trường hay sai giờ. Bảy ngày đủ cho học ở nhà lúc mất mạng |
| Lượt sai cũ hơn tới muộn | XP đã cộng thì giữ | `docs/03`: không lấy lại XP đã cộng |
| Bài đã mở | Xong một bài thì ghi luôn một dòng cho bài sau | `docs/06`: bài đã mở không khóa lại, kể cả khi máy chấm đưa bài trước về 0 sao |
| Nhiều bài cùng mở | Đều có trạng thái `current` | `contracts` chưa có trạng thái riêng. Web chỉ dựa vào `next` để biết bài đang học |
| Bản duyệt | Biến `SHOW_DRAFTS=1` cho hiện chương chưa đủ nội dung và bỏ qua bài chưa có màn | Giống bản duyệt của web. Mặc định tắt, vì bật lên là tự báo xong được bài thực hành |
| Nội dung | `api` đọc bằng `tools/public-content.ts` | Phiên bản nội dung phải trùng từng ký tự với web |
| Nhiều yêu cầu cùng lúc của một học sinh | Làm lần lượt | Hai tab học cùng bài thì XP không bị cộng hai lần |

## M3: web nối máy chủ

| Việc | Đã chọn | Vì sao |
|---|---|---|
| Bản nào dùng máy chủ thật | Bản phát hành và bản mới `may-chu`. Bản dùng thử giữ dữ liệu giả | Chủ dự án xem giao diện mà không phải bật gì. Bản phát hành không mang theo dữ liệu giả |
| Cất trước, gửi sau | Mọi lượt trả lời vào IndexedDB rồi mới gửi | Cất khi gửi hỏng thì đóng tab đúng lúc đang gửi là mất |
| XP lúc mất mạng | Web tự ước lượng để số vẫn nhảy, có mạng thì lấy số của máy chủ | Đứng im thì học sinh tưởng hỏng |
| Hoàn thành bài lúc mất mạng | Báo và cho thử lại, đồng thời tự hoàn thành khi có mạng | Máy chủ mới xét được đã qua bài chưa |
| Nộp bài thực hành lúc mất mạng | Báo để bấm lại, không tự nộp sau | Học sinh cần thấy kết quả ngay. Bài làm còn trong bản nháp |
| Việc bị máy chủ từ chối hẳn | Bỏ khỏi hàng | Giữ lại thì chặn mọi việc phía sau mãi mãi |
| Trang đăng nhập wifi của trường | Coi như mất mạng | Nó trả HTML với mã 200, đọc nhầm là hỏng cả màn |
| Dấu chờ mạng | Biểu tượng ở thanh trên, có chữ khi màn đủ rộng | `docs/05`: màn học không có gì ngoài bài học |
| Nút lớp mẫu ở bản `may-chu` | Web tự đổi sang mật khẩu mẫu của máy chủ | Bấm là vào, không phải gõ. Bản phát hành không có đoạn này |

## M4: máy chấm

| Việc | Đã chọn | Vì sao |
|---|---|---|
| Container cho code học sinh | Mỗi lần chạy một container mới, xong là xóa | Dùng chung thì bài này nhìn thấy hoặc phá được bài kia. Mở một cái mất 0,35 giây, và cái cho lần chạy sau được mở sẵn |
| Bài 2D viết code | Container gửi ra danh sách điểm thưởng, máy chấm huấn luyện lại bằng danh sách đó | `docs/08` cũ định nhận mạng nơ-ron, nhưng mạng thì bịa được. Điểm thưởng vốn do học sinh quyết định nên có bịa cũng không được lợi |
| Kênh với container | JSON theo dòng, tự viết cách ghi `NaN` | `v8.deserialize` không nên dùng với dữ liệu không tin được, và hai phiên bản Node có thể không đọc được của nhau |
| Máy chấm hỏng | Bài về lại hàng, thử tới 5 lần rồi giữ sao tạm | Docker tắt không phải lỗi của học sinh |
| Tiến trình chấm chết | Tiến trình chính trả bài về hàng ngay. Cả máy chết thì sau 5 phút bài tự về | Chỉ dựa vào hạn khóa thì học sinh phải chờ 5 phút |
| XP của sao | Tính vào lúc nộp, không phải lúc chấm | Nộp tối Chủ nhật thì thuộc về tuần cũ, dù máy chấm chậm |
| Bộ đọc khối hỏng | Thử bằng chương trình mẫu trước khi kết luận bài sai | Nếu không, một lần nâng Blockly hỏng sẽ cho cả trường 0 sao mà không ai biết |
| Ảnh container | Không bao giờ tự tải | Ảnh phải do người vận hành chọn và tải sẵn |

## M5: hiện sao chính thức

| Việc | Đã chọn | Vì sao |
|---|---|---|
| Lúc đang chấm | Hiện sao tạm, không bắt chờ | `docs/02`: máy chấm hỏng thì học sinh vẫn học và nộp bài |
| Nơi hỏi kết quả | `web/data`, không gắn với màn | Rời màn Kết quả rồi thì sao và XP ở Lộ trình vẫn phải cập nhật |
| Nhịp hỏi | Sau 2, 5, 10 giây, rồi thưa dần tới mỗi phút | `docs/02`. Máy chấm tắt cả buổi thì cũng không gọi dồn |
| Sao đổi | Bỏ danh sách số đo, thay bằng câu nói vì sao | Các số đó là của máy học sinh, để cạnh số sao mới thì mâu thuẫn |
| Còn 0 sao khi đang ở màn kết thúc | Quay về màn Kết quả | "Xong bài rồi!" không còn đúng |
| Màn lên hạng | Chỉ xét khi đã chấm xong | XP chưa chấm thì chưa có trong bảng, trừ đi sẽ ra một hạng cũ không có thật |
| Máy chấm chịu thua (`failed`) | Giữ sao tạm, không báo gì | Không phải lỗi của học sinh |
| Bản dùng thử | Lần hỏi đầu báo đã chấm xong với đúng số sao | Để xem được dòng Đang chấm lại mà không cần máy chủ |

## M3b: đặt mật khẩu lần đầu

| Việc | Đã chọn | Vì sao |
|---|---|---|
| Chặn ở đâu | Cả màn lẫn API | Chỉ chặn ở màn thì gọi thẳng API là lách được |
| Hỏi lại mật khẩu được phát | Vừa đăng nhập thì không, tải lại trang thì có | Học sinh lớp 5 vừa gõ xong mà phải gõ lần nữa thì dễ nản. Web chỉ nhớ trong trang, không cất vào bộ nhớ trình duyệt |
| Nhập hai lần | Có | Gõ nhầm là phải nhờ thầy cô đặt lại |
| Nút đăng xuất | "Không phải Hà My? Đăng xuất" | Lấy nhầm tờ giấy của bạn thì phải biết trước khi đặt mật khẩu |
| Chỗ đặt mã | `web/screens/login`, `web/app` đưa nó ra trước mọi màn | Đổi xong thì địa chỉ đang mở hiện ra luôn |
| Mật khẩu ở bản dùng thử | Quản lý như máy chủ thật, chỉ cất mã băm. Ba nút lớp mẫu vào thẳng, không cần mật khẩu | Trước đây nhận mọi mật khẩu, nên chủ dự án thử đổi mật khẩu mà thấy như không đổi được |

## Ôn chương

| Việc | Đã chọn | Vì sao |
|---|---|---|
| Mở chương sau | Nộp đủ 8 câu là mở, không cần đủ điểm | Chủ dự án chốt ngày 2026-12-29. Điểm chương đã cho thấy học tốt hay chưa |
| Lớp 5 | Máy chủ không gửi số câu đúng, chỉ gửi lời nhận xét | Chủ dự án chốt ngày 2026-12-29. Có số câu đúng và số sao là tính ra được điểm |
| Xáo lựa chọn | Tính ra từ mã lần ôn và mã câu, không lưu thứ tự | Quay lại lúc nào cũng ra đúng thứ tự cũ. Cơ sở dữ liệu giữ câu trả lời theo thứ tự gốc nên giáo viên thống kê được |
| Gửi lại câu trả lời khác | Trả kết quả của lần đầu, không báo lỗi | Mạng chập chờn làm web gửi hai lần. Báo lỗi thì học sinh kẹt giữa bài |
| Bài yếu | Tính cả câu bỏ qua ở lần đầu | `docs/06` chỉ nói sai và xem gợi ý, nhưng bấm Em chưa biết cũng là chưa biết |
| Ngân hàng vừa bỏ một câu của lần ôn dở | Xóa lần ôn dở, mở lần mới | Không xét được câu đã bỏ. Giữ lại thì học sinh không bao giờ nộp được |
| "Em nên xem lại" | Có, chủ dự án duyệt ngày 2026-12-29 | Biết điểm mà không biết sửa ở đâu thì điểm không giúp gì |
| Ôn chương lúc mất mạng | Báo và cho thử lại, không cho làm tiếp | Đáp án chỉ có ở máy chủ. Muốn chấm trong máy thì phải gửi đáp án xuống trước |
| Câu ôn ở bản dùng thử | Mượn câu của bài lý thuyết, không phải câu trong ngân hàng | Ngân hàng không được có trong bất kỳ bản dựng nào của web. Muốn xem câu thật thì dùng bản `may-chu` |
| Sau màn điểm chương | Về thẳng Lộ trình, không qua màn XP | Ôn chương chưa có XP. Màn đó sẽ nói "đã có XP cho bài này", là sai |
| Ôn lại kém hơn lần trước | Ghi cả hai số: lần này và lần tốt nhất | Chỉ hiện lần tốt nhất thì học sinh tưởng bài vừa làm bị mất |
| Nút "Ôn lần nữa để nâng điểm" | Đổi thành "Ôn chương lần nữa" khi đã đúng cả 8 câu, và với lớp 5 | Phần ôn đã trọn điểm thì ôn nữa không nâng được. Lớp 5 không thấy chữ điểm |

## Kiểm định policy

| Việc | Đã chọn | Vì sao |
|---|---|---|
| Đáp án câu "Policy này yếu nhất ở điểm nào?" | Chỉ nằm ở máy chủ | Chủ dự án chốt ngày 2026-12-29. Câu này tính sao |
| Gói `walk-default` | Đo lại bằng `tools/verify-policy.ts`, `verify.json` giữ nguyên từng số | Hình cũ chép lưới robot bị thủng ở đùi, gối và cổ chân |
| Ngưỡng ngã | Mức đầu tiên mà robot ngã quá nửa số lần | Chủ dự án chốt ngày 2026-12-29. Tính từ lần ngã đầu tiên thì một lần xui trên mười cũng thành ngưỡng |
| Nơi giấu đáp án | Lọc lúc phát nội dung, tệp soạn bài giữ nguyên | Người soạn vẫn thấy câu hỏi và đáp án ở một chỗ. `find-leaks.ts` canh mọi bản dựng |
| Nơi chấm | API chấm ngay lúc nộp | Chỉ so số, không chạy code học sinh, nên không cần container hay hàng đợi |
| Viết kết luận khi chưa đủ hai sao | Không đưa cho thầy cô, báo cho học sinh biết | Sao cộng dồn nên chấm cũng không thêm được gì |
| Đang chờ thầy cô chấm | Điểm chương không ghi là điểm tạm | Có thể chờ nhiều ngày. Web cũng sẽ hỏi máy chủ mãi |
| Chọn mức ngã ở đâu | Ngay ở từng hàng của bảng, chỉ hiện từ câu 2 | Chủ dự án duyệt ảnh ngày 2026-12-29. Không phải nhìn qua lại giữa bảng và dải đáy |
| Có thêm lựa chọn "Không ngã" | Có, ở mọi hàng | Gói policy sau này có thể có điều kiện không bao giờ ngã |
| Bản dùng thử chấm thế nào | Suy ra điều kiện ngã sớm nhất từ bảng số liệu | Bản nào của web cũng không được mang đáp án. Lời giải thích vì vậy khác bản thật |

## Học sinh mới, Robot của em, Playground

Chủ dự án trả lời phỏng vấn ngày 2026-12-29.

| Việc | Đã chọn | Vì sao |
|---|---|---|
| Thứ tự | Chào mới và hướng dẫn, rồi Robot của em, rồi Playground | Slide Playground ghi "Sắp mở", có thật thì thay hình |
| Độ dài phần chào | Khoảng 12 slide, mỗi chương một slide | 18 tới 20 slide thì nhiều em bỏ giữa chừng |
| Clip robot thật | Trích ngắn từ báo, ghi nguồn | Chủ dự án chọn, đã biết ghi nguồn không thay cho xin phép. Kèm danh sách nguồn để xin phép hoặc thay trước khi phát hành |
| Mũi tên hướng dẫn | Mũi tên to hoạt hình đơn giản | Chủ dự án chọn |
| Policy trong Playground | Trước mắt nạp policy có sẵn. Mục tiêu là học sinh tự train trên máy chủ | Đổi hướng so với "học sinh không nộp policy" ở `docs/01`. Vẫn chưa có chỗ tải tệp policy lên |
| So sánh hai policy | Khóa, chờ hai policy khác nhau | Cùng một policy thì kết quả giống hệt nhau |
| Xếp hạng | Trong một lớp. Đợt đầu là dữ liệu mẫu | Bảng mẫu phải ghi rõ là mẫu, để học sinh không tưởng là bạn thật |
| Lớp 5 | Thấy số đo của robot và hạng | Là số đo của robot, không phải điểm học tập |
| Playground và phần học | Tách hẳn: trò chơi riêng, bộ mô phỏng riêng, không ghép khối, không viết code | Nằm ngoài phạm vi học tập. Sửa SDK bài học thì bài học dễ hỏng theo |
| Clip báo chí trong bản demo | Cứ dùng, sửa sau | Chủ dự án tự chịu rủi ro. Danh sách nguồn vẫn phải có để thay về sau |
| Phim MyBimanual | Dùng phim mô phỏng | Chưa có phim robot thật |
| Trang trí robot | Bạn cùng lớp thấy hết, kể cả nét vẽ | Giáo viên thấy robot khi xem bài nộp và nhắc nhở. Để sau, làm cùng phần giáo viên |
| Xưng hô trong phần chào | Lớp 5 và THCS là "em", THPT là "bạn" | Theo quy tắc xưng hô đã chốt, không dùng "bé" |
| Nhớ em nào đã xem phần chào | Ở tài khoản trên máy chủ, cột `users.seen` | Máy trường dùng chung, nhớ trong trình duyệt thì bạn sau không được xem |
| Học sinh mẫu | Coi như đã xem | Bấm nút lớp mẫu là thấy ngay web. Muốn xem thì đăng nhập bằng mật khẩu `lan-dau`, hoặc mở `/chao` |
| Phim của slide chương | Quay từ chính bài học, mỗi chương hai bản tối và sáng | Đúng thứ học sinh sẽ gặp. Đổi giao diện bài học thì chạy lại `welcome-films.ts` |
| Cách vẽ lên robot | Chiếu từng tam giác theo sáu hướng, mỗi hướng một ô trong ảnh | Lưới robot không có tọa độ ảnh. Cách này không phải dựng lại mô hình, và dùng được khi đổi robot |
| Lưu bộ trang trí | Lưu màu, món đồ, chỗ dán và đường cọ, không lưu ảnh | Vài KB mỗi robot. Màn nào có robot cũng vẽ lại được, kể cả Playground |
| Chuyển qua lại hai robot | Dựng cả hai một lần rồi giữ trong bộ nhớ, robot kia dựng sẵn lúc máy rảnh, kèm luôn đồ trang trí | Chủ dự án thấy khựng khi chuyển. Trước mất tới 363 ms và tải lại 2 tệp, giờ khoảng 50 ms và không tải gì |
| Chạm vào khung 3D lúc robot đang diễn | Động tác luôn chạy hết. Vẫn xoay, tô, dán, thay đồ được, riêng cọ vẽ chờ diễn xong | Chủ dự án thấy bấm vào là robot dừng ngang. Cọ vẽ trên robot đang đi thì nét bị lệch |
| Mô hình robot cho phần trang trí | Đóng gói sẵn từ SDK thành hai tệp nhị phân, 0,5 MB và 1 MB | Không phải tải bộ mô phỏng chỉ để ngắm robot. Có kiểm thử báo khi SDK đổi mô hình |
| `web/lab3d` có dùng chung phần vẽ mới không | Không, giữ nguyên | Phòng thực hành vẽ theo bộ mô phỏng, phần trang trí vẽ theo động tác mẫu. Tách ra thì phòng thực hành không bị ảnh hưởng |
| Biểu tượng trong màn Robot của em | Hình vẽ riêng thay cho emoji ở bản mẫu | Emoji mỗi máy một kiểu |
| Đường vào phần trang trí robot | Chỉ ở Playground, hiện khi vào lần đầu. Phần học và cuối phần hướng dẫn không mời trang trí | Chủ dự án chọn ngày 2026-12-29: vừa trang trí robot xong mà vào bài lý thuyết thì học sinh dễ hụt hẫng |
| Mục Playground khi chưa có phần chơi | Mở thẳng màn trang trí robot, lần nào cũng vậy | Đã có thứ để chơi ngay. P3 làm màn chọn robot thì chỉ lần đầu mới qua màn này |
| Thanh trên ở điện thoại | Bỏ logo từ 480 px trở xuống. Dưới 375 px bỏ thêm nút đổi nền | Thêm mục Playground thì không đủ chỗ. Trang chủ dẫn về cùng chỗ với logo, đổi nền vẫn có trong Tài khoản |
| Thoát khi chưa lưu | Tự lưu rồi thoát. Mất mạng thì ở lại và báo, bấm lần nữa mới bỏ | Không để học sinh mất công trang trí |
| Chạy policy của Playground bằng gì | onnxruntime-web, như phòng 3D | Policy nào xuất ra ONNX cũng chạy được, kể cả policy học sinh tự train sau này. Học sinh đã mở phòng 3D thì không phải tải lại |
| Mô hình robot của Playground | Chép từ kho train, bỏ lưới và cảm biến, còn 8 tới 10 KB | Hình va chạm chỉ là khối đơn giản. Lưới chỉ để vẽ, và đã có ở `web/scene3d` |
| Lấy gì làm chuẩn cho bộ mô phỏng mới | Một lượt ghi từ mã Python gốc, so từng 20 ms | So trung bình thì lỗi nhỏ như sai thứ tự đầu vào hay lệch một nhịp vẫn lọt |
| Thi chạy dài 8 m, không phải 4 m như bản mẫu | Policy đi bộ chạy trong `game/sim` đạt tới 1,6 m/s, phòng 3D thì chặn ở 0,5 | Một ván vẫn 7 tới 10 giây như bản mẫu, mà robot chạy nhanh thật |
| Tốc độ thi chạy | Giữ nút thì tăng dần tới 2,6 m/s, vượt xa mức an toàn | Đo mười lượt mỗi mức: 1,6 hiếm khi ngã, 1,9 ngã một nửa, 2,6 luôn ngã. Có chỗ để liều thì mới là trò chơi |
| Ra ngoài đường chạy | Thua ván đó | Robot tự lệch đường. Không tính thì không cần bẻ lái |
| Bản phát hành cho trường | Playground có đủ bốn trò, không có bảng xếp hạng và hạng | Bảng mới có dữ liệu mẫu, học sinh thật dễ tưởng là bạn mình |
| Chuyển sang tab khác giữa ván | Trò dừng, quay lại thì chạy tiếp | Trình duyệt ngừng vẽ tab ẩn, mà đồng hồ vẫn chạy thì học sinh bị thua oan |
| Leo dốc, địa hình, sân bóng | Mở cả ba, dùng policy đi bộ có sẵn | Đo được: leo 10° gần như chắc, 13° phải giữ đúng tốc độ, 16° chưa lượt nào lên. Gồ ghề 2 cm vẫn vững, 4 cm ngã một nửa. Đẩy được bóng 300 g vào khung |
| Chỗ đặt bóng | Lệch 20 cm sang bên | Đặt gần giữa thì chỉ cần giữ nút chạy là bóng vào sau 4,3 giây, không cần lái |
| Đường gồ ghề và chỗ đặt bóng | Lần nào cũng như nhau | Kết quả mới so được với nhau |
| Vượt địa hình mà ngã | Vẫn tính quãng đã đi | Đường càng xa càng khó nên ai cũng sẽ ngã. Trò này đo xem đi được bao xa |
| Phải lắp robot trước khi trang trí và chơi | Mọi học sinh lắp một lần, kể cả em đã trang trí rồi. Đồ trang trí giữ nguyên | Chủ dự án duyệt ngày 2026-12-29. Có lắp thì mới hiểu robot gồm những gì |
| Nhớ đã lắp xong ở đâu | Ở tài khoản, dùng chung cột `users.seen` với giá trị `build`. Phần lắp dở nằm trong máy | Máy trường dùng chung. Không phải thêm cột hay API mới |
| Học sinh lắp mấy khối | Năm khối của chân trái, chân phải tự lắp theo | Chủ dự án duyệt ngày 2026-12-29. Mười lần kéo giống nhau thì lớp 5 dễ nản |
| Chữ trên chỗ trống của mạch | Ghi việc cần làm, như "Đo độ nghiêng" | Ghi luôn tên khối thì chỉ là ghép chữ với chữ |
| Thiếu nhiều thứ cùng lúc | Lời giải thích nói nguyên nhân chính, rồi kể đủ khối còn thiếu | Học sinh sửa một lần là xong, không phải thử từng khối |
| Thiếu công tắc mà pin 72 V | Không nổ, chỉ báo điện không vào được | Điện chưa qua công tắc thì chưa tới khối nào |
| Vật liệu vỏ và loại pin | Vỏ: nhựa ABS in 3D. Pin: lithium-ion 36 V, 5 Ah | Chủ dự án cho biết ngày 2026-12-29. Pin 12 V và 72 V chỉ để thử cho biết nên không ghi dung lượng |
| Cân nặng, điện áp động cơ | Lấy từ bài của OpenELab, ghi nguồn trong `parts.ts` | Chưa đối chiếu với tài liệu của hãng |
| Bản vẽ | Chiếu từ chính lưới 3D, vẽ một lần thành ảnh lúc tải | Lúc nào cũng khớp với robot, đổi mô hình không phải vẽ lại |
| Gợi ý chỗ lắp vỏ | Bỏ viền xanh. Lắp sai thoải mái, bấm Kiểm tra mới báo | Chủ dự án yêu cầu ngày 2026-12-29: phải để học sinh tự tìm |
| Khối hút vào chỗ sai cũng kêu như chỗ đúng | Có | Kêu khác nhau thì học sinh dò bằng tai, không cần nghĩ |
| Độ cao treo trên giá | Bàn chân cách sàn 6 cm | Đo: rơi từ 2 tới 8 cm policy đều đứng vững. 6 cm thì mắt thấy rõ là đang treo |
| Thả robot mất điện | Gối gập sẵn 0,08 rad | Chân thẳng tuyệt đối thì robot chống như cây gậy rồi lộn ngược, trông không thật |
| Sàn nhấp nháy khi robot đi | Gộp gạch, bóng và phần mờ xa vào một tấm, tấm trôi liên tục còn hoa văn trôi ngược lại | Trước đây hai lớp chồng nhau giành chỗ. Đo lại: hai khung hình liền nhau lệch 0 trên 255 |
| Tắt điện khi robot đã đi xa | Dời cả sàn lẫn robot về gốc đúng chẵn ô gạch rồi mới nhấc lên giá | Sàn lặp lại từng ô nên mắt không thấy, giá không phải chạy đi tìm robot |
| Hai chỗ gắn ở hông sát nhau | Thả quanh hông trái thì ưu tiên chỗ đúng của khối đó | Đo: trên màn hai chỗ chồng vùng hút lên nhau, thả đúng vùng vẫn hay vào nhầm. Đó không phải là điều học sinh cần học |
| Lưới và chỗ gắn động cơ | Lấy từ kho `mybipedal_rl_lab`, giảm còn 2.600 tam giác mỗi loại, tệp 70 KB. Đóng gói bằng `game/build/tools/motors.py` | Là lưới CAD thật của đúng robot 10 khớp, nên lắp vào là nằm trọn trong vỏ |
| Học sinh lắp động cơ thế nào | Là mảnh rời như khối vỏ, không bắt lắp trước hay sau | Chủ dự án yêu cầu ngày 2026-12-29. Bắt thứ tự thì phải gỡ cả chân ra mới sửa được một động cơ |
| Thẻ khối vỏ không ghi tên động cơ | Chỉ ghi khớp đó cần loại khỏe nhất, khỏe vừa hay nhỏ nhẹ | Ghi tên thì chỉ còn là ghép chữ với chữ. Đây là chỗ học sinh nối lực xoay với việc của khớp |
| Cẳng chân mang mấy động cơ | Hai: gối và cổ chân | Theo xml của `mybipedal_rl_lab`. Trước đây đang chờ hỏi chủ dự án |
| Lúc đang tải phần lắp robot | Không vẽ khung 3D, và ẩn hẳn 188 đốm lửa khói khi chưa cháy | Đo trên máy không có card đồ họa: trước quá 50 giây chưa tải xong, sau còn 2,5 giây và 17 ms mỗi khung |
| Khi nào Playground mở | Xong mọi bài đang hiện trong lộ trình, kể cả bài ôn và kiểm định. Chương bị ẩn thì không tính | Chủ dự án yêu cầu ngày 2026-12-29: học hết trước đã. Số sao không xét, xong bài là được |
| Khóa Playground ở đâu | Chỉ ở web | Playground không có điểm hay dữ liệu gì ở máy chủ để bảo vệ |
| Nhớ đã mời vào chơi | Dùng chung cột `users.seen` với giá trị `playground` | Máy trường dùng chung. Không phải thêm cột |
| Bài học của tài khoản demo | Ba bài: lý thuyết chương 1, ghép khối hoặc viết code, rồi chọn huấn luyện 2D hoặc thử robot 3D. Xong thì các bài khác được tính là xong | Chủ dự án yêu cầu ngày 2026-12-29 rút từ bốn còn ba cho buổi giới thiệu ngắn. Chỉ có ở bản dùng thử, máy chủ thật không biết các tài khoản này |
| Bấm nút demo | Xóa tiến độ, robot và phần lắp dở của đúng học sinh demo đó | Buổi sau luôn bắt đầu như nhau. Học sinh mẫu khác không bị đụng tới |
| Chủ đề của bài nằm ở đâu | Bảng riêng trong `web/screens/home` | Chỉ Trang chủ dùng. Đưa vào nội dung thì phải sửa khuôn bài học và cả ba bộ nội dung |
| Chuyển động của màn chờ Playground | Chỉ dùng transform | Trang chính bận dựng 3D thì card đồ họa vẫn tự chạy, robot không khựng. Trước đây dùng background-position và biến CSS nên đứng hình theo |
| Lúc nào kêu tách khi lắp pin | Khi pin trượt được chín phần mười thời gian, máy quay còn ở sau lưng | Chủ dự án yêu cầu ngày 2026-12-29. Đoạn cuối pin gần như đứng yên, đợi hết đường trượt thì tai nghe trễ hơn mắt |
| Bàn tay làm mẫu kéo thả hiện lúc nào | Mỗi lần mở bàn lắp vỏ hay lắp mạch mà chưa lắp khối nào. Lặp mãi, bấm vào màn hình mới dừng, rê chuột thì không | Chủ dự án yêu cầu ngày 2026-12-29. Đã lắp dở thì học sinh biết kéo rồi |
| Bàn tay thả khối vỏ ở đâu | Dưới thân robot, không trỏ vào khớp nào. Bàn mạch thì thả công tắc đúng chỗ của nó | Bàn vỏ phải để học sinh tự tìm chỗ. Bàn mạch có chữ ghi sẵn việc của từng chỗ, một khối làm mẫu không lộ gì thêm |
| Gợi ý ở bài thực hành có trừ sao hay XP không | Không | Chủ dự án chọn ngày 2026-12-29. Sao do kết quả chạy quyết định, và gợi ý không phải lời giải |
| Gợi ý nằm ở đâu | Trường `hints` trong tệp bài, bắt buộc đúng hai câu | Người soạn bài sửa được mà không đụng mã. SDK không có sẵn gợi ý |
| Nút Qua bài | Bài được tính là xong mà không có sao | Đi giới thiệu chỉ cần đi tiếp. Máy chủ thật không có tài khoản demo nên không ai qua bài kiểu này được |
| Màn hẹp dưới 370 px trong phòng thực hành | Ẩn nút đổi nền, nhường chỗ cho bóng đèn | Đổi nền còn có ở Tài khoản và mọi màn khác |
| Học xong bài rồi bấm Quay lại | Về màn trước khi vào bài | Chủ dự án chọn ngày 2026-12-29. Trước đây rơi lại vào bài vừa xong, tải lại từ đầu, rồi kẹt ở hộp hỏi Thoát |
| Biết bên dưới là trang nào bằng cách nào | Đọc danh sách trang của trình duyệt (Navigation API) | Không phải tự ghi sổ. Trình duyệt cũ không có thì vẫn không rơi vào bài, chỉ có thể thừa một trang trùng |
| Rời màn trang trí bằng nút Quay lại | Tự lưu ngầm. Mất mạng đúng lúc đó thì không báo được | Bấm X đã tự lưu từ trước. Không lưu thì mất công học sinh |
| Mã động cơ trên bản vẽ | Ghi cho chân trái ở cả ba cấp, chân phải thì không | Chủ dự án yêu cầu ngày 2026-12-30, thay cho cách cũ là để học sinh tự so. Chân phải tự lắp theo nên không cần |
| Bấm mũi tên đổi robot giữa lúc đang quay | Đưa ngay về đúng chỗ rồi quay tiếp | Bấm dồn không bị kẹt giữa chừng, và chỗ tô luôn trúng |
| Tiếng vỗ tay | Bản thu thật, phạm vi công cộng, cắt còn 2,2 giây và phát một giây | Chủ dự án nghe bản giả lập rồi bỏ. Đây là tệp âm thanh duy nhất, mọi tiếng khác vẫn tạo bằng mã |
| Tải tiếng vỗ tay lúc nào | Từ tiếng đầu tiên của phiên học. Chưa kịp thì im | Không làm chậm lúc mở trang, và không vỗ tay muộn |
| Tắt âm thanh | Phần lắp robot, trang trí và Playground tắt chung một chỗ, ở cửa vào Playground | Trước đây các phần đó vẫn kêu dù đã tắt trong Tài khoản |
| Tiếng tiếp đất | Trọng tài báo khi cả hai chân đã rời đất từ 0,12 giây rồi chạm lại | Đo: khớp đúng nhịp mô phỏng lúc chân chạm đất. Bước đi thường thì chân không rời đất lâu tới vậy |
| Đặt bản demo ở đâu | Cloudflare Pages, tải thư mục lên bằng tay | Chủ dự án duyệt ngày 2026-12-30. Trang tĩnh, miễn phí. Kho chưa ở trên GitHub nên chưa tự triển khai được |
| Tệp `_headers` | Vite tự sinh từ ba chuỗi CSP có sẵn, chỉ ở bản duyệt | Một chỗ khai báo thì không lệch. Đã đi trọn demo trên bản giả lập của Cloudflare, không lỗi nào |
| Vỗ tay ở đâu | Chỉ khi lên hạng, và khẽ sau nhạc của bài ôn chương | Chủ dự án yêu cầu ngày 2026-12-30. Robot đứng vững và kỷ lục Playground trở lại tiếng chuông |
| Đổi robot ở màn trang trí | Trượt ngang, bỏ hiệu ứng quay | Chủ dự án yêu cầu ngày 2026-12-30 |
| Tiếng khớp của chân phải tự lắp | Kêu lúc khối bay tới nơi, trước đây kêu lúc bắt đầu bay | Đo nhịp thì thấy sớm 0,4 giây |
| Hộp mời vào chơi ở Lộ trình | Chờ 3,2 giây | Trước đây 1,5 giây, che mất lúc sao rơi và bài mới sáng lên |
| Gửi góp ý bằng gì | Mã trên Cloudflare, chỉ gửi được tới đúng một địa chỉ đã khóa trong cấu hình | Miễn phí, không qua bên thứ ba, địa chỉ email không lộ ra trang |
| Góp ý ở bản có máy chủ thật | Chưa có, nút không hiện | Máy chủ thật chưa có đường nhận thư. Làm cùng gói triển khai |
| Tiếng xẹt của khối lệnh | Kêu theo quãng đường kéo, mỗi 34 px một tiếng, cách nhau ít nhất 75 ms | Kêu theo thời gian thì giữ yên tay vẫn xẹt. Mở lại bản nháp hay nạp chương trình mẫu thì im, vì không phải tay học sinh làm |
| iPhone không mở được bộ mô phỏng | Hạ trần bộ nhớ dùng chung của bộ chạy policy từ 4 GB xuống 64 MB, ở Worker của Playground và của phòng 3D | iPhone từ chối mức 4 GB, [lỗi 255103 của WebKit](https://bugs.webkit.org/show_bug.cgi?id=255103). Đo rồi: năm policy cùng mở chỉ dùng 19 MB. Máy tính không từ chối, nên `iphone.test.ts` đóng giả. Chủ dự án duyệt sửa `game/sim` ngày 2026-12-30 |
| Báo lỗi khi Playground không mở được | Hết bộ nhớ thì nói là hết bộ nhớ, và luôn kèm mã lỗi | Trước đây lỗi nào cũng bảo kiểm tra mạng, nên không ai biết vì sao hỏng |
| Tiếng lên hạng | Bỏ vỗ tay, trở lại đúng hai nốt "ting ting" của bản đầu | Chủ dự án yêu cầu ngày 2026-12-30. Vỗ tay chỉ còn ở bài ôn chương |
| Biểu tượng trên thẻ trình duyệt | Chữ M theo nét Space Grotesk, thay hình robot | Chủ dự án chọn ngày 2026-12-30. Chỉ là hình vẽ, web không tải phông này. Logo trong trang và phông tên web giữ nguyên, vì chủ dự án chưa duyệt sửa `ui` |
| Nhả phím lúc ván bắt đầu | Nhả ngay cùng lúc màn đổi, trước đây muộn một nhịp | Trên máy chậm, phím hay nút bấm đúng lúc ván bắt đầu bị nhả mất. Kiểm thử hỏng hai lần liền mới lộ ra |
| Kiểm thử đo thời gian thật: `sync.test.ts`, `lab2d.test.ts` | Chạy lần lượt sau các kiểm thử trình duyệt khác, không chạy chung. Ngưỡng giữ nguyên | Máy đang bận thì đo sai |
| Tải lại `/playground` thì iPhone hỏi tải tệp về | Bản demo có sẵn một tệp HTML cho từng địa chỉ | Đăng kiểu kéo thả thì Cloudflare không biết đây là web một trang, trả về trang rỗng không ghi kiểu. Đã tái hiện trên bản giả lập. Có tệp thật thì đăng ở đâu cũng mở được |
| Cần gạt hết cỡ thì nhanh bao nhiêu | Playground: tiến 1,4, lùi 0,6, ngang 0,5 m/s. Xưởng: 0,6, 0,4, 0,4 | Đo mười lượt mỗi kiểu, vừa chạy vừa rẽ hoặc đi ngang hết cỡ: không lần nào ngã. Nút giữ để chạy vẫn lên được 2,6 m/s như cũ, vì nhanh quá thì ngã là luật của trò |
| Đi ngang chậm nhất 0,3 m/s | Lệnh nhỏ hơn thì đưa lên 0,3 | Đo: dưới mức đó policy đứng tại chỗ |
| Quay nhanh hơn | Playground: đứng yên quay tới 1,2 rad/s, đang đi 0,8, trước là 0,6 ở mọi tốc độ. Xưởng 1,4, trước là 0,8 | Quay 1,0 lúc đang đi thì trò Sân bóng khó hẳn: người chơi giả từ hơn nửa số ván có bàn xuống còn vài bàn. Bẻ lái giật cục thì dễ ngã nên lệnh quay tăng dần |
| Nút X Y A B | Vẽ sẵn, bấm thì nhắn là để dành | Chủ dự án muốn dành cho đổi trạng thái và đổi policy sau này |
| Lắp vỏ xong | Kiểm tra đạt là khóa, không tháo ra được nữa, kể cả khi quay lại từ bước lắp mạch | Chủ dự án yêu cầu ngày 2026-12-30: lỡ tay tháo lúc chân phải đang tự lắp thì hiệu ứng dừng giữa chừng. Muốn lắp lại thì có nút Tháo ra lắp lại từ đầu |
| Lùi quá vạch xuất phát 1,5 mét | Tính là ra ngoài đường | Giờ robot biết lùi, không chặn thì đi mãi khỏi sân |
| iPhone tràn màn hình | Lớp mời vuốt lên, và thêm được vào Màn hình chính | Safari trên iPhone không có lệnh tràn màn cho trang web. Chưa thử trên iPhone thật |
| Thu hình trong bài lý thuyết | Đo chỗ trống rồi mới thu, `useFit.ts` | Làm bằng CSS thuần thì câu có thanh kéo bị chữ đè lên lựa chọn |
| Xưởng lắp ráp trên điện thoại | Một khung 3D ra hết màn, khay và nút nổi lên trên | Chủ dự án yêu cầu ngày 2026-12-30: chia ba vùng thì khung 3D quá nhỏ, ngón tay che hết chỗ lắp |
| Mảnh đang cầm bằng ngón tay | Nằm cao hơn ngón tay 70 px | Cùng lý do. Nhấc dần lên theo quãng kéo để mảnh không nhảy. Dùng chuột thì vẫn nằm ngay dưới con trỏ |
| Xoay góc nhìn ở phòng 3D của bài học | Chỉ xoay bằng khối vuông x, y, z, bỏ kéo thẳng trên robot, ở mọi cỡ màn | Chủ dự án yêu cầu ngày 2026-12-30: chạm vào khung robot lúc cuộn trang rất khó chịu |
| Khung robot trên điện thoại | Nằm trên cùng và dính lại khi cuộn. Tay nắm kéo xuống thì thu khung lập trình và mở rộng khung robot | Bản đầu làm ngược: cuốn khung robot lên. Chủ dự án nói lại ngày 2026-12-30: muốn xem robot cho rộng |
| Thanh trên cùng bị khóa ngoài màn trên iPhone | Tắt việc tự phóng to khi chạm ô chữ, về đầu trang khi sang màn học, và ghim thanh trên cùng | Chưa tái hiện được trên máy này, vì Chrome không tự phóng to. Đây là hai lý do có thật của Safari khớp với mô tả, và ghim thanh thì đúng trong mọi trường hợp |
| Cột khối vẽ đè lên khung robot khi cuộn | Khung lập trình có lớp vẽ riêng | Blockly đặt cột khối ở lớp 20, cao hơn khung robot đang dính |
| Chạy chưa đạt cũng cuộn tới dải kết quả | Có | Lời nhận xét vì sao chưa đạt nằm ở đó, trước đây phải tự cuộn mới thấy |
| Tên web thay logo | Space Grotesk 700, 24 px ở thanh trên, 38 px ở màn đăng nhập. Chữ khác vẫn là Be Vietnam Pro | Chủ dự án yêu cầu và duyệt sửa `ui` ngày 2026-12-30. Chỉ tải một độ đậm, bộ chữ Latin |
| Các mốc thu gọn của thanh trên | 1100, 930 và 580 px, trước là 1040, 810 và 480 | Tên web rộng hơn hình logo cũ. Đo từ 481 tới 1400 px với chuỗi 365 ngày và tên lớp dài: không chỗ nào tràn |
| Gửi góp ý khi chưa có tên miền | Cloudflare chuyển cho một đoạn mã nhỏ trong tài khoản Google của chủ dự án, đoạn đó gửi thư. Không lưu góp ý ở đâu | Cloudflare chỉ cho gửi thư từ một tên miền trong tài khoản. Chủ dự án chưa có tên miền và chọn chỉ gửi thư, ngày 2026-12-30. Đoạn mã Google chỉ gửi được tới đúng một địa chỉ |
| Máy chủ thật cho đợt dùng thử | Chưa đăng, dùng bản demo | Máy chủ cần PostgreSQL và Docker để chấm bài, Cloudflare Workers không chạy được. Vài người dùng thử thì bản demo là đủ, mỗi người có dữ liệu riêng trong trình duyệt |
