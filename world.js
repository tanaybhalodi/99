// The 3D world behind the page. site.js owns the scroll position and the text; this file only draws. Tools are in kit.js, the farm-to-bottle machines in story.js.
import { THREE, site, canvas, PI, sin, cos, min, max, abs, floor, pow, exp, sqrt, hypot, TAU, clamp, mix, ss, V, rnd, rr, calm, small, touch, tNames, R, scene, cam, time, key, rim, back, bcam, bg, hex, lane, std, phy, edgeAlpha, bake, skin, oil, pond, MAT, goldFace, goldSide, creased, joined, pack, dot, glow, shade, solid, pipe, reach, nutShape, nutGeo, nutSkin, shell, spray, setAt, M4, QU, EU, S3, P3, crystal, threeWay, crustSkin, kernMat, kernel } from './kit.js';
import * as story from './story.js';
import { fryer } from './cook.js';
import { carrier } from './pour.js';

/* ---------- where every scene sits: S = its place in the scroll, Y = its height in the world ---------- */
const S = site.at, Y = { hero: 0, farm: -17.5, nut: -34, scan: -45, roast: -59, press: -74, f1: -88, f2: -99.4, fill: -114, stage: -130, glass: -147, pan: -163, wall: -181 };
/* background: [scroll, middle of the light, edges, colour between them] */
const SKY = [[0, 0x1b8fe8, 0x00305f], [.82, 0x1b8fe8, 0x00305f],
  [S.farm - .06, 0xfff0b8, 0x2f8fd0, 0xbfe4f4], [S.farm + .50, 0xfff3c2, 0x2a86c8, 0xc4e6f3], [S.farm + .60, 0xfff1b8, 0xbfdfe6, 0xf3edc8], [S.farm + .72, 0xffeaa0, 0xf3a63a, 0xffd27e], [S.farm + .82, 0xffe99a, 0xee9226, 0xffc566],
  [S.sort - .05, 0xf0962a, 0x5e2205], [S.sort + .40, 0xe8871b, 0x561b03], [S.sort + .47, 0xa04a58, 0x2b0f26], [S.sort + .55, 0x2b86b4, 0x061a30], [S.sort + .82, 0x2b86b4, 0x061a30],
  [S.roast - .11, 0xa03f56, 0x2b0d24], [S.roast - .04, 0xff9a36, 0x531106], [S.roast + .8, 0xff8427, 0x430c05], [S.press - .11, 0x96405f, 0x270d28], [S.press - .03, 0x3c86ba, 0x07192e], [S.press + .8, 0x3a7fb0, 0x07182b],
  [S.filter - .09, 0x8c4a50, 0x260f1e], [S.filter + .02, 0xb5650f, 0x401703], [S.filter + .32, 0xc8740f, 0x5a2203], [S.filter + .56, 0xffd23c, 0xf08c00], [S.filter + .84, 0xffd94a, 0xf39a06],
  [S.fill - .09, 0xfff8d8, 0xf6cf74, 0xffe9a8], [S.fill - .02, 0xf6fcff, 0x7cc0e0, 0xd2eefa], [S.fill + .05, 0xe2f4fd, 0x2489c6, 0x8fd2f3], [S.fill + .82, 0xe2f4fd, 0x2489c6, 0x8fd2f3], [S.packs + .04, 0x4db9ff, 0x0061a6], [S.packs + .85, 0x4db9ff, 0x0061a6],
  [S.quality + .06, 0x0e68b4, 0x001d3c], [S.quality + .83, 0x0e68b4, 0x001d3c], [S.quality + .92, 0x6a2c66, 0x120a26], [S.recipes - .06, 0xb8461c, 0x2c090c], [S.recipes + .04, 0xd8641c, 0x3a0c04], [S.recipes + .85, 0xd8641c, 0x3a0c04], [S.enquiry + .03, 0xfff07a, 0xffb400], [S.enquiry + 1, 0xffec57, 0xffa800]]
  .map(([t, a, b, m]) => { const A = hex(a), B = hex(b); return [t, A, B, m ? hex(m) : A.map((x, i) => (x + B[i]) / 2)]; });
const G = {}; for (const k of ['hero', 'nut', 'filter', 'stage', 'glass', 'wall']) scene.add(G[k] = new THREE.Group());

/* 1. the tin between two gold nines */
const tin = pack('tin'), tinHold = new THREE.Group(); tin.position.y = -2.05; tinHold.add(tin); G.hero.add(tinHold);
const nineGeo = solid('9', 5, .9, 1.14, .036, small ? 9 : 12), nines = [-1, 1].map((s) => { const m = new THREE.Mesh(nineGeo, [goldFace, goldSide]); m.userData.s = s; G.hero.add(m); return m; });
const halo = glow(0xffb733, 14, .5, 0, .2, -7.4); G.hero.add(halo);
/* the oil winds once round the tin, always outside its corners and always in front of the nines */
let ribbon; const ribbonMat = oil({ flow: .02, glow: .95 }), ROUND = 2.36, hx = (deg, y, k = 1) => V(ROUND * k * sin(deg / 180 * PI), y, ROUND * k * cos(deg / 180 * PI));
const swirl = (high) => [...(high ? [V(6.2, 3.3, .9), V(4.1, 2.75, 1.5)] : [V(9.4, 3.7, .9), V(6, 2.95, 1.9)]), hx(60, 2.15, 1.06), hx(92, 1.6), hx(132, 1.05), hx(180, .5), hx(228, -.1), hx(270, -.8), hx(310, -1.6), ...(high ? [hx(338, -2.18, 1.02), hx(8, -2.42), V(1.75, -2.5, 1.95), V(3.3, -2.75, 1.5), V(4.5, -3.9, 1.1), V(4.5, -6, .7), V(3, -8.2, .3), V(.8, -10, 0)] : [hx(340, -2.35, 1.02), V(.2, -3.12, 2.2), V(.46, -4.4, 1.7), V(.42, -6.2, .9), V(0, -9.6, 0)])];
const tieRibbon = () => { if (ribbon) { G.hero.remove(ribbon); ribbon.geometry.dispose(); } ribbon = new THREE.Mesh(pipe(swirl(tall), (u, c, L) => { const d = (1 - u) * L, r = (.155 + .042 * sin(u * 18)) * ss(0, .03, u) * (1 - .62 * ss(4.2, .75, d)); return d < .5 ? max(r * ss(.1, .5, d), .2 * sqrt(max(0, 1 - ((d - .2) / .2) ** 2))) : r + .10 * ss(.8, .5, d) * 0; }, 1000, 30), ribbonMat); ribbon.frustumCulled = false; G.hero.add(ribbon); };
const lead = new THREE.Mesh(new THREE.SphereGeometry(.21, 48, 36), oil({ glow: .95 })); G.hero.add(lead);   // the drop in front while the oil first runs in

