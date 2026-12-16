// Copy công thức tính lãi từ trang Hộp Đồ Nghề sang extension, để hai nơi tính ra cùng một số.
//   node extension/scripts/sync-calc.mjs          copy tools/tinh-lai-calc.js → extension/lib/tinh-lai-calc.js
//   node extension/scripts/sync-calc.mjs --check  chỉ kiểm tra hai file có giống hệt nhau không (thoát mã 1 nếu khác)
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const src = fileURLToPath(new URL('../../tools/tinh-lai-calc.js', import.meta.url));
const dst = fileURLToPath(new URL('../lib/tinh-lai-calc.js', import.meta.url));
const a = readFileSync(src, 'utf8');
let b = '';
try { b = readFileSync(dst, 'utf8'); } catch {}

if (process.argv.includes('--check')) {
  if (a !== b) { console.error('extension/lib/tinh-lai-calc.js khác tools/tinh-lai-calc.js. Chạy: node extension/scripts/sync-calc.mjs'); process.exit(1); }
  console.log('Công thức hai nơi giống nhau.');
} else if (a !== b) {
  writeFileSync(dst, a);
  console.log('Đã copy công thức sang extension/lib/tinh-lai-calc.js');
} else {
  console.log('Đã giống nhau, không cần copy.');
}
