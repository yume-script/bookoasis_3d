#!/usr/bin/env node
// 3D 서재 바깥의 먼 산을 미리 만든다: 지형(여러 단계 침식) + 계절별 그림 + 나무·바위기둥 자리.
//   node tools/build_mountain.js <임시 폴더>     → mountain.bin, spring|summer|autumn|winter.ppm
//   ppm은 webp로 바꿔 web/lib3d/mountain/ 에 둔다 (tools/build_mountain.sh 참고). app.js의 MT_VER도 올린다.
// 좌표: u 0~1 = 산을 바라볼 때 왼쪽→오른쪽, d 0~1 = 앞→뒤. 햇빛은 왼쪽 위 앞.
'use strict';
const fs = require('fs'), path = require('path'), out = process.argv[2] || '.';
const W = 440, D = 190, H = 76, GX = 1101, GZ = 476, TW = 2560, TH = 1104, MX = 481, MZ = 208;
const rnd = s => () => (s = s * 16807 % 2147483647, (s - 1) / 2147483646);
const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, mix = (a, b, t) => a + (b - a) * t, smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
function noise(seed) {
  const r = rnd(seed), P = new Float32Array(65536).map(() => r());
  return (x, y) => { const xi = Math.floor(x), yi = Math.floor(y); let u = x - xi, v = y - yi; u = u * u * u * (u * (u * 6 - 15) + 10); v = v * v * v * (v * (v * 6 - 15) + 10);
    const a = (yi & 255) << 8, b = ((yi + 1) & 255) << 8, c = xi & 255, d = (xi + 1) & 255;
    return (P[a + c] * (1 - u) + P[a + d] * u) * (1 - v) + (P[b + c] * (1 - u) + P[b + d] * u) * v; };
}
const n1 = noise(173), n2 = noise(911), n3 = noise(5077);
const fbm = (n, x, y, o) => { let s = 0, a = 0.5, t = 0; for (let k = 0; k < o; k++) { s += a * n(x + k * 31.7, y + k * 17.3); t += a; a *= 0.5; x *= 2.03; y *= 2.03; } return s / t; };
const CREST = [[0, 0.05], [0.1, 0.2], [0.2, 0.4], [0.3, 0.64], [0.38, 0.86], [0.45, 0.97], [0.53, 1], [0.6, 0.95], [0.66, 0.83], [0.72, 0.7], [0.78, 0.74], [0.82, 0.79], [0.87, 0.66], [0.94, 0.34], [1, 0.05]];
function crest(u) { let i = 1; while (i < CREST.length - 1 && u > CREST[i][0]) i++; const a = CREST[i - 1], b = CREST[i]; let k = clamp((u - a[0]) / (b[0] - a[0])); k = (k * k * (3 - 2 * k) + k) / 2; return mix(a[1], b[1], k); }
function sampler(A, nx, nz) { return (u, d) => { const fx = clamp(u * (nx - 1), 0, nx - 1.001), fz = clamp(d * (nz - 1), 0, nz - 1.001), i = fx | 0, j = fz | 0, a = fx - i, b = fz - j, k = j * nx + i; return (A[k] * (1 - a) + A[k + 1] * a) * (1 - b) + (A[k + nx] * (1 - a) + A[k + nx + 1] * a) * b; }; }
const edge = (u, d) => smooth(0, 0.13, d) * smooth(0, 0.12, u) * smooth(0, 0.12, 1 - u);

