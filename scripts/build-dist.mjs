/* Собирает чистый dist/ только из статики приложения: index.html + assets/.
   В dist не попадают .git, server/, scripts/, README, конфиги и QA-скриншоты. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');

fs.rmSync(dist, { recursive: true, force: true });
fs.mkdirSync(dist, { recursive: true });

fs.copyFileSync(path.join(root, 'index.html'), path.join(dist, 'index.html'));
fs.cpSync(path.join(root, 'legal'), path.join(dist, 'legal'), { recursive: true });
fs.cpSync(path.join(root, 'assets'), path.join(dist, 'assets'), {
  recursive: true,
  filter: (src) => {
    const rel = path.relative(root, src).replace(/\\/g, '/');
    // исходный коллаж нужен только для подготовки ассетов, в проде он не используется
    if (rel === 'assets/img/incoming' || rel.startsWith('assets/img/incoming/')) return false;
    // исходник нового логотипа в PNG (в приложении используется logo.webp)
    if (rel === 'assets/img/logo.png') return false;
    return true;
  }
});

function count(dir) {
  let n = 0;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    n += entry.isDirectory() ? count(p) : 1;
  }
  return n;
}

const forbidden = ['.git', 'server', 'scripts', 'vk-hosting-config.json', 'README.md', 'package.json', 'build.zip'];
const bad = forbidden.filter((name) => fs.existsSync(path.join(dist, name)));
if (bad.length) {
  console.error('В dist попали лишние файлы: ' + bad.join(', '));
  process.exit(1);
}

console.log('dist готов: ' + count(dist) + ' файлов (index.html + assets)');
