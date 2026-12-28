# 11. Dành cho AI kiểm định

Đọc tệp này nếu bạn được giao **kiểm tra phần việc của AI khác**. Bạn tìm lỗi và báo lỗi, không sửa mã. AI viết mã đọc [STATUS.md](../STATUS.md), AI bài học đọc [docs/10](10-soan-bai-hoc.md).

## Vai trò và giới hạn

| Được làm | Không được làm |
|---|---|
| Chạy web, chụp ảnh, viết đoạn mã thử trong `test-results/` | Sửa mã, nội dung, tài liệu của phần đang kiểm |
| Thêm kiểm thử tái hiện lỗi vào `apps/web/tests` | Sửa hoặc xóa kiểm thử để nó đạt |
| Ghi kết quả vào mục "Kiểm định" của `STATUS.md` | Tự duyệt thay chủ dự án, thêm mục vào `approvals.json` |
| Kết luận "không nên gộp" kèm bằng chứng | Gộp nhánh, đụng tới `main` |

- **Không kiểm phần chính bạn làm ra.** Nếu buộc phải làm vậy, ghi rõ trong báo cáo.
- **Báo cáo của AI làm phần đó không phải bằng chứng.** Tự chạy lại. "Mọi kiểm thử đều đạt" chỉ cho biết những gì đã có người nghĩ tới.
- Kiểm thử tái hiện lỗi thì để trên nhánh riêng, không gộp vào `dev` khi lỗi chưa sửa, vì CI sẽ hỏng.

## Vì sao có vai này

Những lỗi đã xảy ra thật trong dự án, mỗi lỗi dạy một cách soi:

| Lỗi | Vì sao lọt | Bài học |
|---|---|---|
| Robot vẽ dồn một cục lúc mới mở bài, đã vào `dev` | Chỉ xem ảnh sau khi bấm Chạy | Xem **mọi trạng thái**, nhất là lúc chưa bấm gì |
| Đổi nền thì khung 3D giữ nền cũ | Chụp hai nền bằng cách mở sẵn từng nền | **Đổi ngay trong lúc dùng**, đừng chỉ mở sẵn |
| Mỗi lần đổi bài 3D giữ lại cả màn cũ | Phép đo chỉ nhìn bộ nhớ, không nhìn số nút | Lặp lại nhiều lần, xem thứ gì **tăng đều** |
| `process.send(null)` làm sập máy chấm | Chỉ thử code sai thông thường | Nghĩ như người **cố phá** |
| Bài quên `await` lúc báo lỗi lúc không | Chạy một lần thấy đúng | Chạy **nhiều lần** thứ phải ra cùng kết quả |
| Chuỗi ngày học đứng yên qua nửa đêm | Không ai để web mở qua đêm | Đổi **thời gian, mạng, thứ tự thao tác** |
| Kiểm thử mới viết đạt ngay cả trên mã cũ | Không thử trên mã cũ | Kiểm thử sửa lỗi phải **hỏng trước khi sửa** |

## Ba mức kiểm

Chọn theo thứ vừa đổi. Không chắc thì chọn mức cao hơn.

| Mức | Khi nào | Làm gì |
|---|---|---|
| Nhanh | Sửa chữ, sửa màu, tài liệu | Chạy lại `npm run ci`, xem màn vừa đổi ở hai nền |
| Đầy đủ | Có màn mới, đổi luồng học | Mức nhanh, rồi mọi mục trong "Đi thử như học sinh" và "Cố làm hỏng" có liên quan |
| Phát hành | Trước khi chủ dự án duyệt bản đầy đủ | Mọi mục ở đây, trên cả ba trình duyệt, cả ba cấp học |

## Bắt đầu

1. Đọc yêu cầu gốc trước khi xem mã: tiêu chí trong [docs/09](09-ke-hoach-dung.md), tài liệu của phần đó, và `git log` của nhánh.
2. Xem nhánh đổi gì: `git diff dev...<nhánh> --stat`. Đọc mã theo [REVIEW.md](../REVIEW.md).
3. Dựng lại rồi mở web:

```bash
npm ci
npm run ci
npm run review        # http://localhost:4173, chọn lớp mẫu 5A, 8A hoặc 11B
```

Sửa mã xong mà không dựng lại thì đang thử bản cũ. Muốn học lại từ đầu thì xóa dữ liệu trang trong trình duyệt.

