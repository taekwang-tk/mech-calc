// index.html 의 암호문을 풀어 src/app.html 로 복원합니다. (수정하려면 먼저 이것부터)
// 사용법:  node tools/decrypt.mjs   또는   MDC_PASSWORD=암호 node tools/decrypt.mjs
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { createInterface } from 'node:readline/promises';
import { webcrypto as crypto } from 'node:crypto';

const root = new URL('..', import.meta.url);
let pw = process.env.MDC_PASSWORD;
if (!pw) {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  pw = await rl.question('암호: ');
  rl.close();
}
const html = await readFile(new URL('index.html', root), 'utf8');
const m = html.match(/const DATA=(\{.*?\});/s);
if (!m) { console.error('index.html 에서 암호문을 찾지 못했습니다.'); process.exit(1); }
const D = JSON.parse(m[1]);
const b = s => Buffer.from(s, 'base64');
const km = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveKey']);
const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: b(D.salt), iterations: D.it, hash: 'SHA-256' }, km, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
let pt;
try { pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b(D.iv) }, key, b(D.ct)); }
catch { console.error('암호가 올바르지 않습니다.'); process.exit(1); }
await mkdir(new URL('src/', root), { recursive: true });
await writeFile(new URL('src/app.html', root), Buffer.from(pt));
console.log('src/app.html 복원 완료');