/* loose groundnuts and drops through the first scenes: these carry most of the parallax. Nothing is placed where it would touch another object. */
const paths = [false, true].map((k) => new THREE.CatmullRomCurve3(swirl(k), false, 'centripetal').getSpacedPoints(120)).flat();
const busy = (x, y, z, r) => { const k = 17 / (17 - z), X = abs(x) * k, W = .65 + (y - .65) * k, q = r * k;       // X, W: where it shows on the first screen
  if (y > -7 && ((W < -2.5 + q && W > -5.4) || (z > -1 && X < 1.9 + q && W < 3.1 + q) || (W > 2.9 && x > -1))) return true;
  return (hypot(x, z) < 2.2 + r && abs(y) < 3 + r) || (abs(x) < 7.4 && y > -3.4 && y < 5.6 && z < -2 && z > -6.4) || (abs(x) < 4 && abs(y - Y.nut) < 3.2 && z > -2.6) || (abs(x) < 5.2 && y < Y.scan + 3.4) || paths.some((p) => (p.x - x) ** 2 + (p.y - y) ** 2 + (p.z - z) ** 2 < (.3 + r) ** 2); };
const put = (r, ys, zs, xs = 8.5) => { let x, y, z, n = 0; do { x = rr(-xs, xs); y = rr(...ys); z = rr(...zs); } while (busy(x, y, z, r) && ++n < 200); return { x, y, z }; };
/* a groundnut lies across the view, never pointing at the camera: a = roll, b = small tilt, c = angle on the screen */
const loose = (i, n, zs) => ({ ...put(.5, i < n * .3 ? [-4.8, 5] : [-41.4, -26.5], zs), s: rr(1.55, 2.45), a: rr(0, 6), b: rr(-.5, .5), c: rr(0, 6.28), v: rr(.12, .34) * (i % 2 ? 1 : -1), w: rr(.04, .12) * (i % 3 ? 1 : -1), h: rr(0, 6) });
const nutsA = spray(nutGeo(76, 52), shell, small ? 24 : 40, (i) => loose(i, small ? 24 : 40, [-.5, 6.4])), nutsB = spray(nutGeo(44, 32), shell, small ? 46 : 84, (i) => loose(i, small ? 46 : 84, [-8.4, -1])); scene.add(nutsA, nutsB);
[[.42, 3.32, .5, 2.15, .5], [-2.62, 1.3, 1.1, 1.9, 1.15], [2.6, -1.35, 1.5, 2, -.7]].forEach(([x, y, z, s, c], i) => Object.assign(nutsA.userData.L[i], { x, y, z, s, c, b: .2 }));   // three that sit well around the tin
const dropGeo = new THREE.SphereGeometry(1, 44, 32), dropMat = oil({ glow: .95 }), rain = (n, f) => { const m = spray(dropGeo, dropMat, n, (i) => ({ ...f(i, .045 + .17 * pow(rnd(), 2.2)), h: rr(0, 6) })); scene.add(m); return m; };
const drops = rain(small ? 20 : 26, (i, s) => ({ ...put(s + .1, [-4, 4], [-6.4, 4.4], 7), s })), drops2 = rain(small ? 26 : 44, (i, s) => ({ x: (i % 2 ? 1 : -1) * rr(2.5, 6.5), y: rr(Y.f2 - 7, Y.f1 + 6), z: rr(-6, 3), s }));
const dust = (() => { const n = small ? 420 : 900, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) p.set([rr(-11, 11), rr(8, -188), rr(-10, 6)], i * 3); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); return new THREE.Points(g, new THREE.PointsMaterial({ map: dot, color: 0xffe3a0, size: .085, transparent: true, opacity: .7, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); })(); scene.add(dust);

