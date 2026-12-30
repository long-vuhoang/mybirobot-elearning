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

## A2: tên đăng nhập và mật khẩu ban đầu

| Việc | Đã chọn | Vì sao |
|---|---|---|
| Dạng tên đăng nhập | `longvh20`: tên, chữ đầu của họ và tên đệm, số ngẫu nhiên. Bỏ tên lớp | Chủ dự án yêu cầu ngày 2026-12-30, thay cho `hamy.8a`. Lên lớp hay chuyển lớp thì tên không bị sai |
| Bao nhiêu chữ số | Hai, trùng năm lần liền thì thêm một chữ số | Chủ dự án cho dài ngắn tùy ý. Ngắn thì học sinh dễ nhớ |
| Mật khẩu ban đầu gồm chữ gì | Phụ âm thường và số 2 tới 9, bỏ `d`, `w` và mọi nguyên âm | Bộ gõ tiếng Việt đang bật thì nguyên âm, `d`, `w` bị đổi thành chữ có dấu. Chỉ chữ thường nên không phải bấm Shift |
| 25 ký tự, dài 8 có đủ khó đoán không | Đủ, khoảng 150 tỉ khả năng | Mỗi tài khoản chỉ được sai 10 lần trong 15 phút, và phải đổi ngay lần đầu |

## A3: lệnh tạo trường

| Việc | Đã chọn | Vì sao |
|---|---|---|
| Tên đăng nhập của quản trị | Trường nào cũng là `quantri` | Tên của học sinh luôn kết thúc bằng số nên không trùng. Dễ đọc qua điện thoại |
| Chạy lại lệnh tạo trường | Không đổi gì, kể cả tên trường | Gõ nhầm mã của trường khác thì không làm hỏng trường đó |
| Trường đã có mà chưa có quản trị | Tạo thêm quản trị | Dùng được với trường mẫu `THU` để thử |
| Cấp lại mật khẩu | Đăng xuất mọi nơi, và bỏ luôn lệnh chặn 15 phút | Quên mật khẩu thì thường đã gõ sai tới lúc bị chặn |
| Ghi nhật ký | Có ghi việc cấp lại, `actor` là null | Trường xem nhật ký thấy được là có người đã cấp lại |

## A4: chặn quyền

| Việc | Đã chọn | Vì sao |
|---|---|---|
| Đường dẫn của lệnh quản trị | Chung tiền tố `/school`, thay cho `/imports/students` và `/users/:id` trong bản `docs/03` cũ | Chốt chặn đứng trước cả nhóm, lệnh thêm sau không thể quên kiểm quyền |
| Lớp hay học sinh của trường khác | `404`, câu báo giống hệt mã không có thật | Báo `403` là lộ ra mã đó có tồn tại |

## A5: ảnh mẫu các màn quản trị

| Việc | Đã chọn | Vì sao |
|---|---|---|
| Xem trước danh sách dùng được | Hiện số em theo từng lớp, không hiện từng dòng | 117 dòng thì không ai đọc hết. Số em của lớp sai là thấy ngay. Vẫn có nút xem từng dòng |
| Danh sách có lỗi | Chỉ hiện các dòng sai, câu báo nằm ngay dưới tên | Quản trị cần biết sửa dòng nào trong Excel |
| Màu của phiếu | Giấy trắng mực đen ở cả hai nền, dùng màu `Canvas` của trình duyệt | In ra đúng như trên màn. Mã màu riêng thì chỉ được đặt ở `ui` |
| Phiếu in | 12 phiếu một tờ A4, mỗi lớp bắt đầu ở tờ mới, có mã trường | Phát theo lớp. Đăng nhập cần cả mã trường |
| Cấp lại phiếu | Hỏi lại ngay trên trang trước khi làm | Phiếu đã phát hết dùng được |
| Nhật ký của việc hàng loạt | Thêm `count` vào `AuditEntry` | Biết nhập bao nhiêu em, không phải ghi từng em một |

## A6 tới A8: nhập danh sách

