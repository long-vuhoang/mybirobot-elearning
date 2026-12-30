# 13. Tài khoản và quản trị trường

Đọc tệp này nếu bạn được giao việc có mã **A1 tới A24**. Mọi thứ về nghiệp vụ của phần này nằm ở đây, không cần tìm trong `STATUS.md`. Vẫn phải theo [AGENTS.md](../AGENTS.md) và [CONTRIBUTING.md](../CONTRIBUTING.md).

**Trạng thái (2026-12-30):** chủ dự án đã duyệt nghiệp vụ, **đợt 1 tới 4 đã xong và đã gộp**. Đợt 5 xong A20 tới A24, chờ duyệt. Hết việc trong tệp này, còn mục "Còn để ngỏ" và "Để sau".

## Mục tiêu

Quản trị của một trường tải lên tệp Excel danh sách lớp, web tạo tài khoản, in phiếu phát cho học sinh, rồi quản lý các tài khoản đó.

| Có trong phần này | Không có, đừng làm thêm |
|---|---|
| Tạo trường, tài khoản quản trị | Màn giáo viên, chấm tay, tiến độ lớp |
| Nhập danh sách từ Excel, in phiếu | Hiện điểm hay sao của học sinh cho quản trị |
| Tìm, đặt lại mật khẩu, khóa, thêm, sửa, chuyển lớp, xóa | Tự lên lớp cuối năm |
| Tổng quan, nhật ký, sao lưu | Tự đăng ký, email, số điện thoại, tài khoản phụ huynh |
| | Dựng server trên mạng: việc riêng, làm sau phần này |

## Đã chốt

Chủ dự án duyệt ngày 2026-12-30. Muốn đổi thì phải hỏi lại.

| Điều | Quyết định |
|---|---|
| Ai là admin | Mỗi trường một tài khoản vai trò `school_admin`, chỉ thấy trường mình. Chủ dự án tạo trường bằng lệnh, không có màn quản lý nhiều trường |
| Tệp nhập | Một mẫu `.xlsx` tải từ web, ba cột: Họ tên, Khối, Lớp. Thay cho tệp CSV trong bản tài liệu đầu |
| Đọc tệp ở đâu | Trong trình duyệt của quản trị. Chỉ gửi ba cột đó lên máy chủ, cột thừa như ngày sinh không rời khỏi máy |
| Mật khẩu ban đầu | Chỉ hiện một lần để in. Mất phiếu thì đặt lại, không có cách xem lại |
| Quản trị quên mật khẩu | Chủ dự án chạy lệnh `--reset-admin` trên máy chủ. Không thu email nên không tự đặt lại được |
| Năm học | Web điền sẵn theo ngày, quản trị đổi được trước khi nhập |
| Học sinh nghỉ | Khóa tài khoản, giữ nguyên bài. Xóa hẳn là nút riêng, phải gõ lại họ tên |

## Luật nghiệp vụ

**Kiểm tra danh sách**

1. Kiểm tra cả tệp trước khi ghi. Sai một dòng thì không ghi dòng nào, và trả đủ mọi lỗi kèm số dòng, không dừng ở lỗi đầu.
2. Số dòng trong câu báo lỗi là số dòng quản trị nhìn thấy trong Excel.
3. Khối 1 tới 4 là lỗi: "Dòng 7: chưa hỗ trợ lớp 4." Khối phải từ 5 tới 12.
4. Khối phải khớp số đầu của tên lớp. Khối 8 mà lớp 7A là lỗi.
5. Máy chủ kiểm tra lại từ đầu, không tin phần trình duyệt đã kiểm.

Chủ dự án thêm ngày 2026-12-30, áp dụng cho cả thêm và sửa từng em:

- **Họ tên** chỉ có chữ cái Latinh, dấu nháy và gạch nối (`H'Hen Niê`), dài nhất 60 chữ. Có số, biểu tượng cảm xúc, chữ Nga, chữ Hán hay ký tự khác là lỗi. Ký tự ẩn chép từ web hay Word thì tự bỏ. Web tự viết hoa chữ đầu mỗi tiếng: `NGUYỄN hà my` lưu thành `Nguyễn Hà My`.
- **Tên lớp** bỏ khoảng trắng và viết hoa: `10 a1` lưu thành `10A1`, `08A` thành `8A`. Chỉ dùng chữ, số, `/`, `.`, `-`, bắt đầu bằng khối, dài nhất 20 chữ.
- Hàm dùng chung: `nameFault`, `properName`, `roomName` trong `packages/contracts/src/roster.ts`.

