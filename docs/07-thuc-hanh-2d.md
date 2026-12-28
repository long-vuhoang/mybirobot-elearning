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

Chủ dự án chốt ngày 2026-12-28: mọi bài huấn luyện 2D dùng mạng nơ-ron thật, tham khảo `dqn.py` và `ppo.py` của CleanRL, hình giống hệt Gymnasium. Mã ở `packages/lab2d`. Bản cũ dùng bảng Q còn ở `reference/lab2d`.

Tự viết, không dùng TensorFlow.js. Mạng hai lớp ẩn bằng nhau, ReLU, Adam (0,9; 0,999; 1e-8), số thực 64 bit.

| | Con lắc | Xe đẩy |
|---|---|---|
| Vật lý | `Pendulum-v1`: bước 0,05 giây, mô-men tối đa 2 N·m, tốc độ tối đa 8 rad/s | `CartPole-v1`: bước 0,02 giây, lực 10 N, thua khi lệch quá 2,4 m hoặc 12° |
| Thuật toán | DQN | PPO, mạng policy và mạng giá trị riêng |
| Vì sao | Nối tiếp bài Q-learning `thpt.c3.b2` | Nối tiếp bài Policy gradient và PPO `thpt.c3.b4` |
| Vào | cos góc, sin góc, tốc độ ÷ 8 | Vị trí, vận tốc, góc, tốc độ góc |
| Ra | Giá trị của 5 mức mô-men −2, −1, 0, 1, 2 | Một số, qua sigmoid thành xác suất đẩy sang phải |
| Mặc định | 48 nơ-ron, tốc độ học 0,005, 150 ván | 32 nơ-ron, tốc độ học 0,0025, 200 ván |
| Một ván | 201 bước vật lý, giữ mỗi hành động 3 bước | Tới khi đổ hoặc đủ 500 bước |
| Riêng | Bộ nhớ 10.000, lô 32, học sau mỗi 2 quyết định, bắt đầu từ quyết định 300, chép mạng đích mỗi 250, chiết khấu 0,97, thăm dò giảm từ 1 về 0,05 trong 40% số ván đầu, chặn gradient ở 10 | 4 môi trường × 128 bước mỗi lần cập nhật, tối đa 60 lần, 4 lượt học × 4 lô, chiết khấu 0,99, GAE 0,95, chặn tỉ số 0,2, entropy 0,01, chặn gradient ở 0,5 |

Khác CleanRL:

- Ít bước hơn nhiều (CleanRL mặc định 500.000), mạng nhỏ hơn, PPO dùng ReLU thay tanh. Lý do là thời gian chờ và kết quả phải giống nhau trên mọi máy.
- **Tốc độ học của DQN giảm dần về 0.** Không giảm thì mạng còn dao động lúc kết thúc: thử 8 seed với `1; 0,2; 0,1`, mô-men trung bình nằm rải từ 0,66 đến 1,24, nên sao thứ ba là chuyện may rủi. Giảm dần thì còn 0,65 đến 0,87.
- Phần thưởng của xe đẩy nhân 0,02. Tổng phần thưởng về sau lớn gấp 100 lần phần thưởng một bước, thu nhỏ lại thì mạng giá trị đoán kịp.

Năm điều phải giữ:

1. **Chỉ dùng cộng, trừ, nhân, chia và `Math.sqrt`.** `sin`, `cos`, `exp` tự viết ở `numbers.ts`. Không dùng `Math.sin`, `Math.exp`, `Math.tanh`, `Math.log`, `Math.pow`: các trình duyệt được phép tính chúng lệch nhau ở chữ số cuối, và sai lệch đó đủ làm kết quả học khác đi.
2. **Chuẩn hóa phần thưởng:** chia cho giá trị tuyệt đối lớn nhất của hàm trên một lưới trạng thái. Nếu không, tốc độ học phù hợp sẽ phụ thuộc cách học sinh viết hàm.
3. **Giữ mạng tốt nhất:** chia quá trình thành 30 đợt, sau mỗi đợt thử 10 lần không thăm dò, giữ mạng có kết quả cao nhất. Hòa thì lấy mạng mới hơn.
4. **Chấm bằng số đo, không bằng phần thưởng.** Con lắc: 10 lần thả từ gần đáy, mỗi lần 10 giây, đứng vững là 2 giây cuối lệch đỉnh dưới 0,3 rad. Xe đẩy: số bước giữ được, trung bình 10 lần thử.
5. **Trong Worker, thay `Math.sin` và `Math.cos` bằng bản của `lab2d`** trước khi chạy hàm của học sinh. Máy chấm phải thay y như vậy.

## Kết quả chuẩn

Chốt trong `packages/lab2d/src/*.test.ts`. Đổi thuật toán thì số đổi theo, và máy chấm phải đổi cùng lúc.