/* 2. one groundnut that opens */
const big = new THREE.Group(), K = 13.2, innerSkin = bake(1024, `float T=u.y;vec2 W=vec2(9.,999.),p=vec2(u.x*9.,T*7.),w=vec2(fbm(p*2.,W*2.),fbm(p*2.+vec2(4.,7.),W*2.))-.5;float a=fbm(vec2(u.x*18.,T*8.)+w*3.2,vec2(18.,999.)),v1=vein(a,11.),f=no(vec2(u.x*190.+w.x*9.,T*22.),vec2(190.,999.))-.5,g=no(vec2(u.x*400.,T*300.),vec2(400.,999.))-.5,b=fbm(p+w,W)-.5;return vec2(.5+.16*v1+.20*f+.07*g+.45*b,.60+.75*b+.12*v1+.22*f+.08*g);`, .0075, .0095), ridged = skin(std({ normalMap: nutSkin, normalScale: new THREE.Vector2(.72, .72), roughness: .84, envMapIntensity: 1.08 }), 0xa87b49, 0xefcf9b), inner = skin(std({ normalMap: innerSkin, roughness: .86, side: THREE.DoubleSide }), 0xd9b98a, 0xfff0d2), half = (a0, a1) => { const g = new THREE.Group(); g.add(new THREE.Mesh(nutGeo(300, 168, a0, a1), ridged), new THREE.Mesh(nutGeo(110, 48, a0, a1, .9, 1), inner)); const p = [], ix = []; for (const a of [a0, a1]) { const o = p.length / 3; for (let i = 0; i <= 180; i++) p.push(...nutShape(i / 180, a), ...nutShape(i / 180, a, .9)); for (let i = 0; i < 180; i++) { const q = o + i * 2; ix.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } } const e = new THREE.BufferGeometry(); e.setIndex(ix); e.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); e.computeVertexNormals(); g.add(new THREE.Mesh(e, inner)); g.scale.setScalar(K); return g; };
{ const paint = ridged.onBeforeCompile; ridged.onBeforeCompile = (s) => { paint(s); s.uniforms.uH = { value: nutSkin }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform sampler2D uH;').replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat cutEdge=abs(abs(fract(uv.x)-.5)-.25);transformed+=normal*(texture2D(uH,uv).a-.45)*.0085*smoothstep(0.,.02,cutEdge)*smoothstep(0.,.10,min(uv.y,1.-uv.y));'); }; ridged.customProgramCacheKey = () => 'ridged'; }
const dirt = { value: 1 }; { const base = ridged.onBeforeCompile; ridged.onBeforeCompile = (s) => { base(s); s.uniforms.uDirt = dirt; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uDirt;').replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\nfloat dm=smoothstep(-.12,.12,uDirt*1.24-.12-vNormalMapUv.y+.10*sin(vNormalMapUv.x*19.)*sin(vNormalMapUv.y*13.))*(.72+.5*(.6-sh));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.115,.047,.018)*(.5+1.1*sh),clamp(dm,0.,.92));`); }; }
const puff = Array.from({ length: small ? 9 : 14 }, (_, i) => { const m = glow(0xb98352, 1, 0, 0, 0, 0, 0); m.userData = { h: i / 14, x: rr(-2.3, 2.3), y: rr(-.9, 1.1), z: rr(.2, 1.4) }; G.nut.add(m); return m; });
const lidH = half(-PI / 2, PI / 2), cup = half(PI / 2, PI * 1.5), kernGeo = kernel(120, 96);
const kern = [-1, 1].map((s) => { const m = new THREE.Mesh(kernGeo, kernMat); m.scale.set(.98, .74, .74); m.userData.s = s; return m; }); big.add(lidH, cup, ...kern); big.position.y = Y.nut; G.nut.add(big, glow(0xffc25a, 15, .42, 0, Y.nut, -5));

/* the running oil: out of the press, through both filters, down to the filling line */
const f1 = { ring: Y.f1 + 1.15, tip: Y.f1 - 1.45 }, f2 = { ring: Y.f2 + 1.15, tip: Y.f2 - 1.45 };
const fall = (y0, y1, r, murk, wob = .12) => { const m = new THREE.Mesh(pipe([0, .25, .5, .75, 1].map((u, i) => V(i && i < 4 ? wob * sin(i * 2.1) : 0, mix(y0, y1, u), i && i < 4 ? wob * cos(i * 1.7) : 0)), (u, c, L) => r * (1.25 - .35 * ss(0, .4, u) + .95 * exp(-(1 - u) * L / .1)), 520, 32, () => murk), fallMat); m.frustumCulled = false; return m; };
const fallMat = oil({ flow: .017, glow: .95 }), run1 = fall(Y.press - 2.2, f1.ring - .5, .14, .9), run2 = fall(f1.tip + .1, f2.ring - .5, .16, .42), run3 = fall(f2.tip + .1, Y.fill + story.TANK, .17, 0, .06); scene.add(run1, run2, run3);
const tips = [[run1, .155], [run2, .18], [run3, .19]].map(([r, k]) => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 44, 34), oil({ glow: .95, muddy: r === run1 ? .95 : r === run2 ? .4 : 0 })); m.scale.set(k, k * 1.5, k); scene.add(m); return [r, m]; });

/* 3. two cloth filters on steel rings */
const cloth = bake(512, `vec2 p=u*8.,i=floor(p),f=fract(p);bool ov=mod(i.x+i.y,2.)<.5;float al=ov?f.x:f.y,ac=ov?f.y:f.x,r=sqrt(max(0.,1.-pow(2.*ac-1.,2.))),ln=sin(al*3.14159),st=no(ov?vec2(p.x*3.,p.y*15.):vec2(p.x*15.,p.y*3.),ov?vec2(24.,120.):vec2(120.,24.))-.5;return vec2(r*(.5+.5*ln)*.9+.10*st,.46+.44*r*(.55+.45*ln)+.26*st);`, .030, .030); cloth.repeat.set(34, 12);
const filter = (o, stain, muddy) => { const g = new THREE.Group(), pr = []; for (let i = 0; i <= 60; i++) { const u = i / 60; pr.push(new THREE.Vector2(.13 + 1.72 * pow(1 - u, .86), -u * (o.ring - o.tip))); }
  const geo = new THREE.LatheGeometry(pr, 180), p = geo.attributes.position, col = []; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getX(i), p.getZ(i)), u = -p.getY(i) / (o.ring - o.tip), f = 1 + .02 * sin(a * 12) * (1 - u); p.setX(i, p.getX(i) * f); p.setZ(i, p.getZ(i) * f); const w = ss(.22, .7, u + .05 * sin(a * 5)), c = new THREE.Color(0xffffff).lerp(new THREE.Color(stain), w * .85); col.push(c.r, c.g, c.b); } geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.computeVertexNormals();
  g.add(new THREE.Mesh(geo, skin(std({ normalMap: cloth, vertexColors: true, roughness: .92, side: THREE.DoubleSide, envMapIntensity: 1.12 }), 0xa89a7c, 0xfffaea))); const ring = new THREE.Mesh(new THREE.TorusGeometry(1.87, .075, 28, 200), std({ color: 0xdfe2e6, metalness: 1, roughness: .18, envMapIntensity: 1.3 })); ring.rotation.x = PI / 2; g.add(ring);
  const pool = pond(1.53, { muddy }); pool.position.y = -.5; g.add(pool); const lug = new THREE.TorusGeometry(.15, .04, 16, 40), lm = std({ color: 0xdfe2e6, metalness: 1, roughness: .2, envMapIntensity: 1.3 }); for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(lug, lm), a = i / 3 * TAU + .52; m.position.set(2.04 * cos(a), .02, 2.04 * sin(a)); m.rotation.set(PI / 2, 0, 0); g.add(m); } g.position.y = o.ring; return g; };
const F1 = filter(f1, 0x9a5a18, .9), F2 = filter(f2, 0xe2a02a, .25); G.filter.add(F1, F2);
const crumb = new THREE.IcosahedronGeometry(1, 5); { const p = crumb.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + .20 * sin(x * 3.1 + 1) * sin(y * 2.7 + 2) + .13 * sin(z * 5.3 + x * 4.1) + .07 * sin(y * 9.1 + z * 7.7); p.setXYZ(i, x * k * 1.15, y * k * .78, z * k); } }
const bits = spray(creased(crumb, 1), std({ color: 0x8a4a1c, roughness: .72 }), small ? 90 : 170, (i) => ({ a: rr(0, TAU), r: rr(0, 1), s: rr(.022, .06), h: rnd(), stay: i % 5 < 2, q: rr(.5, 1.6) })); bits.position.y = 0; G.filter.add(bits);
G.filter.add(glow(0xffe08a, 13, .34, 0, Y.f2, -5));

