# 7. Thực hành 2D: con lắc học bằng phần thưởng

> Phần đầu tệp mô tả bản **đang chạy**, dùng bảng Q. Chủ dự án đã chốt chuyển sang mạng nơ-ron và hình Gymnasium. Thiết kế nằm ở mục [Bản mới: mạng nơ-ron](#bản-mới-mạng-nơ-ron-chưa-dựng) cuối tệp. Dựng xong thì viết lại phần đầu.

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

## Bản mới: mạng nơ-ron (chưa dựng)

Chủ dự án chốt ngày 2026-12-28, qua phỏng vấn. Số đo dưới đây lấy từ bản thử viết ngoài kho, chạy trên máy phát triển.

### Đã chốt

| Câu hỏi | Trả lời |
|---|---|
| Bài nào dùng mạng nơ-ron | Tất cả bài huấn luyện 2D: bốn bài con lắc và bài `thpt.c4.b4` Con lắc trên xe |
| Tham khảo | CleanRL: `dqn.py`, `ppo.py` |
| Hình | Giống hệt Gymnasium |
| THPT tự chỉnh | Hàm phần thưởng, số nơ-ron, tốc độ học, số ván tập. Lớp 5 và THCS vẫn chỉ đặt phần thưởng |
| Khởi tạo | Seed cố định. Máy chủ train lại đúng như vậy để chấm |
| Thời gian chờ tối đa | 30 giây trên laptop yếu |
| Hiện trong lúc train | Đường cong học, chơi thử sau mỗi đợt, đường sai số (loss). Loss chỉ hiện ở THPT |
| Sao bài xe đẩy | 1 sao: trung bình từ 200 bước. 2 sao: từ 475. 3 sao: cả ba seed đều từ 475 |

Không có sơ đồ mạng nơ-ron: chủ dự án không chọn.

### Thuật toán

Tự viết, không dùng TensorFlow.js. Mạng hai lớp ẩn bằng nhau, ReLU, Adam (0,9; 0,999; 1e-8), số thực 64 bit.

| | Con lắc | Xe đẩy |
|---|---|---|
| Thuật toán | DQN | PPO, mạng policy và mạng giá trị riêng |
| Vì sao | Nối tiếp bài Q-learning `thpt.c3.b2` | Nối tiếp bài Policy gradient và PPO `thpt.c3.b4` |
| Vào | cos góc, sin góc, tốc độ ÷ 8 | Vị trí, vận tốc, góc, tốc độ góc |
| Ra | Giá trị của 5 mức mô-men −2, −1, 0, 1, 2 | Một số, qua sigmoid thành xác suất đẩy sang phải |
| Mặc định | 48 nơ-ron, tốc độ học 0,005, 150 ván | 32 nơ-ron, tốc độ học 0,0025, 200 ván |
| Một ván | 201 bước vật lý, giữ mỗi hành động 3 bước | Tới khi đổ hoặc đủ 500 bước |
| Riêng | Bộ nhớ 10.000, lô 32, học sau mỗi 2 quyết định, bắt đầu từ quyết định 300, chép mạng đích mỗi 250, chiết khấu 0,97, thăm dò giảm từ 1 về 0,05 trong 40% số ván đầu, chặn gradient ở 10 | 4 môi trường × 128 bước mỗi đợt, tối đa 60 đợt, 4 lượt học × 4 lô, chiết khấu 0,99, GAE 0,95, chặn tỉ số 0,2, entropy 0,01, chặn gradient ở 0,5, tốc độ học giảm dần về 0, lớp cuối của policy khởi tạo nhân 0,01 |

Khác CleanRL: ít bước hơn nhiều (CleanRL mặc định 500.000), mạng nhỏ hơn, PPO dùng ReLU thay tanh. Lý do là giới hạn 30 giây và kết quả phải giống nhau trên mọi máy.

Bốn điều phải giữ:

1. **Chỉ dùng cộng, nhân, chia và `Math.sqrt`.** `sin`, `cos` lấy của `lab2d`, `exp` tự viết. Không dùng `Math.exp`, `Math.tanh`, `Math.log`, `Math.pow`. Bản thử làm vậy và ra cùng một mạng, giống từng con số, trên Chrome, Firefox và WebKit.
2. **Chuẩn hóa phần thưởng của con lắc:** chia cho giá trị tuyệt đối lớn nhất của hàm trên một lưới trạng thái (góc −3 đến 3 bước 0,5; tốc độ −8 đến 8 bước 2; cả 5 mô-men). Nếu không, tốc độ học phù hợp sẽ phụ thuộc cách học sinh viết hàm.
3. **Giữ mạng tốt nhất:** chia quá trình thành 30 đợt, sau mỗi đợt thử 10 lần không thăm dò, giữ mạng có kết quả cao nhất. Hòa thì lấy mạng mới hơn.
4. **Chấm bằng số đo, không bằng phần thưởng:** con lắc như hiện tại, xe đẩy bằng số bước giữ được.

### Kết quả mong đợi

Cách đo và mốc sao của con lắc giữ nguyên. Ba số là seed 1, 2, 3.

| Con lắc, mặc định | Đứng vững trên 10 | Mô-men trung bình | Sao |
|---|---|---|---|
| Thẻ Quay thật nhanh | 0, 0, 0 | 1,99 | 0 |
| Thẻ Nằm yên | 0, 0, 0 | 0,00 | 0 |
| Thẻ Hướng lên trên, cũng là 1; 0; 0 | 10, 10, 10 | 1,20 | Lớp 5: 3. THCS: 2 |
| 0,2; 0,6; 0 | 0, 0, 0 | 1,67 | 0 |
| 1; 0,2; 0,1 | 10, 10, 10 | 0,64 | 3 |
| Hàm mẫu THPT | 10, 10, 10 | 0,79 | 3 |

| Chỉnh một núm, hàm mẫu THPT | Đứng vững, seed 1, 2, 3 |
|---|---|
| 4, 8 nơ-ron | 0, 0, 0 |
| 16 nơ-ron | 0, 0, 10 |
| 64 nơ-ron | 10, 10, 10 |
| Tốc độ học 0,0001 | 0, 0, 0 |
| Tốc độ học 0,001 | 0, 5, 1 |
| Tốc độ học 0,05 | 0, 0, 0 |
| 30 ván | 0, 0, 0 |
| 60 ván | 0, 8, 6 |
| 100, 300 ván | 10, 10, 10 |

| Xe đẩy, thưởng 1 điểm mỗi bước | Số bước trung bình, seed 1, 2, 3 |
|---|---|
| 4 nơ-ron, 100 ván | 49, 36, 252 |
| 8 nơ-ron, 200 ván | 368, 58, 500 |
| 32 nơ-ron, 50 ván | 154, 9, 50 |
| 32 nơ-ron, 200 ván (mặc định) | 500, 500, 500 |
| 64 nơ-ron, 200 ván | 500, 500, 456 |

Bản dựng lại lấy số ngẫu nhiên theo thứ tự khác thì các số lẻ sẽ khác. Cần khớp là **số sao và xu hướng**. Dựng xong thì chốt số thật vào kiểm thử, như `pendulum.test.mjs` đang làm.

**Thời gian.** Con lắc mặc định khoảng 1,4 giây mỗi seed, xe đẩy khoảng 0,6 giây. Bấm máy trong Chrome với CPU làm chậm 6 lần thì thời gian tăng khoảng 6 lần, tức khoảng 9 giây mỗi seed. Nặng nhất là 64 nơ-ron và 300 ván, ước khoảng 27 giây. Bài ba seed phải chạy ba Worker song song. Máy chỉ có hai nhân thì có thể vượt 30 giây: phải đo trên máy thật.

### Hình giống Gymnasium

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

Vùng "Đích", mười vòng tròn nhỏ và dải đáy vẫn giữ, vì chúng là phần của màn chứ không phải của hình. Vùng "Đích" chuyển ra ngoài hình hoặc bỏ: gửi ảnh cho chủ dự án chọn.

### Màn khi đang train

- Chia 30 đợt. Cứ 3 đợt thì phát một lần chơi thử của mạng lúc đó, nhanh gấp khoảng 10 lần, để thấy nó giỏi dần. Worker vẫn train tiếp trong lúc phát.
- Máy nhanh train xong sớm thì vẫn phát nốt, tổng khoảng 10 giây. Chọn Bớt chuyển động thì bỏ qua, hiện ngay kết quả.
- Nút Huấn luyện khóa trong lúc train, thêm nút Dừng vì thời gian chờ dài hơn trước.
- Giới hạn 2 giây im lặng vẫn dùng được nếu Worker báo sau mỗi đợt và mỗi đợt dưới 2 giây trên máy yếu. Cấu hình nặng nhất trên máy yếu gần chạm mức này, nên phải báo dày hơn trong một đợt.

### Hợp đồng dữ liệu cần đổi

- `Lab2dLesson.start` thêm `network?: { hidden, learningRate, games }`. Bài không có trường này thì học sinh không thấy núm chỉnh và dùng mặc định.
- `SubmissionPayload` của `lab2d`, chế độ `code`, thêm `network` với cùng ba số. Schema chỉ nhận giá trị trong danh sách, để không ai bắt máy chủ train mạng khổng lồ.
- `Lab2dRule` thêm `{ rule: 'meanStepsAtLeast', steps, everySeed? }`.

| Núm | Con lắc | Xe đẩy |
|---|---|---|
| Số nơ-ron | 4, 16, 48, 64 | 4, 8, 32, 64 |
| Tốc độ học | 0,0001; 0,001; 0,005; 0,05 | 0,0001; 0,0025; 0,05 |
| Số ván | 30, 60, 100, 150, 300 | 50, 100, 200, 400 |

Ở xe đẩy, tốc độ học 0,05 vẫn học được, nên đừng viết bài học nói rằng nó sẽ hỏng.

### Ảnh hưởng tới phần khác

| Phần | Việc |
|---|---|
| Máy chấm (giai đoạn 4) | Bài ba seed tốn khoảng 4 giây thay vì 0,2 giây. Tiêu chí 40 bài trong hai phút ở `docs/09` cần từ hai tiến trình chấm song song |
| Bài học | `thpt.c3.b3`, `thpt.c3.b2`, `thpt.c3.b4`, ngân hàng `thpt.c3.b5` và `course.thpt.json` có nhắc Q-learning hoặc bảng Q. Phần lý thuyết Q-learning vẫn đúng và nên giữ, vì DQN là Q-learning có mạng. Phần nói con lắc của web dùng bảng thì phải viết lại |
| `thpt.c4.b4` | Soạn nội dung mới. Trạng thái đầu nên là cấu hình kém, ví dụ 4 nơ-ron và 50 ván, để có chỗ cải thiện |
| `ui` | Năm màu của Gymnasium phải khai báo ở `packages/ui`, vì lint chặn mã màu ở nơi khác |
| `NOTICE` | Ghi Gymnasium (MIT, OpenAI và Farama Foundation) và CleanRL (MIT, CleanRL developers) |

### Chưa thử

- Hàm phần thưởng do học sinh viết cho xe đẩy. Bản thử chỉ dùng thưởng 1 điểm mỗi bước. Có lẽ cũng cần chuẩn hóa như con lắc.
- Laptop yếu và máy tính bảng thật.
- Hàm phần thưởng có `Math.exp` hay `**` với số mũ lẻ: có thể khác nhau ở chữ số cuối giữa các trình duyệt, làm máy chủ ra số sao khác.

### Xong khi

- [ ] Kết quả giống nhau từng số trên Chrome, Firefox, WebKit và Node.
- [ ] Năm bài 2D cho đúng số sao ở bảng trên. Bài xe đẩy có lời giải ba sao.
- [ ] Mỗi núm chỉnh cho thấy khác biệt như bảng trên.
- [ ] Dưới 30 giây trên laptop yếu thật, trang không khựng trong lúc train.
- [ ] Ảnh con lắc và xe đẩy đặt cạnh ảnh chụp từ Gymnasium, chủ dự án duyệt.
- [ ] Hàm lặp vô tận vẫn bị tắt, code học sinh vẫn không gọi được mạng.
