# 5. UI và UX

Ảnh trong `reference/ui/man-hinh` là đích. Tên tệp cho biết màn, cấp học và nền: `lo-trinh-thcs-sang.webp`. Số đo dưới đây tính ở khung rộng 1280 px. `reference/ui/ma-nguon-mau` là mã của các màn mẫu, chỉ để đọc số đo và câu chữ.

## Nguyên tắc

1. Mỗi màn có một việc chính và một nút chính.
2. Phản hồi hiện ngay tại chỗ, ở dải dưới cùng, không dùng hộp thoại che màn hình.
3. Sai là chuyện bình thường: màu cam ấm, không dùng màu đỏ báo lỗi, không trừ điểm. Sai thì chỉ có tiếng bụp mềm, trầm, không giật mình. Đúng thì có tiếng chuông ngắn.
4. Màu có nghĩa. Một đại lượng hoặc một chương giữ một màu ở mọi nơi.
5. Trong bài lý thuyết, các lựa chọn luôn trung tính. Màu không được gợi ra đáp án.
6. Hình dạng, chữ và màu phải là của MyBiRobot. Bố cục có tham khảo Brilliant, nhưng không dùng logo, phông, hình vẽ, bảng màu hay câu chữ của họ.

## Màu

Dùng `reference/ui/tokens.css`. Không viết mã màu trực tiếp trong thành phần.

**Nền tối là mặc định** và chỉ có một màu thương hiệu xanh ngọc, cộng cam cho lực và vàng cho sao.

**Nền sáng có thêm các nhóm màu sau:**

| Nhóm | Màu | Dùng ở đâu |
|---|---|---|
| Chương | 1 xanh ngọc, 2 xanh dương, 3 tím, 4 hồng, 5 cam. Chương 6 quay lại 1 | Thẻ bài đang học, ô chứa hình của chương, dòng bài, đoạn tương ứng trên thanh tiến độ, tiêu đề chương và đường nối ở Lộ trình |
| Loại bài | Tất cả xanh ngọc, Lý thuyết xanh dương, 2D tím, 3D cam | Nút lọc ở Trang chủ |
| Đại lượng | Lực cam, khoảng cách xanh dương, mô-men tím | Hình tương tác, công thức, thanh kéo, thanh mô-men |
| Khối lệnh | Khởi động xanh lá, đi xanh dương, xoay tím | Phòng 3D |
| Phần thưởng | Hướng lên xanh dương, quay nhanh tím, dùng lực cam | Thanh trượt và thẻ ở bài con lắc |
| Kiểm định | Xanh lá từ 9 lần, vàng từ 1 đến 8, đỏ nhạt 0 lần | Bảng kiểm định |

Cách làm: đặt `data-hue="2"` lên thẻ bao của chương, bên trong dùng `--hue`, `--hue-tint`, `--hue-text`. Ở nền tối, các biến này đều trỏ về màu thương hiệu, nên thành phần không cần biết đang ở nền nào.

Nút chính luôn là màu thương hiệu ở cả hai nền. Các cặp chữ và nền sáng đã đo, đều đạt tương phản từ 4,5 trở lên.

## Chữ và khoảng cách

| Dùng cho | Cỡ, dòng, độ đậm |
|---|---|
| Tên web | Space Grotesk 24, 700. Màn đăng nhập: 38. Không có hình logo |
| Tiêu đề trang | 24 / 30, 700 |
| Tên bài ở thẻ đang học | 26, 700. Lớp 5: 30 |
| Tiêu đề mục | 20 / 25, 700 |
| Câu hỏi trong bài | 21, 700. Lớp 5: 28 |
| Chữ thường | 16 / 24. Lớp 5 trong bài học: 18 |
| Chữ phụ | 14 |
| Code | JetBrains Mono 14 |

Khoảng cách theo bội số của 4. Bo góc: ô nhập 8, bảng nhỏ 12, lựa chọn 16, dòng bài 22, thẻ và khung 24, khung nổi ở Lộ trình 36, nút 54. Vùng bấm tối thiểu 44 × 44 px.

## Thành phần

| Thành phần | Số đo và trạng thái |
|---|---|
| Nút chính | Cao 48, bo 54, nền `--brand`, bóng dưới 4 px `--brand-deep`. Bấm: lún 3 px, mất bóng. Khóa: nền `--track`, chữ `--text-faint` |
| Nút phụ | Cao 48, viền 2 px `--line-strong`, bóng dưới 3 px |
| Nút tròn | 44 × 44, chỉ có biểu tượng, luôn có `aria-label` |
| Thanh trên | Cao 64, dính trên cùng. Trái: tên web, Trang chủ, Lộ trình, Xếp hạng, Playground. Phải: ngọn lửa chuỗi ngày học, lớp, Tài khoản, nút sáng/tối, theo đúng thứ tự này. Mục đang mở có gạch dưới 3 px. Playground chưa mở thì biểu tượng có thêm ổ khóa nhỏ, vẫn bấm vào được |
| Thẻ lọc bài | Hàng trên lọc theo loại bài. Hàng dưới lọc theo chủ đề: Học tăng cường, Lập trình, Lực và động cơ, Thăng bằng, Điều khiển, Khớp và cơ thể. Chỉ hiện chủ đề mà cấp đó có bài. Hai hàng ghép được với nhau, bấm lần nữa thì bỏ lọc. Bài nào thuộc chủ đề nào ở `web/screens/home/topics.ts` |
| Thẻ chương | Viền 2 px, bo 24. Bấm cả dòng để mở hoặc đóng. Mỗi lúc mở một chương |
| Dòng bài | Cao tối thiểu 74, bo 22, nền `--hue-tint`. Đã xong có dấu tích và nút Ôn lại, đang học có nút Học tiếp, chưa mở thì hình mờ một nửa |
| Rê chuột vào bài | Ở mọi nơi có bài học: chữ chuyển vàng (`--star`, nền sáng dùng vàng sẫm), viền vàng tỏa hào quang nhạt dần. Ở Lộ trình thì tỏa theo hình ngôi sao. Chọn bằng bàn phím cũng vậy |
| Khung mô tả bài | Rộng tối đa 340, hình 16:10. Màn từ 1280 px nằm cạnh ngăn xếp, hẹp hơn thì đè lên bài bên dưới |
| Hộp hỏi thoát | Rộng 440. Nút Học tiếp được chọn sẵn, phím Esc và bấm ra ngoài là ở lại |
| Thanh tiến độ lộ trình | Chia đoạn theo chương, độ dài theo số bài, cách nhau 4 px |
| Ngôi sao mốc học | Xem mục Lộ trình |
| Vạch bước | Mỗi bước một viên 18 × 12, bước hiện tại 22 × 12 có vòng ngoài |
| Lựa chọn | Cao tối thiểu 58, viền 2 px, bo 16 |
| Dải phản hồi | Dưới cùng. Đúng `--ok-bg`, thử lại `--retry-bg`, gợi ý `--brand-tint`. Có `aria-live="polite"` |
| Thanh trượt | Rãnh 8 px, núm 32 px |
| Bóng đèn trong phòng thực hành | Cạnh nút đổi nền. Bấm ra bảng viền vàng rộng 360, hai nấc: câu chỉ hướng nghĩ, rồi câu cụ thể hơn. Phím Esc hoặc dấu X là đóng, mở lại vẫn ở nấc cũ. Không trừ sao hay XP |
| Nút Qua bài | Chỉ tài khoản demo ở bản dùng thử, trong bài 2D, 3D và kiểm định. Viền đứt, nằm cạnh bóng đèn. Điện thoại thì còn hình mũi tên |
| Khung phòng thực hành | Viền 2 px `--line-strong`, bo 24, cách nhau 10 px |

