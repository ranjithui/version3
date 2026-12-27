/** Cut-away 3D models of the five stays, built from simple shapes. Colours and furniture follow the real photos;
    the arrangement is an illustration, not a survey. Draws only while something moves. */
import { WebGLRenderer, Scene, Group, OrthographicCamera, Mesh, BoxGeometry, CylinderGeometry, PlaneGeometry, MeshStandardMaterial, MeshBasicMaterial, DirectionalLight, HemisphereLight, CanvasTexture, RepeatWrapping, SRGBColorSpace, NeutralToneMapping, PCFShadowMap, PMREMGenerator, Vector3, Box3 } from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const Q = Math.PI / 2, HIGH = 2.45, LOW = 1.25, CURB = 0.22, T = 0.14;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), out = (x) => 1 - (1 - clamp(x)) ** 3;

/* ---- materials ---- */
const std = (color, roughness = 0.8, more = {}) => new MeshStandardMaterial({ color, roughness, ...more });
function drawn(w, h, paint, rx = 1, ry = 1) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; paint(c.getContext('2d'), w, h);
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.wrapS = t.wrapT = RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8; return t;
}
const makeMats = () => ({
  wall: std(0xf6f1e6, 0.95), cap: std(0xffffff, 0.9), slab: std(0xe9e1d2, 0.9), white: std(0xffffff, 0.75), linen: std(0xfbfaf7, 0.92),
  wood: std(0x9a5a33, 0.55), honey: std(0xb9783f, 0.55), maroon: std(0x6f1d22, 0.45), red: std(0xa31c2c, 0.85), pad: std(0xb3a08a, 0.9), padDark: std(0x5a2028, 0.85),
  black: std(0x26231f, 0.5), leather: std(0x2d2a28, 0.42), granite: std(0x25282a, 0.25), cream: std(0xf0dccb, 0.6), steel: std(0xc9ccca, 0.3, { metalness: 0.7 }), rust: std(0xa8402f, 0.85),
  green: std(0x1d6b45, 0.5), door: std(0x4a2a1c, 0.6), glass: std(0xdff0f4, 0.1, { transparent: true, opacity: 0.35 }), sky: new MeshBasicMaterial({ color: 0xfdf6e3 }), tile: std(0xd9e3e2, 0.35),
  gold: std(0xd9a65a, 0.8), wine: std(0x7a2329, 0.85), mirror: std(0xe6eef0, 0.08, { metalness: 0.6 }),
  runner: std(0xffffff, 0.95, { map: drawn(64, 64, (x) => { x.fillStyle = '#5b2a2a'; x.fillRect(0, 0, 64, 64); x.strokeStyle = '#e9dcc6'; x.lineWidth = 5; for (const [a, b] of [[16, 16], [48, 48], [16, 48], [48, 16]]) { x.beginPath(); x.arc(a, b, 9, 0, 7); x.stroke(); } }, 4, 2) }),
  runnerBlue: std(0xffffff, 0.95, { map: drawn(64, 64, (x) => { x.fillStyle = '#f3f3f0'; x.fillRect(0, 0, 64, 64); x.strokeStyle = '#3a4a63'; x.lineWidth = 6; for (const k of [0, 32]) { x.beginPath(); x.moveTo(k, 32); x.lineTo(k + 16, 8); x.lineTo(k + 32, 32); x.lineTo(k + 16, 56); x.closePath(); x.stroke(); } }, 4, 2) }),
  runnerMauve: std(0x8a5a62, 0.95),
});
const floorTex = () => drawn(256, 256, (x) => { x.fillStyle = '#efe6d5'; x.fillRect(0, 0, 256, 256); x.fillStyle = '#f3ebdc'; x.fillRect(0, 0, 128, 128); x.fillRect(128, 128, 128, 128); x.strokeStyle = '#dccfb8'; x.lineWidth = 2; x.strokeRect(0, 0, 128, 128); x.strokeRect(128, 128, 128, 128); x.strokeRect(0, 0, 256, 256); });

