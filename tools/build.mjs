// src/app.html 을 암호화해 index.html 을 만듭니다.
// 사용법:  node tools/build.mjs            (암호를 물어봄)
//          MDC_PASSWORD=암호 node tools/build.mjs
import { readFile, writeFile } from 'node:fs/promises';
import { createInterface } from 'node:readline/promises';
import { webcrypto as crypto } from 'node:crypto';

const root = new URL('..', import.meta.url);
const ITER = 250000;

let pw = process.env.MDC_PASSWORD;
if (!pw) {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  pw = await rl.question('암호: ');
  const pw2 = await rl.question('암호 확인: ');
  rl.close();
  if (pw !== pw2) { console.error('암호가 일치하지 않습니다.'); process.exit(1); }
}
if (!pw || pw.length < 4) { console.error('암호는 4자 이상이어야 합니다.'); process.exit(1); }

// 빌드 번호(빌드 시각): 앱 안의 BUILD 와 sw.js 의 CACHE 에 같은 값을 넣어
// 앱이 서버의 sw.js 와 비교해 새 버전 알림을 띄울 수 있게 함 (src/app.html 원본은 그대로 둠)
const BUILD = String(Date.now());
const app = Buffer.from((await readFile(new URL('src/app.html', root), 'utf8')).replace(/const BUILD='[^']*'/, `const BUILD='${BUILD}'`));
// 같은 salt 를 재사용 → 암호가 같으면 기기에 기억된 키가 업데이트 후에도 그대로 유효
// (새 salt 를 원하면 NEW_SALT=1)
let salt = crypto.getRandomValues(new Uint8Array(16));
if (!process.env.NEW_SALT) {
  try {
    const prev = (await readFile(new URL('index.html', root), 'utf8')).match(/const DATA=(\{.*?\});/s);
    if (prev) salt = new Uint8Array(Buffer.from(JSON.parse(prev[1]).salt, 'base64'));
  } catch {}
}
const iv = crypto.getRandomValues(new Uint8Array(12));
const km = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveKey']);
const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: ITER, hash: 'SHA-256' }, km, { name: 'AES-GCM', length: 256 }, false, ['encrypt']);
const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, app));

const b64 = u => Buffer.from(u).toString('base64');
const data = JSON.stringify({ v: 1, it: ITER, salt: b64(salt), iv: b64(iv), ct: b64(ct) });
const loader = await readFile(new URL('tools/loader.html', root), 'utf8');
await writeFile(new URL('index.html', root), loader.replace('/*DATA*/', () => data));

// 서비스워커 캐시 이름 갱신 (새 버전이 바로 반영되도록)
const swPath = new URL('sw.js', root);
const sw = await readFile(swPath, 'utf8');
await writeFile(swPath, sw.replace(/const CACHE='[^']*'/, `const CACHE='mdc-${BUILD}'`));

console.log(`index.html 생성 완료 (${(ct.length / 1024).toFixed(1)} KB 암호문, 빌드 ${BUILD})`);