## Lùi và tiến

Nút Quay lại và Tiến của trình duyệt phải dùng được ở mọi màn. Kiểm thử ở `apps/web/tests/back.test.ts`, mã ở `web/shell/travel.tsx`.

- **Đóng một màn thì màn đó không nằm lại trong lịch sử.** Nút X, mũi tên lùi và Về Lộ trình dùng `UpLink` hoặc `leaveTo`, không dùng `navigate` hay `Link` thường. Bên dưới đã là nơi cần về thì lùi về đó, không thêm trang trùng.
- **Học xong hoặc thoát bài** thì về Lộ trình. Quay lại từ đó là về màn trước khi vào bài, không mở lại bài. Làm lại bao nhiêu lần, lịch sử cũng chỉ có một trang cho bài đó.
- **Đang học** mà bấm Quay lại thì hỏi, bấm bao nhiêu lần cũng chỉ một hộp hỏi và bài còn nguyên.
- **Đổi thẻ trong cùng một màn,** như thẻ xếp hạng của từng trò, hay bấm lại đúng mục đang mở trên thanh trên thì không thêm trang.
- **Bấm dồn dập** thì mỗi lúc nhiều nhất một màn chờ. Lùi, tiến về màn đã mở thì không tải lại mã hay nội dung. Rời bài hoặc trò chơi thì mọi Worker phải tắt, trừ robot mô phỏng của phòng 3D: nó được giữ năm phút để vào lại khỏi tải.
- **Màn trang trí:** rời đi bằng nút Quay lại cũng tự lưu như bấm X.

## Từng màn

### Đăng nhập
Hình robot bên trái, biểu mẫu bên phải: Mã trường, Tên đăng nhập, Mật khẩu. Dòng cuối: "Quên mật khẩu? Nhờ thầy cô chủ nhiệm đặt lại."

Chỉ ở bản dùng thử, bên dưới có thêm hai khung:

- **Demo trọn vẹn, đi giới thiệu:** ba nút Tiểu học, THCS, THPT. Mỗi lần bấm là một học sinh mới tinh: phần chào, hướng dẫn, ba bài ngắn, rồi mọi bài và Playground cùng mở. Ba bài gồm một bài lý thuyết, một bài ghép khối hoặc viết code, và một bài chọn trong hai: huấn luyện 2D hoặc thực hành 3D. Lúc đó thẻ bài đang học ở Trang chủ có thêm nút "Hoặc học: …". Danh sách ở `web/data/tours.ts`.
- **Học sinh mẫu:** ba lớp, vào thẳng chỗ đang học dở.

### Đặt mật khẩu lần đầu
Cùng khung với màn Đăng nhập: "Đặt mật khẩu của riêng em", Mật khẩu mới, Nhập lại mật khẩu mới, nút Lưu và vào học, nút phụ "Không phải Hà My? Đăng xuất". Chưa đặt xong thì mọi địa chỉ đều ra màn này. Vừa đăng nhập thì không hỏi lại mật khẩu nhà trường phát, tải lại trang mới hỏi.

### Chào học sinh mới
Chủ dự án duyệt bản mẫu ngày 2026-12-29. Hiện một lần, ngay sau khi đặt mật khẩu lần đầu. Xem lại từ Tài khoản, ở địa chỉ `/chao`.

- Mười ba slide: chào bằng tên, robot nhảy múa và đá bóng, robot chạy và đấm bốc, MyBipedal, MyBimanual, câu hỏi "Em có thích không?", mỗi chương một slide, tự tay lắp robot, Playground.
- Mỗi slide một tới ba phim ngắn tự lặp, một tiêu đề, nhiều nhất một câu. Slide chương mang màu của chương, phim quay từ chính bài học bằng `apps/web/tests/welcome-films.ts`.
- Phim của người khác thì ghi nguồn ngay dưới slide. Danh sách nguồn và tình trạng xin phép ở `apps/web/src/welcome/films/sources.json`.
- Nút Bỏ qua luôn ở góc phải trên. Bớt chuyển động thì phim đứng yên, bấm mới chạy.
- Slide Playground chạy ba phim quay từ chính trò Thi chạy, Sân bóng, Trượt patin. Đổi giao diện trò chơi thì quay lại bằng `apps/web/tests/playground-films.ts`.

### Hướng dẫn học sinh mới
Hiện một lần trên Trang chủ, ngay sau phần chào. Xem lại lời chào từ Tài khoản thì cũng đi qua phần này, ở địa chỉ `/huong-dan`.

- Bàn tay trắng, cùng hình với phần lắp robot, chạy tới bảy chỗ: nút học, các chương, Lộ trình, Xếp hạng, Playground, chuỗi ngày, Tài khoản. Chỗ được chỉ sáng lên, phần còn lại tối đi và không bấm được.
- Mỗi chỗ một tiêu đề, một câu, hai nút Đã hiểu và Bỏ qua. Phím Esc là Bỏ qua.
- Muốn chỉ vào chỗ khác thì đặt `data-tour` lên phần tử đó và thêm một dòng trong `web/tour/text.ts`.
- Cuối cùng chỉ có nút Vào học. Không mời trang trí robot ở đây: vừa chơi xong mà vào bài lý thuyết thì học sinh dễ hụt hẫng.

