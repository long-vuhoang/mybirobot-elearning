/** Chạy trong tài khoản Google của chủ dự án (script.google.com). Nhận góp ý từ mã trên Cloudflare rồi gửi vào hòm thư. Cách đặt lên ở README.md.
 *  Nơi nhận khóa cứng ở đây, nên ai có được địa chỉ của đoạn mã này cũng chỉ gửi thư vào đúng hòm thư đó. */
const TO = 'richardvukales@gmail.com';

// biome-ignore lint/correctness/noUnusedVariables: Google gọi hàm này theo tên
function doPost(event) {
  const { subject, text } = JSON.parse(event.postData.contents);
  if (typeof subject !== 'string' || typeof text !== 'string' || !text.trim()) return say('sai');
  MailApp.sendEmail({ to: TO, subject: subject.slice(0, 150), body: text.slice(0, 8000), name: 'Góp ý MyBiRobot' });
  return say('ok');
}
const say = (word) => ContentService.createTextOutput(word);

/** Chạy tay một lần để Google hỏi quyền gửi thư, và để có ngay một lá thư thử. */
// biome-ignore lint/correctness/noUnusedVariables: chạy tay từ trang soạn mã của Google
function thu() { MailApp.sendEmail({ to: TO, subject: '[MyBiRobot] Thư thử', body: 'Phần gửi thư góp ý đã chạy được.', name: 'Góp ý MyBiRobot' }); }
