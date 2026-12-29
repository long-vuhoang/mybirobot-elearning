# 4. Khuôn nội dung

Web không chứa nội dung bài học trong mã. Mỗi bài là một tệp JSON. Người soạn bài không cần biết lập trình, còn lập trình viên không cần biết bài nói về gì.

## Cấu trúc

```text
content/
  course.lop5.json   course.thcs.json   course.thpt.json     lộ trình: chương, bài, thứ tự
  lessons/<id>.json                                          bài lý thuyết
  labs/<id>.json                                             bài 2D, 3D và kiểm định
  banks/<id>.json                                            ngân hàng câu ôn chương, chỉ ở máy chủ
  demos/<id>.gif, .webp, .mp4, .webm                         hình động minh họa, không bắt buộc
```

Lộ trình hiện có 74 bài: 32 lý thuyết, 8 thực hành 2D, 18 thực hành 3D, 1 kiểm định, 15 ôn chương. Trong đó 27 bài gắn với mã bài của `mybirobot_sdk` qua trường `sdkLesson`. Trường `sdkReady` cho biết bài 3D đó đã chạy được trong SDK hay mới có ý tưởng.

Bài có `status: "needs-content"` là chỗ trống. Chương còn bài như vậy thì ẩn khi phát hành, và hiện chữ "Đang soạn" trong bản phát triển.

## Mô tả bài và hình động

Mỗi bài trong `course.<cấp>.json` có hai câu, hiện ở khung mô tả trên Trang chủ:

| Trường | Trả lời | Quy định |
|---|---|---|
| `purpose` | Bài này để làm gì | Một câu, tối đa 120 ký tự. Không nói ra đáp án của câu đoán mở bài |
| `outcome` | Học xong làm được gì | Đi sau chữ "Học xong em sẽ" nên bắt đầu bằng động từ. Tối đa 120 ký tự |

Muốn có hình động:

1. Đặt tệp vào `content/demos`, tên là mã bài, ví dụ `lop5.c5.b3.gif`. Tối đa 1.500 KB, khuôn 16:10, nên rộng 480 px và dài dưới 7 giây.
2. Thêm `"demo": "lop5.c5.b3.gif"` vào bài đó.
3. Chạy `npm run check:content`.

GIF hợp với hình ít chuyển động. Bài 3D cả khung cùng chuyển động thì dùng `.mp4`, nhẹ hơn khoảng 35 lần. Bài chưa có demo thì khung dùng `picture`. Ai chọn Bớt chuyển động cũng thấy `picture`.

Quay từ chính bài trong web: thêm một mục vào `apps/web/tests/demos.ts` rồi chạy `node apps/web/tests/demos.ts <mã bài>`. Cần có `ffmpeg`. Hình lấy từ nơi khác thì phải có quyền sử dụng.

## Bài lý thuyết

Có 4 đến 5 bước, theo nhịp cố định:

| Bước | Vai trò | Gợi ý `widget` |
|---|---|---|
| 1 | Đoán. Sai vẫn đi tiếp | `armCompare`, `image`, `none` |
| 2 | Kéo thử, xem số đổi theo | `armSlider`, `armAngle` |
| 3 | Tìm đáp án bằng thao tác | `armSlider` với `answer` là khoảng |
| 4 | Gọi tên: công thức hoặc thuật ngữ | `formula` |
| 5 | Áp vào robot thật của dự án | `robotJoint`, `image` |

Lớp 5 bỏ bước công thức, nên thường có 4 bước.

Ví dụ một bước, lấy từ `reference/content/lessons/thcs.c2.b2.json`:

