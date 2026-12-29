// Tools for the 3D world: engine, light, materials and shapes. story.js and world.js build the scenes with them.
// three.js 0.170 comes from a public CDN; where that is blocked or slow, the copy next to this file is used.
const LIB = 'three.module.min.js', slowly = (ms) => new Promise((_, no) => setTimeout(() => no(Error('slow')), ms));
const THREE = await Promise.race([import('https://cdn.jsdelivr.net/npm/three@0.170.0/build/' + LIB), slowly(7000)]).catch(() => import('./' + LIB));

const site = window.DN99, root = document.documentElement, canvas = document.getElementById('gl');
const { PI, sin, cos, min, max, abs, floor, pow, exp, sqrt, hypot, random } = Math, TAU = PI * 2;
const clamp = (x, a = 0, b = 1) => min(b, max(a, x)), mix = (a, b, t) => a + (b - a) * t;
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, rr = (a, b) => a + (b - a) * rnd();
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, small = min(innerWidth, innerHeight) < 560, touch = matchMedia('(hover:none)').matches;

/* ---------- files ---------- */
let got = 0; const step = (n) => { got += n; site.loading(got / 11); };
const json = (f, n) => fetch(f).then((r) => { if (!r.ok) throw Error(f); return r.json(); }).then((d) => (step(n), d));
const tl = new THREE.TextureLoader(), tex = (f, srgb = 1) => tl.loadAsync(f).then((t) => { if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; step(1); return t; });
const [models, digits, t15, t5, t1, tNames, tMark] = await Promise.all([json('models.json', 5), json('digits.json', 1), tex('t-15kg.webp'), tex('t-5l.webp'), tex('t-1l.webp'), tex('t-names.webp'), tex('mark-light.webp')]);

/* ---------- renderer ---------- */
const R = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
R.toneMapping = THREE.NeutralToneMapping; R.toneMappingExposure = 1.02; R.autoClear = false;
for (const t of [t15, t5, t1, tNames, tMark]) t.anisotropy = R.capabilities.getMaxAnisotropy();
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, 1, 90), time = { value: 0 };

/* studio light, painted: two tall softboxes, dark flags beside them, slanted streaks in front for the metal */
{
  const w = 1024, h = 512, d = new Float32Array(w * h * 4), sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const soft = (P, T, a, b, c, e, f) => sm(a - f, a + f, P) * sm(-b - f, -b + f, -P) * sm(c - f, c + f, T) * sm(-e - f, -e + f, -T);
  const streak = [[-10.6, 1.5, .75], [-7.4, 1.1, -.4], [-4.3, 1.2, .62], [-1.7, 1, -.36], [.9, 1.2, .7], [3.5, 1, -.38], [6, 1.2, .66], [8.7, 1.1, -.42], [11.2, 1.3, .6]];
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const T = -90 + (j + .5) / h * 180, P = ((((.75 - (i + .5) / w) * 360) + 180) % 360 + 360) % 360 - 180;
    let e = .46 + .24 * T / 90; e *= (1 - .88 * soft(P, T, -38, -15, -40, 70, 5)) * (1 - .86 * soft(P, T, 16, 40, -40, 70, 5)) * (1 - .7 * soft(P, T, -140, -88, -60, 60, 8)) * (1 - .7 * soft(P, T, 92, 140, -60, 60, 8));
    e += 5.2 * soft(P, T, -76, -46, -14, 62, 4) + 3.6 * soft(P, T, 48, 72, -14, 62, 4) + 2 * soft(P, T, -180, 180, 62, 95, 8);
    const q = P + .22 * T; let c = .74; for (const [m, s, k] of streak) c += k * exp(-(((q - m) / s) ** 2)); const m = soft(P, T, -13.5, 13.5, -34, 14, 2.5); e = e * (1 - m) + m * c;
    const k = (j * w + i) * 4; d[k] = e * 1.01; d[k + 1] = e; d[k + 2] = e * .98; d[k + 3] = 1;
  }
  const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat, THREE.FloatType); t.mapping = THREE.EquirectangularReflectionMapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true;
  const pm = new THREE.PMREMGenerator(R); scene.environment = pm.fromEquirectangular(t).texture; t.dispose(); pm.dispose();
}
const key = new THREE.DirectionalLight(0xfff2dc, 1.1); key.position.set(-5, 8, 9); scene.add(key, key.target);
const rim = new THREE.DirectionalLight(0xffffff, 1.4); rim.position.set(6, 3, -7); scene.add(rim, rim.target);

/* ---------- background colours, one pair per scene ---------- */
const back = new THREE.Scene(), bcam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const bg = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { a: { value: new THREE.Vector3() }, m: { value: new THREE.Vector3() }, b: { value: new THREE.Vector3() }, c: { value: new THREE.Vector2(.5, .5) }, s: { value: 1 }, k: { value: 0 }, t: time },
  vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader: `varying vec2 v;uniform vec3 a,m,b;uniform vec2 c;uniform float s,t,k;
  void main(){vec2 p=(v-c)*vec2(max(s,1.),max(1./s,1.)*.92);float d=length(p);float g=smoothstep(.0,.98,d);vec3 o=mix(mix(a,m,g),mix(m,b,g),g);
  float n=sin(v.x*3.3+k*1.7+t*.13)*sin(v.y*2.6-k*2.3-t*.1)+.5*sin(v.x*6.1-v.y*4.3+k*3.1+t*.17);o*=1.+.055*n;
  o+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/200.;gl_FragColor=vec4(o,1.);}` });