| Việc | Đã chọn | Vì sao |
|---|---|---|
| So họ tên | Không phân biệt chữ hoa, chữ thường và cách mã hóa dấu. Khác dấu thì là hai em | Trường hay viết hoa cả họ tên |
| So tên lớp | `8 A`, `8a` và `8A` là một lớp, giữ cách viết có trước | Gõ khác nhau giữa hai lần nhập thì không sinh ra lớp thứ hai |
| Hai em trùng họ tên và lớp ngay trong tệp | Báo lỗi ở dòng sau, chỉ rõ dòng trước | Không biết là hai em thật hay chép nhầm |
| Băm mật khẩu cho 500 em | Tám em một lượt, xong hết rồi mới mở giao dịch | Đo trên 2 nhân: 4,3 giây, trong lúc đó người khác đăng nhập chờ lâu nhất 0,1 giây |
| Gửi trùng, hoặc mất mạng lúc đang trả lời | Lần sau thấy các em đã có, không tạo thêm, không trả lại phiếu | Trả lại phiếu thì phải lưu mật khẩu chưa băm. Mất phiếu thì cấp lại (A15) |

## A9 tới A12: màn nhập danh sách

| Việc | Đã chọn | Vì sao |
|---|---|---|
| Thanh trên của quản trị | Chỉ có Nhập danh sách và Tài khoản. Tổng quan, Lớp và Nhật ký thêm vào khi làm tới | Mục bấm vào chưa có gì thì thà chưa hiện |
| Thư viện đọc Excel | `read-excel-file` 9.3.28, ghim đúng bản, cửa không dùng Worker | CSP của trang chặn Worker tạo từ mã. Chỉ tải khi chọn tệp, 62 KB chưa nén |
| Tiêu đề cột | Nhận thêm "Họ và tên", "Tên lớp", tìm trong 20 dòng đầu, cột đứng thứ tự nào cũng được | Danh sách của trường thường có tên trường ở trên và cột số thứ tự |
| Tệp nhiều trang tính | Đọc trang đầu tiên có đủ ba cột, và nói rõ các trang bị bỏ qua | Trường hay để mỗi lớp một trang. Im lặng bỏ qua thì thiếu cả lớp mà không biết |
| Tệp mẫu | Chỉ có dòng tiêu đề, cả ba cột kiểu chữ. Viết bằng `apps/web/tests/roster-template.ts` | Có dòng ví dụ thì sẽ có trường quên xóa |
| Phiếu đang chờ in | Nằm trong trang, sang mục khác vẫn còn. Đóng trang thì trình duyệt hỏi lại. Đăng xuất là mất | Không cất mật khẩu vào bộ nhớ trình duyệt. Máy trường dùng chung |
| Mất mạng đúng lúc đang tạo | Nói rõ là không biết đã xong chưa, có nút Kiểm tra lại | Báo "chưa tạo được" là sai, có thể máy chủ đã làm xong |
| Cảnh báo chuyển lớp | Chỉ khi cùng khối, và em kia không có mặt trong tệp | Trường đông thì trùng họ tên là chuyện thường. Cảnh báo nhiều quá thì không ai đọc |
| Cài đặt của quản trị | Chỉ có nền và cỡ chữ | Khu này không có âm thanh hay chuyển động |

## Sau khi chủ dự án thử đợt 3

| Việc | Đã chọn | Vì sao |
|---|---|---|
| Họ tên có số | Là lỗi, phải sửa trong Excel | Chủ dự án yêu cầu ngày 2026-12-30. Hai em trùng tên thì tên đăng nhập đã khác nhau, không cần thêm số vào họ tên |
| Viết hoa họ tên | Web tự viết lại, không báo lỗi | Trường hay để cả danh sách chữ hoa. Bắt sửa tay 500 dòng thì không ai làm |
| Tên lớp | Bỏ khoảng trắng, viết hoa, thay cho luật "giữ cách viết có trước" | Lớp nào cũng một kiểu viết trên phiếu và trong web |
| Lớp 10E1 | Ô là số 100 mà khối 10 thì hiểu là 10E1 | Excel tưởng `10E1` là 10 nhân 10 |

## Thử dữ liệu lạ và dữ liệu tấn công