### Mời vào chơi
Hiện một lần, trên Trang chủ hoặc Lộ trình, khi học sinh vừa xong hết lộ trình: "Em học xong hết rồi! Playground vừa mở. Em có muốn vào chơi với robot không?" Hai nút Vào chơi luôn và Để sau, phím Esc là Để sau. Không hiện trong màn học.

### Màn chờ vào Playground
Bấm vào Playground từ trang nào thì robot bước đi trên đầu thanh tải cũng hiện ngay: "Robot đang ra đón em". Playground tải và dựng bên dưới, xong mới hé ra, ít nhất 0,7 giây. Quá 8 giây thì mở ra để thấy tiến độ tải của chính màn đó. Dùng chung với màn chuyển từ lắp ráp sang trang trí, mã ở `web/shell/Walk.tsx`. Màn nào còn đang tải thì đặt `data-loading`.

### Playground còn khóa
Học sinh phải xong mọi bài đang hiện trong lộ trình thì Playground mới mở. Chưa mở thì mọi địa chỉ trong Playground đều ra màn này: hình robot mờ có ổ khóa, thanh số bài đã xong, "Còn 19 bài nữa" và nút Về học tiếp.

### Tự tay lắp robot
Chủ dự án duyệt ảnh mẫu ngày 2026-12-29. Hiện ra khi học sinh vào Playground lần đầu. Chưa lắp xong thì mọi địa chỉ trong Playground đều ra màn này. Lắp dở thì lần sau làm tiếp. Lắp xong rồi vẫn mở lại được bằng "Tháo ra lắp lại từ đầu". Mã ở `game/build`, luật ở `game/build/src/rules.ts`.

- **Tải trước:** mọi thứ nặng tải và tính một lần, có thanh tải: robot, bộ mô phỏng, hình các khối, bản vẽ, card đồ họa. Sau đó không chỗ nào phải chờ.
- **Lắp vỏ:** thân robot treo trên giá, chân duỗi thẳng vì chưa có điện. Khay có hình 3D mười mảnh của chân trái: năm động cơ thuộc ba loại, và năm khối vỏ. Học sinh tự tìm chỗ: không hiện viền gợi ý, gắn vào chỗ nào cũng được, kể cả sai hay sang chân bên kia, thả gần một chỗ gắn thì mảnh tự hút vào. Hai động cơ cùng loại dùng thay nhau được. Thẻ của khối vỏ nói khớp đó cần động cơ khỏe cỡ nào, thẻ của động cơ nói nó khỏe bao nhiêu, học sinh tự ghép hai điều đó. Khối đã thả nắm kéo tiếp được, kéo ra ngoài khung là về khay. Khối không bao giờ chui qua sàn hay khuất khỏi khung: chạm sàn thì nằm trên sàn, ra sát mép thì dừng lại trong lề. Đủ mười mảnh thì bấm **Kiểm tra**. Sai thì chặn, tô đỏ mảnh sai và gợi ý, không chỉ thẳng chỗ đúng. Động cơ sai loại thì nói là yếu quá hay to quá so với khớp. Đang cầm động cơ, hoặc còn động cơ sai, thì vỏ trong mờ để thấy bên trong. Đúng thì chân phải tự lắp theo.
- **Bàn tay làm mẫu:** ở bàn lắp vỏ và bàn lắp mạch, khi chưa lắp khối nào. Bấm giữ một khối ở khay, kéo sang, thả ra, mỗi vòng 3,2 giây, lặp mãi cho tới khi học sinh bấm vào màn hình. Bàn vỏ chỉ kéo tới dưới thân robot, không trỏ vào khớp nào. Bớt chuyển động thì bàn tay đứng yên ở chỗ thả.
- **Bản vẽ:** động cơ nằm trong vỏ vẽ bằng nét đứt vàng. Bấm vào thì phóng to ra giữa màn, bấm ra ngoài hoặc phím Esc thì thu về chỗ cũ. Lề phải ghi mã động cơ của chân trái, gạch chân trắng rồi kéo mũi tên tới đúng chỗ lắp. Cả ba cấp đều thấy.
- **Lắp mạch:** khay nằm ngay dưới bàn lắp, trong cùng một khung. Mỗi chỗ trống ghi việc cần làm chứ không ghi tên khối. Đủ hai đầu thì dây tự hiện ra: đỏ là nguồn, xanh là USB, vàng là CAN. Kéo khối ra khỏi chỗ thì về khay. Thiếu khối vẫn bỏ vào robot được. Khối bay vào thân, nhỏ dần rồi biến mất.
- **Pin:** chọn pin thì máy quay vòng ra sau lưng, pin từ ngoài màn trượt từ từ vào khoang, rồi máy quay trở lại góc đầu. Đổi pin thì pin cũ ra khỏi màn và biến mất hẳn, pin mới mới vào. Ba loại khác nhau về cỡ, màu và số vôn in trên thân: 12 V nhỏ xanh, 36 V vừa đỏ, 72 V dài cam.
- **Bật thử:** có điện thì chân khuỵu xuống, giá lùi về sau nhanh dần và mờ đi, rồi robot rơi xuống sàn. Tắt điện thì giá từ xa trở lại, chậm dần, nhấc robot lên và chân duỗi thẳng. Rơi, ngã, đứng và bước đi đều là mô phỏng thật. Sàn là một tấm duy nhất ở mọi cảnh. Giá có chân đế sắt vuông dài quá mũi bàn chân, bốn bánh xe lăn đúng theo quãng giá chạy, hai thanh chống xiên 45 độ đỡ tay đòn. Nổ thì thân ám khói, lửa cháy và khói bốc cuồn cuộn trên đầu robot cho tới khi giá quay lại nhấc robot lên. Chọn Bớt chuyển động thì chỉ có thân ám khói.
- **Bảng lỗi** lớn dần ra giữa màn: mã lỗi, vì sao, hình khối còn thiếu, và nút đi sửa. Quay lại bàn mạch thì chỗ còn thiếu sáng cam.
- **Lái:** tay cầm có hai cần gạt và bốn nút X Y A B, và cụm phím Q W E, A S D sáng theo phím thật. Cần trái tiến, lùi, rẽ. Cần phải tiến, lùi, đi ngang. Q, E là đi ngang.
- **Điện thoại, lắp vỏ:** một khung 3D ra hết màn. Khay trải ngang ở góc trái trên, bản vẽ nhỏ ở góc phải trên, dưới nó là nút mở thẻ thông tin của mảnh đang chọn. Một ngón xoay, hai ngón dời và phóng. Mảnh đang cầm nằm cao hơn ngón tay 70 px để thấy chỗ đang lắp, tay kia vẫn xoay được góc nhìn.
- **Điện thoại, lái thử:** khung 3D ra hết màn. Hai cần gạt và công tắc trong suốt ở đáy, pin xếp dọc góc phải trên. Robot đứng vững thì bảng báo hiện giữa màn, bấm Lái thử là cất đi, nút Sang trang trí robot còn lại ở góc trái trên. Bước lắp mạch giữ bố cục riêng.
- **Sang trang trí:** robot bước đi trên đầu thanh tải, ít nhất khoảng ba giây, trong lúc màn trang trí dựng sẵn bên dưới. Dựng xong mới mở dần ra. Dải hình bước đi tạo bằng `apps/web/tests/walk-picture.ts`.
- **Bước trước:** có ở bước hai và bước ba, bấm lúc nào cũng được.
- **Lớp 5** không thấy các dòng số kỹ thuật như N·m. Bàn phím làm được mọi việc: với khối vỏ, mỗi lần Enter là sang chỗ gắn kế tiếp. Với động cơ, Enter là lấy ra, mũi tên xuống là sang chỗ khác.
- Điện thoại: khung ở trên, khay và thẻ ở dưới.