back.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), bg));
const hex = (h) => [h >> 16 & 255, h >> 8 & 255, h & 255].map((x) => x / 255);
/* ---------- materials ---------- */
const ENV = scene.environment, std = (o) => new THREE.MeshStandardMaterial({ envMap: ENV, ...o }), phy = (o) => new THREE.MeshPhysicalMaterial({ envMap: ENV, ...o });
const edgeAlpha = (m, lo, hi, p = 1.6) => { m.transparent = true; m.depthWrite = false; m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <alphamap_fragment>', `#include <alphamap_fragment>\ndiffuseColor.a=mix(${lo.toFixed(3)},${hi.toFixed(3)},pow(1.-abs(dot(normalize(vNormal),normalize(vViewPosition))),${p.toFixed(2)}));`); }; return m; };
/* surfaces: the graphics chip draws them once at the start, so they are sharp at any size and need no download. rgb = which way each point faces, a = light or dark */
const TEXN = `#define TAU 6.2831853
uint hu(uvec2 p){p*=uvec2(1597334677u,3812015801u);uint n=(p.x^p.y)*1597334677u;n^=n>>15;n*=2246822519u;n^=n>>13;n*=3266489917u;return n^(n>>16);}
float hs(vec2 p,vec2 w){p=mod(p,w);return float(hu(uvec2(p)+uvec2(7u,13u))>>8)/16777215.;}
float no(vec2 p,vec2 w){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(hs(i,w),hs(i+vec2(1,0),w),f.x),mix(hs(i+vec2(0,1),w),hs(i+vec2(1,1),w),f.x),f.y);}
float fbm(vec2 p,vec2 w){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*no(p,w);p=p*2.;w*=2.;a*=.5;}return s/.96875;}
float vein(float n,float k){return pow(1.-abs(2.*n-1.),k);}
vec2 cell(vec2 p,vec2 w){vec2 i=floor(p),f=fract(p);float a=9.,b=9.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),o=g+.5+.42*(2.*vec2(hs(i+g,w),hs(i+g+vec2(31,17),w))-1.)-f;float d=dot(o,o);if(d<a){b=a;a=d;}else if(d<b)b=d;}return sqrt(vec2(a,b));}`;
const bake = (n, body, ku, kv) => {
  const mk = (o) => new THREE.WebGLRenderTarget(n, n, { depthBuffer: false, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, ...o }), A = mk({ minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }), B = mk({ minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true }); B.texture.anisotropy = R.capabilities.getMaxAnisotropy();
  const run = (to, frag, uniforms = {}) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, toneMapped: false, uniforms, vertexShader: 'out vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'precision highp float;precision highp int;in vec2 v;out vec4 o;\n' + frag })), c = new THREE.Scene(); c.add(q); R.setRenderTarget(to); R.render(c, bcam); q.geometry.dispose(); q.material.dispose(); };
  run(A, `${TEXN} vec2 surf(vec2 u){${body}} void main(){vec2 s=clamp(surf(v),0.,1.);float h=s.x*65535.,a=floor(h/256.);o=vec4(a/255.,floor(h-a*256.)/255.,s.y,1.);}`);
  run(B, `uniform sampler2D m;float g(ivec2 p){vec4 t=texelFetch(m,(p+${n})%${n},0);return(floor(t.r*255.+.5)*256.+floor(t.g*255.+.5))/65535.;}void main(){ivec2 p=ivec2(gl_FragCoord.xy);vec3 q=normalize(vec3(-(g(p+ivec2(1,0))-g(p-ivec2(1,0)))*${(n * ku / 2).toFixed(4)},-(g(p+ivec2(0,1))-g(p-ivec2(0,1)))*${(n * kv / 2).toFixed(4)},1.));o=vec4(q*.5+.5,texelFetch(m,p,0).b);}`, { m: { value: A.texture } });
  R.setRenderTarget(null); A.dispose(); return B.texture; };
const lin = (h) => { const c = new THREE.Color(h); return `vec3(${[c.r, c.g, c.b].map((x) => x.toFixed(4)).join()})`; };
/* gives a material its baked surface: dark and light are the two ends of its colour */
const skin = (m, dark, light, more = '') => { m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>\nfloat sh=texture2D(normalMap,vNormalMapUv).a;diffuseColor.rgb*=mix(${lin(dark)},${lin(light)},sh);${more}`); }; m.customProgramCacheKey = () => `skin${dark}|${light}|${more}`; return m; };
/* oil: light is bent through it, so it has a bright heart, a hot line near the edge and a dark rim. `flow` makes it run along a tube */
const OIL = `vec3 ramp(float L,float m){vec3 c=mix(vec3(.25,.055,.0),vec3(.80,.285,.002),smoothstep(.0,.52,L));c=mix(c,vec3(1.,.555,.014),smoothstep(.42,.98,L));c=mix(c,vec3(1.,.86,.27),smoothstep(1.,1.75,L));
 vec3 d=mix(vec3(.085,.030,.007),vec3(.36,.150,.030),smoothstep(.0,.62,L));d=mix(d,vec3(.70,.40,.12),smoothstep(.6,1.5,L));return mix(c,d,m);}`;
/* along the outline of a stream, take the surface direction from inside the shape: no bright or dark specks on its edge */
const inside = (n) => THREE.ShaderChunk[n].replace('varying vec3 vNormal', 'centroid varying vec3 vNormal');
const oil = ({ flow = 0, glow = 1, muddy = 0, pale = 0, shine = 1 } = {}) => {
  const m = std({ color: 0xffb000, roughness: .06 });
  m.onBeforeCompile = (s) => {
    s.uniforms.uT = time; if (flow) { s.vertexShader = s.vertexShader.replace('#include <normal_pars_vertex>', inside('normal_pars_vertex')); s.fragmentShader = s.fragmentShader.replace('#include <normal_pars_fragment>', inside('normal_pars_fragment')); }
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nuniform float uT;varying float vM;${flow ? 'attribute vec3 along;attribute vec4 run;' : ''}`)
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>\nvM=${flow ? 'run.y' : muddy.toFixed(2)};${flow ? `float an=run.z,sw=an*2.+run.x*.5,w1=run.x*2.3-uT*3.4+sin(sw)*1.1,w2=run.x*5.7-uT*6.+an*2.,amp=${flow.toFixed(3)};objectNormal=normalize(objectNormal-along*amp*(cos(w1)*(2.3+.55*cos(sw))+2.28*cos(w2))-cross(along,objectNormal)*amp/max(run.w,.03)*(2.2*cos(w1)*cos(sw)+.8*cos(w2)));` : ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${flow ? 'transformed+=normal*amp*(sin(w1)+.4*sin(w2));' : ''}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying float vM;${OIL}`)
      .replace('#include <opaque_fragment>', `{vec3 v=normalize(vViewPosition),n=normal;float nv=dot(n,v);if(nv<.05){n=normalize(n+v*(.05-nv));nv=.05;}nv=min(nv,1.);
 vec3 r1=refract(-v,n,.68),e2=normalize(n-2.*dot(n,r1)*r1),r2=refract(r1,-e2,1.47);if(dot(r2,r2)<.01)r2=reflect(r1,-e2);
 float a=atan(r2.x,max(-r2.z,.001)),L=.46+.44*exp(-pow((a+.05)/.40,2.))+.80*exp(-pow((a+.84)/.16,2.))+.42*exp(-pow((a-.92)/.13,2.))+.42*r2.y;
 L=mix(L,.30+.46*nv,vM*.7)*mix(.42,1.,smoothstep(.03,.34,nv))${pale ? '+.10' : ''};
 vec3 rl=textureCubeUV(envMap,inverseTransformDirection(reflect(-v,n),viewMatrix),.13).rgb*mix(.12,1.,smoothstep(.05,.30,nv));
 outgoingLight=ramp(L,vM)*${glow.toFixed(2)}+rl*(.045+.16*pow(1.-nv,4.))*${(shine * 2.1).toFixed(2)}*(1.-.35*vM)+reflectedLight.directSpecular*.8;}
#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => `oil${flow}|${glow}|${muddy}|${pale}|${shine}`; return m;
};
/* a flat pool of oil: rings run out from where the stream lands, the thin edge is paler */
const pond = (r, { hit = [0, 0], ring = 1, slow = 1, muddy = 0, glow = 1 } = {}) => {
  const m = std({ color: 0xffb000, roughness: .06 }), f = (x) => x.toFixed(3), uR = { value: ring };
  m.onBeforeCompile = (s) => { s.uniforms.uT = time; s.uniforms.uR = uR;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vQ;varying vec3 vX,vY;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvQ=position.xy;vX=normalMatrix*vec3(1.,0.,0.);vY=normalMatrix*vec3(0.,1.,0.);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vQ;varying vec3 vX,vY;uniform float uT,uR;${OIL}`)
      .replace('#include <normal_fragment_maps>', `vec2 dq=vQ-vec2(${f(hit[0])},${f(hit[1])});float rq=length(dq)+.001;vec2 gq=dq/rq*uR*(.34*exp(-rq*2.1)*cos(rq*24.-uT*9.)+.10*exp(-rq*.8)*cos(rq*11.-uT*4.6));
 gq+=${f(.045 * slow)}*vec2(cos(vQ.x*3.4+vQ.y*1.9+uT*.9)+.6*cos(vQ.x*7.1-vQ.y*5.3-uT*1.3),cos(vQ.y*3.1-vQ.x*2.2-uT*.8)+.6*cos(vQ.y*6.7+vQ.x*4.9+uT*1.1));normal=normalize(normal-vX*gq.x-vY*gq.y);`)
      .replace('#include <opaque_fragment>', `{vec3 v=normalize(vViewPosition);float nv=clamp(dot(normal,v),0.,1.),q=length(vQ)/${f(r)},L=.60+1.1*dot(gq,vec2(-.45,.75))+.55*smoothstep(.90,1.,q)-.20*smoothstep(.75,.1,q)+.25*exp(-rq*3.)*uR;
 vec3 rl=textureCubeUV(envMap,inverseTransformDirection(reflect(-v,normal),viewMatrix),.05).rgb;outgoingLight=ramp(L,${f(muddy)})*${f(glow)}+rl*(.05+.42*pow(1.-nv,4.))*1.15+reflectedLight.directSpecular*.5;}
#include <opaque_fragment>`); };
  m.customProgramCacheKey = () => `pond${r}|${hit}|${slow}|${muddy}|${glow}`; const o = new THREE.Mesh(new THREE.CircleGeometry(r, 180), m); o.rotation.x = -PI / 2; o.userData.ring = uR; return o; };
const lab = (map) => { const m = phy({ map, color: 0xffffff, roughness: .5, specularIntensity: .45, clearcoat: .2, clearcoatRoughness: .16, vertexColors: true, envMapIntensity: .9, polygonOffset: true, polygonOffsetFactor: -1.5, polygonOffsetUnits: -6 });
  m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', `vec3 lb=texture2D(map,vMapUv,${(devicePixelRatio || 1) >= 2 ? '-1.' : '-.6'}).rgb,lw=texture2D(map,vMapUv,1.1).rgb;lb=clamp(lb+(lb-lw)*.6,0.,1.);diffuseColor.rgb*=lb*.70;`).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=lb*vColor*.34;'); }; return m; };
