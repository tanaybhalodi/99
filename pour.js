// The 15 Kg tin carries the story on: it leaves the stage, its cap comes off, it fills the three glasses one by one and stands down
// beside them, closed. Later it fills the kadhai and stays next to that too. The scroll moves the tin. The oil obeys gravity: it runs only while there is something left to fill, takes its time to
// fall, and a glass rises only while oil is reaching it.
import { THREE, PI, sin, cos, min, max, sqrt, hypot, TAU, clamp, mix, ss, V, calm, small, models, part, merged, MAT, oil, pond, phy, crystal, shade } from './kit.js';

const G = 15, RAD = PI / 180;

/* ---------- a path through given points: smooth, and it never swings past a point ---------- */
const path = (K) => { const n = K.length, m = K[0].length, D = K.map(() => new Float64Array(m)); for (let c = 1; c < m; c++) { const s = []; for (let i = 0; i < n - 1; i++) s.push((K[i + 1][c] - K[i][c]) / (K[i + 1][0] - K[i][0])); for (let i = 1; i < n - 1; i++) if (s[i - 1] * s[i] > 0) { const a = K[i][0] - K[i - 1][0], b = K[i + 1][0] - K[i][0]; D[i][c] = 3 * (a + b) / ((2 * b + a) / s[i - 1] + (b + 2 * a) / s[i]); } }
  return (t, o = []) => { let i = 0; while (i < n - 2 && t > K[i + 1][0]) i++; const a = K[i], b = K[i + 1], h = b[0] - a[0], u = clamp((t - a[0]) / h), u2 = u * u, u3 = u2 * u; for (let c = 1; c < m; c++) o[c] = a[c] * (2 * u3 - 3 * u2 + 1) + b[c] * (3 * u2 - 2 * u3) + h * (D[i][c] * (u3 - 2 * u2 + u) + D[i + 1][c] * (u3 - u2)); return o; }; };

/* ---------- a falling stream of oil. It leaves the lip along the neck, bends down, and gets thinner as it gets faster ---------- */
const stream = (mat, N = small ? 64 : 88, M = small ? 12 : 16) => { const n = (N + 1) * (M + 1), g = new THREE.BufferGeometry(), at = (k) => new THREE.BufferAttribute(new Float32Array(n * k), k).setUsage(THREE.DynamicDrawUsage), p = at(3), q = at(3), a = at(3), r = at(4), ix = [];
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const c = i * (M + 1) + j, d = c + M + 1; ix.push(c, c + 1, d, d, c + 1, d + 1); } g.setIndex(ix); g.setAttribute('position', p); g.setAttribute('normal', q); g.setAttribute('along', a); g.setAttribute('run', r);
  const o = new THREE.Mesh(g, mat), X = new Float32Array(N + 1), Y = new Float32Array(N + 1), W = new Float32Array(N + 1), D = new Float32Array(N + 1), IN = 6; o.frustumCulled = false; o.visible = false;
  /* lip: where it leaves; ax, ay: which way the neck points (sideways and up); dx, dz: which side is out; tail, head: how far its two ends have fallen; hit: it stands on a surface */
  o.lay = (lip, ax, ay, dx, dz, push, tail, head, size, hit, live) => { const b = tail > 0 ? 0 : IN; for (let i = 0; i <= N; i++) { let d, x, y, w; if (i < b) { const k = 1 - i / b; d = -.16 * k; x = ax * d; y = ay * d; w = size * mix(1, .92, k); } else { const u = (i - b) / (N - b); d = tail + (head - tail) * (tail > 0 ? u : Math.pow(u, 1.5)); const v0 = .5 - push * ay, t = (sqrt(v0 * v0 + 2 * G * d) - v0) / G, v = sqrt(v0 * v0 + 2 * G * d); x = push * ax * t; y = -d; w = max(.040, size * sqrt((v0 + .75) / (v + .75))); }
        const e = hit ? 0 : max(0, 1 - (head - d) / .16), f = tail > 0 ? max(0, 1 - (d - tail) / .5) : 0; if (hit) w += .085 * Math.exp(-(head - d) / .075); w *= sqrt(max(0, 1 - e * e)) * (1 - f * f); X[i] = x; Y[i] = y; W[i] = max(w, 1e-4); D[i] = d; }
    const P = p.array, Q = q.array, A = a.array, U = r.array; for (let i = 0, k = 0; i <= N; i++) { const c = max(0, i - 1), d = min(N, i + 1); let tx = X[d] - X[c], ty = Y[d] - Y[c]; const l = hypot(tx, ty) || 1; tx /= l; ty /= l; const s = clamp(D[i] * .55) * (hit ? clamp((head - D[i]) * 1.2) : 1), wx = .026 * s * sin(D[i] * 1.9 - live * 7.5), wz = .024 * s * cos(D[i] * 2.3 - live * 6.2);
      for (let j = 0; j <= M; j++, k++) { const f = j / M * TAU, cs = cos(f), sn = sin(f), nx = -ty * cs * dx - dz * sn, ny = tx * cs, nz = -ty * cs * dz + dx * sn; Q[k * 3] = nx; Q[k * 3 + 1] = ny; Q[k * 3 + 2] = nz; P[k * 3] = lip.x + X[i] * dx + nx * W[i] + wx; P[k * 3 + 1] = lip.y + Y[i] + ny * W[i]; P[k * 3 + 2] = lip.z + X[i] * dz + nz * W[i] + wz; A[k * 3] = tx * dx; A[k * 3 + 1] = ty; A[k * 3 + 2] = tx * dz; U[k * 4] = D[i]; U[k * 4 + 1] = 0; U[k * 4 + 2] = f; U[k * 4 + 3] = W[i]; } }
    p.needsUpdate = q.needsUpdate = a.needsUpdate = r.needsUpdate = true; o.visible = true; }; return o; };