| Lúc gạt công tắc | Kết quả | Mã |
|---|---|---|
| Đủ sáu khối, pin 36 V | Đứng vững, đèn xanh, lái được, mở phần trang trí | |
| Thiếu công tắc | Không có điện, ngã | E01 |
| Pin 72 V | Nổ kiểu hoạt hình rồi ngã | E02 |
| Pin 12 V | Không đủ điện, ngã | E03 |
| Thiếu mạch hạ áp | Nổ kiểu hoạt hình rồi ngã | E04 |
| Thiếu máy tính, IMU, USB2CAN | Ngã | E05, E06, E07 |
| Thiếu USB tay cầm | Đứng vững, lái không có tác dụng | E08 |
| Vỏ lắp chưa đúng | Chưa cho sang bước lắp mạch | V01 |

Kết quả nào chưa đạt cũng nói rõ vì sao và kể đủ mọi khối còn thiếu.

### Robot của em
Chủ dự án duyệt bản mẫu ngày 2026-12-29. Hiện ra khi học sinh vào Playground lần đầu, ngay sau khi tự tay lắp xong robot. Không có đường vào từ phần học. Các lần sau mở lại bằng nút Trang trí trong Playground. Chỉ là phần vẽ: không đưa vào mô phỏng, không ảnh hưởng tới policy hay điểm.

- **Bàn tay làm mẫu:** khi cả hai robot chưa có đồ, bàn tay bấm vào một ô màu rồi bấm lên thân robot, lặp mãi cho tới khi học sinh bấm vào màn. Dùng chung với phần lắp ráp, mã ở `web/shell/Guide.tsx`.
- **Trái:** robot trên bục, kéo để xoay. Trên đầu có một dòng gợi ý theo mục đang chọn, dưới đáy có Hoàn tác, Làm lại từ đầu và hai nút xoay.
- **Phải:** bốn mục. Màu: 16 màu, ô chọn màu bất kỳ, danh sách bộ phận, bốn bộ phối sẵn. Phụ kiện: mắt kính, sừng, mũ, tóc, râu, mỗi loại 3 tới 5 món, mỗi loại đeo một món. Sticker: 5 hình, 3 cỡ. Cọ vẽ: 3 cỡ nét, cục tẩy.
- **Hai robot** đứng cạnh nhau theo hàng ngang, khung chỉ thấy một. Mũi tên bên phải khung đưa robot tay trượt vào từ bên phải trong 0,68 giây, mũi tên bên trái đưa robot chân trở lại. Robot không xoay. Hai nút tên robot ở trên cũng làm vậy. Bớt chuyển động thì đổi ngay.
- **Lưu:** robot diễn một động tác mẫu và luôn diễn hết. Trong lúc đó vẫn xoay, tô, dán, thay đồ được, riêng cọ vẽ phải chờ.
- **Vào chơi:** nằm cạnh nút Lưu. Còn đồ chưa lưu thì nút tắt, lưu xong thì sáng lên và dẫn thẳng tới Chọn trò.
- **Thoát** khi chưa lưu thì tự lưu. Mất mạng thì ở lại và báo.
- Máy tính bảng và điện thoại: robot ở trên, bảng đồ ở dưới.

### Playground
Chủ dự án duyệt bản mẫu ngày 2026-12-29. Là trò chơi, tách hẳn phần học: không sao, không XP, không ảnh hưởng tiến độ. Mã ở `game/play`, luật ở `game/play/src/rules`.

- **Chọn robot:** MyBipedal mang đồ của học sinh, xoay chậm. Ba nút: Chơi với robot này, Trang trí, Tháo ra lắp lại từ đầu. MyBimanual ghi Sắp mở.
- **Chọn trò:** bốn trò chơi được, mỗi thẻ có hình, một câu, kỷ lục và hạng. Leo dốc, Vượt địa hình, Sân bóng ghi Sắp mở.
- **Màn chơi:** sân 3D chiếm hết màn, không có thanh trên. Bảng cách chơi, đếm ngược 3 2 1, chơi, rồi bảng kết quả. Chữ và nút luôn có nền riêng vì sân có nhiều màu. Bảng nổi hiện ra thì sân dời sang bên để robot không bị che.
- **Máy tính:** mũi tên hoặc WASD để lái, phím cách để chạy, nhảy, bắt đầu và chơi lại. Nút trên màn có ghi phím và sáng viền vàng theo phím đang bấm. S hoặc mũi tên xuống là lùi, Q và E là đi ngang, ở ba trò đi bộ tự do.
- **Cảm ứng:** cùng tay cầm với xưởng lắp ráp. Thi chạy, vượt địa hình, sân bóng có đủ hai cần. Trượt patin chỉ có cần trái để rẽ. Leo dốc chỉ có nút Chạy tròn. Đẩy nhẹ thì ít, đẩy hết cỡ thì hết cỡ, có mức tối đa riêng nên không ngã vì quá tốc. Bốn nút X Y A B để dành cho việc đổi trạng thái và đổi policy, bấm vào thì nhắn là chưa dùng. Laptop cảm ứng thì theo thứ vừa dùng.
- **Tràn màn hình:** điện thoại nằm ngang có nút tràn màn ở góc phải trên, bấm lần nữa hoặc rời màn là ra. iPhone không cho trang web gọi lệnh này, nên hiện lớp mời vuốt lên để Safari giấu thanh địa chỉ. Mở web từ Màn hình chính thì luôn tràn màn.
- Bảng cách chơi có một dòng chỉ cách điều khiển, đúng với thứ học sinh đang cầm.