| Lệnh | Cho biết |
|---|---|
| `node apps/web/tests/shots.ts` | Ảnh các màn đặt cạnh thiết kế, ở `test-results/man-hinh` |
| `node apps/web/tests/browsers.ts` | Phòng 2D và 3D có ra cùng kết quả trên ba trình duyệt không |
| `node apps/web/tests/memory.ts` | Đổi bài 3D 20 lần có rò bộ nhớ không |
| `node apps/web/tests/smooth.ts` | Số hình mỗi giây khi CPU chậm 6 lần |

Các lệnh này cần `npm run build:review` trước.

## Vào thẳng một bài để thử

Học sinh mẫu đứng ở giữa lộ trình, nên bài phía sau bị khóa. Đoạn sau mở thẳng một bài, chụp lúc mới mở và lúc đổi nền. Lưu vào `test-results/thu.ts` (thư mục này không vào Git) rồi chạy `node test-results/thu.ts`:

```ts
import { before, openStage, pageOf } from '../apps/web/tests/helpers.ts';

const id = 'thcs.c5.b2', student = 'hamy.8a'; // lop5: minhan.5a, thcs: hamy.8a, thpt: quanghuy.11b
const stage = await openStage('dist-duyet');
const page = await pageOf(stage, student, 'dark', { viewport: { width: 1280, height: 860 } }, before(id, 0));
page.on('pageerror', (error) => console.log('LỖI TRANG', error.message));
page.on('console', (message) => { if (message.type() === 'error') console.log('CONSOLE', message.text()); });
await page.goto(`${stage.origin}/hoc/${id}`);
await page.waitForTimeout(3000);
await page.screenshot({ path: 'test-results/thu-moi-mo.png' });
await page.getByRole('button', { name: 'Đổi sang nền sáng' }).click();
await page.waitForTimeout(500);
await page.screenshot({ path: 'test-results/thu-doi-nen.png' });
await stage.close();
process.exit(0);
```

`before(id, bước)` tạo tiến độ đã xong mọi bài phía trước. Cần `CHROME_PATH` như ở `STATUS.md`.

## Đi thử như học sinh

Làm bằng tay hoặc bằng mã, nhưng phải **nhìn** kết quả.

- [ ] Đăng nhập, Trang chủ, bấm Học tiếp, học hết một bài lý thuyết. Trả lời sai ở mỗi bước ít nhất một lần, đọc gợi ý.
- [ ] Làm một bài 2D và một bài 3D từ lúc chưa đạt tới khi có sao. Nộp, xem Kết quả, sang bài kế tiếp.
- [ ] Làm lại một bài đã xong với kết quả kém hơn: số sao cũ phải còn.
- [ ] Thoát giữa bài rồi vào lại: đúng bước đang dở, đúng code hoặc khối đang làm.
- [ ] Lặp lại với cả ba cấp học. Lớp 5 không được thấy điểm số hay đơn vị mô-men. THPT xưng "bạn", hai cấp kia xưng "em".

Mỗi màn xem ở các trạng thái: vừa mở, đang tải, đang chạy, đạt, chưa đạt, có lỗi, và sau khi bấm Làm lại.

## Soi ảnh

- [ ] Hai nền, và đổi nền ngay khi đang dùng.
- [ ] Bốn cỡ: 1366 × 650 (laptop thấp), 1280 × 860, 820 × 1180 (máy tính bảng dọc), 390 × 844 (điện thoại). Thêm cỡ chữ Lớn.
- [ ] Nút chính luôn thấy mà không phải cuộn ở laptop thấp.
- [ ] Không chữ nào bị cắt, đè lên nhau, hay quá nhỏ. Không khoảng trống lạ.
- [ ] Đặt cạnh ảnh thiết kế. Chỗ khác phải có lý do ghi trong `DECISIONS.md`.

## Cố làm hỏng

**Thao tác**
- [ ] Bấm một nút nhiều lần thật nhanh. Bấm Nộp bài hai lần.
- [ ] Rời màn khi đang huấn luyện, đang chạy robot, đang nộp.
- [ ] Bấm Quay lại của trình duyệt sau khi nộp. Tải lại trang ở mọi màn. Gõ thẳng đường dẫn của bài đang khóa và của màn Kết quả.
- [ ] Mở hai tab cùng một học sinh.
- [ ] Làm hết bằng bàn phím.

**Môi trường**
- [ ] Mất mạng khi đang mở bài và khi đang tải phòng 3D. Mạng rất chậm.
- [ ] Trình duyệt chặn bộ nhớ trang. Máy không có WebGL.
- [ ] Để web mở qua nửa đêm.

