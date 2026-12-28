# 10. Dành cho AI phụ trách bài học

Đọc tệp này nếu bạn được giao **kiểm tra, dựng hoặc review bài học**. Bạn không viết mã web. AI viết mã đọc [STATUS.md](../STATUS.md).

## Vai trò và giới hạn

| Được làm | Không được làm |
|---|---|
| Sửa, thêm tệp trong `content/lessons`, `content/labs`, `content/banks` và `content/course.<cấp>.json` | Sửa mã trong `apps/`, `packages/`, `sdk/`, `tools/` |
| Ghi kết quả review vào mục "Duyệt nội dung" của `STATUS.md` | Sửa `content/validate.mjs`, `content/nguon-tham-khao.md`, `docs/`. Cần thì xin chủ dự án duyệt |
| Đề xuất hình tương tác hoặc loại câu mới | Tự ghi là "đã được chuyên môn duyệt". Chỉ người có chuyên môn mới được kết luận như vậy |

- **Mỗi việc một nhánh, một cấp học.** `content/lop5`, `content/thcs`, `content/thpt` là ba module. Sửa hai cấp trong một nhánh thì `check:scope` chặn.
- **Không đổi mã bài và mã bước đã có** (`thcs.c2.b2`, `s3`, `q05`). Tiến độ của học sinh gắn với mã đó. Thêm bài vào giữa chương thì dùng mã mới, không đánh số lại.
- **Không đưa nội dung `content/banks` hay `test-results/noi-dung.md` cho học sinh.** Hai chỗ đó có đáp án.

## Bắt đầu

1. Đọc [STATUS.md](../STATUS.md), mục "Duyệt nội dung", để biết bài nào đang chờ.
2. Đọc [docs/04](04-khuon-noi-dung.md): khuôn tệp và danh mục hình. Đọc [docs/06](06-luong-hoc-va-cham-diem.md): học sinh đi qua một bài thế nào.
3. Đọc ba bài mẫu: `content/lessons/lop5.c2.b2.json`, `thcs.c2.b2.json`, `thpt.c1.b1.json`.
4. Tạo nhánh từ `dev`, ví dụ `git switch -c viec/on-chuong-thcs-c5 dev`.

## Bộ kiểm tra tự động bắt được gì

`npm run check:content` chỉ xem **cấu trúc**. Đạt lệnh này chưa có nghĩa là bài đúng.

| Đã tự bắt | Phải tự đọc và nghĩ |
|---|---|
| Thiếu trường, sai tên hình, sai mã bài | Đáp án có đúng không, có lựa chọn thứ hai cũng đúng không |
| Bài lý thuyết không có 4 hoặc 5 bước bắt buộc, quá 2 câu hỏi thêm, bước đầu không phải câu đoán | Các bước có dẫn học sinh tới ý chính không |
| Đáp án kéo nằm ngoài thanh trượt hoặc lệch nấc | Con số trong câu chữ có khớp với hình không |
| Không ghi nguồn | Nguồn có thật sự nói điều đó không |
| THPT gọi là "em", ghi "em/bạn" | Câu có dễ hiểu với lứa tuổi đó không |
| Lớp 5 có đơn vị mô-men | Lớp 5 có khái niệm quá khó không |
| Ngân hàng dưới 16 câu, câu trùng đề | Đoán được đáp án mà không cần hiểu bài |

## Chuẩn của một bài lý thuyết

**Bắt buộc.** Hỏng một mục là bài chưa đạt.

1. **Đúng kiến thức.** Đáp án, công thức, đơn vị, chiều và dấu đều đúng. Mọi con số tính lại được từ tham số của hình, theo bảng ở dưới.
2. **Chỉ một đáp án đúng.** Các lựa chọn khác phải sai rõ ràng, và sai vì một lỗi hiểu nhầm học sinh hay mắc.
3. **Có nguồn thật.** Mỗi ý chính tìm được trong `sources`. Đã tự mở và đọc nguồn. Không chép chữ, hình hay mô phỏng của nguồn.
4. **`feedback.wrong` không nói ra đáp án.** Câu này cũng hiện khi học sinh bấm bóng đèn gợi ý. Nó phải chỉ hướng nghĩ hoặc việc cần thử.
5. **`tooLow` và `tooHigh` chỉ đúng chiều.** `tooLow` hiện khi giá trị kéo nhỏ hơn đáp án, nên phải bảo tăng.
6. **Đúng cấp học.** Lớp 5 không công thức, không N·m. THCS dùng công thức một phép nhân. THPT mới có sin, đạo hàm, học tăng cường.
7. **Đúng xưng hô.** Lớp 5 và THCS là "em". THPT là "bạn", học sinh tự xưng "mình".