| Trò | Người chơi làm gì | Kết quả |
|---|---|---|
| Thi chạy 8 m | Giữ nút thì tăng tốc, thả ra thì chậm lại, bẻ lái. Vùng đỏ của thang tốc độ là chỗ robot hay ngã. Ra khỏi đường chạy cũng là thua | Giây |
| Nhảy cao | Bấm đúng lúc kim lực, ba lượt | cm, lượt cao nhất |
| Nhảy qua khe | Chọn khe 10 tới 50 cm, ba lượt | cm, khe rộng nhất qua được |
| Trượt patin | Chọn một trong ba mức tốc độ, bẻ lái qua 5 cổng | Giây, trượt mỗi cổng cộng 2 |

- **Xếp hạng:** một lớp, từng trò một. Bạn cùng lớp là dữ liệu mẫu, có ghi rõ, và chỉ có ở bản dùng thử. Bấm một bạn thì thấy robot của bạn đó. Thi đấu còn khóa.
- **Kỷ lục** chỉ nằm trong máy, theo từng tài khoản. Lên máy chủ khi máy chủ chấm lại được kết quả.

### Trang chủ
Một cột rộng 696 px ở giữa.
1. "Chào Hà My". Bên dưới là khung chuỗi ngày học: số ngày và bảy ngọn lửa cho bảy ngày gần nhất.
2. Thẻ bài đang học: tên chương, tên bài, câu hỏi gợi mở (`ask`), thanh bước, nút **Học tiếp**, hình 190 px. Hai mũi tên hai bên lướt qua thẻ của từng chương: tên, học gì, xong bao nhiêu bài, nút **Xem các bài** mở chương đó ở danh sách bên dưới. Lướt được cả bằng hàng chấm, phím mũi tên và vuốt ngang. Chấm viền cam là chương đang học. Màn dưới 1080 px thì mũi tên và chấm nằm trên thẻ.
3. "Lộ trình của em": nút lọc Tất cả, Lý thuyết, 2D, 3D. Thanh tiến độ và "Đã xong 6 trên 25 bài". Danh sách chương, chương đang học mở sẵn. Bài đã mở có nút Học tiếp hoặc Ôn lại ngay tại chỗ. Rê chuột, chạm hoặc chọn bằng bàn phím thì hiện khung mô tả: hình động, bài để làm gì, học xong làm được gì. Khi lọc, chỉ hiện chương có bài thuộc loại đó.

### Lộ trình
Cả trang cao bằng màn hình, chỉ cột phải cuộn.
- Cột trái 487 px: thẻ khóa học với hình, tên, mô tả, số bài, thanh tiến độ.
- Cột phải 488 px: mỗi chương có tiêu đề dính trên cùng, bên dưới là chuỗi ngôi sao nối nhau. Khung nổi ở đáy ghi tên bài đang chọn và nút Học tiếp.
- Mở trang thì cuộn sẵn tới bài đang học. Bấm một ngôi sao khác: khung nổi đổi theo, nút thành "Về bài đang học". Bài chưa mở ghi "Làm xong các bài trước để mở". Bài đã xong có thêm nút "Ôn lại".
- Vừa xong một bài mới: khóa cuộn, ngôi sao rơi thẳng từ mép trên xuống chỗ của nó, pháo giấy, đường màu chảy tới bài kế tiếp rồi bài đó mới sáng. Bài cuối chương thì cuộn sang chương sau.

Ngôi sao mốc học:

| Trạng thái | Mặt | Cạnh dưới | Cỡ |
|---|---|---|---|
| Đã xong | `--star` | `--star-deep` | 76 |
| Đang học | `--star-now`, có vòng tròn bán kính 56, nét 4 | `--star-now-deep` | 84 |
| Chưa mở | `--star-later` | `--star-later-deep` | 76 |
| Ôn chương | Theo trạng thái ở trên | | 96 |

Vẽ bằng SVG `viewBox="0 0 100 100"`, hai lớp cùng một nét, lớp dưới lệch xuống 7:

```text
M50 15L60.9 36L84.2 39.9L67.6 56.7L71.2 80.1L50 69.5L28.8 80.1L32.4 56.7L15.8 39.9L39.1 36Z
stroke-width 13, stroke-linejoin round, màu viền trùng màu mặt
```

Tâm sao thứ k của chương i (đếm từ 0): x = 104 + 60 × sin(1,2k + i), y = 56 + 128k. Đường nối dày 12, đoạn đã học dùng `--hue`, còn lại `--track`. Tên bài cách tâm sao 74 px, dưới tên là loại bài.

Ngôi sao mốc học cho biết đã học xong bài. Sao điểm (0 đến 3) của bài thực hành là chuyện khác: chỉ hiện ở phòng thực hành, màn kết quả và dòng ghi chú trong khung nổi, viết bằng chữ "Đạt 2 trên 3 sao".

### Vào bài
Mọi đường vào bài đều qua màn tải: tên chương, tên bài, thanh màu có vằn, hình của bài nhảy trên đầu thanh. Chạy ít nhất 1,1 giây, kèm một tiếng búng tay nếu vào bằng cú bấm.

