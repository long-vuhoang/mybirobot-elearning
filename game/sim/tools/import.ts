/** Lấy mô hình và policy từ kho train: node game/sim/tools/import.ts <đường dẫn tới mybipedal_rl_lab3>
 *  Policy đi bộ là của Mybipedal-deploy, chép từ bản đang có trong SDK bài học.
 *  Bỏ lưới, vật liệu, đèn và cảm biến, vì chỉ để vẽ hoặc không ai đọc. Khối lượng, khớp, động cơ và hình va chạm giữ nguyên. */
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const from = process.argv[2], to = join(import.meta.dirname, '../assets');
if (!from) throw new Error('Thiếu đường dẫn tới mybipedal_rl_lab3');
for (const folder of ['robots', 'policies']) mkdirSync(join(to, folder), { recursive: true });
for (const [source, name] of [['mybipedal.xml', 'biped.xml'], ['mybipedal_skate.xml', 'biped-skates.xml']] as const) {
  const xml = readFileSync(join(from, 'src/mybipedal_rl_lab3/assets/data/mjcf', source), 'utf8')
    .replace(/<asset>[\s\S]*?<\/asset>|<sensor>[\s\S]*?<\/sensor>|<light [^>]*>|<geom name="floor"[^>]*>|<geom class="visual"[^>]*>|<site [^>]*>|<default class="visual">[\s\S]*?<\/default>/g, '')
    .replace(' meshdir="../meshes/"', '').replace(/\n\s*(?=\n)/g, '');
  writeFileSync(join(to, 'robots', name), xml);
}
for (const name of ['hop.onnx', 'gap_jump.onnx', 'skate.onnx']) copyFileSync(join(from, 'policies', name), join(to, 'policies', name));
for (const name of ['walk_encoder.onnx', 'walk_actor.onnx']) copyFileSync(join(import.meta.dirname, '../../../packages/sim-core/assets', name), join(to, 'policies', name));