**Nên có.** Thiếu thì ghi vào nhận xét.

1. Theo nhịp: đoán, kéo thử, tìm bằng thao tác, gọi tên, áp vào robot của dự án. Lớp 5 bỏ bước công thức.
2. Mỗi bước hỏi đúng một điều. Tiêu đề không quá 140 ký tự.
3. Ít nhất một bước cho học sinh kéo hoặc bấm vào hình.
4. `feedback.correct` nói vì sao đúng, không chỉ khen.
5. Câu ngắn, từ thường dùng. Số thập phân dùng dấu phẩy. Đơn vị có dấu cách trước. Không dùng dấu chấm than.
6. Hình `image` có `alt` mô tả đúng nội dung hình mà không lộ đáp án.

**Câu hỏi thêm và ngưỡng.** Câu khó để phân loại học sinh thì đánh dấu `"bonus": true`, để em nào chưa làm được vẫn học tiếp. Các câu bắt buộc phải là phần cốt lõi mà bài sau dựa vào. Bài cần nắm chắc hơn mức trung bình thì đặt `passPercent`. Khuôn ở [docs/04](04-khuon-noi-dung.md).

## Chuẩn của ngân hàng ôn chương

Mọi mục bắt buộc ở trên, trừ mục 3 và 4: câu ôn chỉ được trả lời một lần, nên `feedback.wrong` được phép giải thích thẳng đáp án. Thêm các mục sau:

1. Ít nhất 16 câu, mỗi bài trong chương có ít nhất 2 câu, `lessonId` trỏ đúng bài.
2. Chỉ dùng câu có `options`.
3. **Không đoán được từ hình thức.** Với 16 câu ba lựa chọn: đáp án đúng là lựa chọn dài nhất ở không quá 6 câu, và mỗi vị trí giữ đáp án đúng từ 4 đến 7 lần.
4. Câu hỏi kiểm tra hiểu, không hỏi nhớ câu chữ trong bài. Không chép nguyên một bước của bài lý thuyết.
5. Ít nhất một phần ba số câu đặt trong tình huống mới, khác ví dụ trong bài.

## Chuẩn của bài thực hành

1. `task` nói rõ phải đạt gì, trong một hoặc hai câu, và khớp với điều kiện sao 1.
2. Ba mức sao tăng dần độ khó. Để trống một nhóm nghĩa là đạt nhóm trước thì được luôn sao đó.
3. **Ba sao phải làm được.** Kiểm tra bằng cách chạy thật, xem các lệnh ở dưới.
4. Bài 3D không chép lại cảnh, khối hay code cho sẵn. Những thứ đó đọc từ SDK theo `sdkLesson`.
5. Không dùng thời gian làm bài hay số lần thử để chấm sao.

## Tính lại con số của từng hình

| `widget` | Cách tính |
|---|---|
| `armSlider` | Mô-men = `massKg` × 10 × cm ÷ 100. Quá sức khi lớn hơn `limitNm` |
| `armAngle` | Mô-men = `massKg` × 9,8 × `lengthM` × sin(góc). 0° là tay buông thẳng xuống |
| `seesaw` | Mỗi bên = kg × 10 × cm ÷ 100. Cân khi hai bên bằng nhau |
| `gears` | Mô-men = `motorNm` × răng bị dẫn ÷ răng dẫn. Tốc độ = `motorRpm` × răng dẫn ÷ răng bị dẫn |
| `spring` | Chạy mô phỏng một giây, xem lệnh ở dưới |
| `lean` | Ngã khi trọng tâm lệch quá nửa `footCm`. Đúng mép thì vẫn đứng |
| `joint` | Hông và khuỷu: góc âm là đưa ra trước. Gối: góc âm là gập ra sau |
| `score` | Tổng = cộng trọng số × giá trị, số hạng `penalty` thì trừ. Bằng điểm thì cả hai cùng cao nhất |
| `qline` | Mỗi lượt đi từ đầu tới cuối, sao được 1 điểm. Lượt thứ n mới lan tới ô cách sao n bước |
| `route` | Robot ở (0, 0), nhìn sang phải. Rẽ trái là quay lên trên. Không có khối `start` thì đứng yên |
| `relation` | y = `factor` × x^`power`, hoặc `factor` × `base`^(x^`power`) khi có `base` |