### Bài lý thuyết
Toàn màn hình. Trên cùng: nút thoát, vạch bước, nút sáng/tối. Khung chính bo 24, cột nội dung 728 px, căn giữa theo chiều dọc.
- Nút bút chì ở góc trái khung bật giấy nháp trong suốt phủ lên bài. Bấm lần nữa thì xóa và cất.
- Bóng đèn vàng ở góc phải khung mở gợi ý. Đã trả lời thì đèn mờ đi.
- Bên trái bóng đèn là số XP của các câu vừa làm, màu `--text` (trắng ở nền tối), kèm biểu tượng ngôi sao bốn cánh màu `--xp`. Trả lời đúng thì số tăng từng 1 mỗi 0,07 giây, sang câu mới vẫn chạy tiếp. Chưa có XP thì không hiện.
- Đáy khung: **Em chưa biết** (THPT: **Mình chưa biết**) và **Kiểm tra**. Nút Kiểm tra khóa tới khi học sinh có câu trả lời. Em chưa biết là bỏ qua, sang câu sau ngay.
- Vạch bước: câu đã trả lời thì sáng, câu bỏ qua thì không sáng, trông như câu chưa tới.
- Câu hỏi thêm có dòng "Câu hỏi thêm, bỏ qua cũng được." dưới đề.
- Trả lời đúng: viền xanh lá bao quanh khung và tỏa nhẹ ra mép màn. Sai thì khung giữ nguyên.
- Bấm Tiếp tục: câu cũ mờ đi trong 0,28 giây, rồi câu mới trượt từ mép phải vào trong 0,55 giây.
- Bấm thoát, Quay lại hoặc tải lại trang thì hỏi lại. Đồng ý thì về Lộ trình, giữ bước đang dở.

Âm thanh ở mục "Âm thanh" cuối phần Từng màn.

### Thực hành 2D
Trái: hình con lắc hoặc xe đẩy như Gymnasium, dòng ghi đích, 10 vòng tròn nhỏ cho 10 lần thử. Phải: phần thưởng, ba núm của mạng nơ-ron (chỉ THPT), nút Huấn luyện, đường cong học, đường sai số (chỉ THPT). Đáy: ba sao, nhận xét, nút Nộp bài khi có ít nhất một sao. Ba cách đặt phần thưởng:

| Cấp | Cách đặt |
|---|---|
| Lớp 5 | Chọn một trong ba thẻ |
| THCS | Ba thanh trượt |
| THPT | Viết hàm `reward` |

### Thực hành 3D
Khối lệnh: trái là khối, phải là khung 3D với nút Chạy, Làm lại, tốc độ 1×, 2×, 4×. Viết code: trái là trình soạn code, phải là khung 3D và đồ thị vận tốc lệnh so với vận tốc thật. Đáy là dải kết quả. Bài có thanh trượt làm khó robot thì đặt dưới khung 3D.

### Kiểm định policy
Chủ dự án duyệt ảnh ngày 2026-12-29.

- **Trái:** mỗi điều kiện một hàng, mỗi ô ghi số lần không ngã trên 10. Bấm một ô để xem lại lần chạy đó ở khung bên phải. Mở màn thì chọn sẵn ô đầu tiên. Không ghi ngưỡng ngã ở hàng nào, vì đó là đáp án.
- **Phải:** robot phát lại, tên ô đang xem, giây bị ngã, nút Xem lại. Bớt chuyển động thì hiện ngay lúc cuối, bấm Xem lại mới chạy.
- **Đáy:** ba câu, mỗi câu một sao. Câu 1 chọn điểm yếu nhất. Câu 2 hiện thêm ô "Ngã từ mức" ở từng hàng của bảng. Câu 3 viết kết luận cho thầy cô chấm. Câu 2 và 3 bỏ trống được.
- **Có từ hai gói policy:** đầu bảng có danh sách chọn. Câu hỏi luôn là về gói của bài, nên xem gói khác thì dải đáy đổi thành nút Về policy của bài.
- **Kết quả:** từng câu đúng hay chưa, kèm lời giải thích của máy chủ. Trả lời sai điểm yếu nhất thì chỉ nói cách tìm.

### Kết quả
Hình, ba sao, tiêu đề, danh sách điều kiện đạt và chưa đạt kèm số đo, một câu nối với robot thật. Hai nút: làm lại, và Tiếp tục để sang màn kết thúc.
- Dưới hàng sao có một dòng: "Đang chấm lại", rồi "Đã chấm xong". Học sinh không phải chờ, bấm Tiếp tục lúc nào cũng được, sao và XP ở Lộ trình tự cập nhật.
- Máy chủ chấm khác với trên máy học sinh thì sao đổi theo, tiêu đề thành "Máy chủ chấm được 1 sao", danh sách số đo thay bằng câu nói vì sao.
- Máy chủ chấm 0 sao và bài chưa từng xong thì nút chính là Làm lại, nút phụ là Về Lộ trình. Đang ở màn kết thúc thì quay về màn này.

### Màn kết thúc
Mọi loại bài đều qua màn này rồi mới về Lộ trình. Từ trên xuống: hình của bài lơ lửng trên một cái bệ, "Xong bài rồi!", tên bài, XP, câu cổ vũ, một nút Tiếp tục.
- XP chạy từ 0 lên từng 1 kèm tiếng domino, dài nhất khoảng 2 giây. Chạy xong mới hiện một câu cổ vũ lấy ngẫu nhiên.
- Không được cộng XP thì thay bằng dòng "Em đã có XP cho bài này rồi."
- Ôn lại bài cũ thì tiêu đề là "Ôn lại xong rồi!".
- Chưa đủ điểm qua bài thì dùng cùng khung: "Còn 2 câu cần làm lại", nút Làm lại và nút Về Lộ trình.

### Màn chuỗi ngày
Hiện sau màn kết thúc của bài đầu tiên trong ngày làm chuỗi dài thêm, mỗi học sinh một lần mỗi ngày. Cùng khung với màn kết thúc: ngọn lửa xám và số cũ trong 0,75 giây, rồi lửa bùng sáng, số tăng 1, kèm tiếng chuông. Bên dưới là bảy ngày gần nhất như ở Trang chủ.

### Xếp hạng
Một cột rộng 640 px: "Xếp hạng lớp 8A", một dòng nói cách tính, rồi cả lớp từ cao xuống thấp. Ba hạng đầu có vòng tròn màu. Dòng của học sinh đang xem có viền `--brand`, và dính lại ở mép màn khi cuộn qua. Ai chưa có XP tuần này thì không có hạng, chỉ có dấu gạch.

### Màn lên hạng
Hiện sau màn XP, và sau màn chuỗi ngày nếu có, khi bài vừa rồi đưa học sinh vượt lên trong lớp. Cùng khung với màn kết thúc nhưng không có hình: "Lên hạng 5!", một dòng nói hạng cũ, rồi một đoạn của bảng xếp hạng.
- Dòng của mình đứng ở chỗ cũ 0,8 giây rồi trượt lên từng bậc, khung nhìn lia theo. Mỗi bạn vượt qua là một tiếng vút cao dần, tới nơi thì pháo giấy bung cùng tiếng "ting ting". Cả đoạn không quá khoảng 3,5 giây.
- Tới hạng mới: pháo giấy tung ra từ dòng của mình, hào quang vàng `--star` lấp lánh quanh dòng khoảng 2 giây rồi vụt tắt, và hiện câu "Em rất cừ, tiếp tục cố gắng nhé!". Bớt chuyển động thì chỉ còn câu cổ vũ.
- Không vượt ai thì không có màn này.

