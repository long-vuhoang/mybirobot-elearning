# UI: lắp và trang trí robot

Mục lục và cách đọc số đo: [docs/05](../05-ui-ux.md).

## Tự tay lắp robot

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

## Robot của em

Chủ dự án duyệt bản mẫu ngày 2026-12-29. Hiện ra khi học sinh vào Playground lần đầu, ngay sau khi tự tay lắp xong robot. Không có đường vào từ phần học. Các lần sau mở lại bằng nút Trang trí trong Playground. Chỉ là phần vẽ: không đưa vào mô phỏng, không ảnh hưởng tới policy hay điểm.

- **Bàn tay làm mẫu:** khi cả hai robot chưa có đồ, bàn tay bấm vào một ô màu rồi bấm lên thân robot, lặp mãi cho tới khi học sinh bấm vào màn. Dùng chung với phần lắp ráp, mã ở `web/shell/Guide.tsx`.
- **Trái:** robot trên bục, kéo để xoay. Trên đầu có một dòng gợi ý theo mục đang chọn, dưới đáy có Hoàn tác, Làm lại từ đầu và hai nút xoay.
- **Phải:** bốn mục. Màu: 16 màu, ô chọn màu bất kỳ, danh sách bộ phận, bốn bộ phối sẵn. Phụ kiện: mắt kính, sừng, mũ, tóc, râu, mỗi loại 3 tới 5 món, mỗi loại đeo một món. Sticker: 5 hình, 3 cỡ. Cọ vẽ: 3 cỡ nét, cục tẩy.
- **Hai robot** đứng cạnh nhau theo hàng ngang, khung chỉ thấy một. Mũi tên bên phải khung đưa robot tay trượt vào từ bên phải trong 0,68 giây, mũi tên bên trái đưa robot chân trở lại. Robot không xoay. Hai nút tên robot ở trên cũng làm vậy. Bớt chuyển động thì đổi ngay.
- **Lưu:** robot diễn một động tác mẫu và luôn diễn hết. Trong lúc đó vẫn xoay, tô, dán, thay đồ được, riêng cọ vẽ phải chờ.
- **Vào chơi:** nằm cạnh nút Lưu. Còn đồ chưa lưu thì nút tắt, lưu xong thì sáng lên và dẫn thẳng tới Chọn trò.
- **Thoát** khi chưa lưu thì tự lưu. Mất mạng thì ở lại và báo.
- Máy tính bảng và điện thoại: robot ở trên, bảng đồ ở dưới.