/* 4. the packs on a turning stage */
const stage = new THREE.Group(); stage.position.y = Y.stage; G.stage.add(stage); const turn = new THREE.Group(); stage.add(turn);
let well; { const d = (r, h, y, m, k) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 220), m); o.position.y = y; o.renderOrder = k; return o; }; turn.add(d(6.6, .3, -.62, crystal(0x8fd0ff, .10, .75, { roughness: .3 }), -3), d(5.7, .34, -.17, crystal(0xffffff, .34, .95, { roughness: .28 }), -2)); const hoop = new THREE.Mesh(new THREE.TorusGeometry(5.72, .045, 16, 260), phy({ color: 0xffe500, roughness: .3, clearcoat: .8 })); hoop.rotation.x = PI / 2; hoop.position.y = -.34; turn.add(hoop); const w = new THREE.Mesh(new THREE.TorusGeometry(.98, .1, 28, 140), phy({ color: 0xffe500, roughness: .3, clearcoat: .8 })); w.rotation.x = PI / 2; w.position.y = .05; well = pond(.96, { slow: .6 }); well.position.y = .07; const rg = new THREE.Mesh(new THREE.TorusGeometry(5.1, .035, 14, 220), phy({ color: 0xffe500, roughness: .35 })); rg.rotation.x = PI / 2; rg.position.y = .012; turn.add(w, well, rg); }
const SET = [['bottle', 1.16, .95], ['can', 1.12, 1.3], ['tin', .86, 1.5]].map(([w, k, r], i) => { const g = new THREE.Group(), a = i / 3 * TAU, o = pack(w, 'sheet'), pl = new THREE.Mesh(new THREE.CylinderGeometry(r, r + .05, .2, 160), crystal(0xfff3a8, .42, .98)), hp = new THREE.Mesh(new THREE.TorusGeometry(r + .05, .035, 14, 160), phy({ color: 0xffe500, roughness: .3, clearcoat: .8 })); hp.rotation.x = PI / 2; hp.position.y = .03; pl.renderOrder = -1; pl.position.y = .1; o.scale.setScalar(k); o.position.y = .2; const sh = shade(r * 2.5, r * 2.1, .5); sh.position.y = .206; const s2 = shade(r * 3.3, r * 3.3, .3); s2.position.y = .008; g.add(pl, hp, sh, s2, o); g.position.set(3.6 * sin(a), 0, 3.6 * cos(a)); g.rotation.y = a; turn.add(g); return { g, o, k, a, sh }; }), TIN = SET[2];
G.stage.add(glow(0xd6efff, 17, .5, 0, Y.stage + 2.6, -8));

/* 5. nutrition as three glass columns */
const words = (t) => { const k = tNames.clone(); k.repeat.set(1, 1 / 3); k.offset.set(0, 1 - (t + 1) / 3); k.needsUpdate = true; return new THREE.Mesh(new THREE.PlaneGeometry(2.3, .323), new THREE.MeshBasicMaterial({ map: k, transparent: true, toneMapped: false, depthWrite: false })); };
const cols = [['54g', 54, 0], ['26g', 26, 1], ['20g', 20, 2]].map(([n, v, t], i) => { const g = new THREE.Group(), H = 5.3, r = .74, x = -1.22 + (i - 1) * 2.12; g.position.set(x, Y.glass - 2.9, 0);
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(r, r, H, 160, 1, true), edgeAlpha(phy({ color: 0xe6f4ff, roughness: .04, envMapIntensity: 2.2, side: THREE.DoubleSide }), .05, .85, 1.7)); tube.position.y = H / 2 + .16; tube.renderOrder = 4; const lip = new THREE.Mesh(new THREE.TorusGeometry(r, .035, 20, 160), edgeAlpha(phy({ color: 0xffffff, roughness: .05, envMapIntensity: 2.4 }), .5, .95)); lip.rotation.x = PI / 2; lip.position.y = H + .16; lip.renderOrder = 4;
  const fg = new THREE.CylinderGeometry(r - .06, r - .06, 1, 150, 24); fg.translate(0, .5, 0); const fill = new THREE.Mesh(fg, oil({ glow: 1, pale: 1 })); fill.position.y = .17; const foot = new THREE.Mesh(new THREE.CylinderGeometry(r + .16, r + .22, .3, 150), phy({ color: 0xffe500, roughness: .3, clearcoat: .7 })); foot.position.y = 0;
  const num = new THREE.Group(); let w = 0; const ds = [...n].map((c) => { const m = new THREE.Mesh(solid(c, c === 'g' ? .56 : .92, .2, 1.02, .02), [phy({ color: 0xffffff, roughness: .3, clearcoat: .6 }), phy({ color: 0x0c79c9, roughness: .35, clearcoat: .6 })]); m.position.x = w + m.geometry.userData.w / 2; w += m.geometry.userData.w; if (c === 'g') m.position.y = -.18; return m; }); ds.forEach((m) => { m.position.x -= w / 2; num.add(m); }); num.position.set(0, .36, 1.22); const cap = words(t); cap.scale.setScalar(.96); cap.position.set(0, -.46, 2.03);
  g.add(tube, lip, fill, foot, num, cap); G.glass.add(g); return { x, fill, tube, lip, H, v, set: (y) => { fill.scale.y = y; }, add: (o) => g.add(o) }; }); let glassK = 1;
const glassFor = (k) => { glassK = k; can.fit(k, tall); for (const c of cols) { c.tube.scale.y = k; c.tube.position.y = c.H * k / 2 + .16; c.lip.position.y = c.H * k + .16; } };
{ const b = new THREE.Mesh(new THREE.BoxGeometry(9.0, .62, 3.4), phy({ color: 0x0064ad, roughness: .55, clearcoat: .15, envMapIntensity: .4 })); b.position.set(0, Y.glass - 3.36, .3); G.glass.add(b, glow(0x3aa6ff, 16, .4, 0, Y.glass, -6)); }

const can = carrier({ at: S, Yglass: Y.glass, Ypan: Y.pan, glasses: cols }); scene.add(can.g);

/* 6. rows of tins */
const cells = []; for (let r = 0; r < 4; r++) for (let c = -(3 + (r > 1)); c <= 3 + (r > 1); c++) cells.push([c * 3.05 + (r % 2 ? 1.5 : 0), r * 1.75, -r * 3.3]);
for (const [m, g] of joined.tinlow) { const o = new THREE.InstancedMesh(g, MAT[m], cells.length); cells.forEach(([x, y, z], i) => { EU.set(0, sin(i * 12.9) * .05, 0); M4.compose(P3.set(x, Y.wall - 2.4 + y, z), QU.setFromEuler(EU), S3.setScalar(1)); o.setMatrixAt(i, M4); }); o.frustumCulled = false; G.wall.add(o); }
for (let r = 0; r < 4; r++) { const b = new THREE.Mesh(new THREE.BoxGeometry(34, 1.75, 3.3), phy({ color: r % 2 ? 0x0a6bb8 : 0x0061a6, roughness: .45, clearcoat: .4 })); b.position.set(0, Y.wall - 2.4 - .875 + r * 1.75, -r * 3.3 + .05); G.wall.add(b); } cells.forEach(([x, y, z]) => { const s = shade(3.5, 3.3, .34); s.position.set(x, Y.wall - 2.392 + y, z + .1); G.wall.add(s); });

