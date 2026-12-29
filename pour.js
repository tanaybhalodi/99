// The 15 Kg tin carries the story on. It leaves the stage closed and is put down beside the three tubes. Then its cap comes off, it fills the kadhai,
// and it stands down a little way behind that. The scroll moves the tin. The oil obeys gravity: it runs only while there is something left to fill, takes its time to
// fall, and the pan fills only while oil is reaching it.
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

/* at: the scene numbers. Yglass, Ypan: the heights of the tubes and of the kadhai */
export const carrier = ({ at, Yglass, Ypan }) => {
  const g = new THREE.Group(), tin = new THREE.Group(), lid = new THREE.Group(), NX = .83, NZ = .55, NY = 3.742, CY = 3.752; g.add(tin, lid);
  { const by = {}; models.tin.forEach((e, i) => { if (i !== 14) (by[e.m] ??= []).push(part(e)); });
    for (const m in by) tin.add(new THREE.Mesh(by[m].length > 1 ? merged(by[m]) : by[m][0], MAT[m === 'steel' ? 'sheet' : m])); const c = part(models.tin[14]); c.translate(-NX, -CY, -NZ); lid.add(new THREE.Mesh(c, MAT[models.tin[14].m]));
    const mouth = pond(.212, { slow: 1.6, ring: 0 }); mouth.position.set(NX, NY, NZ); tin.add(mouth); }
  const flow = stream(oil({ flow: .012, glow: .97 })), bead = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 18, 14), oil({ glow: 1.1, pale: 1 }), 10); bead.count = 0; bead.frustumCulled = false; g.add(flow, bead);

  /* in scroll: when it is lifted off the stage, when the camera starts down, when it stands beside the tubes, when it is taken up again, and when it fills the kadhai */
  const Q = at.quality, R = at.recipes, start = at.packs + .664, off = at.packs + .80, set = Q + .02, go = Q + .715, J0 = R - .078, J1 = R + .022;
  /* where it stands: on the counter beside the tubes, then a little way behind the kadhai, high enough to be seen whole. And where its cap lies while it pours */
  const REST = [V(3.21, Yglass - 3.045, .05), V()], CAP = V(), foot = V(NX + .17, NY - .03, NZ);
  /* a small clear stand behind the kadhai, like the ones on the stage. On the counter it only has a shadow */
  const base = new THREE.Group(), spot = shade(3.0, 2.7, .5); { const d = new THREE.Mesh(new THREE.CylinderGeometry(1.62, 1.68, .2, 120), crystal(0xfff3a8, .42, .98)), h = new THREE.Mesh(new THREE.TorusGeometry(1.67, .035, 14, 140), phy({ color: 0xffe500, roughness: .3, clearcoat: .8 })), sh = shade(3.9, 3.5, .5); d.position.y = -.1; d.renderOrder = -1; h.rotation.x = PI / 2; h.position.y = -.17; sh.position.y = .006; base.add(d, h, sh); spot.position.copy(REST[0]).add(V(0, .004, 0)); g.add(base, spot); }
  let way, back; const fit = (tall) => { const s = .80, sp = .94, s2 = tall ? .74 : .78; REST[1].set(tall ? 1.70 : 3.5, Ypan + (tall ? 1.34 : .92), -5.5); CAP.copy(REST[1]).add(V(-.38, 0, 1.29 * s2 + .20)); base.scale.set(s2 * 1.18, 1, s2 * 1.18);
    /* standing: turn it by t degrees round its own middle, and say where the lip is then */
    const stand = (at, t, k2) => { const a = t * RAD, e = foot.clone().multiplyScalar(k2); return [at.x + e.x * cos(a) + e.z * sin(a), at.y + e.y, at.z - e.x * sin(a) + e.z * cos(a), t, 0, k2]; }, a = stand(REST[0], 186, s), b = stand(REST[1], 169, s2);
    /* from the edge of the stage back to the counter: first in front of the tubes, then beside them */
    back = path([[off + .055, 7.5], [off + .125, 2.8], [off + .150, 2.8], [set - .028, REST[0].z]]);
    way = path([[set, ...a], [go, ...a],                 /* lip x, y, z, turn, tilt, size */
      /* up a little, forward over the edge of the counter, and only then down */
      [Q + .762, a[0], a[1] + .55, 1.1, 188, 4, s], [Q + .804, a[0] - .95, a[1] + .75, 3.7, 191, 13, s], [Q + .836, a[0] - 1.75, Yglass - 3.7, 3.9, 195, 32, s], [Q + .863, .30, Yglass - 6.6, 3.6, 201, 58, mix(s, sp, .4)],
      [J0 - .006, -.70, Ypan + 3.45, -.9, 208, 106, sp], [J1, -.70, Ypan + 3.45, -.9, 208, 139, sp], /* up first, back while it is still high, and down only when it is well behind the rim */
      [R + .040, -.10, Ypan + 5.2, -3.0, 199, 66, mix(sp, s2, .3)], [R + .056, b[0] - .25, b[1] + 1.5, b[2] + .35, 180, 14, mix(sp, s2, .85)], [R + .076, ...b], [R + 2, ...b]]); };

  const k = [], P0 = V(), Q0 = new THREE.Quaternion(), S0 = V(), Qa = new THREE.Quaternion(), Qb = new THREE.Quaternion(), UP = V(0, 1, 0), FW = V(0, 0, 1), lip = V(), n = V(), hold = { x: 0, y: 0, z: 0, ax: 1, ay: 0, dx: 1, dz: 0 }, m4 = new THREE.Matrix4(), L = [];
  let level = 0, head = 0, tail = 0, vh = 0, vt = 0, busy = false, tip = 1, due = 0, wasOn = false;
  return { g, fit, takes: start, get level() { return level; },
    draw: (T, dt, live, camY, was, pan) => {
      const show = T > start; tin.visible = lid.visible = show; base.visible = T > R - .19; base.position.copy(REST[1]); base.children[2].material.opacity = .05 + .45 * ss(R + .060, R + .078, T); spot.material.opacity = .5 * (ss(set - .035, set, T) - ss(go, Q + .77, T)); spot.visible = spot.material.opacity > .004;
      /* is the tin over the kadhai, and does that still need oil? */
      const near = T > J0 - .012 && T < J1 + .010, full = clamp((T - J0) / (J1 - J0)), on = calm ? T > J0 && T < J1 : near && full - level > (wasOn ? .004 : .016); wasOn = on;
      tip += ((!near || on ? 1 : 0) - tip) * (1 - Math.exp(-dt * 7)); if (calm) tip = 1;
      if (show) { if (T < set) { const a = ss(start, off + .03, T), u = ss(off + .05, off + .155, T), low = ss(set - .06, set, T); way(set, k); let yaw = 0; for (let o = was; o; o = o.parent) yaw += o.rotation.y; const end = k[4] * RAD, sw = calm ? 0 : (.034 * sin(live * 1.9) + .05 * sin(a * TAU)) * sin(PI * clamp((T - start) / (set - start)));
          P0.setFromMatrixPosition(was.matrixWorld); S0.setFromMatrixScale(was.matrixWorld); n.copy(foot).multiplyScalar(k[6]).applyQuaternion(Qa.setFromAxisAngle(UP, end)); const s = mix(S0.x, k[6], u);
          /* it hangs from its handle, so it swings about the handle and not about its foot. It comes forward over the edge of the stage before it goes down, and it is put down from above */
          tin.position.set(mix(P0.x, k[1] - n.x, u) + 4.3 * s * sin(sw), mix(P0.y + 1.35 * a - camY(min(T, off)), k[2] - n.y - camY(set) + 1.0 * (1 - low), ss(off + .045, set - .045, T)) + camY(T), T < off + .04 ? mix(P0.z, 7.5, ss(start + .02, off + .024, T)) : back(T)[1]); tin.quaternion.setFromAxisAngle(FW, sw).multiply(Qb.setFromAxisAngle(UP, mix(yaw, end, ss(off + .044, set - .03, T)))); tin.scale.setScalar(s); }
        else { way(T, k); const th = k[5] - (1 - tip) * 11, sway = calm ? 0 : .7 * sin(live * 1.7) * min(1, k[5] / 20); Qa.setFromAxisAngle(UP, k[4] * RAD).multiply(Qb.setFromAxisAngle(FW, -(th + sway) * RAD)); tin.quaternion.copy(Qa); tin.scale.setScalar(k[6]); n.copy(foot).multiplyScalar(k[6]).applyQuaternion(Qa); tin.position.set(k[1] - n.x, k[2] - n.y + (1 - tip) * .10, k[3] - n.z); }
        tin.updateMatrixWorld(true);
        /* the cap: three turns and off, lies down on the stand, and is screwed on again when the tin has been put down there */
        const e = (a, b, c, d) => ss(a, b, T) - ss(c, d, T), a = e(go, Q + .795, R + .098, R + .124), b = e(Q + .795, Q + .872, R + .070, R + .102), arc = sin(PI * clamp(b));
        lip.set(NX, CY + .32 * a, NZ).applyMatrix4(tin.matrixWorld); lid.position.lerpVectors(lip, CAP, b); lid.position.y += arc * 1.2; lid.position.z += arc * .8; Q0.copy(tin.quaternion).multiply(Qb.setFromAxisAngle(UP, -a * TAU * 3)); lid.quaternion.slerpQuaternions(Q0, Qa.identity(), b); lid.scale.copy(tin.scale); }
      /* the oil */
      if (on) { lip.copy(foot).applyMatrix4(tin.matrixWorld); n.set(0, 1, 0).applyQuaternion(tin.quaternion); hold.x = lip.x; hold.y = lip.y; hold.z = lip.z; hold.ax = hypot(n.x, n.z); hold.dx = n.x / (hold.ax || 1); hold.dz = n.z / (hold.ax || 1); hold.ay = min(.2, n.y); if (tail > 0 || !busy) head = vh = 0; tail = vt = 0; busy = true; vh += G * dt; head += (.5 + vh) * dt; due = .25; }
      if (calm && !on) { busy = false; head = tail = 0; } let hit = false; if (busy && (on || head > 0)) { const drop = max(.05, hold.y - pan.y); if (calm) head = drop; if (!on) { vt += G * dt; tail += (.4 + vt) * dt; } if (head >= drop) { head = drop; hit = true; } else if (!on) { vh += G * dt; head += vh * dt; }
        if (!on && tail >= drop - .05) { busy = false; head = tail = vh = vt = 0; flow.visible = false; } else { lip.set(hold.x, hold.y, hold.z); flow.lay(lip, hold.ax, hold.ay, hold.dx, hold.dz, .36, tail, head, .185, hit, live); } } else flow.visible = false;
      /* the pan fills while oil arrives. If the visitor has scrolled past, it is simply full */
      { const d = full - level; if (calm) level = full; else if (d > 0 && busy) { if (hit) level = min(full, level + dt * (d * 6 + .10)); } else if (d > 0 && near) { /* it is on its way */ } else level += d * (1 - Math.exp(-dt * 6)); }
      /* the last drops fall one by one */
      if (!calm && show && !on && due > 0 && near) { due += dt; if (due > .5 && L.length < 6) { due = L.length > 3 ? 0 : .22; lip.set(NX + .17, NY - .06, NZ).applyMatrix4(tin.matrixWorld); L.push({ x: lip.x, y: lip.y, z: lip.z, v: 0, r: .034 }); } }
      let c = 0; for (let j = L.length - 1; j >= 0; j--) { const d = L[j]; d.v += G * dt; d.y -= d.v * dt; if (d.y < pan.y) L.splice(j, 1); else bead.setMatrixAt(c++, m4.makeScale(d.r, d.r * (1 + min(.8, d.v * .1)), d.r).setPosition(d.x, d.y, d.z)); } bead.count = c; bead.instanceMatrix.needsUpdate = true;
      return { pan: level, falls: hit && busy ? 1 : 0, x: hold.x + hold.dx * hold.ax * .36 * sqrt(2 * head / G), z: hold.z + hold.dz * hold.ax * .36 * sqrt(2 * head / G) }; } };
};