| Con lắc, mặc định | Đứng vững, seed 1, 2, 3 | Mô-men trung bình, seed 1 | Sao |
|---|---|---|---|
| Thẻ Quay thật nhanh | 0, 0, 0 | 1,76 | 0 |
| Thẻ Nằm yên | 0, 0, 0 | 0,00 | 0 |
| Thẻ Hướng lên trên, cũng là 1; 0; 0 | 10, 10, 10 | 0,92 | Lớp 5: 3. THCS: 2 |
| 0,2; 0,6; 0 | 0, 0, 0 | 1,93 | 0 |
| 1; 0,2; 0,1 | 10, 10, 10 | 0,77 | 3 |
| Hàm mẫu của `thpt.c4.b3` | 10, 10, 10 | 0,70 | 3 |
| Phần thưởng gốc của Gymnasium, `thpt.c3.b3` | 10, 10, 10 | 1,18 | 2 |

Ở bài THCS, `1; 0; 0` chỉ hơn mốc 0,9 N·m một chút. Bài dùng một seed cố định nên lúc nào cũng ra 0,92.

| Chỉnh một núm, hàm mẫu THPT | Đứng vững, seed 1, 2, 3 |
|---|---|
| 4 nơ-ron | 0, 0, 0 |
| 16 nơ-ron | 0, 6, 0 |
| 64 nơ-ron | 10, 10, 10 |
| Tốc độ học 0,0001; 0,001; 0,05 | 0, 0, 0 |
| 30 ván | 0, 0, 0 |
| 60 ván | 7, 1, 0 |
| 100 ván | 10, 10, 7 |
| 300 ván | 10, 10, 10 |

| Xe đẩy, thưởng 1 điểm mỗi bước | Số bước trung bình, seed 1, 2, 3 |
|---|---|
| 32 nơ-ron, 200 ván (mặc định) | 500; 496,4; 500 |
| 4 nơ-ron, 50 ván (lúc mở bài) | 9, 10, 11 |
| 4 nơ-ron, 200 ván | 51, 53, 313 |
| 8 nơ-ron, 200 ván | 236, 68, 241 |
| 64 nơ-ron, 200 ván | 500, 500, 500 |
| 50 ván; 100 ván; 400 ván | 170, 128, 9; 309, 201, 500; 500, 500, 500 |
| Tốc độ học 0,0001; 0,05 | 100, 10, 9; 500, 500, 500 |

Tốc độ học 0,05 vẫn học được ở xe đẩy, nên đừng viết bài học nói rằng nó sẽ hỏng.

| Hàm phần thưởng khác cho xe đẩy, cấu hình mặc định | Số bước |
|---|---|
| Thưởng gậy thẳng: `1 - Math.abs(angle) / 0.2` | 500, 500, 500 |
| Thưởng ở giữa ray: `1 - Math.abs(position) / 2.4` | 500, 500, 500 |
| Phạt mọi bước: `-1` | 10, 10, 9. Máy học cách cho gậy đổ sớm để khỏi bị phạt |

**Thời gian** trên máy phát triển: con lắc mặc định khoảng 1,2 giây mỗi seed, xe đẩy 0,9 giây. Nặng nhất (64 nơ-ron, 300 hoặc 400 ván, ba seed) mất 10 giây khi chỉ được dùng hai nhân. **Chưa đo trên laptop yếu thật.** Giới hạn chủ dự án đặt ra là 30 giây.

## Các cách đặt phần thưởng

| `mode` | Cấp | Giao diện | Gửi lên máy chủ |
|---|---|---|---|
| `cards` | Lớp 5 | Ba thẻ | Mã thẻ |
| `sliders` | THCS | Hướng lên 0 đến 1, Quay nhanh −1 đến 1, Dùng nhiều lực 0 đến 1, bước 0,1. Số âm hiện là "phạt" | Ba trọng số |
| `code` | THPT | Con lắc: `reward({ angle, speed, torque })`. Xe đẩy: `reward({ position, speed, angle, spin, force })`, gọi sau mỗi bước | Code, và ba núm nếu bài có |

Trước khi học, gọi thử hàm ở vài trạng thái. Trả về thứ không phải số hữu hạn, lúc thử hay lúc đang học, thì báo "Hàm phải trả về một con số ở mọi trạng thái."

Bài nào có `start.network` thì học sinh thấy ba núm. Các mức nằm ở `packages/contracts/src/network.ts`, ngoài danh sách thì bị từ chối:

| Núm | Con lắc | Xe đẩy |
|---|---|---|
| Số nơ-ron | 4, 16, 48, 64 | 4, 8, 32, 64 |
| Tốc độ học | 0,0001; 0,001; 0,005; 0,05 | 0,0001; 0,0025; 0,05 |
| Số ván | 30, 60, 100, 150, 300 | 50, 100, 200, 400 |