```json
{
  "id": "s3",
  "title": "Động cơ khuỷu giữ lâu được tối đa 5 N·m. Đưa vật ra xa nhất mà động cơ vẫn giữ được.",
  "widget": { "type": "armSlider", "massKg": 2, "fromCm": 10, "minCm": 5, "maxCm": 40, "stepCm": 5, "limitNm": 5, "show": "numbers" },
  "answer": { "min": 25, "max": 25 },
  "feedback": {
    "correct": "Ở 25 cm, mô-men đúng bằng 5 N·m. Xa thêm chút nữa là động cơ quá sức.",
    "wrong": "Mô-men đã vượt vạch 5 N·m. Kéo vật lại gần khuỷu hơn.",
    "tooHigh": "Mô-men đã vượt vạch 5 N·m. Kéo vật lại gần khuỷu hơn.",
    "tooLow": "Động cơ vẫn còn sức. Thử đưa vật ra xa thêm."
  }
}
```

`feedback.wrong` cũng là câu hiện khi học sinh bấm bóng đèn gợi ý. Vì vậy nó phải gợi hướng nghĩ, không nói ra đáp án.

### Câu hỏi thêm và ngưỡng qua bài

Học sinh phải đủ điểm ở các câu bắt buộc mới mở được bài sau, cách tính ở `docs/06`. Người soạn có hai chỗ điều chỉnh:

| Trường | Đặt ở | Ý nghĩa |
|---|---|---|
| `"bonus": true` | Một bước | Câu hỏi thêm, để phân loại hoặc cho học sinh thêm điểm. Có XP, nhưng làm hay bỏ qua đều không ảnh hưởng tới việc mở bài. Tối đa 2 câu mỗi bài, không kể vào 4 đến 5 bước, nên đặt ở cuối |
| `"passPercent": 65` | Cả bài, cạnh `steps` | Ngưỡng qua bài, số nguyên từ 1 đến 100. Không ghi thì là 50, mức trung bình. Mức khá là 65 |

Ngưỡng trên 50 thì học sinh trả lời đúng hết nhưng câu nào cũng phải thử lại sẽ chưa qua, và phải làm lại một số câu. Chỉ đặt cao khi bài sau thật sự cần nắm chắc bài này.

## Danh mục hình tương tác

| `type` | Hình | Tham số chính | Học sinh trả lời |
|---|---|---|---|
| `none` | Không có | | Chọn |
| `image` | Ảnh tĩnh | `src`, `alt` | Chọn |
| `armCompare` | Hai cánh tay cầm vật ở hai khoảng cách | `distancesCm` | Bấm một trong hai hình |
| `armSlider` | Cánh tay, vật nặng, thanh mô-men có vạch giới hạn | khối lượng, khoảng kéo, giới hạn | Kéo tới vị trí, hoặc chọn sau khi kéo |
| `armAngle` | Cánh tay xoay và đồ thị mô-men theo góc | khối lượng, chiều dài | Chọn sau khi xoay |
| `formula` | Công thức với tên từng đại lượng | `terms` | Chọn |
| `robotJoint` | Ảnh robot, vòng tròn ở khớp ứng với lựa chọn | `marks` | Chọn |

| `seesaw` | Bập bênh hai vật | khối lượng, khoảng cách bên trái | Kéo vật bên phải |
| `gears` | Hai bánh răng quay thật, thanh sức quay và tốc độ | số răng bánh dẫn, mô-men, tốc độ | Đổi số răng bánh bị dẫn |
| `spring` | Đồ thị khớp đi tới đích | chỉnh `kp` hay `kd`, tải | Kéo Kp hoặc Kd |
| `lean` | Robot nghiêng, mũi tên trọng tâm, bàn chân | chiều dài bàn chân | Kéo trọng tâm |
| `joint` | Một khớp nhìn từ bên cạnh, dấu góc như robot thật | khớp nào, `ghostDeg` là tư thế mẫu | Kéo góc |
| `score` | Bảng chấm điểm các cách làm | số hạng, giá trị từng cách | Kéo một trọng số |
| `qline` | Hành lang học bằng Q-learning | số ô, `alpha`, `gamma` | Kéo số lượt tập |
| `route` | Đường đi trên lưới, vẽ ra sau khi kiểm tra | cờ, chương trình ứng với từng lựa chọn | Chọn |
| `relation` | Đồ thị một đại lượng theo một đại lượng | hệ số, số mũ hoặc cơ số, vạch giới hạn | Kéo đại lượng đầu vào |

