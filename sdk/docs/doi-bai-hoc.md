# Đổi bài học ở đâu

Sau **mọi** thay đổi, chạy hai lệnh này:

```bash
npm run docs   # cập nhật lesson-map.md
npm test       # chạy lời giải của từng bài để chắc bài vẫn làm được
```

Nếu bài không còn làm được, `npm test` ghi rõ mã bài và lý do, ví dụ "Vật đang ở độ cao 2 cm, cần từ 10 cm".

## Tra nhanh

| Muốn đổi | Sửa ở | Phần |
|---|---|---|
| Tên bài, What, Who, Why, How | `packages/lessons/src/catalog/cap1.ts`, `cap2.ts`, `cap3.ts` | `title`, `what`, `who`, `why`, `how` |
| Vị trí cờ, khối vuông, khay | cùng file | `play.scene` |
| Bài có những khối nào | cùng file | `play.blocks` |
| Thanh trượt làm hỏng robot | cùng file | `play.faultControls` |
| Lỗi cài sẵn, học sinh không thấy | cùng file | `play.scene.faults` |
| Điều kiện để đạt | cùng file | `play.checks` |
| Code cho sẵn ở bài cấp 3 | cùng file | `play.starterCode` |
| Lời giải để kiểm thử | `packages/lessons/src/solutions.ts` | theo mã bài |
| Chuyển bài khối lệnh sang code tay | `catalog/*.ts` | `play.mode` |
| Thứ tự bài | thứ tự trong mảng của file `catalog` | |
| Chữ, màu, số mặc định trên khối | `packages/blockly-bridge/src/blocks.ts` | `message`, `color`, `defaults` |
| Tên khớp hiện cho học sinh | `packages/blockly-bridge/src/labels.ts` | |
| Giới hạn vận tốc, quãng đường, góc khớp | `packages/mybirobot-sdk/src/commands.ts` | `COMMANDS`, `JOINT_LIMITS` |
| Câu báo lỗi cho học sinh | tìm đúng câu đó trong `packages/` | `RobotError` |
| Giao diện trang | `examples/minimal-web/src/` | |

Trước khi đổi một khối hoặc một lệnh, mở [lesson-map.md](lesson-map.md) xem bài nào đang dùng nó.

## Thêm một bài

1. Thêm một mục vào file `catalog` của cấp tương ứng:

```ts
{
  id: 'T6', level: 'Cấp 2', title: 'Đổi tay', status: 'ready',
  what: '...', who: '...', why: '...', how: '...',
  play: {
    mode: 'blocks',
    scene: { robot: 'arms', objects: [{ type: 'cube', name: 'cube', x: 0.36, y: -0.15 }] },
    blocks: ['robot_start', 'arm_move_to_object', 'arm_close', 'arm_move_by'],
    checks: [{ kind: 'liftObject', object: 'cube', height: 0.1 }],
  },
},
```

2. Thêm lời giải cùng mã bài vào `solutions.ts`.
3. Chạy `npm run docs` và `npm test`.

Bài mới có ý tưởng, chưa chạy được thì để `status: 'planned'` và bỏ `play`. Bài đó không hiện trên web.

## Xóa một bài

Xóa mục trong `catalog` và lời giải trong `solutions.ts`. Nhớ xem các bài khác có ghi "Đã xong ..." bài đó trong `who` không.

## Giới hạn của cảnh

- `x`, `y` tính bằng mét, robot chân xuất phát ở (0, 0) và nhìn theo hướng x.
- Vật trên bàn: `x` từ 0,32 đến 0,40, `y` từ -0,28 đến 0,28. Ngoài vùng này tay không với chắc tới.
- `faults` chỉ có cho robot chân. `objects` chỉ có cho robot tay.
- Vòng tròn quanh cờ (`goal.radius`) nên từ 0,25 trở lên, vì robot dừng lệch vài cm tới hơn chục cm.

## Khi dữ liệu bài học là không đủ

| Muốn | Phải viết code ở |
|---|---|
| Khối mới gọi lệnh đã có | thêm một mục trong `BLOCKS` (`blocks.ts`) |
| Lệnh robot mới | `commands.ts`, `robotApi.ts`, rồi `execute()` trong `bipedRobot.ts` hoặc `armsRobot.ts` |
| Loại vật mới | `OBJECT_SHAPES` trong `packages/sim-core/src/arms/scene.ts`, cách cầm ở `#graspPoint` trong `armsRobot.ts` |
| Kiểu điều kiện đạt mới | `Check` trong `packages/lessons/src/types.ts` và `check.ts` |
| Robot sửa thiết kế (URDF, MJCF, STL) | `python3 tools/import_robots.py <Mybipedal-deploy> <mybimanual_isaac_lab>` |
| Kích thước bàn, cột | `TABLE`, `COLUMN` trong `packages/sim-core/src/arms/scene.ts` |
| Policy đi mới | `python3 tools/import_policy.py <Mybipedal-deploy>` |

`npm test` sẽ hỏng nếu quên một trong các bước này.