**Tạo tài khoản**

6. Tên đăng nhập: tên, rồi chữ cái đầu của họ và tên đệm, rồi số ngẫu nhiên. Bỏ dấu, viết thường, không có tên lớp. Vũ Hoàng Long thành `longvh20`. Số thường có hai chữ số, trùng nhiều lần trong trường thì tự dài thêm.
7. Mật khẩu ban đầu: 8 ký tự ngẫu nhiên, bỏ ký tự dễ nhầm như `0`, `O`, `1`, `l`. Lấy từ nguồn ngẫu nhiên dùng cho bảo mật, không dùng `Math.random`.
8. Lần đăng nhập đầu bắt đổi mật khẩu. Phần này đã có sẵn.

**Nhập lại**

9. Khớp theo họ tên và lớp trong cùng năm học. Em đã có thì giữ nguyên, không đổi mật khẩu.
10. Hai em trùng cả họ tên và lớp thì báo để quản trị xử lý tay, bằng cách thêm từng em (A17).
11. Em có trong web mà vắng trong tệp thì để yên. Nhập danh sách không bao giờ khóa hay xóa ai.

**Cảnh báo trước khi tạo**

Chủ dự án duyệt ngày 2026-12-30. Không phải lỗi, nhưng quản trị phải đánh dấu đã xem thì mới tạo được. Máy chủ cũng đòi, không chỉ web.

- Em trong tệp trùng họ tên với em cùng khối ở lớp khác, mà em kia không có mặt trong tệp: có thể là chuyển lớp.
- Em trong tệp trùng họ tên với học sinh của năm học khác: có thể là chọn nhầm năm.
- Họ tên có từ tục, hoặc là chữ gõ tạm như Test, Null, Học sinh. Danh sách từ ở `nameDoubt` trong `packages/contracts/src/roster.ts`. Chỉ nhắc chứ không chặn, vì có thể là tên thật.

**Quản lý**

12. Đặt lại mật khẩu: mật khẩu cũ và mọi phiên đang mở hết dùng được, lần sau phải đổi mật khẩu.
13. Khóa: đăng xuất ngay. Mở khóa: bài và XP còn nguyên.
14. Sửa tên hay chuyển lớp: giữ nguyên tên đăng nhập và tiến độ.
15. "Chưa đăng nhập lần nào" nghĩa là còn đang dùng mật khẩu ban đầu, tức `must_change_password`. Em vừa được đặt lại mật khẩu cũng nằm trong nhóm này.
16. Mọi việc ghi của quản trị đều thêm một dòng vào `audit_log`, trong cùng giao dịch.

**Quyền**

| Việc | Học sinh | Quản trị trường mình | Quản trị trường khác |
|---|---|---|---|
| Học, nộp bài | Có | Không | Không |
| Mọi lệnh trong tệp này | `403 FORBIDDEN` | Có | `404 NOT_FOUND`, như thể không tồn tại |

Quản trị cũng phải đổi mật khẩu ban đầu rồi mới dùng được các lệnh này.

## Mã hiện có gì