export async function createPlan(root, calm) {
  const canvas = root.querySelector('canvas');
  const gl = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
  gl.outputColorSpace = SRGBColorSpace; gl.toneMapping = NeutralToneMapping; gl.toneMappingExposure = 1.02;
  gl.shadowMap.enabled = true; gl.shadowMap.type = PCFShadowMap; gl.shadowMap.autoUpdate = false;
  const M = makeMats(), scene = new Scene(), cam = new OrthographicCamera(-1, 1, 1, -1, 0.1, 80), pivot = new Group(); scene.add(pivot);
  const pm = new PMREMGenerator(gl); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.38; pm.dispose();
  scene.add(new HemisphereLight(0xffffff, 0xd9c8ae, 0.7));
  const sun = new DirectionalLight(0xffecd2, 3.1); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 5; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
  Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 40 }); scene.add(sun, sun.target); sun.position.set(-7.5, 12, 4.5);

  /* ---- shapes; every one stands on y, centred on x and z ---- */
  const add = (g, geo, mat, x, y, z) => { const m = new Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; g.add(m); return m; };
  const box = (g, m, w, h, d, x = 0, y = 0, z = 0) => add(g, new BoxGeometry(w, h, d), m, x, y + h / 2, z);
  const soft = (g, m, w, h, d, x = 0, y = 0, z = 0, r = 0.06) => add(g, new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.1, h / 2.1, d / 2.1)), m, x, y + h / 2, z);
  const rod = (g, m, r, h, x = 0, y = 0, z = 0, r2 = r) => add(g, new CylinderGeometry(r2, r, h, 28), m, x, y + h / 2, z);

  /* furniture faces +z; its back, or the head of a cot, is at -z */
  const cot = (g, { w = 0.95, head = M.wood, pad, runner }) => {
    const L = 2; soft(g, M.wood, w + 0.06, 0.3, L, 0, 0.03, 0, 0.04); soft(g, M.linen, w, 0.24, L - 0.06, 0, 0.3, 0.02, 0.09);
    if (w > 1.3) { soft(g, M.linen, w + 0.12, 0.17, 1.4, 0, 0.41, 0.33, 0.08); soft(g, M.linen, w + 0.13, 0.26, 1.36, 0, 0.24, 0.35, 0.05); }
    for (const x of w > 1.3 ? [-w / 4, w / 4] : [0]) soft(g, M.white, w > 1.3 ? 0.68 : 0.62, 0.15, 0.38, x, 0.52, -0.7, 0.07);
    soft(g, head, w + 0.08, pad ? 0.8 : 0.86, 0.08, 0, 0.1, -L / 2 - 0.03, 0.04); if (pad) soft(g, pad, w + 0.08, 0.42, 0.13, 0, 0.88, -L / 2 - 0.02, 0.05);
    if (runner) soft(g, runner, w + 0.03, 0.05, 0.5, 0, 0.52, 0.62, 0.02);
  };
  const sofa = (g, w = 1.5) => { const n = Math.round(w / 0.7); soft(g, M.leather, w + 0.3, 0.24, 0.85, 0, 0.06, 0, 0.06); soft(g, M.leather, w + 0.3, 0.8, 0.24, 0, 0.08, -0.36, 0.1); for (const s of [-1, 1]) soft(g, M.leather, 0.2, 0.56, 0.86, s * (w / 2 + 0.08), 0.06, 0, 0.08); for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * (w / n); soft(g, M.leather, w / n - 0.03, 0.17, 0.62, x, 0.29, 0.08, 0.07); soft(g, M.leather, w / n - 0.05, 0.42, 0.17, x, 0.44, -0.2, 0.07); } };
  const lounge = (g) => { for (const x of [-0.31, 0.31]) { soft(g, M.leather, 0.58, 0.38, 0.62, x, 0.04, 0.04, 0.09); soft(g, M.leather, 0.58, 0.55, 0.18, x, 0.32, -0.25, 0.08); } };
  const armchair = (g) => { for (const x of [-0.27, 0.27]) { for (const z of [-0.26, 0.26]) box(g, M.honey, 0.05, 0.52, 0.05, x, 0, z); box(g, M.honey, 0.07, 0.04, 0.6, x, 0.52, 0); } soft(g, M.rust, 0.48, 0.13, 0.5, 0, 0.3, 0.02, 0.05); soft(g, M.rust, 0.48, 0.48, 0.12, 0, 0.42, -0.24, 0.05); };
  const wardrobe = (g, w = 0.95, h = 1.95) => { box(g, M.maroon, w, h, 0.5); box(g, M.honey, w + 0.05, 0.05, 0.54, 0, h, 0); box(g, M.honey, 0.015, h - 0.1, 0.01, 0, 0.05, 0.255); for (const s of [-1, 1]) box(g, M.steel, 0.02, 0.2, 0.03, s * 0.06, h * 0.5, 0.265); };
  const dining = (g) => { rod(g, M.wood, 0.1, 0.66); rod(g, M.linen, 0.7, 0.05, 0, 0.68, 0, 0.66); rod(g, M.linen, 0.74, 0.2, 0, 0.5, 0, 0.67); rod(g, M.red, 0.05, 0.09, 0, 0.73, 0, 0.07); for (let i = 0; i < 4; i++) { const c = new Group(); c.rotation.y = i * Q + Q / 2; box(c, M.maroon, 0.42, 0.07, 0.42, 0, 0.4, -0.98); box(c, M.maroon, 0.42, 0.55, 0.05, 0, 0.45, -1.17); for (const x of [-0.18, 0.18]) for (const z of [-1.16, -0.8]) box(c, M.maroon, 0.05, 0.4, 0.05, x, 0, z); g.add(c); } };
  const coffee = (g) => { box(g, M.honey, 0.85, 0.05, 0.5, 0, 0.36, 0); box(g, M.honey, 0.75, 0.03, 0.42, 0, 0.14, 0); for (const x of [-0.38, 0.38]) for (const z of [-0.2, 0.2]) box(g, M.honey, 0.05, 0.36, 0.05, x, 0, z); };
  const stool = (g) => { rod(g, M.maroon, 0.27, 0.04, 0, 0.46, 0); for (const [x, z] of [[-0.16, -0.16], [0.16, -0.16], [-0.16, 0.16], [0.16, 0.16]]) box(g, M.honey, 0.04, 0.46, 0.04, x, 0, z); };
  const chest = (g) => { box(g, M.maroon, 1.1, 0.7, 0.42); box(g, M.honey, 1.14, 0.04, 0.46, 0, 0.7, 0); };
  const tv = (g, y = 1.25) => { box(g, M.black, 0.85, 0.5, 0.05, 0, y, 0); };
  const desk = (g, top) => { box(g, top, 1.1, 0.05, 0.42, 0, 0.7, 0); for (const s of [-1, 1]) box(g, M.honey, 0.07, 0.7, 0.4, s * 0.5, 0, 0); box(g, M.honey, 1, 0.1, 0.03, 0, 0.58, 0.17); box(g, M.black, 0.46, 0.68, 0.03, 0.2, 0.75, -0.14); box(g, M.mirror, 0.39, 0.61, 0.012, 0.2, 0.785, -0.12); };
  const kitchen = (g, w) => { box(g, M.cream, w, 0.82, 0.58); box(g, M.granite, w + 0.04, 0.05, 0.62, 0, 0.82, 0); for (let i = 1; i < 5; i++) box(g, M.wood, 0.015, 0.7, 0.01, -w / 2 + (i * w) / 5, 0.06, 0.295); box(g, M.tile, w, 0.5, 0.02, 0, 0.87, -0.29); box(g, M.black, 0.6, 0.03, 0.4, -0.3, 0.87, 0.02); for (const x of [-0.43, -0.17]) rod(g, M.steel, 0.08, 0.03, x, 0.9, 0.02); box(g, M.steel, 0.6, 0.1, 0.42, -0.3, 1.55, -0.08); box(g, M.steel, 0.2, 0.7, 0.2, -0.3, 1.65, -0.18); box(g, M.steel, 0.5, 0.02, 0.36, 0.55, 0.865, 0.02); };
  const micro = (g) => { box(g, M.black, 0.46, 0.27, 0.34, 0, 0.87, 0); };
  const fridge = (g) => { soft(g, M.maroon, 0.6, 1.4, 0.58, 0, 0, 0, 0.05); box(g, M.steel, 0.02, 0.4, 0.03, 0.22, 0.75, 0.3); };
  const bath = (g) => { soft(g, M.white, 0.38, 0.36, 0.5, -0.35, 0, 0.1, 0.14); soft(g, M.white, 0.42, 0.42, 0.16, -0.35, 0.34, -0.2, 0.05); soft(g, M.white, 0.46, 0.14, 0.36, 0.4, 0.68, -0.1, 0.06); box(g, M.white, 0.12, 0.68, 0.12, 0.4, 0, -0.14); };
  const curtain = (g, w, h = 1.15, y = 1) => { box(g, M.sky, w * 0.94, h * 0.9, 0.02, 0, y + 0.06, -0.015); const n = Math.round(w / 0.1); for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * (w / n), gold = Math.abs(i - (n - 1) / 2) < n / 5; const c = rod(g, gold ? M.gold : M.wine, 0.055, h, x, y, 0.06); c.scale.z = 0.7; } const r = rod(g, M.black, 0.018, w + 0.2, 0, 0, 0.09); r.rotation.z = Q; r.position.set(0, y + h + 0.02, 0.09); };
  const door = (g) => { box(g, M.honey, 0.95, 2.08, 0.05); box(g, M.door, 0.83, 2, 0.07); rod(g, M.steel, 0.025, 0.12, 0.32, 0.95, 0.07).rotation.x = Q; };
  const picture = (g) => { box(g, M.black, 0.75, 0.42, 0.04, 0, 1.62, 0); box(g, M.pad, 0.6, 0.28, 0.045, 0, 1.69, 0.002); };
  const rail = (g, w) => { box(g, M.glass, w, 0.68, 0.03, 0, 0.12, 0); box(g, M.black, w, 0.05, 0.06, 0, 0.84, 0); for (let i = 0; i <= Math.round(w); i++) box(g, M.black, 0.04, 0.84, 0.04, -w / 2 + (i * w) / Math.round(w), 0, 0); };

  /* ---- a model: floors and walls, then furniture that arrives one piece at a time ---- */
  function model(W, D) {
    const g = new Group(), parts = [], walls = new Group(), zones = {}; g.add(walls); g.position.set(-W / 2, 0, -D / 2);
    const put = (fn, x, z, turn = 0, ...a) => { const p = new Group(); p.position.set(x, 0, z); p.rotation.y = turn; fn(p, ...a); g.add(p); parts.push(p); };
    const floor = (x, z, w, d, m) => { box(g, M.slab, w + T * 2, 0.26, d + T * 2, x + w / 2, -0.28, z + d / 2); const t = floorTex(); t.repeat.set(w / 2, d / 2); const f = box(g, m || std(0xffffff, 0.32, { map: t }), w, 0.02, d, x + w / 2, -0.02, z + d / 2); f.castShadow = false; };
    const wall = (x1, z1, x2, z2, h) => { const lx = Math.abs(x2 - x1) + T, lz = Math.abs(z2 - z1) + T, x = (x1 + x2) / 2, z = (z1 + z2) / 2; box(walls, M.wall, lx, h, lz, x, 0, z); const c = box(walls, M.cap, lx + 0.01, 0.03, lz + 0.01, x, h, z); c.castShadow = false; };
    const zone = (key, x, z, w, d, lx, lz, ly = 1.2) => { const m = new Mesh(new PlaneGeometry(w - 0.1, d - 0.1), new MeshBasicMaterial({ color: 0x1c6b48, transparent: true, opacity: 0, depthWrite: false })); m.rotation.x = -Q; m.position.set(x + w / 2, 0.012, z + d / 2); g.add(m); zones[key] = { m, at: new Vector3(lx ?? x + w / 2, ly, lz ?? z + d / 2), on: 0 }; };
    const shade = drawn(256, 256, (x) => { x.filter = 'blur(20px)'; x.fillStyle = '#4a3b22'; x.fillRect(52, 52, 152, 152); });
    const ground = new Mesh(new PlaneGeometry((W * 256) / 152, (D * 256) / 152), new MeshBasicMaterial({ map: shade, transparent: true, opacity: 0.42, depthWrite: false })); ground.rotation.x = -Q; ground.position.set(W / 2 + 0.25, -0.3, D / 2 + 0.35); ground.userData.ground = true; g.add(ground);
    return { g, parts, walls, zones, put, floor, wall, zone, W, D };
  }

  function apartment({ W, D, x1, x2, z1, zk, deluxe }) {
    const m = model(W, D), { put, floor, wall, zone } = m, zb = z1 + 0.35, bal = deluxe ? 1.35 : 0;
    floor(0, 0, W, D); wall(0, 0, 0, D, HIGH); wall(0, 0, W, 0, HIGH);
    wall(W, 0, W, D, CURB); wall(x1, D, W, D, CURB);
    // bedrooms and the two bathrooms between them and the living side
    wall(0, z1, x1 - 0.95, z1, LOW); wall(x1, 0, x1, z1 - 1.1, LOW); wall(x1, z1, x1, D - 1.05, LOW);
    wall(x2, 0, x2, zb, LOW); wall(x1, zb / 2, x2, zb / 2, LOW); wall(x1, zb, x2, zb, LOW);
    for (const z of [0.42, zb / 2 + 0.42]) put(bath, (x1 + x2) / 2, z);
    if (deluxe) { floor(0, D + T, x1, bal); wall(0, D, x1 - 2.4, D, 0.5); wall(x1 - 0.9, D, x1, D, 0.5); put(rail, x1 / 2, D + bal + T, 0, x1); put(rail, 0, D + bal / 2 + T, Q, bal); put(rail, x1, D + bal / 2 + T, Q, bal); zone('balcony', 0, D + T, x1, bal, x1 * 0.5, D + bal + 0.15, 0.1); } else wall(0, D, x1, D, CURB);
    const pad = deluxe ? M.padDark : M.pad, big = { w: 1.65, pad };
    if (!deluxe) for (const z of [z1 / 2, (z1 + D) / 2]) box(m.walls, M.red, 0.03, HIGH - 0.02, 2.7, T / 2 + 0.01, 0, z);
    if (deluxe) { put(cot, 1.2, z1 + 1.15, Q, big); put(cot, 1.2, z1 + 2.95, Q, { pad, runner: M.runner }); put(armchair, x1 - 0.75, z1 + 0.5); put(armchair, x1 - 1.45, z1 + 0.5); put(armchair, x1 - 0.6, 0.55); put(armchair, x1 - 1.3, 0.55); } else { put(cot, 1.2, (z1 + D) / 2, Q, big); put(wardrobe, 0.62, z1 + 0.4); put(wardrobe, x1 - 0.65, 0.4); }
    put(cot, 1.2, z1 / 2 + (deluxe ? 0.1 : 0), Q, big);
    put(chest, x1 - 0.35, z1 + 2.2, -Q); put(curtain, x1 - 1.6, T / 2, 0, 1.3); put(curtain, T / 2, deluxe ? D - 0.75 : D - 0.6, Q, 0.9); if (deluxe) put(picture, T / 2, z1 + 1.15, Q);
    // kitchen, living and dining
    const kw = W - x2 - 0.3; put(kitchen, x2 + 0.15 + kw / 2, 0.4, 0, kw); put(micro, W - 0.55, 0.42); put(curtain, W - 0.95, T / 2, 0, 0.8, 0.75, 1.4);
    if (deluxe) { box(m.walls, M.cream, 1.5, 1.05, 0.34, x2 + 0.85, 0, zk); box(m.walls, M.granite, 1.56, 0.05, 0.4, x2 + 0.85, 1.05, zk); put(picture, x1 + 0.09, D - 1.9, Q); } else { wall(x2, zk, x2 + 1.3, zk, LOW); }
    put(fridge, x2 + 0.45, zk + 0.42);
    put(sofa, x1 + 0.6, zb + 1.95, Q, 2.1); put(sofa, x1 + 1.35 + 0.35, zb + 0.55, 0, 1.4); put(coffee, x1 + 1.9, zb + 1.95, Q); put(dining, W - 1.75, D - 2.05);
    zone('bed1', 0, z1, x1, D - z1, 0, z1 + (D - z1) * 0.5, 2.3); zone('bed2', 0, 0, x1, z1, 0.4, 0, 2.3); zone('kitchen', x2, 0, W - x2, zk, W - 1.1, 0, 2.4); zone('living', x1, zb, W - x1, D - zb, W - 1.6, D, 0.1);
    return m;
  }

  function single({ W, D, n, bx, runners, desk: top, seat = lounge }) {
    const m = model(W, D), { put, floor, wall, zone } = m, first = 0.85, gap = n > 3 ? 1.08 : 1.3;
    floor(0, 0, W, D); wall(0, 0, 0, D, HIGH); wall(0, 0, W, 0, HIGH); wall(W, 0, W, D, CURB); wall(0, D, W, D, CURB);
    wall(bx, 0, bx, 1.95, LOW); wall(bx, 1.95, W - 0.85, 1.95, LOW); put(bath, (bx + W) / 2, 0.42);
    for (let i = 0; i < n; i++) put(cot, first + i * gap, 1.18, 0, { runner: runners[i % runners.length], head: i % 2 ? M.maroon : M.honey });
    const end = first + (n - 1) * gap + 0.55; put(curtain, first + ((n - 1) * gap) / 2, T / 2, 0, 1.35, 0.95, 1.3);
    if (n === 2) { put(wardrobe, end + 0.5, 0.36, 0, 0.75); put(wardrobe, end + 1.27, 0.36, 0, 0.75); } else put(wardrobe, end + 0.65, 0.36); put(door, bx - 0.62, T / 2 + 0.02);
    put(desk, 0.32, D - 0.95, Q, top); put(tv, 0.12, D - 1.05 - (n > 2 ? 0 : 0.1), Q, 1.6); put(stool, 1.35, D - 0.75);
    put(seat, (bx + W) / 2 - 0.25, 2.45); put(coffee, (bx + W) / 2 - 0.25, 3.35);
    zone('cots', 0, 0, end, 2.35, first + ((n - 1) * gap) / 2, 0, 2.75); zone('seating', bx - 0.35, 2.05, W - bx + 0.35, D - 2.05, W - 0.9, D, 0.1); zone('desk', 0, D - 1.65, 1.9, 1.65, 0.9, D, 0.05); zone('door', bx - 1.15, 0, 1.1, 1.9, bx - 0.62, 0, 2.6);
    return m;
  }

  // footprints follow the listed areas: 1,000, 800, 430 and 333 sq ft
  const plans = {
    '2bhk-deluxe': () => apartment({ W: 10.6, D: 8.3, x1: 4.1, x2: 5.7, z1: 3.9, zk: 2.7, deluxe: true }),
    '2bhk-standard': () => apartment({ W: 9.7, D: 7.6, x1: 3.9, x2: 5.4, z1: 3.6, zk: 2.35 }),
    'single-room-with-4-cots': () => single({ W: 8.7, D: 4.6, n: 4, bx: 7, runners: [M.runner, M.runner, M.runnerMauve, M.runnerMauve], desk: M.honey }),
    'single-room-with-3-cots': () => single({ W: 7.6, D: 4.1, n: 3, bx: 5.95, runners: [M.runnerMauve, M.runnerBlue, M.runnerBlue], desk: M.green }),
    'single-room-with-2-cots': () => single({ W: 7.1, D: 4.3, n: 2, bx: 5.4, runners: [M.runner], desk: M.green }),
  };
  const built = {}; let cur = null, labels = [], key = null, t0 = 0, raf = 0, last = 0, w = 0, vw = 0, h = 0, seen = true, turn = 0, tilt = 0, goT = 0, goV = 0, held = 0, swap = 0;

  /* ---- camera: fit the whole model, with room for the labels ---- */
  const DIR = new Vector3(1, 1.3, 1.12).normalize(), v = new Vector3();
  function fit() {
    if (!cur || !w) return;
    cam.position.copy(DIR).multiplyScalar(30); cam.lookAt(0, 0, 0); cam.updateMatrixWorld();
    const b = cur.box, inv = cam.matrixWorldInverse.copy(cam.matrixWorld).invert(); let l = 1e9, r = -1e9, d = 1e9, u = -1e9;
    for (const x of [b.min.x, b.max.x]) for (const z of [b.min.z, b.max.z]) for (const y of [b.min.y, x === b.max.x && z === b.max.z ? 0.4 : b.max.y]) { v.set(x, y, z).applyMatrix4(inv); l = Math.min(l, v.x); r = Math.max(r, v.x); d = Math.min(d, v.y); u = Math.max(u, v.y); }
    const s = Math.max((r - l) / vw, (u - d) / h, 9.2 / vw) * 1.04, cx = (l + r) / 2, cy = (u + d) / 2;
    Object.assign(cam, { left: cx - (s * w) / 2, right: cx + (s * w) / 2, top: cy + (s * h) / 2, bottom: cy - (s * h) / 2 }); cam.updateProjectionMatrix();
  }
  function size() { w = canvas.clientWidth; vw = root.clientWidth; h = canvas.clientHeight; if (!w) return; gl.setPixelRatio(Math.min(devicePixelRatio, 2)); gl.setSize(w, h, false); fit(); wake(); }

  function pose(now) {
    const t = calm ? 9e3 : now - t0, k = out(t / 700); cur.walls.scale.y = Math.max(0.01, k);
    cur.parts.forEach((p, i) => { const e = out((t - 220 - i * 34) / 520); p.visible = e > 0; p.scale.setScalar(0.72 + 0.28 * e); p.position.y = (1 - e) * 0.7; });
    return t < 220 + cur.parts.length * 34 + 560;
  }
  function draw(now) {
    raf = 0; if (!cur || !w || !seen) return; const dt = Math.min(50, now - last || 16); last = now; let more = false;
    if (cur.busy) { cur.busy = pose(now); gl.shadowMap.needsUpdate = true; more = true; }
    const e = calm ? 1 : 1 - Math.exp(-dt * 0.006); turn += (goT + held - turn) * e; tilt += (goV - tilt) * e;
    if (Math.abs(goT + held - turn) + Math.abs(goV - tilt) > 0.0006) more = true;
    if (Math.abs(pivot.rotation.y - turn) > 0.02) gl.shadowMap.needsUpdate = true; pivot.rotation.set(tilt, turn, 0);
    for (const k in cur.zones) { const z = cur.zones[k], to = k === key ? 0.2 : 0; z.on += (to - z.on) * (calm ? 1 : 1 - Math.exp(-dt * 0.01)); if (Math.abs(to - z.on) > 0.003) more = true; z.m.material.opacity = z.on; z.m.visible = z.on > 0.004; }
    gl.render(scene, cam);
    labels.forEach(([b, z]) => { v.copy(z.at).applyMatrix4(cur.g.matrixWorld).project(cam); const m = b.offsetWidth / 2 + 2; b.style.transform = `translate(${clamp(((v.x + 1) / 2) * w - (w - vw) / 2, m, vw - m).toFixed(1)}px,${(((1 - v.y) / 2) * h).toFixed(1)}px) translate(-50%,-50%)`; });
    if (more) wake(); else last = 0;
  }
  const wake = () => { if (!raf) raf = requestAnimationFrame(draw); };

  function show(slug, holder) {
    clearTimeout(swap); canvas.classList.add('gone'); holder.classList.remove('in');
    swap = setTimeout(() => {
      if (cur) pivot.remove(cur.g); cur = built[slug];
      if (!cur) { cur = built[slug] = plans[slug](); pivot.rotation.set(0, 0, 0); cur.g.updateMatrixWorld(true); cur.box = new Box3(); cur.g.traverse((o) => { if (o.isMesh && !o.userData.ground) cur.box.expandByObject(o); }); }
      pivot.add(cur.g); cur.busy = true; t0 = performance.now(); held = 0;
      labels = [...holder.querySelectorAll('[data-area]')].map((b) => [b, cur.zones[b.dataset.area]]);
      fit(); canvas.classList.remove('gone'); wake(); setTimeout(() => { if (holder.hidden === false) holder.classList.add('in'); }, calm ? 0 : 620);
    }, calm || !cur ? 0 : 170);
  }

  /* leans towards the mouse; a drag turns it a little further */
  let x0 = null, h0 = 0;
  root.addEventListener('pointermove', (e) => {
    if (x0 !== null) held = clamp(h0 + (e.clientX - x0) * 0.004, -0.55, 0.55);
    else if (e.pointerType === 'mouse' && !calm) { const r = root.getBoundingClientRect(); goT = ((e.clientX - r.left) / r.width - 0.5) * 0.14; goV = ((e.clientY - r.top) / r.height - 0.5) * 0.05; }
    wake();
  });
  canvas.addEventListener('pointerdown', (e) => { x0 = e.clientX; h0 = held; canvas.setPointerCapture(e.pointerId); });
  for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, () => { x0 = null; });
  root.addEventListener('pointerleave', () => { goT = goV = 0; wake(); });
  new ResizeObserver(size).observe(canvas); size();
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) wake(); }, { rootMargin: '100px' }).observe(canvas);
  canvas.addEventListener('webglcontextlost', () => root.classList.remove('ready'));
  return { show, highlight: (k) => { key = k; wake(); } };
}