const MAT = {
  steel: std({ color: 0xe6e8ec, metalness: 1, roughness: .2, vertexColors: true, envMapIntensity: 1.45 }), blue: phy({ color: 0x0d56a6, roughness: .34, clearcoat: .5, clearcoatRoughness: .16, vertexColors: true }),
  white: phy({ color: 0xe9ecef, roughness: .4, vertexColors: true }), yellow: phy({ color: 0xf9c800, roughness: .38, clearcoat: .6, clearcoatRoughness: .16, vertexColors: true, envMapIntensity: 1.05 }),
  oil: oil({ glow: .95, pale: 1 }), pet: edgeAlpha(phy({ color: 0xffffff, roughness: .05, envMapIntensity: 1.9, side: THREE.DoubleSide }), .10, .8),
  'label:label_crop.png': lab(t15), 'label:lab_5l.png': lab(t5), 'label:wrap_1l.png': lab(t1),
};
/* the gold of the logo: light at the top, deep in the middle, with a slow glint across the face */
const goldFace = std({ color: 0xffffff, metalness: 1, roughness: .3, envMapIntensity: .5 }), goldSide = std({ color: 0xffffff, metalness: 1, roughness: .2, envMapIntensity: 1.35 });
goldFace.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vL;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvL=position;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vL;vec3 gold(float y){vec3 c=mix(vec3(.96,.40,.008),vec3(1.,.56,.024),smoothstep(.0,.22,y));c=mix(c,vec3(.80,.255,.004),smoothstep(.22,.37,y));c=mix(c,vec3(1.,.44,.009),smoothstep(.37,.50,y));c=mix(c,vec3(1.,.585,.022),smoothstep(.50,.76,y));return mix(c,vec3(1.,.735,.105),smoothstep(.74,1.,y));}`)
    .replace('#include <color_fragment>', `#include <color_fragment>\nvec3 rv=reflect(-normalize(vViewPosition),normalize(vNormal));vec3 gc=gold(clamp(vL.y/5.+.5+rv.y*.16+vL.x*.018,0.,1.));float gs=vL.x*.62+vL.y*.78-rv.x*7.-1.;gc+=vec3(.30,.24,.12)*exp(-gs*gs*3.2)+vec3(.12,.09,.03)*exp(-(gs+1.05)*(gs+1.05)*30.);diffuseColor.rgb=gc;`).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=gc*.60;').replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.specularF90=.35;'); };