| Việc | Đã chọn | Vì sao |
|---|---|---|
| Chữ Nga, Hy Lạp, Hán trong họ tên | Từ chối | Nhìn giống chữ Latinh nhưng là chữ khác, tên đăng nhập ra vô nghĩa và em không gõ được tên mình |
| Ký tự ẩn, chữ toàn khổ, kiểu dấu nháy | Tự sửa, không báo lỗi | Quản trị không nhìn thấy nên không biết sửa gì |
| Từ tục và tên gõ tạm | Cảnh báo, phải xác nhận | Chặn hẳn thì có ngày chặn nhầm tên thật. Chỉ tính từ có đủ dấu, để "Dung", "Phuc" không bị nhắc |
| Ô ở quá dòng 5000 hoặc quá cột ZZ | Bỏ ô đó, vẫn đọc tệp | Thường chỉ là ô trống có định dạng do tô màu cả cột |
| Tệp bung ra quá 10 MB | Không đọc | Danh sách 5000 dòng chỉ chừng 2 MB. Đo: để tới 49 MB thì trang đứng 12 giây |
| Mở tệp nén | `fflate`, đúng bản mà thư viện đọc Excel đang dùng | Phải xem bên trong trước khi đưa cho thư viện |
| Tệp CSV | Chưa đọc, báo cách lưu lại thành .xlsx | CSV tiếng Việt từ Excel hay hỏng dấu. Một kiểu tệp thì ít lỗi hơn |

## A13 tới A19: quản lý

| Việc | Đã chọn | Vì sao |
|---|---|---|
| Thứ tự trong lớp | Theo tên, rồi mới tới họ | Danh sách ở trường xếp như vậy |
| Tìm học sinh | Lấy cả trường về máy chủ rồi so sau khi bỏ dấu | Trường vài nghìn em thì chỉ mất vài mili giây, không phải cài thêm phần mở rộng cho PostgreSQL |
| Khóa rồi mở khóa | Phiên cũ không sống lại | Không xóa phiên thì mở khóa trong 8 giờ là máy cũ vào được mà không cần mật khẩu |
| Đặt lại mật khẩu cho em đang bị khóa | Nút bị tắt, nhắc mở khóa trước | Phiếu của em đang khóa không dùng được |
| Thêm em trùng cả họ tên và lớp | Hỏi lại một lần rồi cho thêm | Luật 10: đây là lối duy nhất cho hai em trùng tên thật |
| Chuyển lớp | Chỉ trong cùng năm học | Lên lớp là việc khác, chưa làm |
| Dòng trong danh sách | Cả dòng là một đường dẫn, không dùng bảng | Bấm chỗ nào cũng được, bàn phím dừng một lần ở mỗi dòng |
| Có học tuần này | Trả lời câu, nộp bài hoặc mở bài ôn, từ thứ Hai theo giờ Việt Nam | Cùng cách tính tuần với bảng xếp hạng |
| Nút Xóa hẳn ở ảnh mẫu | Chưa hiện | Làm ở A20 |

## A20 tới A24: an toàn

| Việc | Đã chọn | Vì sao |
|---|---|---|
| Xác nhận xóa hẳn | Gõ lại họ tên, không phân biệt hoa thường nhưng phải đủ dấu. Máy chủ so lại | Việc duy nhất không lấy lại được |
| Nhật ký của em đã xóa | Dòng vẫn còn, hiện là "một học sinh đã xóa" | Biết có người đã xóa, mà không giữ lại tên em |
| Việc làm bằng lệnh trên máy chủ | Hiện là "Đơn vị vận hành" | Trường thấy được là có người cấp lại mật khẩu quản trị |
| Giờ trong nhật ký | Luôn là giờ Việt Nam | Máy đặt sai múi giờ thì giờ vẫn đúng |
| Sao lưu bằng gì | `pg_dump` trong ảnh Docker của PostgreSQL 18 | Cùng bản với máy chủ, không phải cài thêm. Máy chủ đã cần Docker để chấm bài |
| Tệp sao lưu | Đọc thử hết tệp ngay sau khi ghi, giữ 14 tệp gần nhất, chỉ người vận hành đọc được | Đừng đợi tới lúc mất dữ liệu mới biết tệp hỏng. Tệp chưa mã hóa, nên chép đi nơi khác phải cẩn thận |
| Khôi phục | Chỉ vào cơ sở dữ liệu trống, hỏng thì không để lại gì | Gõ nhầm địa chỉ cũng không ghi đè dữ liệu đang dùng |
| Thử hai trường | Cùng danh sách, cùng tên lớp, 500 em mỗi trường | Chỗ dễ lẫn nhất. Đo ngày 2026-12-30 trên máy 20 nhân: 1.000 em cùng lúc, không lỗi, không lẫn, đăng nhập chờ lâu nhất 4,3 giây |
| Màn từ 350 px trở xuống | Ẩn nút đổi nền | Bốn mục và ba nút không vừa. Trong Tài khoản vẫn đổi được |