/* the story in between */
const TALES = { farm: story.farm(), sort: story.sorter(), roast: story.roaster(), press: story.press(), fill: story.filler(), recipes: fryer() }; for (const [k, o] of Object.entries(TALES)) { o.g.position.y = Y[k === 'sort' ? 'scan' : k === 'recipes' ? 'pan' : k]; scene.add(o.g); }

/* ---------- camera: what to look at, how much must fit, where on the screen it sits ---------- */
let w = 1, h = 1, asp = 1, tall = false, wide = 1, px = 0, py = 0, tx = 0, ty = 0, spin = 0, spinV = 0;
// wide screens: t, look y, height to fit, width to fit, camera lift, shift right, shift up. Text sits beside the object.
const LAND = () => [
  [0, .15, 9, 13.8, .5, 0, .06], [.8, -.25, 6.8, 9, .9, 0, .03],
  [S.farm, Y.farm - .1, 9.6, 15.5, 3.8, .218, .01], [S.farm + .28, Y.farm - .5, 9.2, 15, 1.7, .218, 0], [S.farm + .62, Y.farm + .35, 10, 16.1, 1.3, .218, 0], [S.farm + .8, Y.farm + .2, 10, 16.1, 1.8, .218, 0],
  [S.sort, Y.nut + .2, 9.2, 14.8, 2.2, -.20, .02], [S.sort + .38, Y.nut + .1, 8.2, 13.6, 3, -.20, 0], [S.sort + .56, Y.scan - .2, 8.2, 13.4, 7.6, -.20, 0], [S.sort + .8, Y.scan - .3, 7.8, 12.8, 6.6, -.20, 0],
  [S.roast, Y.roast - .25, 8.5, 13.8, 1.8, .205, 0], [S.roast + .8, Y.roast - .2, 7.9, 13, .9, .205, 0],
  [S.press, Y.press + .2, 9.4, 15.4, 3.6, -.226, 0], [S.press + .8, Y.press, 9.2, 15.2, 2.4, -.226, 0],
  [S.filter + .02, Y.f1 + 1.8, 8.4, 13.4, 3, .18, 0], [S.filter + .14, Y.f1, 6.8, 10.9, 3.6, .19, 0], [S.filter + .36, Y.f1 - .5, 6.8, 10.9, 3.2, .19, 0], [S.filter + .6, Y.f2, 6.8, 10.9, 3.4, -.19, 0], [S.filter + .8, Y.f2 - .7, 7.2, 11.5, 2.6, -.19, 0],
  [S.fill, Y.fill + 2.28, 8.1, 13.4, 2.4, .175, 0], [S.fill + .8, Y.fill + 2.24, 7.8, 13, 1.9, .175, 0],
  [S.packs, Y.stage + 2, 7.6, 12.2, 2, .2, 0], [S.packs + .632, Y.stage + 2, 7.6, 12.2, 2, .2, 0], [S.packs + .8, Y.stage + 2.7, 8.8, 12.2, 2, 0, 0], [S.quality - .02, Y.glass + 1.46, 11.7, 14.5, 1.2, 0, .01], [S.quality + .455, Y.glass + 1.46, 11.7, 14.5, 1, 0, .01], [S.quality + .56, Y.glass - .1, 11.6, 18.8, 1, .221, .01], [S.quality + .8, Y.glass - .1, 11.4, 18.5, .6, .221, .01],
  [S.recipes, Y.pan + 2.35, 9.7, 15.4, 8.2, .19, -.02], [S.recipes + .194, Y.pan + 2.35, 9.5, 15.2, 7.8, .19, -.02], [S.recipes + .257, Y.pan + 1.1, 7.6, 12.2, 7.6, .19, -.02], [S.recipes + .347, Y.pan + 2.7, 5.9, 9.6, 6.4, .17, -.02], [S.recipes + .464, Y.pan + 3.2, 11, 9.4, 5.4, 0, -.02], [S.recipes + .8, Y.pan + 3.4, 11.4, 9.6, 5.2, 0, -.02],
  [S.enquiry, Y.wall + 3.4, 13.4, 10, 2.6, 0, -.235], [S.enquiry + .2, Y.wall + 3.1, 12.6, 10, 2.4, 0, -.2], [S.enquiry + 1, Y.wall + 1.6, 12.4, 10, 2.8, 0, .02]];
/* tall screens: text sits under the object, so find the closest camera that keeps these points between the header and the text */
const probe = new THREE.PerspectiveCamera(30, 1, 1, 200), PV = V();
const fit = (t, low, y, lift, pts, from = site.head(), edge = .95, dx = 0) => { low = max(low, from + 150); let lo = 3, hi = 60, c = 0; probe.aspect = asp; probe.updateProjectionMatrix();
  for (let i = 0; i < 24; i++) { const need = (lo + hi) / 2; probe.position.set(0, y + lift, need * 1.866); probe.lookAt(0, y, 0); probe.updateMatrixWorld(); let x = 0, u = -9, d = 9; for (const [a, b, e] of pts) { PV.set(a, y + b, e).project(probe); x = max(x, abs(PV.x + 2 * dx)); u = max(u, PV.y); d = min(d, PV.y); } if ((u - d) / 2 * h <= low - from && x <= edge) { hi = need; c = (u + d) / 2; } else lo = need; }
  return [t, y, hi, 0, lift, dx, (1 - c) / 2 - (from + low) / 2 / h]; };