goldSide.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vZ;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvZ=normal.z;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vZ;').replace('#include <color_fragment>', '#include <color_fragment>\nvec3 gc=mix(vec3(.66,.165,.004),vec3(1.,.60,.11),smoothstep(.02,.6,vZ));diffuseColor.rgb=gc;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=gc*.26;').replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.specularF90=.22;'); };

/* ---------- geometry ---------- */
const part = (e) => {                       // one piece of a pack from models.json
  const n = e.p.length / 3, g = new THREE.BufferGeometry(), p = new Float32Array(n * 3), c = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { p[i * 3] = e.p[i * 3] / 4000; p[i * 3 + 1] = e.p[i * 3 + 2] / 4000; p[i * 3 + 2] = -e.p[i * 3 + 1] / 4000; c.fill(.22 + .78 * pow(e.a[i] / 100, 1.15), i * 3, i * 3 + 3); }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  if (e.t) g.setAttribute('uv', new THREE.BufferAttribute(Float32Array.from(e.t, (x) => x / 4096), 2));
  if (e.i) { g.setIndex(e.i); const q = new Float32Array(n * 3); for (let i = 0; i < n; i++) { q[i * 3] = e.q[i * 3] / 127; q[i * 3 + 1] = e.q[i * 3 + 2] / 127; q[i * 3 + 2] = -e.q[i * 3 + 1] / 127; } g.setAttribute('normal', new THREE.BufferAttribute(q, 3)); } else {
    const ix = [], { n: N, k } = e; for (let i = 0; i < (e.w ? N : N - 1); i++) for (let j = 0; j < k - 1; j++) { const a = i * k + j, b = ((i + 1) % N) * k + j; ix.push(a, b, b + 1, a, b + 1, a + 1); } g.setIndex(ix); g.computeVertexNormals();
    if (e.c) { const q = g.attributes.normal, u = V(), w = V(); for (let i = 0; i < N; i++) { u.fromBufferAttribute(q, i * k); w.fromBufferAttribute(q, i * k + k - 1); u.add(w).normalize(); q.setXYZ(i * k, u.x, u.y, u.z); q.setXYZ(i * k + k - 1, u.x, u.y, u.z); } }
  } return g;
};
const merged = (L) => { const g = new THREE.BufferGeometry(), ix = []; let off = 0; for (const n of Object.keys(L[0].attributes)) { const k = L[0].attributes[n].itemSize, a = new Float32Array(L.reduce((s, x) => s + x.attributes[n].count * k, 0)); let o = 0; for (const x of L) { a.set(x.attributes[n].array, o); o += x.attributes[n].count * k; } g.setAttribute(n, new THREE.BufferAttribute(a, k)); } for (const x of L) { for (const i of x.index.array) ix.push(i + off); off += x.attributes.position.count; } g.setIndex(ix); return g; };
/* smooth where the surface bends gently, crisp where it folds */
const creased = (geo, ang) => { const g = geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position, lim = cos(ang), at = new Map(), N = [], q = new Float32Array(p.count * 3), a = V(), b = V(), c = V(), key = (i) => `${Math.round(p.getX(i) * 1e4)},${Math.round(p.getY(i) * 1e4)},${Math.round(p.getZ(i) * 1e4)}`;
  for (let i = 0; i < p.count; i += 3) { a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1).sub(a); c.fromBufferAttribute(p, i + 2).sub(a); const n = b.clone().cross(c).normalize(); N.push(n); for (let j = 0; j < 3; j++) { const k = key(i + j); at.has(k) ? at.get(k).push(n) : at.set(k, [n]); } }
  for (let i = 0; i < p.count; i++) { const n = N[floor(i / 3)]; a.set(0, 0, 0); for (const m of at.get(key(i))) if (n.dot(m) > lim) a.add(m); a.normalize(); q.set([a.x, a.y, a.z], i * 3); } g.setAttribute('normal', new THREE.BufferAttribute(q, 3)); return g; };
