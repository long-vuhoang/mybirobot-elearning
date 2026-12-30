# UI: trang chủ và Lộ trình

Mục lục và cách đọc số đo: [docs/05](../05-ui-ux.md).

## Trang chủ

Một cột rộng 696 px ở giữa.
1. "Chào Hà My". Bên dưới là khung chuỗi ngày học: số ngày và bảy ngọn lửa cho bảy ngày gần nhất.
2. Thẻ bài đang học: tên chương, tên bài, câu hỏi gợi mở (`ask`), thanh bước, nút **Học tiếp**, hình 190 px. Hai mũi tên hai bên lướt qua thẻ của từng chương: tên, học gì, xong bao nhiêu bài, nút **Xem các bài** mở chương đó ở danh sách bên dưới. Lướt được cả bằng hàng chấm, phím mũi tên và vuốt ngang. Chấm viền cam là chương đang học. Màn dưới 1080 px thì mũi tên và chấm nằm trên thẻ.
3. "Lộ trình của em": nút lọc Tất cả, Lý thuyết, 2D, 3D. Thanh tiến độ và "Đã xong 6 trên 25 bài". Danh sách chương, chương đang học mở sẵn. Bài đã mở có nút Học tiếp hoặc Ôn lại ngay tại chỗ. Rê chuột, chạm hoặc chọn bằng bàn phím thì hiện khung mô tả: hình động, bài để làm gì, học xong làm được gì. Khi lọc, chỉ hiện chương có bài thuộc loại đó.

## Lộ trình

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

## Xếp hạng

Một cột rộng 640 px: "Xếp hạng lớp 8A", một dòng nói cách tính, rồi cả lớp từ cao xuống thấp. Ba hạng đầu có vòng tròn màu. Dòng của học sinh đang xem có viền `--brand`, và dính lại ở mép màn khi cuộn qua. Ai chưa có XP tuần này thì không có hạng, chỉ có dấu gạch.

## Tài khoản

Tab Tài khoản: họ tên, lớp, trường, tên đăng nhập (chỉ xem), đổi mật khẩu, đăng xuất. Tab Màn hình học: nền, cỡ chữ, chuyển động, âm thanh.

## Hòm thư góp ý

Phong bì ở góc phải trên của mọi màn, cạnh nút sáng tối. Chỉ có ở bản dùng thử. Bấm ra hộp: loại (Lỗi, Nội dung, Trải nghiệm), ô viết, người gửi (Học sinh, Giáo viên, Người thử), nút Gửi. Thư tự ghi tên màn, tiêu đề đang hiện, địa chỉ, cỡ màn và trình duyệt. Không ghi tên hay tài khoản, và nhắc đừng viết thông tin riêng. Gửi hỏng thì chữ còn nguyên. Mã nhận thư ở `apps/mailbox`, chạy trên Cloudflare.
