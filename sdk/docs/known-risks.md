# Những chỗ dễ sai nhất

Xếp theo mức nên soi kỹ.

1. **Hai mô hình robot chân ngược chiều nhau.** Trong `Mybipedal-deploy`, `minibot_real_rev.xml` có khớp hông roll và yaw ngược với URDF lúc train, robot ngã khi đi tới. SDK dùng `mjmodel.xml`, file mà `minibot_flat.xml` gọi tới. Soi `tools/import_robots.py`.
2. **Thứ tự và hệ số quan sát.** YAML của repo deploy không ghi thứ tự 42 số. Nếu policy mới đổi thứ tự, phải sửa `terms` trong `tools/import_policy.py`. SDK không tự phát hiện được.
3. **Số đúng dạng nhưng sai giá trị**, ví dụ `kp` khác lúc train. Chỉ lộ ra khi robot đi, nên luôn chạy `npm test` sau khi đổi policy.
4. **Worker của học sinh không phải hộp cát bảo mật tuyệt đối.** Nó khóa mạng và bộ nhớ trình duyệt ở mức tên hàm, đủ cho lỗi vô ý. Không cho học sinh chạy code của người khác khi chưa có CSP hoặc iframe sandbox khác nguồn.
5. **Hướng và đơn vị.** SDK dùng mét, radian, y sang trái, xoay trái là dương. Khối lệnh dùng cm và độ, đổi bằng `cm()`, `deg()`. Three.js mặc định y hướng lên, `RobotView` cần camera có `up = (0, 0, 1)`.
6. **Rò bộ nhớ WASM.** `MjModel`, `MjData` và bộ đệm Jacobian phải `delete()`. Có kiểm thử nạp và đóng 40 vòng, nhưng chỉ bắt được rò đủ lớn để WASM phải xin thêm bộ nhớ.
7. **Vùng chết của policy đi.** Lệnh 0,1 m/s làm robot đứng yên, 0,5 m/s chỉ đi được khoảng 0,4. `moveBy` và `turnBy` đã bù, `setVelocity` thì không, có chủ đích để dạy ở bài 2.4 và 3.4.
8. **Kẹp vật dựa vào ma sát mô phỏng.** Đã thử cube 100 g và khay khoảng 0,3 kg. Vật nặng hơn, nhỏ hơn hoặc tròn chưa được thử.
9. **Va chạm dùng bao lồi của lưới gốc**, giống mặc định của MuJoCo, nên chỗ lõm được coi là đặc. Tay va vào thân, bàn, cột và tay kia, nhưng các đoạn của cùng một tay thì không va vào nhau.
10. **Số trong golden.json** phụ thuộc phiên bản MuJoCo và onnxruntime. Khi nâng cấp, xem lại quỹ đạo rồi mới chạy `UPDATE_GOLDEN=1 node --test tests/session.test.ts`.

## Chưa kiểm chứng

- Laptop học sinh thật, máy tính bảng, điện thoại, Firefox, Safari.
- Tốc độ vẽ 3D trên máy yếu: robot tay có khoảng 98.000 tam giác, robot chân 46.000. Nếu giật, tăng `MAX_LOST` trong `tools/import_robots.py`: lưới nhẹ hơn nhưng bắt đầu thủng. Kiểm thử trình duyệt chạy bằng bộ vẽ phần mềm.
- Kéo khối trên màn hình cảm ứng. Kiểm thử mới kéo bằng chuột.
