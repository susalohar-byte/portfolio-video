// Telangana's toddy tappers — cinematic 3D reel (three.js, rendered frame by frame in headless Chromium).
// Big bold headline on top, small black label box, captions word by word, slow camera moves, cross-dissolves.
import * as THREE from 'three';
export const W = 1080, H = 1920, FPS = 24;
export let DURATION = 160;
const LEAD = 0.6, GAP = 0.7, INTRO = 0.2;
let LINES = [], DUR = {}, PARTS = {}, WORDS = {}, SC = [];
export function setup(lines, dur) {
  LINES = lines; DUR = dur.dur; PARTS = dur.parts; WORDS = dur.words || {};
  let t = INTRO + LEAD;
  SC = lines.map((l, i) => { const s = { ...l, n: i + 1, v: t }; t += DUR[l.id] + GAP; return s; });
  SC.forEach((s, i) => { s.a = i ? s.v - LEAD : 0; });
  DURATION = Math.ceil((t - GAP + 1.8) * 2) / 2;
  SC.forEach((s, i) => { s.b = i + 1 < SC.length ? SC[i + 1].a : DURATION; });
}
export const voiceStarts = () => SC.map(s => ({ id: s.id, t: s.v }));
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), lerp = (a, b, u) => a + (b - a) * u;
const ss = (a, b, x) => { const u = clamp((x - a) / (b - a)); return u * u * (3 - 2 * u); };
const eo = u => 1 - Math.pow(1 - clamp(u), 3), eio = u => { u = clamp(u); return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; };
function rng(seed) { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
const bnd = s => String(s).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]);

// ---------------------------------------------------------------- renderer + shared materials
let R, OUT, G;
const loader = new THREE.TextureLoader();
const TEX = {};
export async function init(glCanvas, outCanvas) {
  R = new THREE.WebGLRenderer({ canvas: glCanvas, antialias: true, preserveDrawingBuffer: true });
  R.setPixelRatio(1); R.setSize(W, H, false);
  R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
  R.outputColorSpace = THREE.SRGBColorSpace; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.35;
  OUT = outCanvas; G = OUT.getContext('2d');
  const load = u => new Promise(r => loader.load(u, t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; r(t); }));
  [TEX.earth, TEX.clouds] = await Promise.all([load('assets/earth-blue-marble.jpg'), load('assets/clouds.png')]);
  TEX.ground = canvasTex(groundCanvas(), 6, 6); TEX.road = canvasTex(roadCanvas(), 1, 8); TEX.bark = canvasTex(barkCanvas(), 1, 6); TEX.clay = canvasTex(clayCanvas(), 2, 1);
  TEX.water = canvasTex(waterCanvas(), 4, 4); TEX.wood = canvasTex(woodCanvas(), 2, 2);
  buildScenes();
}
function canvasTex(c, rx, ry) { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
function mk(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function groundCanvas() { const [c, x] = mk(512, 512); const R = rng(3); x.fillStyle = '#5E7F33'; x.fillRect(0, 0, 512, 512); for (let i = 0; i < 9000; i++) { const g = 90 + R() * 70; x.fillStyle = `rgba(${g * 0.55 | 0},${g | 0},${g * 0.35 | 0},0.5)`; x.fillRect(R() * 512, R() * 512, 2, 3 + R() * 6); } for (let y = 0; y < 512; y += 32) { x.fillStyle = 'rgba(40,60,20,0.25)'; x.fillRect(0, y, 512, 4); } return c; }
function roadCanvas() { const [c, x] = mk(256, 1024); const R = rng(5); x.fillStyle = '#8A5A3A'; x.fillRect(0, 0, 256, 1024); for (let i = 0; i < 6000; i++) { const v = R(); x.fillStyle = v > 0.5 ? 'rgba(60,35,20,0.35)' : 'rgba(190,140,100,0.3)'; x.fillRect(R() * 256, R() * 1024, 2 + R() * 3, 2 + R() * 3); } x.fillStyle = 'rgba(70,40,25,0.4)'; x.fillRect(60, 0, 16, 1024); x.fillRect(180, 0, 16, 1024); return c; }
function barkCanvas() { const [c, x] = mk(128, 512); const R = rng(7); x.fillStyle = '#7A5A42'; x.fillRect(0, 0, 128, 512); for (let y = 0; y < 512; y += 22) { x.fillStyle = 'rgba(30,20,12,0.55)'; x.fillRect(0, y, 128, 6); x.fillStyle = 'rgba(140,110,80,0.25)'; x.fillRect(0, y + 6, 128, 3); } for (let i = 0; i < 1500; i++) { x.fillStyle = `rgba(0,0,0,${R() * 0.2})`; x.fillRect(R() * 128, R() * 512, 2, 2); } return c; }
function clayCanvas() { const [c, x] = mk(512, 256); const R = rng(9); x.fillStyle = '#A3471F'; x.fillRect(0, 0, 512, 256); for (let i = 0; i < 4000; i++) { x.fillStyle = R() > 0.5 ? `rgba(60,20,8,${R() * 0.25})` : `rgba(220,150,110,${R() * 0.18})`; x.fillRect(R() * 512, R() * 256, 2 + R() * 4, 1 + R() * 3); } for (let i = 0; i < 18; i++) { x.fillStyle = 'rgba(240,230,210,0.5)'; const xx = R() * 512; x.fillRect(xx, 0, 3 + R() * 5, 30 + R() * 60); } return c; }
function waterCanvas() { const [c, x] = mk(256, 256); x.fillStyle = '#3F7F95'; x.fillRect(0, 0, 256, 256); const R = rng(4); for (let i = 0; i < 300; i++) { x.fillStyle = 'rgba(220,240,250,0.25)'; x.fillRect(R() * 256, R() * 256, 10 + R() * 30, 2); } return c; }
function woodCanvas() { const [c, x] = mk(512, 512); x.fillStyle = '#8B6240'; x.fillRect(0, 0, 512, 512); const R = rng(6); for (let i = 0; i < 120; i++) { x.strokeStyle = `rgba(50,30,15,${0.1 + R() * 0.2})`; x.lineWidth = 1 + R() * 3; x.beginPath(); const y = R() * 512; x.moveTo(0, y); for (let xx = 0; xx < 512; xx += 32) x.lineTo(xx, y + Math.sin(xx * 0.02 + i) * 6); x.stroke(); } return c; }
const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, metalness: 0, ...o });