`armSlider`, `seesaw` lấy g = 10, `armAngle` lấy g = 9,8. Đừng đổi, vì câu chữ dựa vào đó.

Kp và Kd, ví dụ Kp = 80, Kd = 3, đích 45°:

```bash
node --input-type=module -e "
import { springResponse } from './apps/web/src/widgets/physics.ts';
const { overshoot, error } = springResponse({ adjust: 'kd', fixed: 80, targetDeg: 45, loadNm: 0 }, 3);
console.log('vọt quá', overshoot.toFixed(1), 'độ, còn lệch', error.toFixed(1), 'độ');"
```

Các hàm còn lại nằm cùng tệp: `scoreOf`, `winnersOf`, `corridorValues`, `walk`, `relationOf`.

Sao của bài con lắc 2D:

```bash
node --input-type=module -e "
import { readFileSync } from 'node:fs';
import { grade } from './apps/web/src/lab2d/stars.ts';
import { training } from './apps/web/src/lab2d/training.ts';
const lesson = JSON.parse(readFileSync('content/labs/thcs.c5.b2.json', 'utf8'));
const payload = { kind: 'lab2d', mode: 'sliders', weights: { up: 1, spin: 0.2, force: 0.1 } };
const learn = (seed) => { const run = training(lesson.env, payload, seed); for (;;) { const step = run.next(); if (step.done) return step.value; } };
console.log(grade(lesson, lesson.seeds.map(learn)).stars, 'sao');"
```

Bài 3D: mở web bằng `npm run review`, làm bài tới ba sao. Bài đang hiện "Màn này chưa dựng" thì ghi là chưa kiểm chứng được, chờ AI viết mã.

## Ba việc bạn hay được giao

### Review một bài

1. Chạy `npm run content:print`, đọc bài trong `test-results/noi-dung.md` từ đầu tới cuối như một học sinh.
2. Mở từng nguồn trong `sources`, tìm đúng chỗ nói về ý của bài.
3. Tính lại mọi con số theo bảng trên.
4. Mở bài trên web, học hết, cố ý trả lời sai ở mỗi bước để đọc gợi ý.
5. Chấm theo chuẩn, viết phiếu theo mẫu ở dưới.

Khi review thì **không sửa luôn**, trừ khi được giao cả hai việc. Người review nên khác người soạn: nếu chính bạn vừa soạn bài đó, ghi rõ điều này trong phiếu.

### Dựng một bài mới

1. Xác định một ý chính duy nhất, viết thành một câu.
2. Đọc nguồn trước, viết sau. Chưa có nguồn thì dừng, không tự nghĩ ra kiến thức.
3. Chọn hình trong danh mục. Không có hình hợp thì ghi đề xuất, không mô tả hình bằng chữ cho qua.
4. Viết 4 đến 5 bước, rồi viết gợi ý cho từng lỗi hiểu nhầm.
5. Đặt tệp, viết `purpose` và `outcome`, đổi `status` trong `course.<cấp>.json` thành `ready`, chạy phần kiểm tra ở dưới.
6. Tự review bằng đúng quy trình trên, rồi xin một lượt review khác.

### Sửa bài theo nhận xét

Sửa đúng chỗ được nêu. Sửa một con số thì tìm mọi chỗ khác dùng số đó: tiêu đề, đáp án, gợi ý, ngân hàng ôn của chương.

## Phiếu review

