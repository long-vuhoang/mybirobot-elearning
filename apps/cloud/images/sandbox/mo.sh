#!/bin/sh
# Mở chương trình chạy code học sinh với quyền thấp nhất có thể. Lớp chắn chính là máy ảo riêng, không mạng, không khóa nào; những thứ ở đây là chắn thêm.
#   setpriv: người dùng 65534, bỏ mọi quyền đặc biệt, và không lấy lại được. Tiến trình giữ cho hộp sống là của root nên code không tắt được.
#   prlimit: không ghi được tệp nào. Không đặt mức số tiến trình: nhân Linux đếm chung theo người dùng, nên trên máy người dựng các hộp sẽ giành chỗ nhau.
#            Bộ nhớ tối đa 256 MB, như lúc chạy bằng Docker. Cloudflare cũng chặn ở mức đó, còn bản chạy thử trên máy người dựng thì không chặn gì.
#   unshare: bỏ luôn cả card mạng. Docker trên máy người dựng không cho phép, nên không được thì vẫn chạy tiếp.
RUN="prlimit --fsize=0 --core=0 --data=268435456 setpriv --reuid=65534 --regid=65534 --clear-groups --inh-caps=-all --bounding-set=-all --no-new-privs node --max-old-space-size=128 /host.mjs"
if unshare --net true 2>/dev/null; then exec unshare --net $RUN; fi
exec $RUN