function erode(h, nx, nz, drops, steps, rate, seed) {   // 물방울 침식 (칸 크기로 정규화)
  const r = rnd(seed), cell = W / (nx - 1);
  for (let q = 0; q < drops; q++) {
    let px = 2 + r() * (nx - 5), pz = 2 + r() * (nz - 5), dx = 0, dz = 0, sp = 1, wa = 1, sed = 0;
    for (let s = 0; s < steps; s++) {
      const i = px | 0, j = pz | 0, a = px - i, b = pz - j, k = j * nx + i, h00 = h[k], h10 = h[k + 1], h01 = h[k + nx], h11 = h[k + nx + 1];
      const gx = (h10 - h00) * (1 - b) + (h11 - h01) * b, gz = (h01 - h00) * (1 - a) + (h11 - h10) * a, h0 = h00 * (1 - a) * (1 - b) + h10 * a * (1 - b) + h01 * (1 - a) * b + h11 * a * b;
      dx = dx * 0.15 - gx * 0.85 / cell; dz = dz * 0.15 - gz * 0.85 / cell; const l = Math.hypot(dx, dz); if (l < 1e-5) break; dx /= l; dz /= l; px += dx; pz += dz;
      if (px < 2 || pz < 2 || px > nx - 4 || pz > nz - 4) break;
      const i2 = px | 0, j2 = pz | 0, a2 = px - i2, b2 = pz - j2, k2 = j2 * nx + i2, dh = h[k2] * (1 - a2) * (1 - b2) + h[k2 + 1] * a2 * (1 - b2) + h[k2 + nx] * (1 - a2) * b2 + h[k2 + nx + 1] * a2 * b2 - h0;
      const cap = Math.max(-dh, 0.01 * cell) * sp * wa * 2.4;
      if (sed > cap || dh > 0) { const dep = dh > 0 ? Math.min(dh, sed) : (sed - cap) * 0.22; sed -= dep; h[k] += dep * (1 - a) * (1 - b); h[k + 1] += dep * a * (1 - b); h[k + nx] += dep * (1 - a) * b; h[k + nx + 1] += dep * a * b; }
      else { let er = Math.min((cap - sed) * rate, -dh); sed += er; er /= 10; for (let jj = -1; jj < 2; jj++) for (let ii = -1; ii < 2; ii++) h[k + jj * nx + ii] -= er * (ii && jj ? 0.7 : ii || jj ? 1.2 : 2.4); }
      sp = Math.sqrt(clamp(sp * sp - dh / cell * 0.5, 0.05, 12)); wa *= 0.98;
    }
  }
}
function thermal(h, nx, nz, talus, n) {   // 너무 가파른 흙은 무너져 내린다
  const lim = talus * W / (nx - 1);
  for (let t = 0; t < n; t++) for (let j = 1; j < nz - 1; j++) for (let i = 1; i < nx - 1; i++) { const k = j * nx + i; for (const o of [1, -1, nx, -nx]) { const df = h[k] - h[k + o]; if (df > lim) { const m = (df - lim) * 0.24; h[k] -= m; h[k + o] += m; } } }
}
console.time('지형');
let nx = 276, nz = 120, h = new Float32Array(nx * nz);
for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
  const u = i / (nx - 1), d = j / (nz - 1), x = u * W, z = d * D, wx = x + (fbm(n1, x / 40, z / 40, 3) - 0.5) * 46, wz = z + (fbm(n2, x / 40, z / 40, 3) - 0.5) * 46;
  const dc = 0.68 + (n1(x / 60, 7.3) - 0.5) * 0.16, t = d / dc, base = crest(u) * (t < 1 ? Math.pow(t, 1.22) : 1 - Math.pow((d - dc) / (1 - dc), 1.4) * 0.7);
  let rg = 0, am = 0.5, f = 1 / 48, pr = 1; for (let k = 0; k < 6; k++) { let v = 1 - Math.abs(2 * n1(wx * f + k * 17, wz * f * 0.55 + k * 9) - 1); v *= v; rg += am * v * pr; pr = clamp(v * 1.6); am *= 0.52; f *= 2.05; }
  const mid = Math.min(1, base * 1.7) * (1.15 - 0.75 * Math.pow(Math.min(1, t), 6));
  h[j * nx + i] = edge(u, d) * (H * base + (rg - 0.38) * 44 * mid + fbm(n2, x / 30, z / 26, 4) * 12 * (1 - base));
}
erode(h, nx, nz, 60000, 60, 0.3, 11); thermal(h, nx, nz, 1.5, 6);
for (const [NX, NZ, drops, steps, rate, amp, fr] of [[551, 238, 170000, 70, 0.24, 1.5, 9], [GX, GZ, 420000, 70, 0.2, 0.7, 3.6]]) {   // 두 배씩 촘촘하게: 잔 굴곡을 얹고 다시 침식
  const S = sampler(h, nx, nz), g = new Float32Array(NX * NZ);
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const u = i / (NX - 1), d = j / (NZ - 1), x = u * W, z = d * D, y = S(u, d), sl = Math.hypot(S(u + 0.004, d) - S(u - 0.004, d), (S(u, d + 0.008) - S(u, d - 0.008)) * 1.15) / 3.52;
    const rk = smooth(0.75, 1.3, sl); g[j * NX + i] = y + edge(u, d) * ((fbm(n3, x / fr, z / fr, 3) - 0.5) * amp * 2 + rk * (Math.abs(n1(x / fr * 1.7, y / fr * 0.8 + z / fr) - 0.5) - 0.25) * amp * 3.2); }
  h = g; nx = NX; nz = NZ; erode(h, nx, nz, drops, steps, rate, 23 + NX); thermal(h, nx, nz, 1.9, 3);
}
{ // 높은 곳의 칼날 같은 봉우리는 깎아 평평한 정상으로
  const S = Float32Array.from(h), R = 9; for (let j = R; j < GZ - R; j++) for (let i = R; i < GX - R; i++) { const k = j * GX + i, w = smooth(0.62, 0.92, S[k] / H) * 0.85; if (w <= 0) continue; let s = 0, c = 0; for (let b = -R; b <= R; b += 3) for (let a = -R; a <= R; a += 3) { s += S[k + b * GX + a]; c++; } h[k] = mix(S[k], Math.min(S[k], s / c + 0.8), w); }
}
console.timeEnd('지형');
const Hs = sampler(h, GX, GZ), S0 = Math.hypot(0.7, 0.5, 0.5), SX = -0.7 / S0, SY = 0.5 / S0, SZ = -0.5 / S0;   // u가 줄어드는 쪽(왼쪽)이 해
// 그림자(부드러운 가장자리)와 오목한 정도(좁게·넓게)
console.time('빛'); const cx = W / (GX - 1), cz = D / (GZ - 1), sh = new Float32Array(GX * GZ), ao = new Float32Array(GX * GZ), ao2 = new Float32Array(GX * GZ);
for (let j = 0; j < GZ; j++) for (let i = 0; i < GX; i++) { const k = j * GX + i; let v = 1; for (let t = 0.8; t < 70; t *= 1.13) { const ix = Math.round(i + SX * t / cx), iz = Math.round(j + SZ * t / cz); if (ix < 0 || iz < 0 || ix >= GX || iz >= GZ) break; v = Math.min(v, 0.5 + (h[k] + 0.25 + SY * t - h[iz * GX + ix]) / (t * 0.09 + 0.25)); if (v <= 0) break; } sh[k] = clamp(v); }
function blur(r) { const A = new Float32Array(GX * GZ), B = new Float32Array(GX * GZ); for (let j = 0; j < GZ; j++) { let s = 0, c = 0; for (let i = -r; i < GX; i++) { if (i + r < GX) { s += h[j * GX + i + r]; c++; } if (i - r - 1 >= 0) { s -= h[j * GX + i - r - 1]; c--; } if (i >= 0) A[j * GX + i] = s / c; } }
  for (let i = 0; i < GX; i++) { let s = 0, c = 0; for (let j = -r; j < GZ; j++) { if (j + r < GZ) { s += A[(j + r) * GX + i]; c++; } if (j - r - 1 >= 0) { s -= A[(j - r - 1) * GX + i]; c--; } if (j >= 0) B[j * GX + i] = s / c; } } return B; }