// ---------------------------------------------------------------- props
function palmTree(h = 12, seed = 1, o = {}) {
  const g = new THREE.Group(), R = rng(seed), lean = (R() - 0.5) * 0.12;
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.36, h, 10, 12), M(0xffffff, { map: TEX.bark }));
  trunk.position.y = h / 2; trunk.castShadow = true; g.add(trunk); g.rotation.z = lean;
  const crown = new THREE.Group(); crown.position.y = h; g.add(crown);
  const leafMat = M(0x4C8A3C, { side: THREE.DoubleSide, emissive: 0x1A3A14 }), leafMat2 = M(0x3A7331, { side: THREE.DoubleSide, emissive: 0x15301 }), dry = M(0x8A6A3C, { side: THREE.DoubleSide });
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.6, 12, 10), M(0x46803A, { emissive: 0x16300F })); core.position.y = 0.55; core.scale.set(1, 0.8, 1); crown.add(core);
  const n = o.leaves || 30;
  for (let i = 0; i < n; i++) {   // palmyra: big fan leaves radiating from the crown into a full ball
    const a = (i / n) * Math.PI * 2 * 2.618 + R() * 0.4, el = -0.35 + R() * 1.25;   // elevation: some droop, most up/out
    const d = new THREE.Vector3(Math.cos(a) * Math.cos(el), Math.sin(el), Math.sin(a) * Math.cos(el));
    const fan = new THREE.Mesh(new THREE.CircleGeometry(1.15 + R() * 0.35, 16, -1.0, 2.0), i % 3 === 0 ? leafMat2 : leafMat);
    fan.position.copy(d.clone().multiplyScalar(1.05)).add(new THREE.Vector3(0, 0.55, 0)); fan.lookAt(fan.position.clone().add(d)); fan.rotateZ(Math.PI / 2 + (R() - 0.5) * 0.6); fan.castShadow = true; crown.add(fan);
  }
  for (let i = 0; i < 6; i++) { const a = i * 1.05 + R(); const dl = new THREE.Mesh(new THREE.CircleGeometry(0.6, 10, -0.8, 1.6), dry); dl.position.set(Math.cos(a) * 0.5, -0.45, Math.sin(a) * 0.5); dl.lookAt(dl.position.clone().add(new THREE.Vector3(Math.cos(a), -1.6, Math.sin(a)))); crown.add(dl); }
  for (let i = 0; i < 6; i++) { const f = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), M(0x2A1E16)); const a = i * 1.1; f.position.set(Math.cos(a) * 0.35, -0.1, Math.sin(a) * 0.35); crown.add(f); }
  if (o.pot) { const p = clayPot(0.6); p.position.set(0.75, -1.1, 0.45); crown.add(p); const rope = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.03, 6, 20), M(0xC9A15F)); rope.rotation.x = Math.PI / 2; rope.position.y = -0.7; crown.add(rope); const tie = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.9, 4), M(0xC9A15F)); tie.position.set(0.5, -0.9, 0.3); tie.rotation.z = 0.9; crown.add(tie); }
  g.userData = { crown, h, lean };
  return g;
}
function clayPot(s = 1) {
  const pts = []; for (let i = 0; i <= 20; i++) { const u = i / 20; const r = (u < 0.85 ? Math.sin(Math.PI * (0.1 + u * 0.85)) * 0.5 + 0.08 : 0.2 + (u - 0.85) * 0.6); pts.push(new THREE.Vector2(r, u * 1.1)); }
  const g = new THREE.Group(); const m = new THREE.Mesh(new THREE.LatheGeometry(pts, 28), M(0xffffff, { map: TEX.clay, roughness: 0.95 })); m.castShadow = true; m.position.y = -0.55; g.add(m);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.04, 8, 24), M(0x7E3414)); rim.rotation.x = Math.PI / 2; rim.position.y = 0.55; g.add(rim);
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.025, 6, 32), M(0xC9A15F)); band.rotation.x = Math.PI / 2; band.position.y = 0.0; g.add(band);
  g.scale.setScalar(s); return g;
}
function tapperFig() {   // low-poly toddy tapper: head cloth, white vest, checked lungi, rope belt
  const g = new THREE.Group(), skin = M(0x8E5A36);
  const lungi = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.55, 10), M(0x2F5D8A)); lungi.position.y = 0.72; g.add(lungi);
  const vest = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.42, 4, 10), M(0xEDEAE0)); vest.position.y = 1.2; g.add(vest);
  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.035, 6, 16), M(0xC9A15F)); belt.rotation.x = Math.PI / 2; belt.position.y = 0.98; g.add(belt);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 12), skin); head.position.y = 1.6; g.add(head);
  const cloth = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.05, 6, 16), M(0xC8553D)); cloth.rotation.x = Math.PI / 2; cloth.position.y = 1.67; g.add(cloth);
  const limb = (len, r) => new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 4, 8), skin);
  const armL = limb(0.5, 0.055), armR = limb(0.5, 0.055), legL = limb(0.5, 0.07), legR = limb(0.5, 0.07);
  [armL, armR, legL, legR].forEach(m => { m.castShadow = true; g.add(m); });
  g.traverse(m => { if (m.isMesh) m.castShadow = true; });
  g.userData = { armL, armR, legL, legR };
  g.userData.pose = ph => { const k = Math.sin(ph); armL.position.set(-0.2, 1.55 + k * 0.08, 0.18); armL.rotation.set(-2.6 - k * 0.3, 0, 0.2); armR.position.set(0.2, 1.55 - k * 0.08, 0.18); armR.rotation.set(-2.6 + k * 0.3, 0, -0.2); legL.position.set(-0.13, 0.42 + k * 0.08, 0.2); legL.rotation.set(-1.0 - k * 0.3, 0, 0.3); legR.position.set(0.13, 0.42 - k * 0.08, 0.2); legR.rotation.set(-1.0 + k * 0.3, 0, -0.3); };
  g.userData.stand = () => { armL.position.set(-0.27, 1.05, 0); armL.rotation.set(0, 0, 0.12); armR.position.set(0.27, 1.05, 0); armR.rotation.set(0, 0, -0.12); legL.position.set(-0.1, 0.3, 0); legL.rotation.set(0, 0, 0); legR.position.set(0.1, 0.3, 0); legR.rotation.set(0, 0, 0); lungi.scale.y = 1.6; lungi.position.y = 0.62; };
  g.userData.pose(0); return g;
}
function batMesh() { const s = new THREE.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(-0.3, 0.3, -0.7, 0.1); s.quadraticCurveTo(-0.45, -0.05, -0.4, -0.2); s.quadraticCurveTo(-0.2, -0.05, 0, -0.14); s.quadraticCurveTo(0.2, -0.05, 0.4, -0.2); s.quadraticCurveTo(0.45, -0.05, 0.7, 0.1); s.quadraticCurveTo(0.3, 0.3, 0, 0); const m = new THREE.Mesh(new THREE.ShapeGeometry(s), new THREE.MeshBasicMaterial({ color: 0x15110E, side: THREE.DoubleSide })); return m; }
function skyTex(top, mid, bot) { const [c, x] = mk(16, 512); const g = x.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, top); g.addColorStop(0.55, mid); g.addColorStop(1, bot); x.fillStyle = g; x.fillRect(0, 0, 16, 512); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
function lights(scene, o = {}) {
  scene.add(new THREE.HemisphereLight(o.sky || 0xFFE9CF, o.gnd || 0x4A5A2A, (o.hemi ?? 0.9) * 1.3));
  const d = new THREE.DirectionalLight(o.sun || 0xFFD6A0, o.int ?? 2.2); d.position.set(...(o.pos || [-20, 18, 10])); d.castShadow = true;
  d.shadow.mapSize.set(1024, 1024); d.shadow.camera.left = -30; d.shadow.camera.right = 30; d.shadow.camera.top = 30; d.shadow.camera.bottom = -30; d.shadow.bias = -0.0005; scene.add(d); return d;
}
function landscape(scene, o = {}) {
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), M(0xffffff, { map: TEX.ground })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  if (o.road !== false) { const road = new THREE.Mesh(new THREE.PlaneGeometry(5, 300), M(0xffffff, { map: TEX.road })); road.rotation.x = -Math.PI / 2; road.position.set(0, 0.02, -100); road.receiveShadow = true; scene.add(road); }
  const R = rng(o.seed || 11); const trees = [];
  for (let i = 0; i < (o.n || 26); i++) { const side = i % 2 ? 1 : -1, z = 8 - i * 7 - R() * 3, x = side * (5 + R() * 9); const t = palmTree(10 + R() * 5, i + 3, { pot: R() > 0.6 }); t.position.set(x, 0, z); t.rotation.y = R() * 6; scene.add(t); trees.push(t); }
  for (let i = 0; i < 30; i++) { const t = palmTree(8 + R() * 6, 100 + i); t.position.set((R() - 0.5) * 160, 0, -70 - R() * 120); scene.add(t); }
  return trees;
}
function swayTrees(trees, t) { trees.forEach((tr, i) => { tr.userData.crown.rotation.z = Math.sin(t * 0.9 + i) * 0.05; tr.userData.crown.rotation.x = Math.cos(t * 0.7 + i) * 0.04; }); }