/* at: the scene numbers. where: heights of the glasses and the pan. glasses: [{ x, v, set(level) }] */
export const carrier = ({ at, Yglass, Ypan, glasses }) => {
  const g = new THREE.Group(), tin = new THREE.Group(), lid = new THREE.Group(), NX = .83, NZ = .55, NY = 3.742, CY = 3.752; g.add(tin, lid);
  { const by = {}; models.tin.forEach((e, i) => { if (i !== 14) (by[e.m] ??= []).push(part(e)); });
    for (const m in by) tin.add(new THREE.Mesh(by[m].length > 1 ? merged(by[m]) : by[m][0], MAT[m === 'steel' ? 'sheet' : m])); const c = part(models.tin[14]); c.translate(-NX, -CY, -NZ); lid.add(new THREE.Mesh(c, MAT[models.tin[14].m]));
    const mouth = pond(.212, { slow: 1.6, ring: 0 }); mouth.position.set(NX, NY, NZ); tin.add(mouth); }
  const flow = stream(oil({ flow: .012, glow: .97 })), bead = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 18, 14), oil({ glow: 1.1, pale: 1 }), 10); bead.count = 0; bead.frustumCulled = false; g.add(flow, bead);

  /* when each vessel is filled, in scroll. The last one is the kadhai */
  const Q = at.quality, R = at.recipes, JOB = [[Q + .062, Q + .212], [Q + .258, Q + .340], [Q + .384, Q + .448], [R - .136, R + .022]], lvl = [0, 0, 0, 0], tops = glasses.map(() => pond(.672, { slow: .55 }));
  /* where it stands when it has poured: on the counter beside the glasses, then a little way behind the kadhai, high enough to be seen whole. And where its cap lies meanwhile */
  const REST = [V(3.08, Yglass - 3.045, .05), V()], CAP = [V(2.24, Yglass - 3.05, 1.42), V()], foot = V(NX + .17, NY - .03, NZ);
  /* a small clear stand behind the kadhai, like the ones on the stage */
  const base = new THREE.Group(); { const d = new THREE.Mesh(new THREE.CylinderGeometry(1.62, 1.68, .2, 120), crystal(0xfff3a8, .42, .98)), h = new THREE.Mesh(new THREE.TorusGeometry(1.67, .035, 14, 140), phy({ color: 0xffe500, roughness: .3, clearcoat: .8 })), sh = shade(3.9, 3.5, .5); d.position.y = -.1; d.renderOrder = -1; h.rotation.x = PI / 2; h.position.y = -.17; sh.position.y = .006; base.add(d, h, sh); g.add(base); }
  let way, top = 0, K = 1; const fit = (k, tall) => { K = k; const s = .80, sp = .94, up = tall ? 2.45 : 1.75, fore = tall ? .5 : 2.0, o = .11, z = -.07, A = 212, x = glasses.map((c) => c.x + o); top = Yglass - 2.9 + .16 + 5.3 * k; const y = top + .86; const s2 = tall ? .74 : .78; REST[1].set(tall ? 1.70 : 3.5, Ypan + (tall ? 1.34 : .92), -5.5); CAP[1].copy(REST[1]).add(V(-.38, 0, 1.29 * s2 + .20)); base.scale.set(s2 * 1.18, 1, s2 * 1.18);
    /* standing: turn it by t degrees round its own middle, and say where the lip is then */
    const stand = (at, t, k2) => { const a = t * RAD, e = foot.clone().multiplyScalar(k2); return [at.x + e.x * cos(a) + e.z * sin(a), at.y + e.y, at.z - e.x * sin(a) + e.z * cos(a), t, 0, k2]; }, a = stand(REST[0], 186, s), b = stand(REST[1], 169, s2);
    way = path([[at.packs + .965, -.80, y + up, fore, 180, 0, s], [Q + .012, -.80, y + up, fore, 184, 0, s], [Q + .036, -1.7, y + 1.65, fore * .8, 200, 50, s],                 /* lip x, y, z, turn, tilt, size */
      [JOB[0][0], x[0], y, z, A, 95, s], [JOB[0][1], x[0], y, z, A, 104, s], [Q + .235, mix(x[0], x[1], .5), y + .55, .1, A, 78, s], [JOB[1][0], x[1], y, z, A, 101, s], [JOB[1][1], x[1], y, z, A, 109, s], [Q + .362, mix(x[1], x[2], .5), y + .5, .1, A, 86, s], [JOB[2][0], x[2], y, z, A, 106, s], [JOB[2][1], x[2], y, z, A, 115, s],
      /* up, across, and down beside the glass, never through it */ [Q + .468, x[2] + .28, y + .55, .2, 204, 44, s], [Q + .492, mix(x[2], a[0], .84), y - .06, .2, 195, 20, s], [Q + .514, a[0] + .04, mix(a[1], y, .4), 0, 189, 6, s], [Q + .540, ...a], [Q + .770, ...a], [Q + .800, a[0] - .5, a[1] + 1.3, 1.3, 192, 24, s], [JOB[3][0] - .006, -.70, Ypan + 3.45, -.9, 208, 106, sp], [JOB[3][1], -.70, Ypan + 3.45, -.9, 208, 139, sp], /* up first, back while it is still high, and down only when it is well behind the rim */
      [R + .040, -.10, Ypan + 5.2, -3.0, 199, 66, mix(sp, s2, .3)], [R + .056, b[0] - .25, b[1] + 1.5, b[2] + .35, 180, 14, mix(sp, s2, .85)], [R + .076, ...b], [R + 2, ...b]]); };
  glasses.forEach((c, i) => { tops[i].visible = false; c.add(tops[i]); });

  const k = [], P0 = V(), Q0 = new THREE.Quaternion(), S0 = V(), Qa = new THREE.Quaternion(), Qb = new THREE.Quaternion(), UP = V(0, 1, 0), FW = V(0, 0, 1), lip = V(), n = V(), hold = { x: 0, y: 0, z: 0, ax: 1, ay: 0, dx: 1, dz: 0 }, m4 = new THREE.Matrix4(), L = [];
  let head = 0, tail = 0, vh = 0, vt = 0, busy = -1, tip = 1, due = 0, wasOn = false;
  /* full: how high each vessel should stand at this point of the scroll. land: the height of the surface the stream falls on */
  const full = (i, T) => { const u = clamp((T - JOB[i][0]) / (JOB[i][1] - JOB[i][0])); return i < 3 ? glasses[i].v / 54 * 4.75 * K * u : u; }, land = (i, pan) => i < 3 ? Yglass - 2.9 + .17 + lvl[i] : pan.y;
  return { g, fit, level: lvl, takes: at.packs + .664,
    draw: (T, dt, live, camY, was, pan) => {
      const start = at.packs + .664, off = at.packs + .80, set = at.packs + .965, show = T > start; tin.visible = lid.visible = show; base.visible = T > R - .19; base.position.copy(REST[1]); base.children[2].material.opacity = .05 + .45 * ss(R + .060, R + .078, T);
      /* which vessel is the tin over, and does it still need oil? */
      let i = -1; for (let j = 0; j < 4; j++) if (T > JOB[j][0] - .012 && T < JOB[j][1] + .010) i = j; const need = i >= 0 ? full(i, T) - lvl[i] : 0, unit = i < 3 ? 4.75 * K : 1, on = calm ? i >= 0 && T > JOB[i][0] && T < JOB[i][1] : i >= 0 && need > (wasOn ? .004 : .016) * unit; wasOn = on;
      tip += ((i < 0 || on ? 1 : 0) - tip) * (1 - Math.exp(-dt * 7)); if (calm) tip = 1;
      if (show) { if (T < set) { const a = ss(start, off + .03, T), u = ss(off - .01, set, T), c0 = camY(min(T, off)), c1 = camY(set); way(set, k); let yaw = 0; for (let o = was; o; o = o.parent) yaw += o.rotation.y; const end = k[4] * RAD, sw = calm ? 0 : (.034 * sin(live * 1.9) + .05 * sin(a * TAU)) * sin(PI * clamp((T - start) / (set - start)));
          P0.setFromMatrixPosition(was.matrixWorld); S0.setFromMatrixScale(was.matrixWorld); n.copy(foot).multiplyScalar(k[6]).applyQuaternion(Qa.setFromAxisAngle(UP, end)); const s = mix(S0.x, k[6], u);
          /* it hangs from its handle, so it swings about the handle and not about its foot. It comes forward over the edge of the stage before it goes down */
          tin.position.set(mix(P0.x, k[1] - n.x, u) + 4.3 * s * sin(sw), mix(P0.y + 1.35 * a - c0, k[2] - n.y - c1, ss(off + .045, set, T)) + camY(T), mix(mix(P0.z, 7.5, ss(start + .02, off + .024, T)), k[3] - n.z, ss(off + .058, set, T))); tin.quaternion.setFromAxisAngle(FW, sw).multiply(Qb.setFromAxisAngle(UP, mix(yaw, end, ss(off + .044, set + .004, T)))); tin.scale.setScalar(s); }
        else { way(T, k); const th = k[5] - (1 - tip) * 11, sway = calm ? 0 : .7 * sin(live * 1.7) * min(1, k[5] / 20); Qa.setFromAxisAngle(UP, k[4] * RAD).multiply(Qb.setFromAxisAngle(FW, -(th + sway) * RAD)); tin.quaternion.copy(Qa); tin.scale.setScalar(k[6]); n.copy(foot).multiplyScalar(k[6]).applyQuaternion(Qa); tin.position.set(k[1] - n.x, k[2] - n.y + (1 - tip) * .10, k[3] - n.z); }
        tin.updateMatrixWorld(true);
        /* the cap: three turns and off, lies down beside the tin, and is screwed on again when the tin has been put down */
        const e = (a, b, c, d) => ss(a, b, T) - ss(c, d, T), a = e(set - .040, set + .012, Q + .562, Q + .594) + e(Q + .772, Q + .796, R + .098, R + .124), b = e(set + .006, Q + .048, Q + .534, Q + .568) + e(Q + .793, Q + .850, R + .070, R + .102), r = CAP[T < Q + .7 ? 0 : 1], arc = sin(PI * clamp(b));
        lip.set(NX, CY + .32 * a, NZ).applyMatrix4(tin.matrixWorld); lid.position.lerpVectors(lip, r, b); lid.position.y += arc * (T < Q + .3 ? .2 : 1.2); lid.position.z += arc * .8; Q0.copy(tin.quaternion).multiply(Qb.setFromAxisAngle(UP, -a * TAU * 3)); lid.quaternion.slerpQuaternions(Q0, Qa.identity(), b); lid.scale.copy(tin.scale); }
      /* the oil */
      if (on) { lip.copy(foot).applyMatrix4(tin.matrixWorld); n.set(0, 1, 0).applyQuaternion(tin.quaternion); hold.x = lip.x; hold.y = lip.y; hold.z = lip.z; hold.ax = hypot(n.x, n.z); hold.dx = n.x / (hold.ax || 1); hold.dz = n.z / (hold.ax || 1); hold.ay = min(.2, n.y); if (tail > 0 || busy !== i) { head = vh = 0; } tail = vt = 0; busy = i; vh += G * dt; head += (.5 + vh) * dt; due = .25; }
      if (calm && !on) { busy = -1; head = tail = 0; } const live2 = busy >= 0 && (on || head > 0); let hit = false; if (live2) { const drop = max(.05, hold.y - land(busy, pan)); if (calm) head = drop; if (!on) { vt += G * dt; tail += (.4 + vt) * dt; } if (head >= drop) { head = drop; hit = true; } else if (!on) { vh += G * dt; head += vh * dt; }
        if (!on && tail >= drop - .05) { busy = -1; head = tail = vh = vt = 0; flow.visible = false; } else { lip.set(hold.x, hold.y, hold.z); flow.lay(lip, hold.ax, hold.ay, hold.dx, hold.dz, .36, tail, head, busy < 3 ? .135 : .185, hit, live); } } else flow.visible = false;
      /* a vessel fills while oil arrives. If the visitor has scrolled past, it is simply full */
      for (let j = 0; j < 4; j++) { const f = full(j, T), d = f - lvl[j], u = j < 3 ? 4.75 * K : 1; if (calm) lvl[j] = f; else if (d > 0 && j === busy) { if (hit) lvl[j] = min(f, lvl[j] + dt * (d * 6 + .10 * u)); } else if (d > 0 && j === i) { /* it is on its way */ } else lvl[j] += d * (1 - Math.exp(-dt * 6)); }
      glasses.forEach((c, j) => { const y = max(.02, lvl[j]), t = tops[j]; c.set(y); t.visible = lvl[j] > .03; t.position.y = .173 + y; const r = t.userData.ring; r.value += ((hit && busy === j ? 1.15 : .10) - r.value) * (1 - Math.exp(-dt * 5)); });
      /* the last drops fall one by one */
      if (!calm && show && !on && due > 0 && i >= 0) { due += dt; if (due > .5 && L.length < 6) { due = L.length > 3 ? 0 : .22; lip.set(NX + .17, NY - .06, NZ).applyMatrix4(tin.matrixWorld); L.push({ x: lip.x, y: lip.y, z: lip.z, v: 0, r: .034, j: i }); } }
      let c = 0; for (let j = L.length - 1; j >= 0; j--) { const d = L[j]; d.v += G * dt; d.y -= d.v * dt; if (d.y < land(d.j, pan)) L.splice(j, 1); else bead.setMatrixAt(c++, m4.makeScale(d.r, d.r * (1 + min(.8, d.v * .1)), d.r).setPosition(d.x, d.y, d.z)); } bead.count = c; bead.instanceMatrix.needsUpdate = true;
      return { pan: lvl[3], falls: hit && busy === 3 ? 1 : 0, x: hold.x + hold.dx * hold.ax * .36 * sqrt(2 * head / G), z: hold.z + hold.dz * hold.ax * .36 * sqrt(2 * head / G) }; } };
};
