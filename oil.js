// The hot oil in the kadhai. Nothing here is a painted loop: waves run to the wall and come back, steam bubbles are born at the
// edge of the food, push each other outward, join and burst, and drops fall and make rings. The oil is clear: the pan, the food
// and the spoon under it are seen through it, bent and tinted. cook.js says where the food, the spoon and the level are.
import { THREE, PI, sin, cos, min, max, abs, floor, pow, exp, sqrt, hypot, TAU, clamp, mix, V, calm, small, R, key, rim, std, bake, oil, time } from './kit.js';

let seed = 20261229; const rand = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const from = (a, b) => a + (b - a) * rand(), bellish = () => rand() + rand() + rand() - 1.5;

/* ---------- the inside of the pan: how wide it is at any height ---------- */
const bed = { r: [], y: [] }; for (let i = 0; i <= 240; i++) { const k = i / 240 * PI / 2; bed.r.push(max(0, 3 * pow(sin(k), .85) - .08)); bed.y.push(1.35 * (1 - pow(cos(k), .9)) + .09 * (1 - i / 240) + .01); }
const wallAt = (y) => { let i = 1; while (i < 240 && bed.y[i] < y) i++; return mix(bed.r[i - 1], bed.r[i], clamp((y - bed.y[i - 1]) / (bed.y[i] - bed.y[i - 1]))); };

/* ---------- the outline of a piece of food, seen from above: 56 points in even steps, with the way out at each ---------- */
export const outline = (geo, left = -9) => { const P = geo.attributes.position, n = 28, K = 56; let a = 9, b = -9; for (let i = 0; i < P.count; i++) { const x = P.getX(i); if (x > left) { a = min(a, x); b = max(b, x); } }
  const c = (a + b) / 2, r = (b - a) / 2, lo = new Float32Array(n + 1).fill(9), hi = new Float32Array(n + 1).fill(-9), col = (x) => Math.round(Math.acos(clamp((c - x) / r, -1, 1)) / PI * n);
  for (let i = 0; i < P.count; i++) { const x = P.getX(i); if (x > left) { const k = col(x), z = P.getZ(i); lo[k] = min(lo[k], z); hi[k] = max(hi[k], z); } }
  for (let k = 1; k < n; k++) if (hi[k] < -8) { hi[k] = hi[k - 1]; lo[k] = lo[k - 1]; }
  const ring = []; for (let k = 0; k <= n; k++) ring.push([c - r * cos(k / n * PI), hi[k]]); for (let k = n; k >= 0; k--) ring.push([c - r * cos(k / n * PI), lo[k]]);
  const at = [0]; for (let i = 1; i <= ring.length; i++) { const p = ring[i - 1], q = ring[i % ring.length]; at.push(at[i - 1] + hypot(q[0] - p[0], q[1] - p[1])); }
  const L = at[ring.length], x = new Float32Array(K), z = new Float32Array(K), nx = new Float32Array(K), nz = new Float32Array(K); let j = 0; for (let k = 0; k < K; k++) { const s = k / K * L; while (at[j + 1] < s) j++; const f = (s - at[j]) / max(1e-6, at[j + 1] - at[j]), p = ring[j], q = ring[(j + 1) % ring.length]; x[k] = mix(p[0], q[0], f); z[k] = mix(p[1], q[1], f); }
  for (let k = 0; k < K; k++) { const u = (k + 2) % K, w = (k + K - 2) % K, dx = x[u] - x[w], dz = z[u] - z[w], l = hypot(dx, dz) || 1; nx[k] = -dz / l; nz[k] = dx / l; if (nx[k] * (x[k] - c) + nz[k] * z[k] < 0) { nx[k] *= -1; nz[k] *= -1; } }
  return { K, L, x, z, nx, nz, has: (X, Z) => { if (abs(X - c) >= r) return false; const k = col(X); return Z > lo[k] && Z < hi[k]; } }; };