### Tài khoản
Tab Tài khoản: họ tên, lớp, trường, tên đăng nhập (chỉ xem), đổi mật khẩu, đăng xuất. Tab Màn hình học: nền, cỡ chữ, chuyển động, âm thanh.

### Âm thanh
Chủ dự án nghe thử và duyệt từng tiếng ngày 2026-12-30. Tạo bằng Web Audio ở `web/celebrate`, riêng tiếng vỗ tay là bản thu thật nặng 18 KB. Tắt trong Tài khoản thì im ở mọi nơi. Tiếng chỉ kêu khi học sinh làm được một việc hoặc vừa bấm, không kêu khi rê chuột, chuyển màn hay chờ tải.

| Ở đâu | Khi nào | Tiếng |
|---|---|---|
| Trong bài | Chọn đáp án | "Tạch" khẽ |
| | Đúng | Chuông. Đúng liền mấy câu thì giai điệu cao dần, bốn bản. Sai thì về bản đầu, câu bỏ qua không tính |
| | Sai | "Bụp" mềm và trầm |
| | Tiếp tục, Em chưa biết, vào bài | Búng tay nhẹ và trầm |
| | XP tăng thêm 1 | Một quân domino, bắt đầu sau khi chuông kêu xong |
| | Bóng đèn, Kiểm tra | Nút không có tiếng |
| Phòng thực hành | Chạy xong và có sao | Mỗi sao bật ra là một nốt, ba sao có thêm lấp lánh |
| Khối lệnh | Đang kéo | Giấy xẹt theo tay: kéo nhanh thì xẹt dày, đứng tay thì im |
| | Ghép vào khối khác | Hai nốt khớp vào nhau |
| | Tách khỏi khối khác | Bóc giấy, một nốt trầm hơn |
| | Bỏ vào thùng rác | Vò giấy rồi rơi xuống |
| Sau bài học | XP chạy xong | Mộc cầm ba nốt trên nền ấm |
| | Nộp bài ôn chương | Mộc cầm chạy lên, vỗ tay khẽ phía sau. Đây là chỗ duy nhất vỗ tay |
| | Ngọn lửa chuỗi ngày sáng | Lửa bùng, hợp âm ấm |
| | Vượt một bạn trên bảng xếp hạng | Tiếng vút, bạn sau cao hơn bạn trước |
| | Lên hạng | "Ting ting" hai nốt cao, cùng lúc pháo giấy bung |
| Lộ trình | Đường chảy tới nơi, bài mới sáng lên | "Ting" một cái. Sao rơi và pháo giấy thì im |
| Chào và hướng dẫn | Tiếp tục, Quay lại, Bỏ qua, Đã hiểu | Búng tay, như Tiếp tục trong bài |
| Mời vào chơi | Hộp mời hiện ra | Ổ khóa bật, rồi lấp lánh |
| Lắp robot | Gắn khối vỏ, đặt mạch | Nhựa khớp vào nhau |
| | Gắn động cơ | Kim loại, ngân nhẹ |
| | Pin vào khoang | Búng tay |
| | Robot đứng vững | Chuông |
| | Lắp sai điện áp | Nổ kiểu hoạt hình |
| Trang trí | Chọn màu | Giọt nước |
| | Dán sticker | Miết giấy rồi "bụp" êm |
| | Bấm mũi tên đổi robot | Gió lướt dài đúng bằng lúc trượt, tới nơi thì dừng êm |
| | Lưu xong | Lấp lánh |
| Playground | Đếm ngược | Ba tiếng "tút", rồi một tiếng dài |
| | Qua cổng patin | Mỗi cổng liền nhau một nốt cao hơn |
| | Chân chạm đất sau cú nhảy | "Bịch" trầm, êm |
| | Ghi bàn | Bóng chạm lưới, mộc cầm |
| | Ngã hoặc chưa đạt | Ba nốt trầm xuống |

**Tiếng đi cùng hình.** Mỗi tiếng phát trong cùng nhịp với hiệu ứng của nó, kiểm thử ở `apps/web/tests/sync.test.ts` đo từng cặp và cho lệch nhiều nhất vài chục mili giây. Hiệu ứng nào có nhiều nhịp thì hình và tiếng dùng chung một con số, như `STAR_GAP_MS`.

**Nhường loa.** Tiếng chia ba bậc: tiếng bấm, tiếng báo kết quả, tiếng ăn mừng hoặc màn vừa mở. Tiếng bậc bằng hoặc cao hơn vừa lên thì những tiếng đang kêu nhỏ dần còn khoảng một phần năm trong 0,12 giây, rồi trả lại từ từ, không bao giờ tắt phụt. Tiếng bậc thấp vào giữa lúc đó thì tự nhỏ. Bảng bậc ở `MIX` trong `web/celebrate/sounds.ts`.

### Hòm thư góp ý
Phong bì ở góc phải trên của mọi màn, cạnh nút sáng tối. Chỉ có ở bản dùng thử. Bấm ra hộp: loại (Lỗi, Nội dung, Trải nghiệm), ô viết, người gửi (Học sinh, Giáo viên, Người thử), nút Gửi. Thư tự ghi tên màn, tiêu đề đang hiện, địa chỉ, cỡ màn và trình duyệt. Không ghi tên hay tài khoản, và nhắc đừng viết thông tin riêng. Gửi hỏng thì chữ còn nguyên. Mã nhận thư ở `apps/mailbox`, chạy trên Cloudflare.

## Khác biệt có chủ đích giữa template và bản thật

Template là bản mẫu để duyệt hình, nên có những chỗ giả. Bản thật làm như cột phải.