const TALL = () => { const L = (id, i = 0) => site.low(id, i) - 12, land = [[3.3, .9, 2], [-3.3, .9, 2], [0, 1.75, 0], [0, -2.75, 2.1]], up = [[3.3, .3, 2], [-3.3, .3, 2], [0, 3.55, 1.6], [0, -2.7, 2.1]], gate = [[2.55, .5, 1.1], [-2.55, .5, 1.1], [0, 2.4, 0], [0, -2.5, 0]], drum = [[2.6, 0, .8], [-2.6, 0, .8], [0, 2.62, -.7], [1.6, -3.2, 2.1], [-1.6, -3.2, 2.1]], mill = [[3.75, .2, .8], [-3.75, .2, .8], [0, 2.65, 0], [0, -2.35, 1]], line = [[3.25, 1, .9], [-2.1, 1, .9], [0, 5.35, 0], [0, -.3, .9]], shut = [[2.75, -.9, .6], [-2.75, 1.2, .6], [0, 1.65, 0], [0, -1.6, 0]], open = [[2.95, 1, .4], [-2.95, 1.2, .4], [0, 3.05, -1.2], [0, -1.7, 0]], cone = [[2.15, 1.25, 0], [-2.15, 1.25, 0], [0, 1.7, -1.8], [0, -1.65, 0]], packs = [[1.75, .1, 4.6], [-1.75, .1, 4.6], [0, -.1, 5.2], [0, 4.3, 3.6]].map(([a, b, c]) => [a, b - 2, c]), taken = [[2.3, .1, 4.6], [-2.3, .1, 4.6], [0, -.5, 5.6], [0, 5.7, 3.6]].map(([a, b, c]) => [a, b - 2.7, c]), deep = L('quality') - site.head(), kg = clamp((deep * 9.1 / (.95 * w) - 1.15) / 5.3, .42, 1), over = [[4.15, -2.9, 1], [-4.35, -3.4, 2.03], [0, 5.3 * kg + 1.15, 0], [0, -3.6, 2]], tubes = [[4.15, 5.3 * kg - 2.55, 0], [-4.15, 5.3 * kg - 2.55, 0], [4.15, -3.62, 2.05], [-4.35, -3.62, 2.05]], wok = [[3.55, .7, 0], [-3.55, .7, 0], [0, -.5, 2.8], [0, 2.2, -1.6]], making = [[3.55, -.4, 0], [-3.55, -.4, 0], [0, -1.6, 2.7], [0, 4.35, -1.1]], lifted = [[2.3, 2.4, 0], [-2.3, 2.4, 0], [0, -.2, 0], [0, 4.9, 0]];
  glassFor(kg);
  return [fit(0, L('home'), .2, .5, [[2.62, 3.7, -3.5], [-2.62, 3.7, -3.5], [1.5, -2.25, 1.5], [0, -2.8, 2.4]]), fit(.8, h * .86, -.1, .9, [[1.9, 2.3, 1], [-1.9, 2.3, 1], [0, -2.7, 2]]),
    fit(S.farm, L('farm'), Y.farm, 4.4, land), fit(S.farm + .28, L('farm'), Y.farm, 2.4, land), fit(S.farm + .60, L('farm', 1), Y.farm + .3, 1.6, up), fit(S.farm + .8, L('farm', 1), Y.farm + .3, 2, up),
    fit(S.sort, L('sort'), Y.nut, 2.2, shut), fit(S.sort + .16, L('sort'), Y.nut, 2.4, shut), fit(S.sort + .38, L('sort'), Y.nut, 3, open), fit(S.sort + .56, L('sort'), Y.scan - .2, 9.5, gate), fit(S.sort + .8, L('sort'), Y.scan - .2, 8.2, gate),
    fit(S.roast, L('roast'), Y.roast, 2.4, drum), fit(S.roast + .8, L('roast'), Y.roast, 1.2, drum), fit(S.press, L('press'), Y.press, 8.4, mill), fit(S.press + .8, L('press'), Y.press, 6, mill),
    fit(S.filter + .1, L('filter'), Y.f1, 4.6, cone), fit(S.filter + .4, L('filter'), Y.f1 - .1, 4.2, cone), fit(S.filter + .6, L('filter', 1), Y.f2, 4.4, cone), fit(S.filter + .8, L('filter', 1), Y.f2 - .1, 3.6, cone),
    fit(S.fill, L('fill'), Y.fill, 4.2, line, undefined, .95, -.10), fit(S.fill + .8, L('fill'), Y.fill, 3.4, line, undefined, .95, -.10),
    fit(S.packs, L('packs'), Y.stage + 2, 2, packs), fit(S.packs + .632, L('packs'), Y.stage + 2, 2, packs), fit(S.packs + .8, h * .885, Y.stage + 2.7, 2, taken), fit(S.quality - .02, h * .885, Y.glass, 1.4, over), fit(S.quality + .455, h * .885, Y.glass, 1.2, over), fit(S.quality + .555, L('quality'), Y.glass, 1, tubes), fit(S.quality + .8, L('quality'), Y.glass, .6, tubes),
    fit(S.recipes, L('recipes'), Y.pan + 1.8, 13, making), fit(S.recipes + .194, L('recipes'), Y.pan + 1.8, 12.5, making), fit(S.recipes + .257, L('recipes'), Y.pan + .7, 12.5, wok), fit(S.recipes + .347, L('recipes'), Y.pan + .9, 11.5, lifted), [S.recipes + .464, Y.pan + 3.2, 12.4, 9.6, 5.6, 0, 0], [S.recipes + .8, Y.pan + 3.4, 12.8, 9.8, 5.4, 0, 0],
    fit(S.enquiry, h * 1.02, Y.wall + 2.5, 2.6, [[4.3, 0, 0], [0, 4.7, -9.9], [0, -3.6, 1.4]], site.intro()), fit(S.enquiry + .2, h * 1.02, Y.wall + 2.5, 2.4, [[4.3, 0, 0], [0, 4.7, -9.9], [0, -3.6, 1.4]], site.intro()), [S.enquiry + 1, Y.wall + 1.6, 12.4, 10, 2.8, 0, 0]]; };
let view, seen = -1;
/* the picture is always drawn at the full sharpness of the screen, also while scrolling */
const best = () => max(1, min(max(devicePixelRatio || 1, 1.75), 3, sqrt((small ? 4.4e6 : 8.5e6) / (w * h))));
const size = () => { w = innerWidth; h = canvas.clientHeight || innerHeight; asp = w / h; const was = tall; tall = asp < 1; wide = clamp((asp - 1) / .7); if (was !== tall || !ribbon) tieRibbon(); seen = site.stamp(); view = tall ? TALL() : (glassFor(1), LAND()); hang(); R.setPixelRatio(best()); R.setSize(w, h, false); };
const aim = V(), shot = (T) => { const [a, b, u] = lane(view, T), m = (i) => mix(a[i], b[i], u), need = max(m(2), m(3) / asp), D = need * 1.866; cam.aspect = asp; cam.position.set(px * .75, m(1) + m(4) + py * .4, D); aim.set(px * .1, m(1), 0); cam.lookAt(aim); cam.setViewOffset(w, h, -m(5) * w, m(6) * h, w, h); bg.uniforms.c.value.set(.5 + m(5), .52 + m(6)); };

