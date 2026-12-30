# Quyết định: tài khoản và quản trị trường

Mới nhất ở dưới cùng. Mục lục: [DECISIONS.md](../../DECISIONS.md). Luật nghiệp vụ ở [docs/13](../../docs/13-tai-khoan-va-quan-tri.md).

## A1: kiểu dữ liệu

| Việc | Đã chọn | Vì sao |
|---|---|---|
| Kiểm tra danh sách và tạo tài khoản | Một lệnh, `save` là false thì chỉ kiểm tra | Hai lần đi qua đúng một đoạn mã, nên không có chuyện xem trước thì được mà tạo thì hỏng |
| Khối trong danh sách gửi lên | Để dạng chữ | Ô gõ "tám" cũng phải tới được máy chủ để báo đúng dòng. Đòi số ngay thì cả tệp bị từ chối mà không biết vì đâu |
| Cột thừa | Từ chối cả yêu cầu | Lỡ web gửi kèm ngày sinh thì hỏng ngay lúc thử, không lặng lẽ thu dữ liệu |
| Mỗi lần nhập tối đa | 500 em | `docs/13` yêu cầu 500 em phải lọt. Băm mật khẩu tốn CPU mà web chỉ chờ 15 giây. Đo lại ở A23 rồi mới nâng |
| Khóa, sửa tên, chuyển lớp | Một kiểu `StudentChange`, chỉ gửi thứ muốn đổi | Bớt ba kiểu gần giống nhau |
| Học sinh trong màn quản trị | Không có điểm, sao, XP | `docs/13`. Schema từ chối nếu có ai thêm vào |
| Học sinh đã xóa trong nhật ký | `student` là null | Xóa hẳn thì không nơi nào còn giữ tên em |
