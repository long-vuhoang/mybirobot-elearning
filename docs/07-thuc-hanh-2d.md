# 7. Thực hành 2D: con lắc học bằng phần thưởng

## Bài này để làm gì

Học sinh thiết kế phần thưởng, máy học theo, rồi học sinh thấy hậu quả của phần thưởng mình viết. Đây là bước chuẩn bị cho việc tinh chỉnh phần thưởng của robot thật, nên ba số hạng của con lắc ứng với ba nhóm số hạng ở robot:

| Con lắc | Robot hai chân | Robot hai tay |
|---|---|---|
| Thưởng hướng lên đích | Đi đúng vận tốc được lệnh | Tay tới gần đích |
| Chỉnh điểm cho tốc độ quay | Phạt thân lắc | Phạt khớp quay quá nhanh |
| Phạt dùng nhiều lực | Phạt gia tốc khớp và lệnh đổi đột ngột | Phạt chuyển động giật |

Động cơ yếu hơn trọng lực, nên con lắc phải tự tìm cách đu lấy đà. Đó là lý do bài cần học tăng cường chứ không chỉ cần một công thức.

## Môi trường và thuật toán

Dùng nguyên `reference/lab2d/pendulum.mjs`. Không viết lại, không thay bằng thư viện học máy.

| Thông số | Giá trị |
|---|---|
| Vật lý | Như Gymnasium Pendulum-v1: bước 0,05 giây, mô-men tối đa 2 N·m, tốc độ tối đa 8 rad/s |
| Thuật toán | Q-learning dạng bảng, 48 mức góc × 41 mức tốc độ × 5 mức mô-men |
| Số lượt tập | 3.000, mỗi lượt tối đa 200 quyết định |
| Theo dõi | Cứ 100 lượt thì thử 10 lần, vẽ một điểm lên đường cong, giữ bảng Q tốt nhất |
| Đo cuối | 10 lần thả từ gần đáy, mỗi lần 10 giây. Đứng vững: 2 giây cuối lệch đỉnh dưới 0,3 rad |
| Thời gian | Khoảng 0,07 giây cho cả 3.000 lượt trên một nhân CPU, chưa tính vẽ |

Kết quả phải giống nhau trên mọi máy với cùng seed. Vì vậy `sin`, `cos` được viết bằng phép cộng, nhân, chia thay cho `Math.sin`, `Math.cos`. Các trình duyệt được phép tính hàm lượng giác lệch nhau ở chữ số cuối, và sai lệch đó đủ làm kết quả học khác đi.

## Kết quả chuẩn

Bản dựng lại phải ra đúng các số này. Chúng có sẵn trong `pendulum.test.mjs`.

| Phần thưởng (hướng lên; quay nhanh; phạt lực) | Đứng vững | Mô-men trung bình | Sao |
|---|---|---|---|
| Thẻ Quay thật nhanh | 0 trên 10 | | 0 |
| Thẻ Nằm yên | 0 trên 10 | | 0 |
| Thẻ Hướng lên trên | 10 trên 10 | | 3 (lớp 5) |
| 0,2; 0,6; 0 | 0 trên 10 | | 0 |
| 1; 0; 0 | 10 trên 10 | 1,10 | 2 |
| 1; 0,2; 0,1 | 8 trên 10 | 0,63 | 3 |
| Hàm mẫu THPT, seed 1, 2, 3 | 8, 10, 9 trên 10 | | 3 |

## Ba cách đặt phần thưởng

| `mode` | Cấp | Giao diện | Gửi lên máy chủ |
|---|---|---|---|
| `cards` | Lớp 5 | Ba thẻ | Mã thẻ |
| `sliders` | THCS | Hướng lên 0 đến 1, Quay nhanh −1 đến 1, Dùng nhiều lực 0 đến 1, bước 0,1. Số âm hiện là "phạt" | Ba trọng số |
| `code` | THPT | Hàm `reward({ angle, speed, torque })` | Code |

Với `code`:

- Trước khi học, gọi thử hàm ở ba trạng thái. Trả về thứ không phải số hữu hạn thì báo "Hàm phải trả về một con số ở mọi trạng thái."
- Trong Worker, thay `Math.sin` và `Math.cos` bằng bản của `pendulum.mjs` (đưa góc về khoảng −π đến π trước khi tính), để hàm của học sinh cũng cho kết quả giống nhau trên mọi máy.
- Chỉ đường cong và số đo dùng để chấm. Tổng phần thưởng học sinh tự viết không bao giờ là điểm.

## Chạy trong web

- Huấn luyện trong Worker riêng. Gửi về trang sau mỗi 100 lượt: số lượt, đường cong, góc hiện tại của con lắc để vẽ.
- Học xong thì phát lại lần thử thứ ba: chạy 10 giây, giữ 2 giây, lặp ba vòng rồi dừng.
- Kéo dài thời gian hiển thị cho học sinh kịp nhìn đường cong lớn dần: khoảng 1 đến 2 giây cho cả quá trình.
- Hàm của học sinh lặp vô tận: Worker không trả lời sau 2 giây thì tắt, báo "Hàm phần thưởng chạy mãi không dừng."
- Bấm Huấn luyện lại thì bỏ Worker cũ, tạo Worker mới.

## Nhận xét

Dải đáy nói về hành vi, không nói về con số trước:

| Điều kiện | Tiêu đề |
|---|---|
| 0 sao, tốc độ trung bình trên 3,5 rad/s | Con lắc quay tít, không chịu dừng |
| 0 sao, chưa lần nào lên quá ngang | Con lắc nằm im |
| 0 sao, còn lại | Mới đứng vững n trên 10 lần |
| 1 sao | Đứng vững n trên 10 lần. Muốn thêm sao, cần ít nhất 8 lần |
| 2 sao | Đứng vững n trên 10 lần. Còn tốn lực |
| 3 sao | Đứng vững n trên 10 lần, lại ít tốn lực |

Câu đầy đủ cho từng cấp nằm trong `reference/ui/ma-nguon-mau/ThucHanh2D.html`.

## Các bài 2D còn lại

Lộ trình có 8 bài 2D. Ba bài mẫu ở trên đã có đủ. Các bài sau dùng chung môi trường nhưng cần chế độ mới, và chưa có thiết kế:

| Bài | Chế độ |
|---|---|
| Giữ thăng bằng cây gậy (lớp 5), Tự tay giữ con lắc (THCS) | `manual`: học sinh điều khiển bằng tay |
| Viết PD cho con lắc (THPT) | `pd`: học sinh viết hàm mô-men |
| Tự train con lắc (THPT) | `code`, so hai hàm phần thưởng |
| Con lắc trên xe (THPT) | Môi trường `cartpole`, cần viết thêm |