```text
Bài: thcs.c2.b2 Cánh tay đòn của robot
Kết luận: Đạt | Cần sửa | Không đạt
Người review có phải người soạn không: có | không

Bắt buộc
1. Đúng kiến thức: đạt. s3: 2 × 10 × 25 ÷ 100 = 5 N·m, đúng bằng giới hạn.
2. Một đáp án: ...
...
Cần sửa
- s4, feedback.wrong: "..." đã nói ra đáp án. Đề xuất: "..."
Chưa kiểm chứng được
- Nguồn VEX không mở được (lỗi 403).
```

- **Đạt:** mọi mục bắt buộc đều đạt. **Cần sửa:** hỏng mục bắt buộc nhưng sửa được câu chữ hoặc con số. **Không đạt:** ý chính sai, hoặc không có nguồn, phải viết lại.
- Mỗi lỗi ghi rõ bước nào, câu nào, và đề xuất câu thay thế.
- Không mở được nguồn thì ghi "chưa kiểm chứng", không kết luận là nguồn sai.

## Trước khi giao

```bash
npm run check:content
npm run check:scope
npm run lint
npm test
npm run build && npm run build:review && npm run test:build
```

Lệnh cuối cho máy học trọn từng bài lý thuyết, ở máy tính và điện thoại. Kiểm thử hỏng ở "khuất … px" nghĩa là câu chữ quá dài so với màn hình: rút gọn câu, không xin sửa giao diện.

Commit vào nhánh, ghi kết quả vào mục "Duyệt nội dung" của `STATUS.md`, rồi gộp vào `dev` khi mọi lệnh đạt. Không đụng tới `main`.

## Hiện trạng, đo ngày 2026-12-28

Có 68 trên 74 bài. **Chưa bài nào được người có chuyên môn duyệt.** Đã tính lại bằng máy và đúng: đáp án của mọi bước kéo thanh trượt và câu chọn đường đi. Chưa ai soát lại các câu trắc nghiệm.

Làm theo thứ tự này:

1. **Ngân hàng ôn dễ đoán.** Đáp án đúng là lựa chọn dài nhất ở nhiều câu: `lop5.c5.b5` 14 trên 16, `thcs.c5.b5`, `thpt.c4.b7`, `thpt.c5.b4` đều 13, `thpt.c3.b5` 12, `thcs.c4.b4` 11. Sửa bằng cách viết lại lựa chọn sai cho dài và cụ thể tương đương, không cắt cụt đáp án đúng.
2. **Vị trí đáp án lệch.** `thpt.c5.b4` có 11 câu ở lựa chọn thứ hai, `thpt.c4.b7` 10 câu ở thứ nhất, `lop5.c1.b5` 9 câu ở thứ nhất, `thcs.c3.b5` 9 câu ở thứ ba.
3. **Các bài có nguồn mới đọc được một phần:** bài về mô-men, đòn bẩy (`lop5.c2.b1`, `thcs.c2.b1`, `thcs.c2.b2`, `thpt.c1.b1`) và `thpt.c4.b5` Phần thưởng của robot hai chân.
4. **Hai nguồn của VEX** chặn truy cập tự động (lỗi 403). Cần người mở bằng trình duyệt.
5. **Các bài lý thuyết còn lại,** review lần lượt theo chương.

**20 câu ôn thuộc bài chưa có nội dung,** nằm ở `lop5.c2.b5`, `thcs.c4.b4`, `thcs.c5.b5`, `thpt.c2.b4`, `thpt.c4.b7`, `thpt.c5.b4`. Khi bài đó được soạn thì phải soát lại các câu này.

**Sáu bài chưa soạn được** vì web hoặc SDK chưa có công cụ: `lop5.c2.b4`, `thcs.c4.b3`, `thcs.c5.b4`, `thpt.c2.b2`, `thpt.c4.b4`, `thpt.c5.b3`. Lý do từng bài ở [DECISIONS.md](../DECISIONS.md), mục "Sau lần duyệt thứ nhất". Đừng soạn trước khi công cụ có.

## Dừng lại hỏi khi

- Nguồn nói khác bài đang có, hoặc hai nguồn nói khác nhau.
- Phải đổi điều kiện sao, vì việc đó ảnh hưởng tới điểm của học sinh.
- Cần hình tương tác mới hoặc trường dữ liệu mới.
- Muốn thêm, bỏ hoặc đổi thứ tự bài trong lộ trình.