| Thứ | Ở đâu | Tình trạng |
|---|---|---|
| Bảng `schools`, `classes`, `users`, `audit_log`, cột `disabled_at` | `apps/api/db/schema.sql` | Đã đủ để bắt đầu. Chưa có mã nào ghi `audit_log` |
| Thêm cột cho cơ sở dữ liệu cũ | `upgrade` trong `apps/api/src/db.ts` | Đổi lược đồ thì sửa cả hai nơi |
| Tạo ba học sinh mẫu | `apps/api/src/demo.ts`, `setup.ts` | Có |
| Tạo trường, cấp lại mật khẩu quản trị | `apps/api/src/schools.ts` | `--add-school`, `--reset-admin`, cách chạy ở `README.md` |
| Băm mật khẩu, sinh mật khẩu ban đầu | `apps/api/src/password.ts` | Dùng lại |
| Luật kiểm tra danh sách, sinh tên đăng nhập, so với trường, cảnh báo | `packages/contracts/src/roster.ts` | Hàm thuần. Máy chủ và bản dùng thử dùng chung, đừng chép ra nơi khác |
| Khu quản trị trên web | `apps/web/src/screens/admin` | Tải riêng, học sinh không tải. Mục mới thêm vào thanh trên ở `Admin.tsx`, địa chỉ mới thêm vào `pagePaths` ở `vite.config.ts` |
| Dữ liệu giả của quản trị | `importRoster` trong `apps/web/src/data/fake.ts` | Học sinh nhập ở cổng 4173 nằm trong trình duyệt, đăng nhập được bằng phiếu |
| Tạo lớp và tài khoản, sinh mật khẩu cho nhiều em | `apps/api/src/enroll.ts` | Việc nào thêm tài khoản cũng phải giữ `lockSchool` |
| Chặn quyền | `apps/api/src/admin.ts`, `reach.ts` | Lệnh mới đặt trong `adminRoutes`, đường dẫn bắt đầu bằng `/school/` thì tự được chặn. Lấy lớp, học sinh bằng `classIn`, `studentIn` ở `reach.ts` để không lọt sang trường khác |
| Danh sách, tìm, đặt lại mật khẩu, cấp lại phiếu, khóa, thêm, sửa, chuyển lớp, tổng quan | `apps/api/src/students.ts` | Mọi việc ghi đều thêm một dòng `audit_log` trong cùng giao dịch |
| Sao lưu, khôi phục | `apps/api/src/backup.ts` | `npm run api:backup`, `npm run api:restore`, cách dùng ở `README.md`. Chưa có gì tự chạy hằng ngày |
| Thử tải hai trường | `apps/api/src/load.ts` | `npm run api:load`, không nằm trong CI. Chạy lại trên máy sẽ thuê |
| Phiếu đang chờ in | `useSlips`, `keepSlips` trong `apps/web/src/data/hooks.ts` | Mỗi việc một xấp riêng: nhập danh sách, một lớp, một em. Em có phiếu mới thì phiếu cũ của em đó bị bỏ khỏi mọi xấp |
| Tài khoản bị khóa | `sessions.ts` | Đã chặn đăng nhập và làm phiên cũ hết dùng được |
| Vai trò `school_admin` | `packages/contracts/src/types.ts` | Có tên, chưa nơi nào dùng |
| Kiểu dữ liệu của mọi lệnh từ A6 tới A21 | Mục "Quản trị trường" trong `types.ts` và `schemas.ts` | Đủ dùng. Vì sao như vậy: [quyết định Tài khoản](../ghi-chep/quyet-dinh/tai-khoan.md) |

## Bẫy

- **Ba học sinh mẫu vẫn tên `hamy.8a`, `minhan.5a`, `quanghuy.11b`.** Đó là tài khoản thử, tên cố định, nhiều kiểm thử dựa vào. Đừng lấy làm mẫu cho tên đăng nhập thật.
- **Đừng dùng `once` của `replies.ts` cho lệnh trả về mật khẩu.** Nó lưu nguyên câu trả lời trong bảng `replies` bảy ngày, tức là lưu mật khẩu chưa băm. Mất mạng đúng lúc tạo xong thì dùng A15 để cấp lại.
- **Không ghi mật khẩu hay họ tên vào log, `audit_log`, bộ nhớ trang hay địa chỉ trang.** `audit_log.target` chỉ ghi mã.
- **Tài khoản không có lớp bị web đẩy về Đăng nhập.** `apps/web/src/app/App.tsx` kiểm `!me.class` trước cả bước đổi mật khẩu. A9 phải tách quản trị ra trước chỗ đó.
- **`web/data` có hai bản API.** Lệnh mới phải có ở `api.ts`, `remote.ts` và `fake.ts`, nếu không chủ dự án không thử được ở cổng 4173.
- **Thân yêu cầu tối đa 256 KB, web chờ tối đa 15 giây.** Danh sách 500 em phải lọt cả hai. Băm mật khẩu trước khi mở giao dịch.
- **Tên tiếng Việt có hai cách mã hóa dấu** nhìn giống hệt nhau. Đưa về NFC trước khi so tên. Chữ `đ` không tự thành `d` khi bỏ dấu.
- **Thêm bảng có dữ liệu học sinh** thì phải `on delete cascade` theo `users`, và thêm vào bài thử "xóa hẳn" ở `students.test.ts`. Riêng `login_tries` ghi theo tên đăng nhập nên phải xóa tay.
- **Xóa hẳn không xóa được trong tệp sao lưu cũ.** Em còn trong đó tới khi 14 tệp gần nhất được thay hết. Khôi phục từ tệp cũ thì phải xóa lại.
- **Excel tự đổi tên lớp.** Gõ `8/1` thành ngày, gõ `10E1` thành số 100. `sheet.ts` đã đổi ngược lại dựa vào khối. Tệp mẫu để sẵn kiểu chữ cho cả ba cột.
- **Tệp Excel có thể cố làm sập trang.** Một ô ở `XFD1048576` hay một tệp nén bung ra hàng GB là hết bộ nhớ. `readRoster.ts` dọn tệp trước khi đưa cho thư viện, đừng đưa thẳng.
- **CSP chặn Worker tạo từ mã,** nên thư viện Excel phải dùng cửa `universal-single-thread`.
- **Chỉ dùng học sinh giả,** cho tới khi phần pháp lý trong `docs/03` được xác nhận. Không đưa tệp danh sách thật vào kho.