Phép tính của chín hình cuối nằm ở `apps/web/src/widgets/physics.ts`, có kiểm thử. `seesaw` lấy g = 10 m/s². `spring` mô phỏng khớp có quán tính 0,05 kg·m² trong một giây.

`armSlider` lấy g = 10 m/s² để ra số chẵn cho THCS. `armAngle` lấy g = 9,8 m/s². Giữ đúng như vậy, vì câu chữ của bài mẫu dựa vào các số này.

Mỗi hình là một thành phần nhận tham số và giá trị, không biết gì về bài học. Thêm hình mới gồm bốn việc: thêm kiểu, schema và thanh kéo vào `contracts` (phải được duyệt), viết một tệp trong `apps/web/src/widgets/`, thêm một dòng vào `registry.tsx` ở đó, và thêm một dòng vào bảng trên. Các bài khác không bị ảnh hưởng.

## Bài thực hành

Tệp trong `labs/` ghi việc cần làm, trạng thái ban đầu và điều kiện của ba sao. Cảnh 3D, danh sách khối và code cho sẵn lấy từ `packages/lessons` của SDK theo `sdkLesson`, không chép lại.

```json
{
  "id": "lop5.c4.b2", "title": "Đi tới lá cờ", "kind": "lab3d", "sources": [],
  "sdkLesson": "1.3",
  "task": "Cho robot dừng trong vòng tròn quanh lá cờ.",
  "hints": ["Lá cờ không nằm thẳng trước mặt. Robot phải đi, rẽ, rồi đi tiếp.", "Chạy thử rồi đọc dòng chữ ở dưới: robot còn cách cờ bao xa? …"],
  "stars": [
    [{ "rule": "sdkChecks" }],
    [{ "rule": "goalWithin", "meters": 0.15 }],
    [{ "rule": "maxBlocks", "blocks": 4 }]
  ]
}
```

`hints` bắt buộc có đúng hai câu, mỗi câu tối đa 200 ký tự. Học sinh bấm bóng đèn thì thấy câu đầu, chỉ hướng nghĩ. Bấm tiếp mới thấy câu sau, cụ thể hơn. Không câu nào được là lời giải. Mở gợi ý không trừ sao hay XP.

Bài kiểm định ghi đáp án ngay trong `weakest` của tệp bài. Khi phát xuống trình duyệt, `tools/public-content.ts` chỉ giữ `question` và `options`. Vì vậy câu `wrong` không được nói ra đáp án, vì học sinh được làm lại.

Các điều kiện có sẵn nằm trong `Lab2dRule`, `Lab3dRule`, `VerifyRule` của `contracts.ts`. Mỗi điều kiện là một hàm thuần nhận kết quả đo và trả đúng hoặc sai kèm một câu. Web và máy chấm dùng chung hàm đó.

## Ngân hàng câu ôn chương

Mỗi chương ít nhất 16 câu, để lần ôn thứ hai đổi được cả 8 câu. Mỗi câu ghi `lessonId` của bài mà nó kiểm tra. Chỉ dùng câu có `options`.

## Quy định cho người soạn

1. Lý thuyết lấy ý và trình tự từ nguồn có sẵn, ghi vào `sources`. Danh sách nguồn theo chương ở `reference/content/nguon-tham-khao.md`. Không chép hình, chữ hay mô phỏng của nguồn.
2. Tiểu học và THCS gọi học sinh là "em", THPT gọi là "bạn". Không ghi gạch chéo. Câu ngắn. Tiêu đề bước tối đa 140 ký tự.
3. Một bước chỉ hỏi một điều.
4. Lớp 5 không có công thức và không có đơn vị N·m.
5. Số trong bài phải tính lại được từ tham số của hình.
6. Chạy `npm run check:content` trước khi nộp. Lệnh này cũng chạy trong CI.

Bản sống của nội dung nằm ở `content/`. Chạy `npm run content:print` để in ra một tệp dễ đọc khi duyệt.