const joined = {}; for (const w in models) { const by = {}; for (const e of models[w]) (by[e.m] ??= []).push(part(e)); joined[w] = Object.entries(by).map(([m, g]) => [m, g.length > 1 ? merged(g) : g[0]]); }
/* sheet steel is never quite flat: a slight swell in every wall lets the light run across it. A bright lamp in it stays silver instead of going plain white, and each wall falls off a little to its edges and foot */
MAT.sheet = MAT.steel.clone(); MAT.sheet.customProgramCacheKey = () => 'sheet'; MAT.sheet.onBeforeCompile = (s) => {
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt,vUp;').replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nvAt=position;vUp=objectNormal;objectNormal=normalize(objectNormal+vec3(position.x,position.y-1.8,position.z)*vec3(.105,.085,.105)*(1.-abs(objectNormal)));');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt,vUp;').replace('#include <opaque_fragment>', `{vec3 a=abs(normalize(vUp));float wall=smoothstep(.90,.99,max(a.x,a.z)),e=(a.x>a.z?abs(vAt.z):abs(vAt.x))/1.25,m=max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b)),q=max(0.,m-.34);
    float soft=(m-q+q/(1.+1.7*q))/max(m,1e-4),shape=(1.-.30*pow(min(e,1.),2.4))*mix(.74,1.,smoothstep(0.,2.7,vAt.y));outgoingLight*=mix(1.,soft*shape,wall);}
    #include <opaque_fragment>`); };