const b1 = blur(3), b2 = blur(16); for (let k = 0; k < ao.length; k++) { ao[k] = h[k] - b1[k]; ao2[k] = h[k] - b2[k]; }
const Ss = sampler(sh, GX, GZ), A1 = sampler(ao, GX, GZ), A2 = sampler(ao2, GX, GZ); console.timeEnd('빛');
function light(u, d, e = 0.0011) { const f = e * W / D, gx = (Hs(u + e, d) - Hs(u - e, d)) / (2 * W * e), gz = (Hs(u, d + f) - Hs(u, d - f)) / (2 * D * f), l = 1 / Math.sqrt(1 + gx * gx + gz * gz); return { up: l, sun: Math.max(0, (-gx * SX + SY - gz * SZ) * l) * Ss(u, d), a1: A1(u, d), a2: A2(u, d) }; }
// 나무 자리: 흔들린 격자. 바위·정상 풀밭은 피하고, 골짜기는 빽빽하게. 같은 종끼리 무리 짓는다
const r = rnd(6151), trees = [], stamp = new Float32Array(TW * TH), step = 1.12;
for (let z = D * 0.012; z < D * 0.72; z += step) for (let x = W * 0.02; x < W * 0.98; x += step) {
  const u = (x + (r() - 0.5) * step * 1.3) / W, d = (z + (r() - 0.5) * step * 1.3) / D; if (d < 0.01) continue;
  const y = Hs(u, d), hh = y / H, L = light(u, d, 0.0022), X = u * W, Z = d * D, stand = fbm(n2, X / 15, Z / 15, 3), dens = fbm(n3, X / 7, Z / 7, 2);
  if (L.up < 0.6 - (dens - 0.5) * 0.25 || r() < smooth(0.7, 0.98, hh + (stand - 0.5) * 0.4) * 1.05 || dens < 0.3 && r() < 0.6) continue;
  const con = smooth(0.46, 0.6, stand + (r() - 0.5) * 0.16 + (hh - 0.4) * 0.08), kind = r() < con ? 3 + Math.floor(r() * 3) : Math.floor(r() * 3);
  const sz = (1.7 + r() * r() * 1.7) * (1 - hh * 0.42) * mix(2.1, 1, smooth(0, 0.14, d)) * clamp(1 + L.a2 * -0.05, 0.75, 1.2) * (kind > 2 ? 1.25 : 1);
  trees.push([u, d, sz, clamp((L.sun * 1.35 + 0.36) * clamp(0.95 + L.a2 * 0.06, 0.55, 1.15) / 1.8), kind, r() * 0.6 + n1(X / 9, Z / 9) * 0.4]);
  const tx = u * TW, ty = d * TH, R = sz * 0.55 / W * TW; for (let yy = Math.floor(ty - R); yy <= ty + R; yy++) for (let xx = Math.floor(tx - R); xx <= tx + R; xx++) if (xx >= 0 && yy >= 0 && xx < TW && yy < TH) { const q = 1 - Math.hypot(xx - tx, yy - ty) / R; if (q > 0) stamp[yy * TW + xx] = Math.max(stamp[yy * TW + xx], q); }
}
let cols = 0; for (const [a, b] of [[0.4, 0.455], [0.475, 0.56], [0.585, 0.64], [0.795, 0.835]]) for (let u = a; u < b; u += (0.62 + r() * 0.5) / W) {   // 주상절리
  let top = 0.3, best = 0; for (let d = 0.3; d < 0.9; d += 0.004) { const v = Hs(u, d); if (v > best) { best = v; top = d; } }
  for (let k = 0; k < 3; k++) { if (r() < 0.2) continue; const d = top - 0.04 - k * 0.009 - r() * 0.008, L = light(u, d, 0.003); trees.push([u, d, (1.6 + r() * 2.6) * (1 - k * 0.22), clamp((L.sun * 1.2 + 0.4) / 1.8), 9, r()]); cols++; }
}
console.log('나무', trees.length - cols, '바위기둥', cols);
{ const n = trees.length, buf = Buffer.alloc(16 + MX * MZ * 2 + n * 8); [MX, MZ, n, 1].forEach((v, i) => buf.writeUInt32LE(v, i * 4)); let o = 16;
  for (let j = 0; j < MZ; j++) for (let i = 0; i < MX; i++, o += 2) buf.writeUInt16LE(Math.round(clamp((Hs(i / (MX - 1), j / (MZ - 1)) + 10) / 120) * 65535), o);
  for (const t of trees) { buf.writeUInt16LE(Math.round(t[0] * 65535), o); buf.writeUInt16LE(Math.round(clamp(t[1]) * 65535), o + 2); buf[o + 4] = Math.round(clamp(t[2] / 8) * 255); buf[o + 5] = Math.round(t[3] * 255); buf[o + 6] = t[4]; buf[o + 7] = Math.round(clamp(t[5]) * 255); o += 8; }
  fs.writeFileSync(path.join(out, 'mountain.bin'), buf); }