// ---------------------------------------------------------------- scenes (each: {scene, camera, update(lt, P, t)})
const S = {};
const cam = (fov = 42) => new THREE.PerspectiveCamera(fov, W / H, 0.1, 2000);
function buildScenes() {
  // S01: dawn palm grove, camera cranes up a tall palm while a tapper climbs
  { const scene = new THREE.Scene(); scene.background = skyTex('#20345A', '#E88A5A', '#F6C58C'); scene.fog = new THREE.Fog(0xF0B98A, 40, 170);
    lights(scene, { sun: 0xFFB070, int: 2.4, pos: [-30, 8, -40], sky: 0xFFC9A0, hemi: 0.75 });
    const trees = landscape(scene, { seed: 2 }); const hero = palmTree(14, 77, { pot: true }); hero.position.set(1.2, 0, -2); hero.rotation.z = 0; scene.add(hero);
    const man = tapperFig(); man.scale.setScalar(1.1); scene.add(man);
    const sun = new THREE.Mesh(new THREE.SphereGeometry(6, 24, 16), new THREE.MeshBasicMaterial({ color: 0xFFD08A, fog: false })); sun.position.set(-40, 6, -160); scene.add(sun);
    const c = cam(40);
    S.S01 = { scene, camera: c, update(lt, P, t) { swayTrees(trees, t); hero.userData.crown.rotation.z = Math.sin(t * 0.8) * 0.03;
      const u = ss(P(0) + 0.3, P(2) + 2.5, lt); man.position.set(1.2, lerp(0.2, 11.4, u), -1.62); man.userData.pose(lt * 5);
      c.position.set(lerp(5.5, 3.2, eio(lt / 10)), lerp(1.6, 12.5, eio(u)), lerp(9, 5.2, eio(lt / 10))); c.lookAt(1.2, lerp(3, 12.5, eio(u)), -2); } }; }
  // S02: earth → India → Telangana glow
  { const scene = new THREE.Scene(); scene.background = new THREE.Color(0x02040A);
    const stars = new THREE.BufferGeometry(); const R = rng(4), pos = []; for (let i = 0; i < 3000; i++) { const v = new THREE.Vector3(R() - 0.5, R() - 0.5, R() - 0.5).normalize().multiplyScalar(400); pos.push(v.x, v.y, v.z); } stars.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); scene.add(new THREE.Points(stars, new THREE.PointsMaterial({ color: 0xffffff, size: 1.2, sizeAttenuation: false })));
    const earth = new THREE.Mesh(new THREE.SphereGeometry(10, 96, 64), new THREE.MeshStandardMaterial({ map: TEX.earth, roughness: 0.9 })); scene.add(earth);
    const clouds = new THREE.Mesh(new THREE.SphereGeometry(10.08, 96, 64), new THREE.MeshStandardMaterial({ map: TEX.clouds, transparent: true, opacity: 0.7, depthWrite: false })); scene.add(clouds);
    const atm = new THREE.Mesh(new THREE.SphereGeometry(10.6, 64, 48), new THREE.ShaderMaterial({ transparent: true, side: THREE.BackSide, uniforms: {}, vertexShader: 'varying vec3 vN; void main(){ vN = normalize(normalMatrix*normal); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0);}', fragmentShader: 'varying vec3 vN; void main(){ float i = pow(0.75 - dot(vN, vec3(0,0,1.0)), 3.0); gl_FragColor = vec4(0.35,0.6,1.0,1.0)*i; }' })); scene.add(atm);
    scene.add(new THREE.AmbientLight(0x404858, 0.8)); const sunL = new THREE.DirectionalLight(0xffffff, 2.6); sunL.position.set(-30, 10, 30); scene.add(sunL);
    // Telangana outline on the sphere
    const TG = [[77.3,17.5],[77.6,18.6],[78.0,19.3],[78.8,19.9],[79.9,19.5],[80.9,18.6],[81.3,17.8],[80.4,17.0],[80.0,16.6],[79.2,16.3],[78.2,16.0],[77.6,16.6]];
    const ll = (lon, lat, r) => { const ph = (90 - lat) * Math.PI / 180, th = (lon + 180) * Math.PI / 180; return new THREE.Vector3(-r * Math.sin(ph) * Math.cos(th), r * Math.cos(ph), r * Math.sin(ph) * Math.sin(th)); };
    const shapePts = []; for (let i = 0; i < TG.length; i++) { const a = TG[i], b = TG[(i + 1) % TG.length]; for (let k = 0; k < 6; k++) { const u = k / 6; shapePts.push([lerp(a[0], b[0], u), lerp(a[1], b[1], u)]); } }
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([...shapePts, shapePts[0]].map(p => ll(p[0], p[1], 10.14))), new THREE.LineBasicMaterial({ color: 0xFF8A3D }));
    const cx = 79.2, cy = 17.9, fillGeo = new THREE.BufferGeometry(), fv = []; const C0 = ll(cx, cy, 10.12);
    for (let i = 0; i < shapePts.length; i++) { const a = ll(...shapePts[i], 10.12), b = ll(...shapePts[(i + 1) % shapePts.length], 10.12); fv.push(C0.x, C0.y, C0.z, a.x, a.y, a.z, b.x, b.y, b.z); }
    fillGeo.setAttribute('position', new THREE.Float32BufferAttribute(fv, 3)); const fill = new THREE.Mesh(fillGeo, new THREE.MeshBasicMaterial({ color: 0xFF6A2A, transparent: true, opacity: 0.0, side: THREE.DoubleSide, depthWrite: false }));
    const tg = new THREE.Group(); tg.add(fill); tg.add(line); earth.add(tg);
    const c = cam(38);
    S.S02 = { scene, camera: c, update(lt, P, t) {
      // rotate so Telangana faces the camera (quaternion), starting a little to the east, then push in
      const z = eio(clamp(lt / (P(1) + 0.5)));
      const pN = ll(79.2, 19.5, 1).normalize(); const qT = new THREE.Quaternion().setFromUnitVectors(pN, new THREE.Vector3(0, 0, 1));
      const qS = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), 1.3).multiply(qT);
      earth.quaternion.slerpQuaternions(qS, qT, z);
      clouds.quaternion.copy(earth.quaternion); clouds.rotateY(t * 0.01);
      const d = lerp(44, 21, z); c.position.set(0, 0, d); c.lookAt(0, 0, 0);
      const hi = clamp((lt - P(0) - 0.4) / 0.8); fill.material.opacity = 0.35 + 0.35 * hi * (0.75 + 0.25 * Math.sin(t * 4)); line.material.color.setHSL(0.06, 1, 0.5 + 0.15 * Math.sin(t * 4)); tg.visible = hi > 0;
      clouds.material.opacity = lerp(0.7, 0.25, z); } }; }
  // S03: close-up of the clay pot on the crown, sap drips, sunrise → fermentation bubbles
  { const scene = new THREE.Scene(); scene.background = skyTex('#1E2C4E', '#B86A55', '#F3B27E'); scene.fog = new THREE.Fog(0xD99A70, 30, 120);
    const sunD = lights(scene, { sun: 0xFFC48A, int: 2.0, pos: [-10, 4, -20] });
    const trees = landscape(scene, { seed: 7, n: 10 }); const hero = palmTree(12, 5, { pot: true, leaves: 18 }); hero.position.set(0, 0, 0); hero.rotation.z = 0; scene.add(hero);
    const drops = []; for (let i = 0; i < 4; i++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), new THREE.MeshStandardMaterial({ color: 0xF3E7C8, roughness: 0.2 })); scene.add(d); drops.push(d); }
    const bubbles = []; for (let i = 0; i < 8; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), new THREE.MeshStandardMaterial({ color: 0xF6EED8, transparent: true, opacity: 0.8 })); scene.add(b); bubbles.push(b); }
    const c = cam(30);
    S.S03 = { scene, camera: c, update(lt, P, t) { swayTrees(trees, t);
      const sunU = ss(P(2), P(2) + 3, lt); scene.background = skyTex(sunU > 0.5 ? '#3B6FA8' : '#1E2C4E', sunU > 0.5 ? '#E3A16C' : '#B86A55', '#F6C893'); sunD.position.set(-10, lerp(2, 25, sunU), -20); sunD.intensity = lerp(1.4, 2.6, sunU);
      const top = new THREE.Vector3(0.42, 12 - 0.55, 0.15);
      drops.forEach((d, i) => { const ph = (lt * 0.9 + i / 4) % 1; d.position.set(0.72, 11.45 - ph * 0.45, 0.42); d.visible = lt > P(1); });
      bubbles.forEach((b, i) => { const ph = (lt * 0.6 + i / 8) % 1; b.position.set(0.75 + Math.sin(i * 2) * 0.12, 11.0 + ph * 0.5, 0.45 + Math.cos(i * 3) * 0.12); b.visible = lt > P(2) + 1; b.material.opacity = Math.sin(ph * Math.PI) * 0.8; });
      const o = eio(clamp(lt / 6)); c.position.set(lerp(7.5, 6.0, o) + Math.sin(t * 0.3) * 0.15, lerp(8.8, 9.6, o), lerp(8.0, 6.6, o)); c.lookAt(0.75, 10.9, 0.45); } }; }
  // S04: walk down the grove road — many palms with pots
  { const scene = new THREE.Scene(); scene.background = skyTex('#5C8FC4', '#BFD9EA', '#F2E3C4'); scene.fog = new THREE.Fog(0xE3E3D3, 50, 200);
    lights(scene, { sun: 0xFFF0D0, int: 2.6, pos: [-25, 30, 15] }); const trees = landscape(scene, { seed: 4, n: 34 });
    const c = cam(42);
    S.S04 = { scene, camera: c, update(lt, P, t) { swayTrees(trees, t); const z = -lt * 2.2; c.position.set(Math.sin(t * 0.25) * 0.6, 2.2 + Math.sin(t * 1.6) * 0.05, 10 + z); c.lookAt(0, lerp(5, 7, ss(0, 4, lt)), -20 + z); } }; }
  // S05: vertigo — looking down from the crown, ground far below
  { const scene = new THREE.Scene(); scene.background = skyTex('#6A9CCB', '#CFE1EE', '#EADBC0'); scene.fog = new THREE.Fog(0xE0E2D6, 30, 160);
    lights(scene, { sun: 0xFFF2DA, int: 2.6, pos: [10, 30, 10] }); const trees = landscape(scene, { seed: 9, n: 14 }); const hero = palmTree(14, 12); scene.add(hero);
    const man = tapperFig(); man.scale.setScalar(1.1); man.position.set(0, 10.6, 0.38); scene.add(man);
    const c = cam(50);
    S.S05 = { scene, camera: c, update(lt, P, t) { swayTrees(trees, t); man.userData.pose(lt * 3);
      const slip = lt > P(1) && lt < P(1) + 1.0 ? Math.sin(lt * 50) * 0.04 : 0; man.position.y = 10.6 - (lt > P(1) ? Math.min(0.35, (lt - P(1)) * 0.8) : 0);
      const look = eio(clamp(lt / 4)); c.position.set(1.6 + slip, 13.6, 1.8); c.lookAt(lerp(0, 0.2, look), lerp(10, 0.5, look), lerp(0, 0.6, look)); c.fov = lerp(50, 58, look) + (slip ? 2 : 0); c.updateProjectionMatrix(); } }; }
  // S06: safety kit on a wooden table, then a harnessed climb
  { const scene = new THREE.Scene(); scene.background = skyTex('#E8DCC6', '#E8DCC6', '#CBB79A');
    lights(scene, { sun: 0xFFF4E0, int: 2.4, pos: [6, 12, 8], sky: 0xFFF4E6, gnd: 0x8B6240, hemi: 1.1 });
    const table = new THREE.Mesh(new THREE.BoxGeometry(10, 0.4, 7), M(0xffffff, { map: TEX.wood })); table.position.y = -0.2; table.receiveShadow = true; scene.add(table);
    const items = [];
    const rope = new THREE.Group(); for (let i = 0; i < 5; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.9 - i * 0.12, 0.07, 8, 32), M(0xC9A15F)); r.rotation.x = Math.PI / 2; r.position.y = 0.08 + i * 0.05; rope.add(r); } items.push(rope);
    const clip = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.08, 10, 30), M(0x9AA3AA, { metalness: 0.8, roughness: 0.3 })); clip.scale.set(0.7, 1.2, 1); clip.rotation.x = -1.2; items.push(clip);
    const handle = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 1.3, 4, 10), M(0xE05A2B)); handle.rotation.z = Math.PI / 2; items.push(handle);
    const bag = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.8, 0.5), M(0x3C7D78)); items.push(bag);
    const loops = new THREE.Group(); [-0.35, 0.35].forEach(x => { const l = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.07, 8, 28), M(0xC23B2E)); l.position.x = x; l.rotation.x = -1.3; loops.add(l); }); items.push(loops);
    const spots = [[-2.8, 0.5, -1.2], [0, 0.5, -1.6], [2.8, 0.4, -1.2], [-1.5, 0.45, 1.3], [1.5, 0.45, 1.3]];
    items.forEach((m, i) => { m.position.set(...spots[i]); m.traverse(o => { if (o.isMesh) o.castShadow = true; }); scene.add(m); });
    const c = cam(38);
    S.S06 = { scene, camera: c, update(lt, P, t) { items.forEach((m, i) => { const v = eo(clamp((lt - P(1) - 0.2 - i * 0.55) / 0.5)); m.visible = v > 0; m.position.y = spots[i][1] + (1 - v) * 3; m.rotation.y = t * 0.4 + i; });
      const o = eio(clamp(lt / 8)); c.position.set(Math.sin(o * 1.2) * 11, lerp(9, 7.5, o), Math.cos(o * 1.2) * 11); c.lookAt(0, 0.3, 0); } }; }
  // S07: lakeside café kiosk with bottles and a queue
  { const scene = new THREE.Scene(); scene.background = skyTex('#7FB2DC', '#D5E7F2', '#F0E4CC'); scene.fog = new THREE.Fog(0xDCE6EA, 40, 180);
    lights(scene, { sun: 0xFFF2DA, int: 2.5, pos: [-15, 25, 20] });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), M(0xD8CBB0)); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
    const lake = new THREE.Mesh(new THREE.PlaneGeometry(300, 140), M(0xffffff, { map: TEX.water, roughness: 0.2, metalness: 0.1 })); lake.rotation.x = -Math.PI / 2; lake.position.set(0, 0.03, -78); scene.add(lake);
    const kiosk = new THREE.Group(); const body = new THREE.Mesh(new THREE.BoxGeometry(6, 3, 3), M(0xF3EEE3)); body.position.y = 1.5; kiosk.add(body);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(5, 1.6, 4), M(0x3E8A4F)); roof.position.y = 3.8; roof.rotation.y = Math.PI / 4; kiosk.add(roof);
    const counter = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.3, 1.2), M(0x8B6240)); counter.position.set(0, 1.3, 1.9); kiosk.add(counter);
    for (let i = 0; i < 9; i++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.6, 12), M(0xF1E6C8, { roughness: 0.3 })); b.position.set(-2.4 + i * 0.6, 1.75, 1.9); const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.12, 8), M(0x2E7D5B)); cap.position.y = 0.36; b.add(cap); kiosk.add(b); }
    kiosk.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); scene.add(kiosk);
    const people = []; const R = rng(3); for (let i = 0; i < 6; i++) { const p = tapperFig(); p.userData.stand(); p.children[0].material = M([0xE05A2B, 0x2E5A78, 0xE3A232, 0x3C7D78, 0xC23B2E, 0x6E4C8F][i]); p.position.set(3.5 + i * 1.1, 0, 5 + R()); p.rotation.y = -Math.PI / 2; scene.add(p); people.push(p); }
    const palms = []; for (let i = 0; i < 6; i++) { const p = palmTree(9 + i % 3, 40 + i); p.position.set(-12 + i * 5, 0, -8 - (i % 2) * 4); scene.add(p); palms.push(p); }
    const c = cam(42);
    S.S07 = { scene, camera: c, update(lt, P, t) { swayTrees(palms, t); people.forEach((p, i) => { const v = clamp((lt - P(2) - i * 0.25) / 1.2); p.visible = lt > P(2) + i * 0.25; p.position.x = lerp(14, 3.5 + i * 1.1, eio(v)); });
      const o = eio(clamp(lt / 7)); c.position.set(lerp(-8, 5, o), lerp(5, 4, o), lerp(24, 19, o)); c.lookAt(1, 2, 0); } }; }
  // S08: two 3D price columns + a tiny tapper on a palm
  { const scene = new THREE.Scene(); scene.background = skyTex('#EDE5D6', '#EDE5D6', '#D8CCB6');
    lights(scene, { sun: 0xFFF4E2, int: 2.4, pos: [-6, 14, 10], sky: 0xFFF6EA, gnd: 0x9A8A70, hemi: 1.1 });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), M(0xE3D8C4)); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
    const colA = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1, 1.6), M(0xE05A2B)), colB = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1, 1.6), M(0x56794A));
    colA.position.x = -1.2; colB.position.x = 1.2; [colA, colB].forEach(m => { m.castShadow = true; scene.add(m); });
    const bottle = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.4, 1.8, 16), M(0xF1E6C8, { roughness: 0.3 })); bottle.position.set(-4.2, 0.9, 0.5); bottle.castShadow = true; scene.add(bottle);
    const palm = palmTree(7, 9); palm.position.set(4.6, 0, -1.5); scene.add(palm); const man = tapperFig(); man.scale.setScalar(0.55); man.position.set(4.6, 4.2, -1.3); scene.add(man);
    const c = cam(40);
    S.S08 = { scene, camera: c, update(lt, P, t) { const a = eo(clamp((lt - P(0) - 1.2) / 1.2)), b = eo(clamp((lt - P(1) - 0.3) / 1.2)); colA.scale.y = Math.max(0.001, 6 * a); colA.position.y = 3 * a; colB.scale.y = Math.max(0.001, 3.2 * b); colB.position.y = 1.6 * b;
      bottle.visible = lt < P(2) + 0.5; palm.visible = man.visible = lt > P(2); man.userData.pose(lt * 4); palm.userData.crown.rotation.z = Math.sin(t) * 0.04;
      const o = eio(clamp(lt / 8)); c.position.set(lerp(-3, 2, o), lerp(4, 5, o), 13); c.lookAt(0, 2.6, 0); } }; }
  // S09: night, bats circle the pot; a net cover appears
  { const scene = new THREE.Scene(); scene.background = skyTex('#05070F', '#16213E', '#2B3557'); scene.fog = new THREE.Fog(0x1A2240, 30, 120);
    scene.add(new THREE.HemisphereLight(0x5A6FA8, 0x1A1F2A, 0.7)); const moon = new THREE.DirectionalLight(0xBFD0FF, 1.4); moon.position.set(10, 20, 10); scene.add(moon);
    const moonM = new THREE.Mesh(new THREE.SphereGeometry(2.4, 24, 16), new THREE.MeshBasicMaterial({ color: 0xF4F0DC, fog: false })); moonM.position.set(18, 26, -60); scene.add(moonM);
    const trees = landscape(scene, { seed: 12, n: 10 }); const hero = palmTree(12, 21, { pot: true, leaves: 18 }); scene.add(hero);
    const net = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xE8E1D2, wireframe: true })); net.position.set(0.75, 10.95, 0.45); scene.add(net);
    const bats = []; for (let i = 0; i < 4; i++) { const b = batMesh(); b.scale.setScalar(0.5); scene.add(b); bats.push(b); }
    const c = cam(32);
    S.S09 = { scene, camera: c, update(lt, P, t) { swayTrees(trees, t); bats.forEach((b, i) => { const a = t * (0.9 + i * 0.15) + i * 1.7; b.position.set(0.75 + Math.cos(a) * (1.4 + i * 0.3), 11.2 + Math.sin(a * 1.3) * 0.4, 0.45 + Math.sin(a) * (1.4 + i * 0.3)); b.lookAt(b.position.x + Math.cos(a + 1.57), b.position.y, b.position.z + Math.sin(a + 1.57)); b.scale.y = 0.5 * (0.6 + 0.4 * Math.abs(Math.sin(t * 14 + i))); });
      net.visible = lt > P(1) + 0.4; net.scale.setScalar(eo(clamp((lt - P(1) - 0.4) / 0.6)) || 0.001);
      const o = eio(clamp(lt / 8)); c.position.set(lerp(7.5, 6.2, o), lerp(9.2, 10.2, o), lerp(8.0, 6.8, o)); c.lookAt(0.75, 10.9, 0.45); } }; }
  // S10: wide dawn silhouettes, camera pulls back and rises
  { const scene = new THREE.Scene(); scene.background = skyTex('#2A3B66', '#E58B57', '#F9CF95'); scene.fog = new THREE.Fog(0xF0A87A, 30, 160);
    lights(scene, { sun: 0xFFB070, int: 2.2, pos: [-30, 6, -40], sky: 0xFFC9A0, hemi: 0.7 }); const trees = landscape(scene, { seed: 31, n: 22 });
    const sun = new THREE.Mesh(new THREE.SphereGeometry(7, 24, 16), new THREE.MeshBasicMaterial({ color: 0xFFD28A, fog: false })); sun.position.set(0, 5, -170); scene.add(sun);
    const c = cam(44);
    S.S10 = { scene, camera: c, update(lt, P, t) { swayTrees(trees, t); const o = eio(clamp(lt / 10)); c.position.set(0, lerp(2, 9, o), lerp(4, 18, o)); c.lookAt(0, lerp(6, 5, o), -60); } }; }
  S.INTRO = S.S01;
}