const pack = (w, steel = 'steel') => { const g = new THREE.Group(); for (const [m, geo] of joined[w]) { const o = new THREE.Mesh(geo, MAT[m === 'steel' ? steel : m]); if (m === 'pet') o.renderOrder = 3; g.add(o); } return g; };
const data = (n, f, srgb) => { const d = new Uint8Array(n * n * 4); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) d.set(f(i, j), (j * n + i) * 4); const t = new THREE.DataTexture(d, n, n); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
const dot = data(256, (i, j) => { const r = hypot(i - 127.5, j - 127.5) / 127; return [255, 255, 255, r >= 1 ? 0 : pow(1 - r * r, 2.3) * 255]; });
const glow = (color, size, opacity, x, y, z, add = 1) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot, color, opacity, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, toneMapped: false })); s.scale.setScalar(size); s.position.set(x, y, z); return s; };
const shade = (w, d, o = .5) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: dot, color: 0x041426, transparent: true, opacity: o, depthWrite: false })); m.rotation.x = -PI / 2; m.renderOrder = 1; return m; };
/* solid digit: flat faces, a round bevel and true edge directions, so the gold rim runs smooth. At inside corners the bevel is trimmed, so it cannot fold over itself */
const solid = (ch, h, depth, wide = 1, bevel = .035, B = 9) => {
  const D = digits[ch], bt = h * bevel, bs = bt * .85, z0 = depth / 2, half = D.w * h * wide / 2, p = [], q = [], side = [], cap = [], ring = [], lines = [];
  for (let k = 0; k <= B; k++) { const a = k / B * PI / 2; ring.push([bs * sin(a), z0 + bt * cos(a), sin(a), cos(a)]); } for (let k = B; k >= 0; k--) { const a = k / B * PI / 2; ring.push([bs * sin(a), -z0 - bt * cos(a), sin(a), -cos(a)]); }
  const R = ring.length, unit = (a, b) => { const l = hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; }, dot2 = (a, b) => a[0] * b[0] + a[1] * b[1];
  for (const c of D.c) {
    const line = [], S = c.map((s) => { const P = [], N = [], at = [0]; for (let i = 0; i < s.length; i += 6) { P.push([s[i] * h * wide - half, s[i + 1] * h - h / 2]); N.push(unit([0, 0], [s[i + 2] / wide, s[i + 3]])); } for (let i = 1; i < P.length; i++) at.push(at[i - 1] + hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); return { P, N, at }; });
    /* inside corners: find where the two bevelled edges really meet, for every step of the bevel */
    const cutAt = S.map((b, n) => { const a = S.at(n - 1), n0 = a.N.at(-1), t = unit(b.P[0], b.P[1]); if (S.length < 2 || dot2(n0, t) <= .02) return null; const La = a.at.at(-1), out = (q, i, e) => [q.P[i][0] + q.N[i][0] * e, q.P[i][1] + q.N[i][1] * e];
      return ring.map(([e]) => { if (e < 1e-6) return [0, 0]; for (let sum = 0; sum < 90; sum++) for (let u = 0; u <= sum; u++) { const i = a.P.length - 2 - u, k = sum - u; if (i < 0 || k > b.P.length - 2) continue; const p1 = out(a, i, e), p2 = out(a, i + 1, e), q1 = out(b, k, e), q2 = out(b, k + 1, e), rx = p2[0] - p1[0], ry = p2[1] - p1[1], sx = q2[0] - q1[0], sy = q2[1] - q1[1], d = rx * sy - ry * sx; if (abs(d) < 1e-12) continue; const f = ((q1[0] - p1[0]) * sy - (q1[1] - p1[1]) * sx) / d, g = ((q1[0] - p1[0]) * ry - (q1[1] - p1[1]) * rx) / d; if (f >= 0 && f <= 1 && g >= 0 && g <= 1) return [La - mix(a.at[i], a.at[i + 1], f), mix(b.at[k], b.at[k + 1], g)]; } return [0, 0]; }); });
    S.forEach(({ P, N, at }, n) => {
      const m = P.length, o = p.length / 3, L = at[m - 1], T = P.map((_, i) => unit(P[max(0, i - 1)], P[min(m - 1, i + 1)])), n0 = S.at(n - 1).N.at(-1), n1 = S[(n + 1) % S.length].N[0], c0 = cutAt[n], c1 = cutAt[(n + 1) % S.length], alone = S.length < 2;
      const a0 = alone || c0 ? 0 : dot2(n0, T[0]) / (1 + dot2(n0, N[0])), a1 = alone || c1 ? 0 : -dot2(n1, T[m - 1]) / (1 + dot2(n1, N[m - 1]));
      for (let i = 0; i < m; i++) { ring.forEach(([e, z, sa, ca], r) => { const t = min(max(at[i], c0 ? c0[r][1] : 0), L - (c1 ? c1[r][0] : 0)); let k = i; while (k > 0 && at[k] > t) k--; while (k < m - 2 && at[k + 1] < t) k++; k = min(k, m - 2); const f = clamp((t - at[k]) / (at[k + 1] - at[k])), nx = mix(N[k][0], N[k + 1][0], f), ny = mix(N[k][1], N[k + 1][1], f), x = i ? i < m - 1 ? 0 : -a1 * e : a0 * e; p.push(mix(P[k][0], P[k + 1][0], f) + nx * e + T[i][0] * x, mix(P[k][1], P[k + 1][1], f) + ny * e + T[i][1] * x, z); q.push(nx * sa, ny * sa, ca); }); if (i < m - 1) line.push(new THREE.Vector2(...P[i])); }
      const g = m >> 1, ok = T[g][0] * N[g][1] - T[g][1] * N[g][0] > 0;
      for (let i = 0; i < m - 1; i++) for (let k = 0; k < R - 1; k++) { const a = o + i * R + k, b = a + R; ok ? side.push(a, b, a + 1, b, b + 1, a + 1) : side.push(a, a + 1, b, b, a + 1, b + 1); }
    }); lines.push(line); }
  const S = THREE.ShapeUtils; if (S.isClockWise(lines[0])) lines[0].reverse(); lines.slice(1).forEach((l) => { if (!S.isClockWise(l)) l.reverse(); }); const tri = S.triangulateShape(lines[0], lines.slice(1)), all = lines.flat();
  for (const f of [1, -1]) { const o = p.length / 3; for (const v of all) { p.push(v.x, v.y, f * (z0 + bt)); q.push(0, 0, f); } for (const [a, b, c] of tri) f > 0 ? cap.push(o + a, o + b, o + c) : cap.push(o + a, o + c, o + b); }
  const g = new THREE.BufferGeometry(); g.setIndex([...cap, ...side]); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(q, 3)); g.addGroup(0, cap.length, 0); g.addGroup(cap.length, side.length, 1); g.userData.w = D.w * h * wide; return g;
};
/* tube with its own radius along the way */
const pipe = (pts, rad, N, M = 14, murk = () => 0) => {
  const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal'), L = curve.getLength(), F = curve.computeFrenetFrames(N, false), n = (N + 1) * (M + 1), p = new Float32Array(n * 3), q = new Float32Array(n * 3), al = new Float32Array(n * 3), ru = new Float32Array(n * 4), ix = [], c = V();
  for (let i = 0, k = 0; i <= N; i++) { curve.getPointAt(i / N, c); const r = rad(i / N, c, L), B = F.binormals[i], Q = F.normals[i], T = F.tangents[i], mu = murk(c.y); for (let j = 0; j <= M; j++, k++) { const a = j / M * TAU, x = cos(a), y = sin(a), nx = x * Q.x + y * B.x, ny = x * Q.y + y * B.y, nz = x * Q.z + y * B.z; q.set([nx, ny, nz], k * 3); p.set([c.x + nx * r, c.y + ny * r, c.z + nz * r], k * 3); al.set([T.x, T.y, T.z], k * 3); ru.set([i / N * L, mu, a, r], k * 4); } }
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j, b = a + M + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setIndex(ix); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(q, 3)); g.setAttribute('along', new THREE.BufferAttribute(al, 3)); g.setAttribute('run', new THREE.BufferAttribute(ru, 4)); g.userData = { curve, N, M }; return g;
};
const reach = (mesh, f, from = 0) => { const { N, M } = mesh.geometry.userData, a = floor(clamp(from) * N), b = floor(clamp(f) * N); mesh.geometry.setDrawRange(a * M * 6, max(0, b - a) * M * 6); mesh.visible = b > a; };
/* groundnut shell, whole or half */
const nutShape = (t, a, k = 1) => { const e = pow(max(0, 1 - pow(abs(2 * t - 1), 2.5)), .48) * (1 - .25 * exp(-(((t - .49) / .13) ** 2))) * (1 + .05 * sin(5 * t + 1)), r = .092 * e * k; return [(t - .5) * .4, r * cos(a) + .022 * sin(PI * t), r * sin(a) * .96]; };
const nutGeo = (nt, na, a0 = 0, a1 = TAU, k = 1, flip = 0) => { const p = [], u = [], ix = []; for (let i = 0; i <= nt; i++) for (let j = 0; j <= na; j++) { const t = i / nt, a = mix(a0, a1, j / na); p.push(...nutShape(t, a, k)); u.push(a / TAU, t); } for (let i = 0; i < nt; i++) for (let j = 0; j < na; j++) { const a = i * (na + 1) + j, b = a + na + 1; flip ? ix.push(a, b, a + 1, b, b + 1, a + 1) : ix.push(a, a + 1, b, b, a + 1, b + 1); } const g = new THREE.BufferGeometry(); g.setIndex(ix); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.computeVertexNormals(); return g; };
const nutSkin = bake(2048, `float T=u.y,A=u.x*TAU,tip=smoothstep(0.,.17,min(T,1.-T));vec2 W=vec2(4096.);
 float q=u.x*11.+.17*sin(T*15.7+1.3)*sin(A*2.+.6)+.10*sin(T*37.+2.+A)+.18*(no(vec2(u.x*11.,T*8.),vec2(11.,999.))-.5),k=mod(floor(q),11.),f=q-floor(q),dl=min(f,1.-f),nk=mod(floor(q+.5),11.);
 float w=T*8.6+hs(vec2(k,3.),W)+(hs(vec2(k,5.),W)-.5)*.9*(f-.5)+.07*sin(f*9.+k),r0=floor(w),cr=0.;for(int i=-1;i<=1;i++){float r=r0+float(i),d=w-(r+.5+.30*(2.*hs(vec2(k,r+20.),W)-1.));cr=max(cr,(.50+.50*hs(vec2(k,r+60.),W))*exp(-d*d*66.));}
 float lr=exp(-dl*dl*78.)*(.78+.22*no(vec2(nk*3.7,T*7.),W)),h=1.-(1.-lr)*(1.-.88*cr),fb=no(vec2(u.x*150.,T*15.),vec2(150.,999.))-.5,po=no(vec2(u.x*250.,T*170.),vec2(250.,999.))-.5,so=no(vec2(u.x*22.,T*17.),vec2(22.,999.));
 float v2=vein(no(vec2(u.x*44.,T*30.),vec2(44.,999.)),7.)*(1.-h),z=.16+.70*h+.13*so+.15*v2+.055*fb+.035*po;
 return vec2(mix(.36+.05*fb+.10*so,z,.06+.94*tip),.08+.74*mix(.42,h,.12+.88*tip)+.20*v2+.16*fb+.10*po+.42*(fbm(vec2(u.x*5.,T*5.),vec2(5.,999.))-.46)+.10*so);`, .024, .031);