## Việc cần làm

Mỗi đợt một nhánh, mỗi mã một commit. Chủ dự án thử xong mới gộp vào `dev`, rồi mới xin duyệt đợt sau. Cột Trạng thái sửa ngay trong commit của việc đó.

### Đợt 1. Nền

**Xong, đã gộp ngày 2026-12-30.** Module: `contracts`, `api`, `rules`.

| Mã | Việc | Xong khi | Trạng thái |
|---|---|---|---|
| A1 | Kiểu dữ liệu cho phần quản trị | Kiểm tra kiểu đạt, màn cũ không đổi | Xong, đã duyệt |
| A2 | Sinh tên đăng nhập và mật khẩu, hàm thuần | Đúng với tên có dấu, tên một chữ, tên trùng | Xong, đã duyệt |
| A3 | Lệnh tạo trường và quản trị đầu tiên, lệnh cấp lại mật khẩu quản trị | Quản trị đăng nhập được qua API. Chạy lại không tạo trùng | Xong, đã duyệt |
| A4 | Chặn quyền theo bảng ở trên | Học sinh, quản trị trường khác, quản trị chưa đổi mật khẩu đều bị từ chối | Xong, đã duyệt |
| A5 | Ảnh thiết kế các màn quản trị, nền tối và sáng | Chủ dự án duyệt ảnh. Chưa duyệt thì chưa làm đợt 3 | Xong, đã duyệt |

Mẫu của A5: mở `docs/mau/quan-tri/index.html` bằng trình duyệt, bấm qua lại được, cần `npm ci` trước để có phông. Ảnh ở `docs/mau/quan-tri/anh`: `-sang`, `-toi` là máy tính, `-doc` là điện thoại. Mã trong đó chỉ để vẽ mẫu, đừng chép vào web.

### Đợt 2. Máy chủ nhận danh sách

**Xong, đã gộp ngày 2026-12-30.** Module: `api`, `rules`.

| Mã | Việc | Xong khi | Trạng thái |
|---|---|---|---|
| A6 | Kiểm tra danh sách, chưa ghi (luật 1 tới 5) | Báo đủ lỗi kèm số dòng, gồm học sinh lớp 4 | Xong, đã duyệt |
| A7 | Tạo lớp và tài khoản (luật 6 tới 8) | Hỏng giữa chừng thì không còn em nào dở dang | Xong, đã duyệt |
| A8 | Nhập lại cùng tệp (luật 9 tới 11) | Không tạo trùng, hai em trùng tên cùng lớp thì báo | Xong, đã duyệt |

### Đợt 3. Màn nhập danh sách

**Xong, đã gộp ngày 2026-12-30.** Module: `web/screens/admin` (mới), `web/app`, `web/data`, `web/screens/login`, `web/screens/account`, `contracts`, `api`, `rules`.