| Template | Bản thật |
|---|---|
| Khung 3D phát lại lần chạy ghi sẵn | Chạy SDK trực tiếp trong trình duyệt |
| Bốn khối cố định, có nút "Bỏ khối" | Vùng ghép khối Blockly, kéo thả |
| Tab "Bản đã sửa" ở màn viết code | Bỏ, vì đó là đáp án. Chỉ còn trình soạn code |
| Bài lý thuyết xong thì sang màn Kết quả | Sang màn kết thúc rồi về Lộ trình, ngôi sao chuyển vàng, bài kế tiếp được chọn |
| Bấm ngôi sao đã xong chỉ có nút Về bài đang học | Có thêm nút Ôn lại |
| Con lắc huấn luyện ngay trong trang | Huấn luyện trong Worker |
| Con lắc THCS và THPT hiện sẵn kết quả mẫu | Mở bài thì chưa huấn luyện, dải đáy ghi "Đặt phần thưởng rồi bấm Huấn luyện" |
| Nền và cỡ chữ mất khi tải lại | Lưu theo tài khoản |

## Màn hình nhỏ

| Bề rộng | Thay đổi |
|---|---|
| Trên 1000 px | Như ảnh |
| 721 đến 1000 px | Phòng thực hành và kiểm định xếp dọc, trang cuộn. Các màn khác giữ nguyên |
| Từ 1100 px trở xuống | Thanh trên ẩn tên lớp và chữ Tài khoản, giữ biểu tượng |
| Từ 720 px trở xuống | Lộ trình xếp dọc |
| Từ 930 px trở xuống | Bốn mục bên trái thanh trên chỉ còn biểu tượng |
| Từ 580 px trở xuống | Thanh trên bỏ tên web. Dưới 375 px bỏ thêm nút sáng/tối |

Không màn nào được tràn ngang ở bề rộng 390 px.

**Điện thoại, bài lý thuyết và ôn chương.** Không nút nào được đè lên lựa chọn. Hai nút ở đáy đứng cạnh nhau. Chật thì hình co lại trước, tới 84 px, rồi mới dồn khoảng cách, cuối cùng mới cho phần trên cuộn. Nằm ngang thì câu hỏi và lựa chọn bên trái, hình bên phải. Đo ngày 2026-12-30 trên cỡ iPhone 15 cầm dọc: 1 trên 150 câu còn phải cuộn, trước đó là 114. Nằm ngang còn 61.

**Điện thoại, phòng thực hành.** Vuốt dọc ở đâu cũng là cuộn trang, kể cả trên khung robot, khung khối và cột khối. Kéo ngang khối ra khỏi cột thì được khối. Khung khối và khung code cao theo nội dung nên bên trong không có gì để cuộn. Thanh trên cùng dính lại, nên nút thoát, qua bài, gợi ý, tràn màn lúc nào cũng bấm được. Khung robot dính ngay dưới thanh đó, có tay nắm dưới đáy như kéo rèm: kéo xuống thì khung lập trình thu lại còn dòng đề bài và khung robot mở rộng, kéo lên thì trở lại. Nằm ngang từ 641 px thì khung lập trình bên trái, khung robot bên phải.

**Điện thoại, chấm xong thì đi tiếp được ngay.** Phòng 2D và 3D chạy xong, đạt hay chưa đạt, trang tự cuộn tới dải kết quả. Các màn Kết quả, Điểm chương, Xong bài, Chuỗi ngày, Lên hạng ghim vào màn hình, nút luôn ở đáy, phần bên trên tự cuộn nếu dài.

**Điện thoại, trang trí robot.** Thẻ, món đồ, nút Lưu và Vào chơi nhỏ lại để phần chọn đồ chiếm hơn nửa bảng. Màn thấp thì robot bên trái, bảng đồ bên phải.

**Xoay góc nhìn ở phòng 3D,** mọi cỡ màn. Khung robot không nhận thao tác kéo. Góc phải có khối vuông với ba trục x đỏ, y xanh lá, z xanh dương, quay theo camera. Kéo khối thì camera xoay, bấm đúp thì về góc đầu, bàn phím dùng phím mũi tên. Dưới khối là nút + và −. Playground và xưởng lắp ráp không có khối này.

## Ôn chương

Chủ dự án duyệt ảnh ngày 2026-12-29.

**Làm bài:** khung của bài lý thuyết, 8 vạch bước. Dưới câu hỏi ghi "Ôn chương 2, câu 3 trên 8. Mỗi câu chỉ trả lời một lần." Không có bóng đèn gợi ý và nút Em chưa biết. Nút Kiểm tra nằm bên phải. Trả lời xong thì dải phản hồi hiện lời giải thích và nút Câu tiếp theo. Câu cuối là nút Xem điểm, lớp 5 là Xem kết quả. Mất mạng thì dải này báo chưa gửi được và có nút Thử lại, câu đã chọn vẫn còn.

**Điểm chương:** hình ngôi sao, con số lớn "7,0 trên 10", tên chương, hai dòng cho biết điểm từ đâu ra, những bài vừa trả lời sai để xem lại, nút Ôn lần nữa để nâng điểm và nút Tiếp tục. Còn bài thực hành đang chấm lại thì ghi "Điểm tạm" và tự cập nhật. Lần này kém hơn lần trước thì ghi cả hai số câu đúng. Laptop màn thấp thì bỏ hình.

**Lớp 5:** thay con số bằng lời nhận xét. Không có chữ "điểm" và không có con số nào trên màn.

## Tiếp cận

- Dùng được toàn bộ bằng bàn phím. Viền focus 3 px `--brand-text`, cách 3 px.
- Hình tương tác có `role="img"` và nhãn đọc được giá trị hiện tại, ví dụ "Vật cách khuỷu 25 cm, mô-men 5 N·m".
- Không chỉ dùng màu để báo đúng, sai: luôn kèm biểu tượng và chữ.
- Tôn trọng `prefers-reduced-motion` và lựa chọn Bớt chuyển động: bỏ chuyển động, hiện ngay kết quả cuối.
- Cỡ chữ Lớn phóng nội dung 1,14 lần.

## Câu chữ

Tiểu học và THCS gọi học sinh là "em". THPT gọi là "bạn", học sinh tự xưng "mình". Không ghi gạch chéo. Nút là động từ: Học tiếp, Kiểm tra, Chạy, Huấn luyện, Nộp bài. Số thập phân dùng dấu phẩy, hàng nghìn dùng dấu chấm. Đơn vị có dấu cách trước: 25 cm, 5 N·m. Không viết tắt. Không dùng dấu chấm than, trừ khi học sinh đạt.

## Màn chưa có thiết kế

Ghép từ thành phần ở trên, gửi ảnh để duyệt trước khi làm chi tiết.

- Con lắc điều khiển bằng tay, viết PD cho con lắc.
- Lỗi tải trang, trình duyệt không hỗ trợ.
- Toàn bộ phần giáo viên và quản trị.