/* golden drops float just behind the corners of every glass panel, so there is always something for the glass to frost */
const orbGeo = new THREE.SphereGeometry(1, 64, 48), orbMat = oil({ glow: .97 }); let orbs = [];
const hang = () => { orbs.forEach((o) => scene.remove(o)); orbs = []; for (const p of site.panels()) { const mid = p.at + .8 * clamp((max(p.r[1], 0) + min(p.r[2], 1)) / 2, .05, .75); shot(mid); cam.updateMatrixWorld();
  for (const [u, v, dx, dy, r, z] of [[1, 0, -30, 5, 34, -1.2], [0, 1, 26, -26, 46, .4], [.64, 0, 0, -6, 11, .8], [1, 1, -92, 12, 17, -.6]]) { const k = small ? .8 : 1, x = p.x + u * p.w + dx * k, y = p.y + v * p.h + dy * k, q = V(x / w * 2 - 1, 1 - y / h * 2, .5).unproject(cam).sub(cam.position).normalize(), d = (z - cam.position.z) / q.z, m = new THREE.Mesh(orbGeo, orbMat), at = cam.position.clone().addScaledVector(q, d); m.scale.setScalar(r * k * d * .5359 / h); m.position.copy(at); m.userData = { y: at.y, h: rr(0, 6), a: p.at + .8 * p.r[0] - .35, b: p.at + .8 * min(p.r[3], 1.25) + .2 }; scene.add(m); orbs.push(m); } } };

/* ---------- one frame ---------- */
const born = performance.now(); let T = site.where(), last = born;
const draw = (now) => {
  const dt = min(.05, (now - last) / 1000); last = now; const t = time.value = (now - born) / 1000, k = calm ? 1 : 1 - exp(-dt * 6.5), goal = site.where(); T += (goal - T) * k; if (abs(goal - T) > 2.2) T = goal - Math.sign(goal - T) * 2.2; px += (tx - px) * (1 - exp(-dt * 4)); py += (ty - py) * (1 - exp(-dt * 4));
  const live = calm ? 0 : t, q = (a, b) => T > a && T < b, up = calm ? 1 : ss(0, 2.6, t);
  if (touch && !calm) { tx = .42 * sin(live * .45); ty = .3 * cos(live * .37); }
  if (seen !== site.stamp()) size();
  shot(T); { const [a, b, u] = lane(SKY, T); for (let i = 0; i < 3; i++) { bg.uniforms.a.value.setComponent(i, mix(a[1][i], b[1][i], u)); bg.uniforms.b.value.setComponent(i, mix(a[2][i], b[2][i], u)); bg.uniforms.m.value.setComponent(i, mix(a[3][i], b[3][i], u)); } bg.uniforms.s.value = asp; bg.uniforms.k.value = T; }
  key.position.set(-5, cam.position.y + 6, 9); key.target.position.set(0, aim.y, 0); rim.position.set(6, aim.y + 3, -7); rim.target.position.set(0, aim.y, 0);

  if (G.hero.visible = q(-1, 1.05)) { const p = ss(0, .8, T), out = ss(.35, 1.05, T); tinHold.position.set(0, .06 * sin(live * 1.1) + mix(.75, 0, ss(.1, 1.5, up * 1.5)), .25 * p); tinHold.rotation.set(py * .05 + .03 * sin(live * .7), -.34 + px * .3 + .07 * sin(live * .5) + p * (TAU + .5) + (1 - up) * -2.2, .02 * sin(live * .9));
    nines.forEach((m) => { m.visible = T < .98; const s = m.userData.s, x = tall ? 1.42 : mix(3.2, 4.1, wide); m.scale.setScalar(tall ? .8 : 1.2); m.position.set(s * (x + out * (tall ? 4.4 : 2.4) + (1 - up) * 3.5), (tall ? 1.88 : .35) + .06 * sin(live * .8 + s * 1.4), mix(tall ? -3.9 : -4.1, -6.4, out)); m.rotation.set(.03 * sin(live * .6 + s), -s * (tall ? .2 : .34) + px * .1 + .04 * sin(live * .5 + s * 2) - s * out * .4, 0); });
    const run = ss(.12, 1, up); reach(ribbon, run); if (lead.visible = run > .002 && run < .99) ribbon.geometry.userData.curve.getPointAt(run, lead.position); halo.material.opacity = .55 * (1 - out); }
  for (const m of [nutsA, nutsB]) if (m.visible = q(-1, .97) || q(S.sort - .35, S.sort + .64)) { const L = m.userData.L; for (let i = 0; i < m.count; i++) { const n = L[i]; setAt(m, i, n.x, n.y + .14 * sin(live * .6 + n.h), n.z, n.a + live * n.v + T * 1.2, n.b + .1 * sin(live * .4 + n.h), n.c + live * n.w, n.s); } m.instanceMatrix.needsUpdate = true; }
  for (const [m, a, b] of [[drops, -1, .97], [drops2, S.press + .7, S.fill + .2]]) if (m.visible = q(a, b)) { m.userData.L.forEach((n, i) => setAt(m, i, n.x, n.y + .2 * sin(live * .8 + n.h), n.z, 0, 0, 0, n.s * (1 + .06 * sin(live * 2 + n.h)))); m.instanceMatrix.needsUpdate = true; }
  for (const o of orbs) { const d = o.userData; if (o.visible = q(d.a, d.b)) o.position.y = d.y + .05 * sin(live * .9 + d.h) * o.scale.x * 3; }
  dust.position.y = (live * .12) % 2; dust.rotation.y = px * .03;

  for (const [k, a, b] of [['farm', -.45, 1.1], ['sort', .2, 1.08], ['roast', -.5, 1.15], ['press', -.5, 1.2], ['fill', -.5, 1.2], ['recipes', -.19, 1.12]]) { const s = TALES[k], t = T - S[k]; if (s.g.visible = t > a && t < b) s.draw(t, live, px, py); }
  if (G.nut.visible = q(S.sort - .45, S.sort + .8)) { const t = T - S.sort, a = ss(-.2, .10, t), o = ss(.17, .35, t), l = ss(.33, .46, t), gone = ss(.42, .60, t); big.scale.setScalar(mix(.55, 1, a) * (tall ? .92 : 1)); big.rotation.set(mix(-.5, .22, a) + py * .08, mix(-1.3, -.2, a) + px * .22 + .04 * sin(live * .5), mix(.9, tall ? .12 : .06, a) * 1 - (tall ? .3 : .1) * a);
    lidH.position.set(0, o * 1.75, -o * 1.25); lidH.rotation.set(-o * 1.25, 0, o * .12); cup.rotation.x = o * .16; kern.forEach((m) => { const s = m.userData.s; m.position.set(s * 1.22 * (1 - gone * .62), -.02 + .29 + l * (.35 + .12 * s) + .05 * sin(live * 1.2 + s) - gone * gone * 13, .05 + l * .25 + gone * 1.6); m.rotation.set(l * .7 * s + gone * 5, l * .5, s * .06 + gone * 2); const z = mix(1, .18, ss(.05, .75, gone)); m.scale.set(.98 * z, .74 * z, .74 * z); m.visible = gone < 1; }); dirt.value = 1 - ss(.02, .17, t); puff.forEach((m) => { const d = m.userData, u = clamp((t - .02 - d.h * .11) / .10); m.position.set(d.x * (1 + u * .5), Y.nut + d.y + u * 1.1, 1.2 + d.z * u); m.scale.setScalar(.5 + 2.1 * u); m.material.opacity = .42 * sin(u * PI); }); }
  const w1 = ss(S.press + .40, S.filter + .08, T), w2 = ss(S.filter + .2, S.filter + .42, T), w3 = ss(S.filter + .5, S.filter + 1.02, T), end = ss(S.fill + .84, S.fill + .98, T);
  reach(run1, w1); if (T > S.filter + .92) run1.visible = false; reach(run2, w2); if (T > S.fill + .05) run2.visible = false; reach(run3, w3, end);
  tips.forEach(([r, m], i) => { const f = [w1, w2, w3][i]; if (m.visible = r.visible && f < .985) r.geometry.userData.curve.getPointAt(f, m.position); });
  if (G.filter.visible = q(S.filter - .45, S.fill + .1)) { F1.rotation.y = T * .8 + px * .1; F2.rotation.y = -T * .8 + px * .1; const y0 = Y.press - 2.6, y1 = f1.ring - .5; bits.userData.L.forEach((b, i) => { let y, r; if (b.stay) { y = f1.ring - .49 + .015 * sin(live * 2 + b.h * 6); r = .28 + 1.16 * sqrt(b.r); setAt(bits, i, r * cos(b.a + live * .15), y, r * sin(b.a + live * .15), b.a, b.h * 6, 0, b.s * ss(S.filter, S.filter + .2, T)); } else { const u = (b.h + live * .16 * b.q) % 1; y = mix(y0, y1, u * u * .5 + u * .5); r = .10 + .12 * b.r; setAt(bits, i, r * cos(b.a + live), y, r * sin(b.a + live), live * 3 + b.a, live * 2, 0, b.s * (y < y0 - (y0 - y1) * w1 ? 0 : 1)); } }); bits.instanceMatrix.needsUpdate = true; }

  if (G.stage.visible = q(S.packs - .4, S.packs + 1.3)) { const N = SET.length, f = clamp((T - S.packs) / .8 / site.rest) * N - .5, s = stepped(f); spin += spinV * dt; spinV *= exp(-dt * 2.2); if (!drag) spin *= exp(-dt * .9); turn.rotation.y = -s / N * TAU; SET.forEach((e, n) => { const near = 1 - clamp(abs(((n - s + 1.5 * N) % N) - N / 2)), z = ss(0, 1, near); e.o.scale.setScalar(e.k * mix(.74, 1, z)); e.o.rotation.y = mix(0, -.2 + spin + px * .3 + .09 * sin(live * .55), z); e.g.position.y = z * .06; }); stage.rotation.y = px * .04; TIN.sh.material.opacity = .5 * (1 - ss(can.takes, can.takes + .07, T)); }
  G.glass.visible = q(S.quality - .4, S.quality + 1.2);
  /* the tin that was on the stage is now the tin that pours */
  if (can.g.visible = q(S.packs + .5, S.recipes + 1.12)) { TIN.o.visible = T <= can.takes; if (T > can.takes) TIN.o.updateWorldMatrix(true, false); const W = TALES.recipes, f = can.draw(T, dt, live, (t) => { const [a, b, u] = lane(view, t); return mix(a[1], b[1], u); }, TIN.o, W.pan); W.pan.full = f.pan; W.pan.falls = f.falls; W.pan.x = f.x; W.pan.z = f.z; }
  G.wall.visible = q(S.enquiry - .5, 99); G.wall.position.y = -4 * (1 - ss(S.enquiry - .2, S.enquiry - .03, T));
  if (TALES.recipes.g.visible) TALES.recipes.look(scene, cam);   // first what lies under the oil, so that the oil can be clear
  R.clear(); R.render(back, bcam); R.render(scene, cam);
};
/* the stage rests on each pack, then turns to the next */
const stepped = (f) => { if (f <= 0) return 0; const i = floor(f); return min(SET.length - 1, i + ss(.25, .75, f - i)); };