| Mã | Việc | Xong khi | Trạng thái |
|---|---|---|---|
| A9 | Quản trị đăng nhập vào khu riêng | Học sinh không mở được khu này | Xong, đã duyệt |
| A10 | Tệp mẫu và đọc Excel, thêm một thư viện | Tệp sai mẫu thì nói rõ sai gì. Học sinh không phải tải thư viện này | Xong, đã duyệt |
| A11 | Xem trước, báo lỗi, xác nhận | Còn lỗi thì không bấm tạo được | Xong, đã duyệt |
| A12 | In phiếu theo lớp | In ra giấy A4 không cắt ngang phiếu | Xong, đã duyệt |

Xong đợt này là tạo được tài khoản cho cả lớp từ Excel.

### Đợt 4. Quản lý

**Xong, đã gộp ngày 2026-12-30.** Module: `api`, `web/data`, `web/screens/admin`, `rules`.

| Mã | Việc | Xong khi | Trạng thái |
|---|---|---|---|
| A13 | Danh sách lớp, học sinh, ô tìm | Gõ không dấu vẫn tìm ra | Xong, đã duyệt |
| A14 | Đặt lại mật khẩu một em (luật 12) | Mật khẩu và phiên cũ hết dùng được | Xong, đã duyệt |
| A15 | Cấp lại phiếu cho các em chưa đăng nhập (luật 15) | Em đã đăng nhập không bị ảnh hưởng | Xong, đã duyệt |
| A16 | Khóa và mở khóa (luật 13) | Khóa là bị đăng xuất, mở lại còn đủ bài | Xong, đã duyệt |
| A17 | Thêm một học sinh | Không cần tệp Excel | Xong, đã duyệt |
| A18 | Sửa tên, chuyển lớp (luật 14) | Tiến độ và tên đăng nhập giữ nguyên | Xong, đã duyệt |
| A19 | Tổng quan: số lớp, số em, số em đã đăng nhập, số em học tuần này | Số liệu khớp cơ sở dữ liệu | Xong, đã duyệt |

### Đợt 5. An toàn

**Đã duyệt.** Nhánh `viec/an-toan-tai-khoan`. Module: `api`, `web/data`, `web/screens/admin`, `rules`.

| Mã | Việc | Xong khi | Trạng thái |
|---|---|---|---|
| A20 | Xóa hẳn một học sinh | Không còn dữ liệu của em trong các bảng | Xong, chờ duyệt |
| A21 | Xem nhật ký quản trị | Biết ai làm gì, lúc nào, không lộ mật khẩu | Xong, chờ duyệt |
| A22 | Sao lưu và khôi phục | Khôi phục thử ra đủ tài khoản và bài | Xong, chờ duyệt |
| A23 | Thử 500 em và hai trường | Không lỗi, không lẫn dữ liệu | Xong, chờ duyệt |
| A24 | Hướng dẫn một trang cho quản trị | Người chưa biết web làm theo được | Xong, chờ duyệt |

## Còn để ngỏ

Chưa hỏi chủ dự án. Tới việc nào thì hỏi ở việc đó.

| Điều | Hỏi ở |
|---|---|
| Trường có tệp danh sách mẫu đã thay hết tên không, để làm mẫu Excel cho sát | A10 |

## Để sau

Xóa lớp trống: chuyển hết học sinh đi thì lớp vẫn còn, chưa có chỗ xóa. Chưa ai cần.

Lên lớp: đầu năm học nhập danh sách mới với `school_year` mới, tài khoản giữ nguyên và đổi `class_id`. Lên cấp thì học sinh thấy lộ trình của cấp mới, tiến độ cũ vẫn giữ. Luật 9 chỉ khớp trong cùng năm học nên **chưa làm được việc này**, phải thiết kế thêm.

## Kiểm tra

Sửa bộ lọc, máy chủ nhận danh sách hay phần đọc Excel thì chạy ba tệp thử dữ liệu lạ: `packages/contracts/src/roster.hostile.test.ts`, `apps/api/src/hostile.test.ts`, `apps/web/tests/admin-hostile.test.ts`. Thêm cách phá mới thì thêm vào đúng tệp đó.

Theo bảng trong `CONTRIBUTING.md`. Sửa `api` thì chạy `npm run test:api` và `npm run test:server`, cần Docker. Có giao diện thì chạy `phone.test.ts` và tự xem ảnh.