/* food and tools that go into the oil: for the picture of what lies under the surface, everything above it is cut away */
const uTop = { value: 1e9 }; export const wade = (m) => { const was = m.onBeforeCompile, k = m.customProgramCacheKey(); m.onBeforeCompile = (s, q) => { was.call(m, s, q); s.uniforms.uTop = uTop; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vTy;').replace('#include <project_vertex>', 'vTy=(modelMatrix*vec4(transformed,1.)).y;\n#include <project_vertex>'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vTy;uniform float uTop;').replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif(vTy>uTop)discard;'); }; m.customProgramCacheKey = () => k + 'wade'; return m; };

export const hotOil = (food, beat) => {
  const g = new THREE.Group(), G = 15;

  /* ================= waves: a grid of springs, 120 steps a second. The wall sends them back ================= */
  const N = small ? 112 : 144, H = 2.96, DX = 2 * H / N, EDGE = 2.86, h = new Float32Array(N * N), curl = new Float32Array(N * N), froth = new Float32Array(N * N); let v = new Float32Array(N * N), v2 = new Float32Array(N * N);
  const xy = (i) => (i + .5) * DX - H, id = [], pad = []; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const r = hypot(xy(i), xy(j)); if (r < EDGE) id.push(j * N + i); else if (r < EDGE + 5 * DX) { const k = (EDGE - DX) / r, a = clamp(floor((xy(i) * k + H) / DX), 0, N - 1), b = clamp(floor((xy(j) * k + H) / DX), 0, N - 1); pad.push(j * N + i, b * N + a); } }
  const M = id.length, inn = new Uint8Array(N * N), ID = Int32Array.from(id), nb = [-1, 1, -N, N].map(() => new Int32Array(M)); id.forEach((c) => (inn[c] = 1)); id.forEach((c, m) => [-1, 1, -N, N].forEach((d, k) => (nb[k][m] = inn[c + d] ? c + d : c))); const [nL, nR, nD, nU] = nb;
  const wave = (dt) => { const a = dt * 5.3 / (DX * DX), b = .0105 * dt / (DX * DX), k = dt * 1.4, D = exp(-dt * 1.25);
    for (let m = 0; m < M; m++) { const c = ID[m], l = nL[m], r = nR[m], d = nD[m], u = nU[m], hc = h[c], vc = v[c], L = h[l] + h[r] + h[d] + h[u] - 4 * hc; curl[c] = L; v2[c] = (vc + b * (v[l] + v[r] + v[d] + v[u] - 4 * vc) + a * L - k * hc) * D; }
    for (let m = 0; m < M; m++) { const c = ID[m]; h[c] += dt * v2[c]; } const t = v; v = v2; v2 = t; };
  const poke = (x, z, r, a) => { const i0 = max(0, floor((x - r + H) / DX)), i1 = min(N - 1, floor((x + r + H) / DX)), j0 = max(0, floor((z - r + H) / DX)), j1 = min(N - 1, floor((z + r + H) / DX)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const X = xy(i) - x, Z = xy(j) - z, q = 1 - (X * X + Z * Z) / (r * r); if (q > 0) v[j * N + i] += a * q * q; } };
  const at = (x, z) => { const X = clamp((x + H) / DX - .5, 0, N - 1.001), Z = clamp((z + H) / DX - .5, 0, N - 1.001), i = floor(X), j = floor(Z), a = X - i, b = Z - j, c = j * N + i; return (h[c] * (1 - a) + h[c + 1] * a) * (1 - b) + (h[c + N] * (1 - a) + h[c + N + 1] * a) * b; };
  /* the graphics chip gets the slopes, the bend (it gathers light on the bottom of the pan) and the froth */
  const px = new Float32Array(4 * N * N), bits = new Uint32Array(px.buffer), half = new Uint16Array(4 * N * N), tide = new THREE.DataTexture(half, N, N, THREE.RGBAFormat, THREE.HalfFloatType); tide.magFilter = tide.minFilter = THREE.LinearFilter;
  const send = () => { const s = .5 / DX, b = 1 / (DX * DX); for (let m = 0; m < M; m++) { const c = ID[m], k = c * 4; px[k] = (h[nR[m]] - h[nL[m]]) * s; px[k + 1] = (h[nU[m]] - h[nD[m]]) * s; px[k + 2] = curl[c] * b; px[k + 3] = froth[c]; for (let q = k; q < k + 4; q++) { const f = bits[q], e = (f >>> 23) & 255; half[q] = e < 113 ? 0 : (f >>> 16) & 32768 | (min(e, 142) - 112) << 10 | (f >>> 13) & 1023; } }
    for (let i = 0; i < pad.length; i += 2) { const a = pad[i] * 4, b2 = pad[i + 1] * 4; half[a] = half[b2]; half[a + 1] = half[b2 + 1]; half[a + 2] = half[b2 + 2]; half[a + 3] = half[b2 + 3]; } tide.needsUpdate = true; };

  /* ================= bubbles. The big ones are worked out one by one; the fine froth comes in small rafts of seven ================= */
  const NB = small ? 480 : 760, NC = small ? 860 : 1300, F = (n) => new Float32Array(n), B = { x: F(NB), z: F(NB), u: F(NB), w: F(NB), r: F(NB), to: F(NB), age: F(NB), life: F(NB), pop: F(NB) }, C = { x: F(NC), z: F(NC), u: F(NC), w: F(NC), s: F(NC), age: F(NC), life: F(NC), a: F(NC) }; let nextB = 0, nextC = 0;
  const free = (r, n, i) => { for (let k = 0; k < 24; k++) { i = (i + 1) % n; if (!(r[i] > 0)) return i; } return -1; };
  /* where steam leaves a piece: a point on its edge, the way out, and whether another piece is in the way */
  const E = [0, 0, 0, 0], mouth = (f) => { const o = f.o, k = floor(rand() * o.K); E[0] = f.X[k] + from(-.03, .03); E[1] = f.Z[k] + from(-.03, .03); E[2] = f.NX[k]; E[3] = f.NZ[k]; const x = E[0] + E[2] * .05, z = E[1] + E[3] * .05; if (hypot(x, z) > wall - .02) return false; for (const e of food) if (e !== f && e.wet && inside(e, x, z)) return false; return true; };
  const inside = (f, x, z) => { const dx = x - f.x, dz = z - f.z; if (dx * dx + dz * dz > 1.3) return false; return f.o.has((dx * f.m[0] + dz * f.m[2]) / f.s, (dx * f.m[3] + dz * f.m[5]) / f.s); };
  const big = (x, z, u, w, to, life) => { const i = nextB = free(B.r, NB, nextB); if (i < 0) { nextB = 0; return; } B.x[i] = x; B.z[i] = z; B.u[i] = u; B.w[i] = w; B.r[i] = .006; B.to[i] = to; B.age[i] = 0; B.life[i] = life; B.pop[i] = 0; };
  const raft = (x, z, u, w, s, life) => { const i = nextC = free(C.s, NC, nextC); if (i < 0) { nextC = 0; return; } C.x[i] = x; C.z[i] = z; C.u[i] = u; C.w[i] = w; C.s[i] = s; C.age[i] = 0; C.life[i] = life; C.a[i] = rand() * TAU; };
  const CELL = .13, GN = 46, head = new Int32Array(GN * GN), link = new Int32Array(NB), slot = (x) => clamp(floor((x + H) / CELL), 0, GN - 1);
  const bubbles = (dt) => { const slow = exp(-dt * 3.1), grow = 1 - exp(-dt * 8);
    for (const f of food) { if (!(f.act > .01)) { f.d1 = f.d2 = 0; continue; } const q = sqrt(f.act);
      f.d1 = min(9, f.d1 + dt * f.act * f.o.L * f.s * 40 * share); while (f.d1 > 1) { f.d1--; if (mouth(f)) { const e = from(.20, .72) * q, t = from(-.22, .22); big(E[0], E[1], E[2] * e - E[3] * t, E[3] * e + E[2] * t, .017 + .070 * pow(rand(), 2.2) * min(1.15, .50 + .6 * f.act), from(.30, .92) * (.8 + .35 * min(1, f.act))); } }
      f.d2 = min(14, f.d2 + dt * f.act * f.o.L * f.s * 70 * share); while (f.d2 > 1) { f.d2--; if (mouth(f)) { const e = from(.06, .50) * q, t = from(-.15, .15); raft(E[0] + E[2] * .02, E[1] + E[3] * .02, E[2] * e - E[3] * t, E[3] * e + E[2] * t, from(.050, .098), from(.32, .90)); } } }
    head.fill(-1); for (let i = 0; i < NB; i++) { if (!(B.r[i] > 0)) continue; B.age[i] += dt;
      if (B.age[i] > B.life[i]) { if (!B.pop[i]) { poke(B.x[i], B.z[i], .11, B.r[i] * 7); if (rand() < .10) drop(B.x[i], lv + .03, B.z[i], from(-.35, .35), from(.9, 2.3), from(-.35, .35), from(.008, .015)); } B.pop[i] += dt / .07; if (B.pop[i] >= 1) B.r[i] = 0; continue; }
      B.r[i] += (B.to[i] - B.r[i]) * grow; B.u[i] = B.u[i] * slow + bellish() * dt * .8; B.w[i] = B.w[i] * slow + bellish() * dt * .8; B.x[i] += B.u[i] * dt; B.z[i] += B.w[i] * dt; const c = slot(B.z[i]) * GN + slot(B.x[i]); link[i] = head[c]; head[c] = i; }
    /* two bubbles that touch push apart; now and then they join into a bigger one */
    for (let i = 0; i < NB; i++) { if (!(B.r[i] > 0) || B.pop[i]) continue; const a = slot(B.x[i]), b = slot(B.z[i]); for (let q = max(0, b - 1); q <= min(GN - 1, b + 1); q++) for (let p = max(0, a - 1); p <= min(GN - 1, a + 1); p++) for (let j = head[q * GN + p]; j >= 0; j = link[j]) { if (j <= i || !(B.r[j] > 0) || B.pop[j]) continue; const dx = B.x[j] - B.x[i], dz = B.z[j] - B.z[i], R2 = B.r[i] + B.r[j], d2 = dx * dx + dz * dz; if (d2 > R2 * R2) continue; const d = sqrt(d2) + 1e-5;
        if (d < R2 * .72 && B.age[i] > .10 && B.age[j] > .10 && rand() < dt * 5) { const k = B.r[i] > B.r[j] ? i : j, o = k === i ? j : i; B.to[k] = min(.082, Math.cbrt(B.to[k] ** 3 + B.r[o] ** 3)); B.r[o] = 0; B.life[k] += .10; if (o === i) break; continue; }
        const s = (R2 * .94 - d) / d * .5; if (s > 0) { const wi = B.r[j] / R2, wj = B.r[i] / R2; B.x[i] -= dx * s * 2 * wi; B.z[i] -= dz * s * 2 * wi; B.x[j] += dx * s * 2 * wj; B.z[j] += dz * s * 2 * wj; } } }
    for (let i = 0; i < NB; i++) { if (!(B.r[i] > 0)) continue; const d = hypot(B.x[i], B.z[i]), w = wall - B.r[i] * .8; if (d > w) { B.x[i] *= w / d; B.z[i] *= w / d; } if (((i + tick) & 3) === 0) for (const f of food) if (f.wet && inside(f, B.x[i], B.z[i])) B.age[i] += .12; }
    for (let i = 0; i < NC; i++) { if (!(C.s[i] > 0)) continue; C.age[i] += dt; if (C.age[i] > C.life[i]) { C.s[i] = 0; continue; } C.u[i] *= slow; C.w[i] *= slow; C.x[i] += C.u[i] * dt; C.z[i] += C.w[i] * dt; const d = hypot(C.x[i], C.z[i]), w = wall - .03; if (d > w) { C.x[i] *= w / d; C.z[i] *= w / d; } } };

  /* ================= drops: thrown up by a landing, spat out by a bubble, or running off the spoon. They fall and make rings ================= */
  const ND = small ? 90 : 130, D = { x: F(ND), y: F(ND), z: F(ND), u: F(ND), v: F(ND), w: F(ND), r: F(ND) }; let nextD = 0;
  const drop = (x, y, z, u, vy, w, r) => { const i = nextD = free(D.r, ND, nextD); if (i < 0) { nextD = 0; return; } D.x[i] = x; D.y[i] = y; D.z[i] = z; D.u[i] = u; D.v[i] = vy; D.w[i] = w; D.r[i] = r; };
  const drops = (dt) => { for (let i = 0; i < ND; i++) { if (!(D.r[i] > 0)) continue; D.v[i] -= G * dt; D.x[i] += D.u[i] * dt; D.y[i] += D.v[i] * dt; D.z[i] += D.w[i] * dt; const d = hypot(D.x[i], D.z[i]); if (D.v[i] < 0 && D.y[i] < lv && d < wall) { poke(D.x[i], D.z[i], max(.09, D.r[i] * 3.2), max(-2.4, D.v[i] * D.r[i] * 7)); D.r[i] = 0; } else if (D.y[i] < -4) D.r[i] = 0; } };

  /* ================= one step of everything ================= */
  let lv = 1, wall = 2.8, tick = 0, spare = 0, was = null, share = 1; const pour = { x: 0, z: 0, k: 0 }, spoon = { x: 0, y: 9, z: 0, vy: 0, k: 0, wet: 0 };
  const step = (dt) => { tick++;
    for (let n = 0; n < 2; n++) { const d = dt / 2; for (const f of food) if (f.act > .01) { const o = f.o, c = f.act * 2.6 * min(1.4, f.o.L * f.s / 3); for (let i = 0; i < c; i++) { if (i + 1 > c && rand() > c - i) break; const k = floor(rand() * o.K), e = from(-.02, .13); poke(f.X[k] + f.NX[k] * e, f.Z[k] + f.NZ[k] * e, .085, (rand() - .43) * 1.15 * min(1.5, f.act + .12)); } }
      if (pour.k > .02) { poke(pour.x, pour.z, .24, -.34 * pour.k); poke(pour.x + bellish() * .10, pour.z + bellish() * .10, .15, bellish() * 2.3 * pour.k); }
      if (spoon.k > 0 && abs(spoon.vy) > .02) for (let i = 0; i < 9; i++) { const a = i * 2.4, r = .37 * sqrt(i); poke(spoon.x + r * cos(a), spoon.z + r * sin(a), .36, spoon.vy * .020 * spoon.k); }
      wave(d); }
    bubbles(dt); drops(dt);
    if (spoon.wet > 0 && spoon.y > lv + .1) { let n = dt * (70 * spoon.wet ** 2 + (spoon.wet > .04 ? 1.2 : 0)); while (n > 0) { if (rand() < n) { const r = 1.02 * sqrt(rand()), a = rand() * TAU; drop(spoon.x + r * cos(a), spoon.y + .13 * (r / 1.22) ** 2.4 - .04, spoon.z + r * sin(a), 0, clamp(spoon.vy * .25, -1, 1) - .2, 0, from(.020, .042)); } n--; } spoon.wet = max(0, spoon.wet - dt * (.10 + spoon.wet * .62)); }
    const a = .034 * dt / (DX * DX), b = dt * 2.6; for (let m = 0; m < M; m++) { const c = ID[m], f = froth[c]; froth[c] = max(0, f + a * (froth[nL[m]] + froth[nR[m]] + froth[nD[m]] + froth[nU[m]] - 4 * f) - b * f); }
    for (const f of food) if (f.act > .01) { const o = f.o, k = min(1.15, f.act * 1.05); for (let i = 0; i < o.K; i++) { const c = clamp(floor((f.Z[i] + f.NZ[i] * .03 + H) / DX), 0, N - 1) * N + clamp(floor((f.X[i] + f.NX[i] * .03 + H) / DX), 0, N - 1); froth[c] += (k * (.65 + .6 * rand()) - froth[c]) * min(1, dt * 14); } } };

  /* ================= what is seen through the oil: the food and the spoon are drawn first, into a picture of their own ================= */
  const under = new THREE.WebGLRenderTarget(8, 8, { depthTexture: new THREE.DepthTexture(8, 8, THREE.UnsignedIntType) }), LAYER = 3, uRes = { value: new THREE.Vector2(1, 1) }, uFoc = { value: 1 }, uVP = { value: new THREE.Matrix4() }, uIV = { value: new THREE.Matrix4() }, wh = new THREE.Vector2(); under.isXRRenderTarget = true; under.texture.colorSpace = THREE.SRGBColorSpace; under.texture.internalFormat = 'RGBA8'; key.layers.enable(LAYER); rim.layers.enable(LAYER);
  const look = (scene, cam) => { R.getDrawingBufferSize(wh); const w = Math.ceil(wh.x / 2), t = Math.ceil(wh.y / 2); if (under.width !== w || under.height !== t) under.setSize(w, t); const m = cam.layers.mask, a = R.getClearAlpha(); cam.layers.set(LAYER); uTop.value = uY.value + lv + .03; R.setClearAlpha(0); R.setRenderTarget(under); R.clear(); R.render(scene, cam); R.setRenderTarget(null); uTop.value = 1e9; R.setClearAlpha(a); cam.layers.mask = m; uRes.value.copy(wh); uFoc.value = wh.y * .5 * cam.projectionMatrix.elements[5]; uVP.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); uIV.value.copy(uVP.value).invert(); };

  /* ================= the surface ================= */
  const churn = bake(512, `float a=fbm(u*7.,vec2(7.)),b=fbm(u*13.+a*1.6,vec2(13.));return vec2(.55*a+.45*(1.-abs(2.*b-1.)),b);`, .030, .030), uL = { value: 1 }, uY = { value: 0 }, uW = { value: 2.8 }, uF = { value: food.map(() => new THREE.Vector4()) }, uG = { value: food.map(() => new THREE.Vector2()) };
  const rings = small ? 40 : 56, seg = small ? 120 : 168, pos = [0, 0, 0], ix = []; for (let k = 1; k <= rings; k++) for (let j = 0; j < seg; j++) { const a = j / seg * TAU, r = pow(k / rings, .88); pos.push(r * cos(a), 0, r * sin(a)); } for (let j = 0; j < seg; j++) { const n = (j + 1) % seg; ix.push(0, 1 + n, 1 + j); for (let k = 0; k < rings - 1; k++) { const a = 1 + k * seg + j, b = 1 + k * seg + n, c = a + seg, d = b + seg; ix.push(a, b, c, b, d, c); } }
  const geo = new THREE.BufferGeometry(), nV = pos.length / 3, rise = new THREE.BufferAttribute(new Float32Array(nV), 1); rise.setUsage(THREE.DynamicDrawUsage); geo.setIndex(ix); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); geo.setAttribute('aH', rise);
  const skinM = std({ color: 0xffb000, roughness: .05 }); skinM.onBeforeCompile = (s) => { Object.assign(s.uniforms, { uL, uY, uW, uF, uG, uT: time, uTide: { value: tide }, uChurn: { value: churn }, uBeat: { value: beat }, uCol: { value: under.texture }, uDep: { value: under.depthTexture }, uRes, uFoc, uVP, uIV });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aH;uniform float uL,uW;varying vec2 vQ;varying vec3 vWp;').replace('#include <begin_vertex>', 'vQ=position.xz*uW;vec3 transformed=vec3(vQ.x,uL+aH,vQ.y);vWp=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
#define NF ${food.length}
varying vec2 vQ;varying vec3 vWp;uniform float uT,uY,uW,uFoc;uniform vec4 uF[NF];uniform vec2 uG[NF],uRes;uniform mat4 uVP,uIV;uniform sampler2D uTide,uChurn,uCol,uBeat;uniform highp sampler2D uDep;
/* the wave grid, read so smoothly that no square of it can be seen */
vec4 tide(vec2 p){vec2 s=(p/${(2 * H).toFixed(3)}+.5)*${N}.-.5,i=floor(s),f=s-i,f2=f*f,f3=f2*f,a=(1.-3.*f+3.*f2-f3)/6.,b=(4.-6.*f2+3.*f3)/6.,d=f3/6.,c=1.-a-b-d,g=a+b,h=c+d,m=(i-.5+b/g)/${N}.,n=(i+1.5+d/h)/${N}.;return(texture2D(uTide,m)*g.x+texture2D(uTide,vec2(n.x,m.y))*h.x)*g.y+(texture2D(uTide,vec2(m.x,n.y))*g.x+texture2D(uTide,n)*h.x)*h.y;}
vec3 behind(vec2 u,float d){vec4 q=uIV*vec4(u*2.-1.,d*2.-1.,1.);return q.xyz/q.w;}
/* what is there: its colour with a soft outline, and how near it is */
float near4(vec2 u,out vec4 c){vec2 e=1.7/uRes,a=u+e*vec2(.5,1.),b=u+e*vec2(-1.,.5),f=u+e*vec2(-.5,-1.),g=u+e*vec2(1.,-.5);c=(texture2D(uCol,a)+texture2D(uCol,b)+texture2D(uCol,f)+texture2D(uCol,g))*.25;return min(min(texture2D(uDep,a).r,texture2D(uDep,b).r),min(texture2D(uDep,f).r,texture2D(uDep,g).r));}
/* a lamp over the stove, seen in the oil: a soft oblong and a narrow strip beside it. Every ripple breaks it up */
float lamp(vec3 r){float a=atan(r.x,-r.z),e=asin(clamp(r.y,-1.,1.));vec2 q=vec2(a+.34,e-.74)/vec2(.235,.140);q*=q;float s=(a-.10)/.050;return 1.25*exp(-dot(q,q)-.6*(q.x+q.y))+.8*exp(-s*s*s*s-q.y*q.y);}
/* the inside of the pan: its height, and how steep it is, at a distance r from the middle */
vec2 bed(float r){float u=min(r*r*.11728,1.),u2=u*u,u6=u2*u2*u2,u12=u6*u6,u24=u12*u12;return vec2(.095+.337*u+.4482*u2+.1797*u6+.1721*u24,(.337+.8964*u+1.0782*u2*u2*u+4.13*u24/max(u,.01))*r*.23456);}
vec4 sea;vec3 wN;float far1;`)
      .replace('#include <normal_fragment_maps>', `sea=tide(vQ);float rq=length(vQ),fr=clamp(sea.w,0.,1.);far1=log2(length(cameraPosition-vWp)/uFoc);vec2 gq=sea.xy,c1=textureLod(uChurn,vQ*.40+vec2(uT*.045,-uT*.035),max(far1+8.3,0.)).xy,c2=textureLod(uChurn,vQ*.86+vec2(-uT*.10,uT*.085),max(far1+8.8,0.)).xy;
 gq+=(c1-.5)*.030+(c1+c2-1.)*fr*.80-vQ/max(rq,.01)*smoothstep(uW-.10,uW-.015,rq)*1.1;wN=normalize(vec3(-gq.x,1.,-gq.y));normal=normalize(mat3(viewMatrix)*wN);`)
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.roughness=.07;').replace('#include <opaque_fragment>', `{vec3 V3=normalize(cameraPosition-vWp),Rr=refract(-V3,wN,.68),o3=vec3(vQ.x,vWp.y-uY,vQ.y),w;float nv=clamp(dot(wN,V3),0.,1.),dn=max(-Rr.y,.30),t=(o3.y-bed(rq).x)/dn;
 /* follow the bent ray down to the steel, and see how the steel shines there */
 for(int i=0;i<4;i++){w=o3+Rr*t;t=clamp(t+(w.y-bed(length(w.xz)).x)/dn*.72,0.,2.6);}w=o3+Rr*t;float rw=length(w.xz),dy=max(o3.y-w.y,0.);float ld=max(far1+10.,0.),kw=smoothstep(2.15,2.6,rw);vec4 bt=textureLod(uBeat,w.xz*.33,ld),bw=textureLod(uBeat,vec2(atan(w.x,w.z)*.95493,w.y*.40),ld);vec2 ow=w.xz/max(rw,.01);vec3 ns=normalize(normalize(vec3(-ow.x*bed(rw).y,1.,-ow.y*bed(rw).y))+mix(vec3(bt.x*2.-1.,0.,bt.y*2.-1.),vec3(ow.y,0.,-ow.x)*(bw.x*2.-1.)+vec3(0.,bw.y*2.-1.,0.),kw)*1.2);bt.a=mix(bt.a,bw.a,kw);
 float st=dot(textureCubeUV(envMap,reflect(Rr,ns),.34).rgb,vec3(.3333))*bt.a*.20;st=mix(st,.155,smoothstep(.15,1.1,t)*.60);
 /* waves gather light on the bottom, and the food throws its shadow there */
 vec2 lp=w.xz+vec2(-.30,.36)*dy;float lens=clamp(1.-texture2D(uTide,lp/${(2 * H).toFixed(3)}+.5).z*dy*.060,.40,2.5),dim=0.;
 for(int i=0;i<NF;i++){vec4 b=uF[i];if(b.w<.01)continue;vec2 k=uG[i],e=lp-b.xy;float kk=dot(k,k)+1e-5;e-=k*clamp(dot(e,k)/kk,-1.,1.);dim+=b.w*(1.-smoothstep(b.z*.55,b.z*1.25+.10,length(e)))*smoothstep(.0,.22,dy);}
 float sh=1.-.50*min(dim,1.),lit=mix(1.,lens,smoothstep(.03,.40,dy))*sh,fog=1.-exp(-t*6.);vec3 gold=mix(vec3(1.,.52,.020),vec3(.72,.225,.0014),smoothstep(.0,1.1,t));
 vec3 c=gold*(mix(.78,.60,smoothstep(.0,.8,t))*sh+(.08+1.55*st)*lit)*fog+vec3(1.,.84,.58)*st*lit*(1.-fog);
 /* food and spoon under the surface: tinted by the oil in front of them */
 vec2 u0=gl_FragCoord.xy/uRes;vec4 f0,f1;float d0=near4(u0,f0),g0=.16;vec3 P0=behind(u0,d0);bool b0=f0.a>.02&&d0<.9999&&P0.y<vWp.y-.004;if(b0)g0=vWp.y-P0.y;vec4 q=uVP*vec4(vWp+Rr*(g0/dn),1.);vec2 u1=q.xy/q.w*.5+.5;float d1=near4(u1,f1),pf=d1<.9999?(vWp.y-behind(u1,d1).y)/dn:g0/dn;if(b0&&f1.a<f0.a-.05){f1=f0;pf=g0/dn;}
 if(f1.a>.02&&pf>.01&&pf<t+.12){vec3 f=pow(f1.rgb/f1.a,vec3(2.2))*exp(-vec3(.02,.34,1.6)*pf)*1.06+gold*.42*(1.-exp(-pf*1.3));c=mix(c,f,smoothstep(.05,.85,f1.a));}
 c=mix(c,vec3(1.,.66,.20),min(fr*fr*.42+fr*.14,.62));
 vec3 rv=reflect(-V3,wN),rl=textureCubeUV(envMap,rv,.05).rgb;float fk=.028+.90*pow(1.-nv,5.);c=c*.97+rl*fk*1.1+vec3(1.,.95,.84)*lamp(rv)*fk*15.+reflectedLight.directSpecular*.55;outgoingLight=c;}
#include <opaque_fragment>`); }; skinM.customProgramCacheKey = () => 'hotoil';
  const top = new THREE.Mesh(geo, skinM); top.frustumCulled = false; g.add(top);

  /* a bubble is a thin clear dome: bright round its edge, a glint where the lamp is, and a soft light on the far side */
  const dome = (K, S, spots, skirt) => { const p = [], o = [], k2 = [], n = []; for (const [x, z, r, ph] of spots) { const b = p.length / 3, put = (X, Y, Z, s) => { p.push(X, Y, Z); o.push(x, z, r, ph); k2.push(s); }; put(0, 1, 0, -1); for (let k = 1; k <= K; k++) for (let j = 0; j < S; j++) { const a = k / K * PI / 2, f = j / S * TAU; put(sin(a) * cos(f), cos(a), sin(a) * sin(f), -1); } for (let j = 0; j < S; j++) { const q = (j + 1) % S; n.push(b, b + 1 + q, b + 1 + j); for (let k = 0; k < K - 1; k++) { const A = b + 1 + k * S + j, Bq = b + 1 + k * S + q; n.push(A, Bq, A + S, Bq, Bq + S, A + S); } }
      if (skirt) { const e = p.length / 3; for (const [r2, s] of [[.97, 1], [1.42, 0]]) for (let j = 0; j < S; j++) { const f = j / S * TAU; put(r2 * cos(f), .015, r2 * sin(f), s); } for (let j = 0; j < S; j++) { const q = (j + 1) % S; n.push(e + j, e + q, e + S + j, e + q, e + S + q, e + S + j); } } }
    const G2 = new THREE.InstancedBufferGeometry(); G2.setIndex(n); G2.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); G2.setAttribute('normal', new THREE.Float32BufferAttribute(p.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); G2.setAttribute('aO', new THREE.Float32BufferAttribute(o, 4)); G2.setAttribute('aS', new THREE.Float32BufferAttribute(k2, 1)); return G2; };
  const film = std({ color: 0xffffff, roughness: .06, transparent: true, depthWrite: false }); film.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aO,iA,iB;attribute float aS;varying vec3 vB;varying vec4 vI;').replace('#include <begin_vertex>', `float gw=1.,sz=iA.w;vec2 of=aO.xy;if(iB.w>.5){gw=smoothstep(aO.w*.34,aO.w*.34+.15,iB.x)*(1.-smoothstep(.60+aO.w*.30,.70+aO.w*.30,iB.x));of*=.55+.75*iB.x;}float cs=cos(iB.y),sn=sin(iB.y);of=mat2(cs,sn,-sn,cs)*of;
 vec3 transformed=vec3(iA.x+(of.x+position.x*aO.z*gw)*sz,iA.y+position.y*aO.z*gw*sz*.76,iA.z+(of.y+position.z*aO.z*gw)*sz);vB=normalMatrix*normalize(vec3(position.x,position.y*1.3,position.z));vI=vec4(position.y,aS,iB.z,iB.w);`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vB;varying vec4 vI;').replace('#include <opaque_fragment>', `{vec3 v=normalize(vViewPosition),n=normalize(vB),w=inverseTransformDirection(n,viewMatrix);float nv=clamp(dot(n,v),0.,1.),e=1.-nv,edge=smoothstep(.34,.90,e),far=pow(clamp(dot(w,vec3(.44,.12,-.89)),0.,1.),5.),foot=1.-smoothstep(.0,.30,vI.x);
 vec3 rl=textureCubeUV(envMap,inverseTransformDirection(reflect(-v,n),viewMatrix),.05).rgb;float gl=smoothstep(2.4,5.2,rl.g);
 vec3 c=mix(vec3(1.,.62,.12),vec3(1.,.90,.56),max(edge,far));c=mix(c,vec3(.42,.16,.008),foot*(1.-edge)*.7)+rl*(.03+.34*e*e*e);float a=clamp(.13+.74*edge+.58*far+.34*foot+.85*gl,0.,.98);c=mix(c,vec3(1.,.97,.88),gl);
 if(vI.w>.5){a=clamp(.30+.50*e+.5*gl,0.,.95);c=mix(vec3(1.,.74,.27),vec3(1.,.90,.58),e)+vec3(.35)*gl;}
 if(vI.y>=0.){c=vec3(.30,.105,.003);a=.52*vI.y*vI.y;}outgoingLight=c;diffuseColor.a=a*vI.z;}
#include <opaque_fragment>`); }; film.customProgramCacheKey = () => 'film';
  const swarm = (G2, n) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4), b = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); a.setUsage(THREE.DynamicDrawUsage); b.setUsage(THREE.DynamicDrawUsage); G2.setAttribute('iA', a); G2.setAttribute('iB', b); G2.instanceCount = 0; const m = new THREE.Mesh(G2, film); m.frustumCulled = false; m.renderOrder = 6; g.add(m); return { a, b, G2 }; };
  const one = swarm(dome(small ? 6 : 8, small ? 16 : 22, [[0, 0, 1, 0]], 1), NB), many = swarm(dome(2, 7, [[0, 0, .30, .1], [.62, .1, .22, .9], [-.55, .35, .25, .4], [.12, -.66, .20, .7], [-.30, -.42, .16, 0], [.34, .60, .17, .55], [-.80, -.22, .14, .8]], 0), NC); many.G2.boundingSphere = one.G2.boundingSphere = new THREE.Sphere(V(0, 0, 0), 9);
  const bead = new THREE.InstancedMesh(new THREE.SphereGeometry(1, small ? 16 : 22, small ? 12 : 16), oil({ glow: 1.12, pale: 1 }), ND); bead.frustumCulled = false; bead.instanceMatrix.setUsage(THREE.DynamicDrawUsage); g.add(bead);
  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), up = V(0, 1, 0), dir = V(), p3 = V(), s3 = V();
  const show = () => { let n = 0; for (let i = 0; i < NB; i++) { const r = B.r[i]; if (!(r > 0)) continue; const k = n * 4, a = one.a.array, b = one.b.array, p = B.pop[i]; a[k] = B.x[i]; a[k + 1] = lv + at(B.x[i], B.z[i]) - r * .10; a[k + 2] = B.z[i]; a[k + 3] = r * (1 + .22 * p); b[k] = 0; b[k + 1] = 0; b[k + 2] = 1 - p; b[k + 3] = 0; n++; } one.G2.instanceCount = n; one.a.needsUpdate = one.b.needsUpdate = true;
    n = 0; for (let i = 0; i < NC; i++) { const s = C.s[i]; if (!(s > 0)) continue; const k = n * 4, a = many.a.array, b = many.b.array; a[k] = C.x[i]; a[k + 1] = lv + at(C.x[i], C.z[i]) - .002; a[k + 2] = C.z[i]; a[k + 3] = s; b[k] = C.age[i] / C.life[i]; b[k + 1] = C.a[i]; b[k + 2] = .92; b[k + 3] = 1; n++; } many.G2.instanceCount = n; many.a.needsUpdate = many.b.needsUpdate = true;
    n = 0; for (let i = 0; i < ND; i++) { const r = D.r[i]; if (!(r > 0)) continue; dir.set(D.u[i], D.v[i], D.w[i]); const l = dir.length(), k = 1 + min(.9, l * .11); q4.setFromUnitVectors(up, l > .01 ? dir.multiplyScalar(1 / l) : up); bead.setMatrixAt(n++, m4.compose(p3.set(D.x[i], D.y[i], D.z[i]), q4, s3.set(r / sqrt(k), r * k, r / sqrt(k)))); } bead.count = n; bead.instanceMatrix.needsUpdate = true;
    const P = pos, A = rise.array, w = uW.value; for (let i = 0; i < nV; i++) A[i] = at(P[i * 3] * w, P[i * 3 + 2] * w); rise.needsUpdate = true; };

  const mat = new THREE.Matrix4();
  return { g, at, poke, drop, look, spoon, pour, LAYER,
    /* for a device that cannot keep up */
    ease: () => { share *= .75; },
    /* tells where a piece lies now. wet: it is in the oil; act: how hard it boils */
    place: (f, o, wet, act, a, half2) => { f.x = o.position.x; f.y = o.position.y; f.z = o.position.z; f.wet = wet > .3; f.act = act; mat.makeRotationFromQuaternion(o.quaternion); const e = mat.elements, m = f.m; m[0] = e[0]; m[1] = e[1]; m[2] = e[2]; m[3] = e[8]; m[4] = e[9]; m[5] = e[10]; const i = food.indexOf(f), w = uF.value[i], c = f.o; w.set(f.x, f.z, half2 * f.s, wet); uG.value[i].set(a * m[0] * f.s, a * m[2] * f.s); if (!(wet > 0)) return;
      for (let k = 0; k < c.K; k++) { f.X[k] = f.x + (c.x[k] * m[0] + c.z[k] * m[3]) * f.s; f.Z[k] = f.z + (c.x[k] * m[2] + c.z[k] * m[5]) * f.s; const x = c.nx[k] * m[0] + c.nz[k] * m[3], z = c.nx[k] * m[2] + c.nz[k] * m[5], l = hypot(x, z) || 1; f.NX[k] = x / l; f.NZ[k] = z / l; } },
    /* live is the clock. Without movement (the visitor asked for less) it is worked out once for each place on the page */
    frame: (live, level, mark, worldY) => { lv = level; wall = wallAt(lv); uL.value = lv; uY.value = worldY; uW.value = wall + .04; let dt = was === null ? 9 : live - was[0]; const jump = was && abs(mark - was[1]); was = [live, mark]; if (calm) { if (dt < 9 && jump < .0005) return 0; dt = dt < 9 && jump < .02 ? .25 : 1.2; }
      dt = min(dt, dt > .6 ? 1.2 : .05); spare += dt; let n = 0; while (spare > 1e-4 && n < 90) { const d = 1 / 60; if (spare < d * .5) break; step(d); spare -= d; n++; } if (n) send(); show(); return dt; } };
};
export const morsel = (geo, s, left) => { const o = outline(geo, left); return { o, s, x: 0, y: 0, z: 0, m: new Float32Array(6), wet: false, act: 0, d1: 0, d2: 0, X: new Float32Array(o.K), Z: new Float32Array(o.K), NX: new Float32Array(o.K), NZ: new Float32Array(o.K) }; };