/* ---------- pointer ---------- */
let drag = null; addEventListener('pointermove', (e) => { if (e.pointerType !== 'touch' || drag) { tx = e.clientX / w * 2 - 1; ty = -(e.clientY / h * 2 - 1); } if (drag) { const d = (e.clientX - drag) / 130; spin += d; spinV = d * 12; drag = e.clientX; } }, { passive: true });
addEventListener('pointerdown', (e) => { if (T > S.packs - .1 && T < S.packs + .9 && !e.target.closest('a,button,input,textarea,dialog,summary')) drag = e.clientX; }); for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => { drag = null; });

/* ---------- go ---------- */
addEventListener('resize', size); size();
{ const was = []; scene.traverse((o) => { was.push([o, o.frustumCulled, o.visible]); o.frustumCulled = false; o.visible = true; }); shot(0); R.render(scene, cam); was.forEach(([o, f, v]) => { o.frustumCulled = f; o.visible = v; }); }
/* a device that cannot keep up gets fewer loose props, never a softer picture */
let slow = 16, bad = 0, cuts = 0, on = true; document.addEventListener('visibilitychange', () => { on = !document.hidden; if (on) { last = performance.now(); requestAnimationFrame(loop); } });
const loop = (now) => {
  if (!on) return; const gap = now - last; draw(now);
  if (gap < 400 && (slow = slow * .9 + gap * .1) > 34 && cuts < 4 && ++bad > 40) { for (const m of [nutsA, nutsB, drops, bits]) m.count = floor(m.count * .7); TALES.recipes.ease(); cuts++; bad = 0; slow = 16; }
  requestAnimationFrame(loop);
};
draw(performance.now()); site.ready(); canvas.dataset.tris = R.info.render.triangles; requestAnimationFrame(loop);