// 계절 그림
const lin = c => [16, 8, 0].map(s => { const v = (c >> s & 255) / 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
const PAL = { spring: { f: [0x4a6236, 0x5f7a3f], g: 0x99a05e, r: 0x776e61, s: 0x6d5e47 }, summer: { f: [0x33491f, 0x466130], g: 0x7d8f4c, r: 0x756c5f, s: 0x6b5d45 }, autumn: { f: [0x6e4a28, 0x86602f], g: 0xb79b5c, r: 0x786d5e, s: 0x6f5a40 }, winter: { f: [0x5a4d42, 0x6a5d50], g: 0xa39677, r: 0x807b76, s: 0x6d6055 } };
const HZ = lin(0xb3c5d6), SN = lin(0xf1f5fa), enc = new Uint8Array(4097).map((_, i) => { const v = i / 4096; return Math.round(255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055)); });
console.time('그림'); const bufs = {}; for (const s in PAL) { bufs[s] = Buffer.alloc(TW * TH * 3); const p = PAL[s]; p.F = p.f.map(lin); p.G = lin(p.g); p.R = lin(p.r); p.S = lin(p.s); }
for (let y = 0; y < TH; y++) for (let x = 0; x < TW; x++) {
  const u = x / (TW - 1), d = y / (TH - 1), X = u * W, Z = d * D, yy = Hs(u, d), hh = yy / H, L = light(u, d), o = (y * TW + x) * 3;
  const big = fbm(n1, X / 13, Z / 13, 3), mid = fbm(n2, X / 3.6, Z / 3.6, 3), fine = n1(X / 0.7, Z / 0.7) * 0.6 + n2(X / 0.33, Z / 0.33) * 0.4;
  const rock = smooth(0.02, 0.2, 0.7 - L.up + (mid - 0.5) * 0.28 + Math.max(0, hh - 0.6) * 0.12), grass = smooth(0.7, 0.9, hh + (big - 0.5) * 0.45) * 0.9, scree = smooth(0.56, 0.7, mid + (0.76 - L.up) * 0.7) * (1 - rock) * 0.6;
  const strata = 0.5 + 0.5 * Math.sin(yy * 2.6 + fbm(n3, X / 5, Z / 5, 3) * 9), crack = smooth(0.0, 0.12, Math.abs(n3(X / 0.95, yy / 2.6 + Z / 2.4) - 0.5)) * 0.55 + 0.45, crack2 = smooth(0, 0.1, Math.abs(n1(X / 2.8 + 40, yy / 3 + Z / 5) - 0.5)) * 0.45 + 0.55;
  const rk = (0.45 + strata * 0.3 + fine * 0.75) * crack * crack2 * (0.75 + mid * 0.5), st = stamp[y * TW + x], occ = 1 - 0.55 * Math.sqrt(st), hz = 0.06 + d * 0.27;
  const a = clamp(0.93 + L.a1 * 0.55, 0.4, 1.25) * clamp(0.96 + L.a2 * 0.06, 0.5, 1.12), sun = L.sun * 1.42 * a * mix(1, occ, 0.8), sky = 0.33 * a * occ;
  for (const s in PAL) { const p = PAL[s], b = bufs[s]; let sn = 0;
    if (s === 'winter') sn = smooth(0.25, 0.75, (hh - 0.3) * 0.9 + (big - 0.5) * 0.7 - L.a1 * 0.5 + (L.up - 0.72) * 1.3) * (1 - rock * 0.75) * (0.7 + 0.3 * fine);
    for (let c = 0; c < 3; c++) {
      let v = mix(p.F[0][c], p.F[1][c], smooth(0.35, 0.65, mid)) * (0.55 + fine * 0.8); v = mix(v, p.S[c] * (0.7 + fine * 0.6), scree); v = mix(v, p.G[c] * (0.65 + fine * 0.6), grass); v = mix(v, p.R[c] * rk * (c === 2 ? 0.96 : 1), rock); v = mix(v, SN[c], sn);
      v *= sun * [1.06, 1, 0.87][c] + sky * [0.92, 1, 1.12][c]; b[o + c] = enc[clamp(mix(v, HZ[c], hz)) * 4096 | 0];
    } }
}
for (const s in bufs) fs.writeFileSync(path.join(out, s + '.ppm'), Buffer.concat([Buffer.from(`P6\n${TW} ${TH}\n255\n`), bufs[s]])); console.timeEnd('그림');