const shell = skin(std({ normalMap: nutSkin, roughness: .84, envMapIntensity: 1.08 }), 0x9d7040, 0xefcf9b);
const spray = (geo, mat, n, put) => { const m = new THREE.InstancedMesh(geo, mat, n), L = Array.from({ length: n }, (_, i) => put(i)); m.frustumCulled = false; m.userData.L = L; return m; };
const M4 = new THREE.Matrix4(), QU = new THREE.Quaternion(), EU = new THREE.Euler(0, 0, 0, 'ZYX'), S3 = V(), P3 = V();
const setAt = (m, i, x, y, z, rx, ry, rz, s) => { EU.set(rx, ry, rz); M4.compose(P3.set(x, y, z), QU.setFromEuler(EU), S3.setScalar(s)); m.setMatrixAt(i, M4); };

/* clear and frosted glass: see-through in the middle, bright at the edges */
const crystal = (color, lo, hi, o = {}) => edgeAlpha(phy({ color, roughness: .12, envMapIntensity: 1.5, clearcoat: 1, clearcoatRoughness: .05, ...o }), lo, hi, 1.4);
/* a surface projected from three sides, for rough shapes without a flat map (soil, fried crust, pressed cake) */
const CODE3 = `float h3(ivec3 p){uint n=uint(p.x*73856093^p.y*19349663^p.z*83492791);n^=n>>13;n*=1274126177u;n^=n>>16;return float(n>>8)/16777215.;}
float vn(vec3 x){ivec3 i=ivec3(floor(x));vec3 f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+ivec3(1,0,0)),f.x),mix(h3(i+ivec3(0,1,0)),h3(i+ivec3(1,1,0)),f.x),f.y),mix(mix(h3(i+ivec3(0,0,1)),h3(i+ivec3(1,0,1)),f.x),mix(h3(i+ivec3(0,1,1)),h3(i+ivec3(1,1,1)),f.x),f.y),f.z);}`;
const threeWay = (m, tex, scale, colour, name) => { m.onBeforeCompile = (s) => { s.uniforms.uC = { value: tex };
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP,vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position;vO=normal;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vP,vO;uniform sampler2D uC;uniform mat3 normalMatrix;${CODE3}`)
    .replace('#include <color_fragment>', `#include <color_fragment>\nvec3 oN=normalize(vO),w3=pow(abs(oN),vec3(5.));w3/=w3.x+w3.y+w3.z;vec3 p3=vP*${scale.toFixed(3)};vec4 cx=texture2D(uC,p3.zy),cy=texture2D(uC,p3.xz+.37),cz=texture2D(uC,p3.xy+.71);float sh=dot(vec3(cx.a,cy.a,cz.a),w3);${colour}`)
    .replace('#include <normal_fragment_maps>', `vec3 tx=cx.xyz*2.-1.,ty=cy.xyz*2.-1.,tz=cz.xyz*2.-1.;tx=vec3(tx.xy+oN.zy,abs(tx.z)*oN.x);ty=vec3(ty.xy+oN.xz,abs(ty.z)*oN.y);tz=vec3(tz.xy+oN.xy,abs(tz.z)*oN.z);normal=normalize(normalMatrix*normalize(tx.zyx*w3.x+ty.xzy*w3.y+tz.xyz*w3.z));`); }; m.customProgramCacheKey = () => 'three' + name; return m; };