// ---------------------------------------------------------------- 2D overlay: headline, label box, captions, grain
const FN = { head: px => `800 ${px}px AnekB`, cap: px => `800 ${px}px AnekB`, lab: px => `700 ${px}px AnekB`, num: px => `700 ${px}px Oswald` };
const LABEL = { S01: 'নিচে জাল নেই', S02: '≈ ৩ লাখ মানুষ', S03: 'নীরা → তাড়ি', S04: '৩–৪ লিটার / গাছ / দিন', S05: 'বিমা ₹৫ লাখ', S06: 'সেফটি কিট · ২০২৪', S07: '৮ দিনে ৪,০০০+ লিটার', S08: '₹৩০০ বনাম ₹১৬০', S09: 'নিপা সন্দেহ', S10: 'ভোর চারটের ঝুঁকি' };
const HEAD = { S01: 'তেলেঙ্গানা', S02: 'তেলেঙ্গানা', S03: 'নীরা', S04: '₹১০০ / লিটার', S05: '৪০ ফুট', S06: 'রক্ষা কবচম', S07: 'নীরা ক্যাফে', S08: 'কার পকেটে?', S09: 'নতুন ভয়', S10: 'পরের বার…' };
function txtOut(s, x, y, font, fill, align = 'center', lw = 10) { G.font = font; G.textAlign = align; G.lineJoin = 'round'; G.strokeStyle = 'rgba(0,0,0,0.55)'; G.lineWidth = lw; G.strokeText(s, x, y); G.fillStyle = fill; G.fillText(s, x, y); G.textAlign = 'left'; }
function headline(sc, lt, a) {
  if (a <= 0) return; const h = HEAD[sc.id] || sc.title; const u = eo(clamp(lt / 0.5));
  G.save(); G.globalAlpha = a * u; G.shadowColor = 'rgba(0,0,0,0.45)'; G.shadowBlur = 24; G.shadowOffsetY = 8;
  G.font = FN.head(150); let px = 150; while (G.measureText(h).width > 960 && px > 70) { px -= 6; G.font = FN.head(px); }
  G.translate(540, 330 + (1 - u) * 30); G.scale(lerp(1.08, 1, u), lerp(1.08, 1, u)); G.fillStyle = '#F7F4EC'; G.textAlign = 'center'; G.fillText(h, 0, 0); G.restore();
  const lab = LABEL[sc.id]; if (!lab) return; const lu = eo(clamp((lt - 0.5) / 0.4)); if (lu <= 0) return;
  G.save(); G.globalAlpha = a * lu; G.font = FN.lab(44); const w = G.measureText(lab).width + 44; G.fillStyle = '#111'; G.fillRect(540 - w / 2, 372, w * lu, 64); G.fillStyle = '#F5F1E8'; G.textAlign = 'center'; G.fillText(lab, 540, 418); G.restore();
}
function wrapWords(words, maxW) { const out = []; let cur = []; let w = 0; G.font = FN.cap(56); const sp = G.measureText(' ').width; for (const wd of words) { const ww = G.measureText(wd.s).width; if (cur.length && (w + sp + ww > maxW || cur.length >= 4)) { out.push(cur); cur = []; w = 0; } cur.push({ ...wd, w: ww }); w += (cur.length > 1 ? sp : 0) + ww; } if (cur.length) out.push(cur); return out; }
function captions(sc, t, a) {
  const offs = PARTS[sc.id]; if (!offs || a <= 0) return;
  let k = -1; offs.forEach((o, i) => { if (t >= sc.v + o - 0.1) k = i; }); if (k < 0) return;
  const p0 = sc.v + offs[k], p1 = sc.v + (k + 1 < offs.length ? offs[k + 1] - 0.25 : DUR[sc.id]);
  const ws = sc.parts[k].split(' '), wl = WORDS[sc.id] && WORDS[sc.id][k], tot = ws.reduce((s, w) => s + w.length + 2, 0); let acc = 0;
  const words = ws.map((s, i) => { const tt = wl && wl[i] != null ? sc.v + wl[i] : p0 + (p1 - p0) * acc / tot; acc += s.length + 2; return { s, t: tt }; });
  const lines = wrapWords(words, 900); let li = 0; lines.forEach((l, i) => { if (t >= l[0].t - 0.05) li = i; });
  const line = lines[li]; G.font = FN.cap(56); const sp = G.measureText(' ').width; const tw = line.reduce((s, w, i) => s + w.w + (i ? sp : 0), 0);
  let x = 540 - tw / 2; const y = 1420;
  G.save(); G.globalAlpha = a;
  line.forEach((w, i) => { if (i) x += sp; const on = t >= w.t, cur = on && (i + 1 >= line.length || t < line[i + 1].t); const pu = eo(clamp((t - w.t) / 0.15));
    if (on) { G.save(); G.translate(x + w.w / 2, y); const k2 = lerp(0.8, 1, pu); G.scale(k2, k2); G.globalAlpha *= clamp(pu * 2); txtOut(w.s, 0, 0, FN.cap(56), cur ? '#FFD54A' : '#FFFFFF', 'center', 12); G.restore(); } x += w.w; });
  G.restore();
}
let GRAIN = null;
function grainVignette(t) {
  if (!GRAIN) { const [c, x] = mk(256, 256); const im = x.createImageData(256, 256), R = rng(7); for (let i = 0; i < im.data.length; i += 4) { const v = 128 + (R() - 0.5) * 70; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; } x.putImageData(im, 0, 0); GRAIN = c; }
  G.save(); G.globalCompositeOperation = 'overlay'; G.globalAlpha = 0.12; const p = G.createPattern(GRAIN, 'repeat'); p.setTransform(new DOMMatrix().translate(-Math.floor((t * 24 * 37) % 256), -Math.floor((t * 24 * 53) % 256))); G.fillStyle = p; G.fillRect(0, 0, W, H); G.restore();
  const v = G.createRadialGradient(540, 960, 500, 540, 960, 1150); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.45)'); G.fillStyle = v; G.fillRect(0, 0, W, H);
  const top = G.createLinearGradient(0, 0, 0, 560); top.addColorStop(0, 'rgba(0,0,0,0.45)'); top.addColorStop(1, 'rgba(0,0,0,0)'); G.fillStyle = top; G.fillRect(0, 0, W, 560);
  const bot = G.createLinearGradient(0, 1250, 0, 1920); bot.addColorStop(0, 'rgba(0,0,0,0)'); bot.addColorStop(1, 'rgba(0,0,0,0.5)'); G.fillStyle = bot; G.fillRect(0, 1250, W, 670);
}