Schema chỉ biết ba số có nằm trong danh sách chung hay không. Máy chủ phải gọi thêm `isNetworkFor(env, network)` để đúng môi trường của bài.

Sao của xe đẩy: 1 sao khi trung bình ba seed từ 200 bước, 2 sao từ 475, 3 sao khi seed nào cũng từ 475.

## Hình giống Gymnasium

Số đo lấy từ `render()` của `pendulum.py` và `cartpole.py`. Vẽ bằng SVG hoặc canvas, trục y hướng lên. Nền luôn trắng, kể cả khi web ở nền tối.

| Con lắc, khung 500 × 500 | |
|---|---|
| Tỉ lệ | 500 ÷ 4,4 điểm cho một mét, trục ở giữa khung |
| Thanh | Dài 1 m, rộng 0,2 m, hai đầu bo tròn, màu rgb(204, 77, 77) |
| Trục | Chấm đen bán kính 0,05 m |
| Mô-men | Mũi tên cong quanh trục, cạnh bằng \|mô-men\| ÷ 2 mét, lật theo chiều. Gymnasium dùng ảnh `clockwise.png`; vẽ lại bằng đường nét, không chép ảnh |

| Xe đẩy, khung 600 × 400 | |
|---|---|
| Tỉ lệ | 600 ÷ 4,8 điểm cho một mét |
| Ray | Đường đen mảnh ngang khung, cách đáy 100 |
| Xe | Chữ nhật đen 50 × 30, tâm nằm trên ray |
| Gậy | Rộng 10, dài 125, chân ở trên tâm xe 7,5, màu rgb(202, 152, 101) |
| Khớp | Chấm bán kính 5, màu rgb(129, 132, 203) |

Vật lý xe đẩy theo `CartPole-v1`: trọng lực 9,8; xe 1 kg; gậy 0,1 kg, nửa chiều dài 0,5 m; lực 10 N; bước 0,02 giây; thua khi lệch quá 2,4 m hoặc 12°. Bốn số khởi đầu lấy ngẫu nhiên từ −0,05 đến 0,05.

Mũi tên mô-men vẽ lại bằng đường nét, không chép ảnh. Góc dương quay ngược chiều kim đồng hồ, đúng như Gymnasium. Vùng "Đích" cũ thay bằng một dòng chữ xanh ở trên hình. Mười vòng tròn nhỏ vẫn giữ: ở xe đẩy, vòng đầy dần theo số bước giữ được.

## Chạy trong web

- Mỗi seed một Worker, chạy song song. Worker báo sau mỗi đợt, và ít nhất bốn lần mỗi giây trong lúc học.
- Màn hiện dần 30 đợt trong khoảng 10 giây. Cứ 3 đợt thì phát một lần chơi thử của mạng lúc đó, nhanh gấp 10 lần. Máy train xong sớm thì vẫn phát nốt. Chọn Bớt chuyển động thì hiện ngay kết quả.
- Xong thì phát lại lần thử thứ ba: đúng tốc độ thật, giữ 2 giây, lặp ba vòng rồi dừng.
- Đường sai số chỉ có ở THPT. Độ lớn của nó tùy hàm phần thưởng, nên chỉ vẽ hình dạng, không ghi số.
- Nút Huấn luyện và ba núm khóa trong lúc học. Có nút Dừng.
- Worker im lặng quá 2 giây thì tắt, báo "Hàm phần thưởng chạy mãi không dừng."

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

Bài xe đẩy, theo số bước: chưa sao thì "Gậy đổ sau trung bình n bước", một hoặc hai sao thì "Giữ được trung bình n trên 500 bước" kèm điều còn thiếu, ba sao thì "Cả ba seed đều giữ được gậy từ n bước".

Câu đầy đủ nằm ở `apps/web/src/lab2d/text.ts`.

## Các bài 2D còn lại

| Bài | Chế độ, chưa có thiết kế |
|---|---|
| Giữ thăng bằng cây gậy (lớp 5), Tự tay giữ con lắc (THCS) | `manual`: học sinh điều khiển bằng tay |
| Viết PD cho con lắc (THPT) | `pd`: học sinh viết hàm mô-men |

## Còn phải kiểm

- [ ] Trùng từng số trên WebKit. Chrome, Firefox và Node đã trùng.
- [ ] Dưới 30 giây trên laptop yếu và máy tính bảng thật, trang không khựng trong lúc học.
- [ ] Hàm phần thưởng có `Math.exp` hay `**` với số mũ lẻ: có thể khác nhau ở chữ số cuối giữa các trình duyệt, làm máy chủ ra số sao khác.
- [ ] Máy chấm (giai đoạn 4): bài ba seed tốn vài giây. Tiêu chí 40 bài trong hai phút ở `docs/09` cần từ hai tiến trình chấm song song.