const crustSkin = bake(1024, `vec2 W=vec2(10.),q=u*10.+1.5*(vec2(fbm(u*10.,W),fbm(u*10.+5.3,W))-.5),c=cell(q,W),e=cell(q*2.3+3.1,vec2(23.));float b=fbm(u*6.,vec2(6.)),f=fbm(u*30.,vec2(30.))-.5,cr=smoothstep(.0,.42,c.y-c.x),r2=smoothstep(.0,.5,e.y-e.x),h=.12+.17*cr+.10*r2+.72*(b-.25)+.40*f;return vec2(h,.16+.95*(h-.15)+.30*f-.10*(1.-cr));`, .042, .042);
/* a groundnut kernel: wrinkled skin, a little pointed at one end */
const kernSkin = bake(1024, `float T=u.y,wr=no(vec2(u.x*7.,T*3.),vec2(7.,999.))-.5,a=no(vec2(u.x*38.+wr*2.6,T*3.2),vec2(38.,999.)),v1=vein(a,9.),b=no(vec2(u.x*105.+wr*5.,T*8.),vec2(105.,999.))-.5,c=no(vec2(u.x*280.,T*90.),vec2(280.,999.))-.5,l=fbm(vec2(u.x*4.,T*3.),vec2(4.,999.))-.5;return vec2(.55+.22*(a-.5)+.20*b-.26*v1+.06*c,.52+.75*l+.30*b-.42*v1+.12*c);`, .0075, .012), kernMat = skin(phy({ normalMap: kernSkin, roughness: .46, clearcoat: .22, clearcoatRoughness: .34, envMapIntensity: 1 }), 0x84371f, 0xcf7a52);
const kernel = (nu, nv) => { const g = new THREE.SphereGeometry(1, nu, nv).rotateZ(PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = 1 + .018 * sin(9 * Math.atan2(z, y)) * (1 - x * x) - .06 * exp(-((x - .95) ** 2) / .03); p.setXYZ(i, x * r, y * r, z * r); } g.computeVertexNormals(); return g; };
const steel = std({ color: 0xe2e6ea, metalness: 1, roughness: .19, envMapIntensity: 1.35 });
const lane = (K, t) => { let i = 0; while (i < K.length - 2 && t > K[i + 1][0]) i++; const a = K[i], b = K[i + 1]; return [a, b, ss(a[0], b[0], t)]; };
export { models, part, THREE, site, root, canvas, PI, sin, cos, min, max, abs, floor, pow, exp, sqrt, hypot, TAU, clamp, mix, ss, V, rnd, rr, calm, small, touch, digits, tNames, tMark, R, scene, cam, time, key, rim, back, bcam, bg, hex, lane, ENV, std, phy, edgeAlpha, bake, lin, skin, oil, pond, MAT, goldFace, goldSide, merged, creased, joined, pack, data, dot, glow, shade, solid, pipe, reach, nutShape, nutGeo, nutSkin, shell, spray, setAt, M4, QU, EU, S3, P3, crystal, threeWay, crustSkin, kernSkin, kernMat, kernel, steel };