// ---------------------------------------------------------------- frame
let TMP = null;
function renderScene(si, t) {
  const sc = SC[si], lt = t - sc.a, P = k => LEAD + (PARTS[sc.id][Math.min(k, PARTS[sc.id].length - 1)] ?? 0);
  const s = S[sc.id]; s.update(lt, P, t); R.render(s.scene, s.camera);
}
const TR = 0.6;
export function draw(t) {
  let si = 0; SC.forEach((s, i) => { if (t >= s.a) si = i; });
  const sc = SC[si], lt = t - sc.a, u = si ? eio(clamp(lt / TR)) : 1;
  if (!TMP) TMP = document.createElement('canvas'), TMP.width = W, TMP.height = H;
  if (u < 1) { renderScene(si - 1, t); TMP.getContext('2d').drawImage(R.domElement, 0, 0); }
  renderScene(si, t);
  G.globalAlpha = 1; G.fillStyle = '#000'; G.fillRect(0, 0, W, H);
  if (u < 1) { G.drawImage(TMP, 0, 0); G.globalAlpha = u; }
  G.drawImage(R.domElement, 0, 0); G.globalAlpha = 1;
  grainVignette(t);
  if (u < 1) { const p = SC[si - 1]; headline(p, t - p.a, 1 - u); captions(p, t, 1 - u); }
  headline(sc, lt, u); captions(sc, t, u);
  const fade = Math.max(1 - ss(0, 0.25, t), ss(DURATION - 0.8, DURATION, t)); if (fade > 0) { G.fillStyle = `rgba(0,0,0,${fade})`; G.fillRect(0, 0, W, H); }
}
export function thumb() {
  const sc = SC[0]; S.S01.update(14, k => LEAD + PARTS[sc.id][Math.min(k, PARTS[sc.id].length - 1)], 3); R.render(S.S01.scene, S.S01.camera);
  G.drawImage(R.domElement, 0, 0); grainVignette(0);
  G.save(); G.shadowColor = 'rgba(0,0,0,0.5)'; G.shadowBlur = 30; G.fillStyle = '#F7F4EC'; G.textAlign = 'center'; G.font = FN.head(150); G.fillText('তেলেঙ্গানা', 540, 360); G.restore();
  G.font = FN.lab(48); const lab = 'রোজ ৪০ ফুট উপরে'; const w = G.measureText(lab).width + 48; G.fillStyle = '#111'; G.fillRect(540 - w / 2, 410, w, 70); G.fillStyle = '#F5F1E8'; G.textAlign = 'center'; G.fillText(lab, 540, 460); G.textAlign = 'left';
}
export function events() { return SC.map(s => ({ t: s.a + 0.05, k: 'whoosh' })); }