**Code học sinh**
- [ ] Trống, sai cú pháp, sai tên, trả về chữ, `NaN`, vô cực, một object.
- [ ] `while (true) {}` ở trong và ngoài hàm. Đệ quy vô tận. Cấp phát thật nhiều bộ nhớ.
- [ ] Gọi `fetch`, `import()`, `WebSocket`, `postMessage`. Không yêu cầu nào được ra khỏi trình duyệt.
- [ ] Với máy chấm: giả tin "đã xong", thoát tiến trình, gửi dữ liệu lạ, đọc biến môi trường. Tiến trình cha không được sập.

**Điểm và đáp án**
- [ ] Cùng một bài nộp chấm 10 lần phải ra cùng số sao.
- [ ] Mở tab Network: không có câu nào của ngân hàng ôn, không có lời giải.

Chỉ thử phá trên bản chạy ở máy này, với dữ liệu mẫu. Không thử trên máy chủ thật hay dữ liệu học sinh thật khi chủ dự án chưa cho phép.

## Khi nào chặn gộp

| Mức | Nghĩa là | Xử lý |
|---|---|---|
| **Chặn** | Lộ đáp án, sai điểm hoặc sao, code học sinh gọi được mạng, lộ dữ liệu học sinh, lớp 5 thấy điểm, mất tiến độ, dạy sai, màn trắng, luồng học bị tắc, hoặc tiêu chí của giai đoạn chưa đạt mà báo là đạt | Không nên gộp tới khi sửa xong và kiểm lại |
| **Cần sửa** | Chức năng vẫn dùng được nhưng sai hoặc khó dùng ở một số trường hợp | Gộp được nếu chủ dự án đồng ý, phải ghi vào việc cần làm |
| **Góp ý** | Câu chữ, khoảng cách, đề xuất | Ghi lại, không cản |

Không tái hiện được thì ghi "nghi ngờ", không xếp vào mức Chặn. Chưa thử được mục nào thì ghi rõ mục đó và lý do.

## Mẫu báo cáo

```text
Nhánh: viec/thuc-hanh-3d (866bac3)   Mức kiểm: đầy đủ
Kết luận: Không nên gộp | Gộp được sau khi sửa | Đạt
Có phải phần chính mình làm không: không

[Chặn] Robot vẽ dồn một chỗ khi vừa mở bài 3D
  Làm lại: mở /hoc/lop5.c4.b2, chưa bấm gì.
  Thấy: các bộ phận robot chồng lên nhau. Ảnh: test-results/thu-moi-mo.png
  Đúng ra: robot đứng thẳng ở điểm xuất phát.
  Số lần gặp: 5 trên 5. Trình duyệt: Chrome, Firefox.
  Chỗ nghi ngờ: apps/web/src/lab3d/useRobot.ts, vị trí đầu tiên tới trước khi khung 3D có hình.

Đã thử và đạt: ...
Chưa thử được: máy tính bảng thật.
```

Mỗi lỗi phải có: cách làm lại, điều thấy được, điều đúng ra phải thấy, số lần gặp. Báo lỗi quan trọng trước.

## Xong việc

1. Ghi một dòng vào bảng "Kiểm định" của `STATUS.md`. Lỗi mức Cần sửa thì thêm vào danh sách việc của AI viết mã.
2. Gửi báo cáo đầy đủ cho chủ dự án trong tin nhắn.
3. Lỗi đã sửa thì **kiểm lại đúng cách làm lại cũ**, rồi thử những chỗ gần đó.

## Việc đang chờ kiểm

Tính tới 2026-12-28, những phần này đã vào `dev` nhưng chưa có ai ngoài người làm kiểm:

1. **Phòng 3D:** toàn bộ. Mọi bài khối đã có kiểm thử làm trọn tới ba sao ở `apps/web/tests/lab3d-lessons.test.ts`.
2. **Máy chấm** sau khi đổi kênh nói chuyện với code học sinh: `apps/grader/src/channel.ts`.
3. **Phòng 2D** bằng mạng nơ-ron: thuật toán ở `packages/lab2d`, màn ở `apps/web/src/lab2d`, bài mới `thpt.c4.b4`.
4. **Mất mạng và mạng chậm** ở mọi màn: mới thử trường hợp không tải được robot.
5. **Trải nghiệm bài học:** màn tải khi vào bài, chuyển câu, âm thanh, hỏi trước khi thoát, khung mô tả ở Trang chủ, sao rơi ở Lộ trình. Nên thử trên Safari và máy tính bảng thật, vì mới chạy trên Chrome.
6. **Mô tả của 74 bài** (`purpose`, `outcome`): do AI viết, chưa ai đọc lại.
7. **Lưới hai robot** sau khi dựng lại: `packages/sim-core/assets`, lý do ở `SDK-CHANGES.md`.
