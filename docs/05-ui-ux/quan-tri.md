# UI: khu quản trị trường

Mục lục và cách đọc số đo: [docs/05](../05-ui-ux.md). Ảnh mẫu đã duyệt ở `docs/mau/quan-tri`, luật nghiệp vụ ở [docs/13](../13-tai-khoan-va-quan-tri.md).

Xưng hô với quản trị là "thầy cô". Thanh trên riêng, không có Lộ trình, chuỗi ngày hay Playground.

## Nhập danh sách

- **Chọn tệp:** khung kéo thả, nút Chọn tệp, nút Tải tệp mẫu. Tệp không đọc được thì nói lý do và cách sửa ngay bên dưới.
- **Có dòng sai:** dải cam, bảng chỉ gồm các dòng sai, câu báo nằm dưới tên. Nút Tạo tài khoản bị khóa.
- **Dùng được:** dải xanh, bảng theo lớp gồm Tạo mới và Đã có tài khoản. Bấm "Xem ... dòng trong tệp" để xem từng em.
- **Có thể trùng:** thêm dải cam liệt kê từng chỗ, tối đa 10. Phải đánh dấu "Tôi đã xem, vẫn tạo tài khoản" thì nút mới mở.

## Phiếu

Giấy trắng mực đen ở cả hai nền. Hai cột, 12 phiếu một tờ A4, mỗi lớp bắt đầu ở tờ mới. Phiếu có họ tên, lớp, mã trường, tên đăng nhập, mật khẩu, địa chỉ web. Lọc theo lớp thì chỉ in lớp đó. Điện thoại xem một cột, in ra vẫn hai cột.

## Tổng quan

Màn đầu tiên sau khi quản trị đăng nhập. Một dải bốn số: lớp, học sinh, đã đăng nhập, có học tuần này. Bên dưới là danh sách lớp, mỗi lớp một thanh cho biết bao nhiêu em đã đăng nhập. Có từ hai năm học trở lên thì hiện ô chọn năm. Trường chưa có lớp nào thì chỉ có lời mời nhập danh sách.

## Lớp và học sinh

- **Ô tìm:** trong cả trường, từ hai chữ, gõ không dấu cũng ra. Kết quả kèm tên lớp. Xóa ô tìm thì về danh sách lớp.
- **Một lớp:** thêm học sinh và cấp lại phiếu đều mở ngay trong trang, không dùng hộp thoại. Cấp lại phiếu thì hỏi lại trước khi làm.
- **Phiếu ý kiến:** một khung trong trang lớp, ghi đang tắt hay đang mở. Mở thì phải đánh dấu hai điều, tắt thì bấm là tắt. Luật ở [docs/16](../16-do-hieu-qua.md).
- **Tình trạng:** Đang dùng, Chưa đăng nhập (cam), Đã khóa (có ổ khóa).
- **Một học sinh:** sửa tên và chuyển lớp ngay tại dòng đó. Đặt lại mật khẩu thì mật khẩu mới hiện to ở đầu trang kèm nút In phiếu, chỉ hiện một lần.
- **Xóa hẳn:** nằm cuối trang. Bấm thì mở dải cam ngay tại chỗ, phải gõ lại họ tên thì nút mới mở.

## Hiệu quả

Ảnh mẫu đã duyệt ở `docs/mau/hieu-qua` và `docs/mau/phieu-rieng`, luật ở [docs/16](../16-do-hieu-qua.md). Ba tab: Học tập, Ý kiến, Phiếu của trường.

- **Chọn khối hay lớp:** một ô chọn, nằm trong địa chỉ trang nên đổi tab hay tải lại vẫn giữ.
- **Học tập:** bốn số ứng với bốn mục tiêu, cột số em học mỗi tuần, bảng theo chương, các lớp, câu nhiều em vướng, nút tải Excel. Luôn có dải "Đọc số liệu này thế nào".
- **Ý kiến:** bốn câu của một chương. Chưa đủ phiếu thì chỉ có một dải báo, không có số.
- **Biểu đồ:** một màu `--brand`, số ghi ngay cạnh thanh. Không tô xanh đỏ cho đáp án nào.
- **Các lớp xếp theo tên,** không xếp theo kết quả.

Trang một lớp và một em có hai tab, Học tập và Quản lý. Vào từ mục Hiệu quả thì mở tab Học tập, vào từ Lớp và học sinh thì mở tab Quản lý. Em cần để ý nằm trên cùng, kèm lý do màu cam ngay dưới tên.

## Phiếu của trường

- **Danh sách:** tên phiếu, đang mở cho lớp nào, số câu, số phiếu đã trả lời.
- **Một phiếu:** mở và tắt cho từng lớp. Mở thì khung xác nhận hiện ở đầu trang. Có người trả lời rồi thì nút Sửa đổi thành Nhân bản để sửa.
- **Kết quả:** nằm ngay trong trang của phiếu khi đã có người trả lời. Mỗi câu một khung, chữ ở ô "Khác..." thành danh sách riêng, xóa từng câu thì hỏi lại một lần.
- **Soạn:** tên, hình trên lời mời, các câu. Lỗi ghi rõ câu nào thiếu gì, hiện ngay trên nút Lưu. Xem thử mở đúng hộp học sinh thấy, không ghi gì.
- **Thanh trên có năm mục:** tên trường ẩn từ 1420 px trở xuống, chữ ẩn từ 1100 px, nút đổi nền ẩn từ 400 px.

## Nhật ký

Bảng ba cột: lúc, việc, người làm. Mới nhất trước, 50 dòng một lần, bấm Xem cũ hơn để xem tiếp. Điện thoại bỏ cột người làm.
