import * as THREE from './vendor/three.module.min.js';

// Снежный шар: дом с вывеской «ДОМ», снег с простой физикой и слова, которые летают вместе со снегом.
const R = 0.95;            // внутренний радиус стекла
const GROUND = -0.5;       // уровень земли
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

const RG = Math.sqrt(R * R - GROUND * GROUND);
// у самого стекла земля ровная, к середине поднимается сугробом
const groundY = (x, z) => GROUND + Math.max(0, 1 - (x * x + z * z) / (RG * RG)) * (0.04 + 0.035 * Math.sin(x * 4.1 + 1) * Math.cos(z * 3.4));

function canvasTex(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function daysLeft() {
  const now = new Date();
  const ny = new Date(now.getFullYear() + 1, 0, 1);
  return Math.ceil((ny - now) / 864e5);
}
function plural(n, a, b, c) {
  const m = n % 100, k = n % 10;
  return m > 10 && m < 20 ? c : k === 1 ? a : k > 1 && k < 5 ? b : c;
}

function tartan(c, w, h) {
  c.fillStyle = '#B92A26'; c.fillRect(0, 0, w, h);
  const band = (pos, size, color, a) => {
    c.globalAlpha = a; c.fillStyle = color;
    c.fillRect(pos * w, 0, size * w, h); c.fillRect(0, pos * h, w, size * h);
  };
  band(0.08, 0.26, '#1C2431', 0.55);
  band(0.58, 0.26, '#1C2431', 0.55);
  band(0.19, 0.03, '#F2F6FA', 0.75);
  band(0.69, 0.03, '#F2F6FA', 0.75);
  band(0.45, 0.02, '#8FB4D6', 0.8);
  band(0.95, 0.02, '#8FB4D6', 0.8);
  c.globalAlpha = 0.12; c.strokeStyle = '#000'; c.lineWidth = 1;
  for (let i = -h; i < w; i += 4) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i + h, h); c.stroke(); }
  c.globalAlpha = 1;
}

function buildHouse() {
  const g = new THREE.Group();
  const planks = canvasTex(128, 128, (c, w, h) => {
    c.fillStyle = '#6E9FCB'; c.fillRect(0, 0, w, h);
    c.fillStyle = 'rgba(24,56,92,.38)';
    for (let y = 0; y < h; y += 16) c.fillRect(0, y, w, 2);
    c.fillStyle = 'rgba(255,255,255,.14)';
    for (let y = 2; y < h; y += 16) c.fillRect(0, y, w, 2);
  });
  planks.wrapS = planks.wrapT = THREE.RepeatWrapping;
  const blue = new THREE.MeshStandardMaterial({ map: planks, roughness: 0.85 });
  const white = new THREE.MeshStandardMaterial({ color: '#F4F8FB', roughness: 0.7 });
  const snow = new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.95 });
  const glow = new THREE.MeshBasicMaterial({ color: '#FFC48F' });
  const dark = new THREE.MeshStandardMaterial({ color: '#273447', roughness: 0.8 });
  const box = (w, h, d, m, x, y, z, p = g) => {
    const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    o.position.set(x, y, z); p.add(o); return o;
  };
  const gable = (w, h, d, m) => {
    const s = new THREE.Shape();
    s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.closePath();
    return new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }), m);
  };
  // скаты крыши двумя плитами: видна толщина снега
  const roof = (w, h, d, over, thick, z0, m = snow) => {
    const len = Math.hypot(w / 2, h) + over;
    const ang = Math.atan2(h, w / 2);
    for (const s of [-1, 1]) {
      const o = new THREE.Mesh(new THREE.BoxGeometry(len, thick, d), m);
      o.position.set(s * (w / 4 + over * 0.36), h / 2 - over * 0.28 + thick * 0.4, z0);
      o.rotation.z = -s * ang;
      r.add(o);
    }
  };

  // сруб
  box(0.74, 0.3, 0.46, blue, 0, 0.17, -0.06);
  box(0.78, 0.035, 0.5, white, 0, 0.02, -0.06);
  box(0.78, 0.024, 0.5, white, 0, 0.325, -0.06);
  for (const x of [-0.37, 0.37]) box(0.03, 0.3, 0.03, white, x, 0.17, 0.17);

  // главная крыша: конёк вдоль фасада
  const main = gable(0.5, 0.23, 0.74, blue);
  main.rotation.y = Math.PI / 2; main.position.set(-0.37, 0.335, -0.06); g.add(main);
  let r = new THREE.Group(); r.rotation.y = Math.PI / 2; r.position.set(0, 0.34, -0.06); g.add(r);
  roof(0.5, 0.23, 0.86, 0.06, 0.04, 0, new THREE.MeshStandardMaterial({ color: '#DCE9F5', roughness: 0.95 }));

  // крыльцо с фронтоном
  const porch = new THREE.Group(); porch.position.set(0.02, 0, 0.17); g.add(porch);
  box(0.36, 0.05, 0.22, white, 0, 0.03, 0.11, porch);
  for (const x of [-0.15, 0.15]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.018, 0.27, 10), white);
    col.position.set(x, 0.19, 0.19); porch.add(col);
    box(0.05, 0.02, 0.05, white, x, 0.32, 0.19, porch);
  }
  box(0.38, 0.03, 0.24, white, 0, 0.342, 0.1, porch);
  const front = gable(0.38, 0.17, 0.2, new THREE.MeshStandardMaterial({ color: '#CFE0EF', roughness: 0.8 })); front.position.set(0, 0.355, 0.01); porch.add(front);
  r = new THREE.Group(); r.position.set(0, 0.36, 0.1); porch.add(r);
  roof(0.38, 0.17, 0.27, 0.05, 0.032, 0);
  const sign = canvasTex(256, 96, (c, w, h) => {
    c.clearRect(0, 0, w, h); c.fillStyle = '#273447';
    c.font = '700 84px Finlandica, "Google Sans", sans-serif';
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('ДОМ', w / 2, h / 2 + 4);
  });
  const sg = new THREE.Mesh(new THREE.PlaneGeometry(0.19, 0.071),
    new THREE.MeshBasicMaterial({ map: sign, transparent: true }));
  sg.position.set(0, 0.405, 0.214); porch.add(sg);

  // дверь и перила
  box(0.11, 0.2, 0.012, white, 0, 0.155, 0.008, porch);
  box(0.075, 0.15, 0.014, glow, 0, 0.16, 0.011, porch);
  box(0.008, 0.15, 0.018, white, 0, 0.16, 0.012, porch);
  for (const s of [-1, 1]) {
    box(0.09, 0.012, 0.012, white, s * 0.1, 0.125, 0.2, porch);
    for (let i = 0; i < 4; i++) box(0.008, 0.07, 0.008, white, s * (0.068 + i * 0.022), 0.09, 0.2, porch);
  }
  box(0.14, 0.022, 0.06, snow, 0, 0.02, 0.25, porch);

  // окна с наличниками
  for (const x of [-0.27, 0.29]) {
    box(0.13, 0.17, 0.012, white, x, 0.18, 0.174);
    box(0.09, 0.125, 0.014, glow, x, 0.175, 0.178);
    box(0.09, 0.008, 0.018, white, x, 0.195, 0.179);
    box(0.008, 0.125, 0.018, white, x, 0.175, 0.179);
    const top = gable(0.15, 0.04, 0.02, white); top.position.set(x, 0.262, 0.168); g.add(top);
    box(0.14, 0.014, 0.03, snow, x, 0.098, 0.184);
  }
  for (const z of [-0.16, 0.04]) for (const s of [-1, 1]) {
    box(0.012, 0.15, 0.11, white, s * 0.372, 0.18, z);
    box(0.014, 0.11, 0.075, glow, s * 0.375, 0.178, z);
  }

  // труба
  box(0.075, 0.2, 0.075, dark, -0.21, 0.55, -0.1);
  box(0.095, 0.03, 0.095, snow, -0.21, 0.66, -0.1);

  // гирлянда под карнизом
  const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.0085, 8, 6),
    new THREE.MeshBasicMaterial({ color: '#FFD2A6' }), 18);
  const m4 = new THREE.Matrix4();
  for (let i = 0; i < 18; i++) {
    const t = i / 17, sag = Math.abs(Math.sin(t * Math.PI * 3)) * 0.018;
    m4.setPosition(-0.37 + t * 0.74, 0.312 - sag, 0.19);
    bulbs.setMatrixAt(i, m4);
  }
  g.add(bulbs);

  // человек в красном клетчатом шарфе у крыльца
  const me = new THREE.Group(); me.position.set(-0.17, 0.0, 0.42);
  const coat = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.042, 0.13, 12), dark); coat.position.y = 0.075; me.add(coat);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.023, 14, 12), new THREE.MeshStandardMaterial({ color: '#E9BFA4', roughness: 0.8 }));
  head.position.y = 0.162; me.add(head);
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.0265, 14, 12), new THREE.MeshStandardMaterial({ color: '#2B1D1A', roughness: 0.9 }));
  hair.position.set(0, 0.167, -0.007); me.add(hair);
  const red = new THREE.MeshStandardMaterial({ color: '#C4302B', roughness: 0.85 });
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.011, 8, 16), red);
  scarf.rotation.x = Math.PI / 2; scarf.position.y = 0.139; me.add(scarf);
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.075, 0.008), red);
  tail.position.set(0.012, 0.1, 0.034); me.add(tail);
  me.rotation.y = 0.5; g.add(me);
  return g;
}

function buildTree(h) {
  const g = new THREE.Group();
  const green = new THREE.MeshStandardMaterial({ color: '#2B6156', roughness: 0.95 });
  const snow = new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.95 });
  for (let i = 0; i < 3; i++) {
    const rr = h * (0.34 - i * 0.085), hh = h * 0.46, y = h * (0.28 + i * 0.22);
    const a = new THREE.Mesh(new THREE.ConeGeometry(rr, hh, 9), green); a.position.y = y; g.add(a);
    const b = new THREE.Mesh(new THREE.ConeGeometry(rr * 0.66, hh * 0.64, 9), snow); b.position.y = y + hh * 0.19; g.add(b);
  }
  return g;
}

export function createGlobe(host, { motion = true } = {}) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
  } catch (e) { return null; }
  const small = matchMedia('(max-width: 860px)').matches;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, small ? 2 : 1.6));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 30);
  const globe = new THREE.Group();
  scene.add(globe);

  scene.add(new THREE.HemisphereLight('#E4F1FF', '#5F7FA3', 2.3));
  const sun = new THREE.DirectionalLight('#FFFFFF', 1.9); sun.position.set(-2.4, 3, 3.2); scene.add(sun);
  const warm = new THREE.PointLight('#FFB37A', 0.9, 1.3, 1.6); warm.position.set(0.02, GROUND + 0.22, 0.52); globe.add(warm);

  // воздух внутри шара
  const air = new THREE.Mesh(new THREE.SphereGeometry(R * 0.995, 48, 32), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, transparent: true,
    vertexShader: 'varying float y; void main(){ y = position.y; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'varying float y; void main(){ float t = smoothstep(-.6,.95,y); vec3 c = mix(vec3(.80,.89,.97), vec3(.36,.56,.77), t); gl_FragColor = vec4(c, .92); }',
  }));
  air.renderOrder = -2; globe.add(air);

  // земля
  const snowMat = new THREE.MeshStandardMaterial({ color: '#FBFDFF', roughness: 1 });
  const rg = RG * 0.99;
  const gg = new THREE.RingGeometry(0, rg, 56, 14); gg.rotateX(-Math.PI / 2);
  const gp = gg.attributes.position;
  for (let i = 0; i < gp.count; i++) gp.setY(i, groundY(gp.getX(i), gp.getZ(i)));
  gg.computeVertexNormals();
  globe.add(new THREE.Mesh(gg, snowMat));
  const th = Math.acos(GROUND / R);
  globe.add(new THREE.Mesh(new THREE.SphereGeometry(R * 0.992, 64, 18, 0, Math.PI * 2, th, Math.PI - th), snowMat));

  const house = buildHouse();
  house.position.set(0, GROUND + 0.025, -0.06);
  house.rotation.y = -0.16;
  globe.add(house);
  for (const [x, z, h] of [[-0.56, -0.2, 0.5], [-0.47, -0.45, 0.66], [0.57, -0.22, 0.44], [0.44, -0.5, 0.6], [0.6, 0.14, 0.26], [-0.61, 0.14, 0.24]]) {
    const t = buildTree(h); t.position.set(x, groundY(x, z) - 0.02, z); t.rotation.y = x * 9; globe.add(t);
  }

  // снег
  const N = small ? 900 : 1400;
  const pos = new Float32Array(N * 3), vel = new Float32Array(N * 3), ph = new Float32Array(N), rest = new Uint8Array(N);
  const dropHeight = (x, z) => {
    // снег ложится на крышу дома, если падает над ней
    const c = Math.cos(0.16), s = Math.sin(0.16), zz = z + 0.06;
    const lx = x * c - zz * s, lz = x * s + zz * c + 0.06;
    if (Math.abs(lx) < 0.42 && Math.abs(lz) < 0.27) return GROUND + 0.025 + 0.6 - Math.abs(lz) * 0.9;
    return groundY(x, z) + 0.006;
  };
  const toAir = (i) => {
    const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * 0.72, y = 0.15 + Math.random() * 0.6;
    const k = Math.min(1, Math.sqrt(Math.max(0, R * R * 0.94 - y * y)) / 0.75);
    pos[i * 3] = Math.cos(a) * r * k; pos[i * 3 + 1] = y; pos[i * 3 + 2] = Math.sin(a) * r * k;
    vel[i * 3] = vel[i * 3 + 1] = vel[i * 3 + 2] = 0; rest[i] = 0;
  };
  for (let i = 0; i < N; i++) {
    ph[i] = Math.random() * 100;
    toAir(i);
    if (i > N * 0.12) { pos[i * 3 + 1] = dropHeight(pos[i * 3], pos[i * 3 + 2]); rest[i] = 1; }
  }
  const flakeTex = canvasTex(64, 64, (c) => {
    const gr = c.createRadialGradient(32, 32, 0, 32, 32, 31);
    gr.addColorStop(0, '#fff'); gr.addColorStop(0.55, 'rgba(255,255,255,.95)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = gr; c.fillRect(0, 0, 64, 64);
  });
  const pg = new THREE.BufferGeometry();
  pg.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  const flakes = new THREE.Points(pg, new THREE.PointsMaterial({
    size: 0.05, map: flakeTex, transparent: true, depthWrite: false, color: '#FFFFFF',
  }));
  flakes.frustumCulled = false; flakes.renderOrder = 2; globe.add(flakes);

  // стекло
  const glass = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 48), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    vertexShader: `varying vec3 n; varying vec3 v;
      void main(){ vec4 p = modelViewMatrix*vec4(position,1.); n = normalize(normalMatrix*normal); v = normalize(-p.xyz); gl_Position = projectionMatrix*p; }`,
    fragmentShader: `varying vec3 n; varying vec3 v;
      float box(vec2 p, vec2 b, float s){ vec2 d = abs(p)-b; return 1.-smoothstep(0., s, max(d.x,d.y)); }
      void main(){
        float f = pow(1.-max(dot(normalize(n),normalize(v)),0.), 2.6);
        vec2 q = normalize(n).xy; float a = .62; mat2 m = mat2(cos(a),-sin(a),sin(a),cos(a));
        vec2 w = m*(q - vec2(-.46,.56));
        float hi = box(w, vec2(.15,.085), .05)*.62;
        hi += box(m*(q - vec2(-.655,.30)), vec2(.045,.055), .04)*.4;
        float lo = smoothstep(.60,.80,length(q))*(1.-smoothstep(.82,.93,length(q)))*smoothstep(.2,.9,q.x-q.y*.6)*.34;
        vec3 c = mix(vec3(.74,.87,.98), vec3(1.), clamp(hi+lo+f*.4,0.,1.));
        gl_FragColor = vec4(c, clamp(f*.8 + hi + lo, 0., .95));
      }`,
  }));
  glass.renderOrder = 10; globe.add(glass);

  // подставка: клетка с шарфа
  const base = new THREE.Group(); globe.add(base);
  const tt = canvasTex(256, 256, tartan); tt.wrapS = tt.wrapT = THREE.RepeatWrapping; tt.repeat.set(9, 1.15);
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.84, 0.36, 72, 1, true),
    new THREE.MeshStandardMaterial({ map: tt, roughness: 0.82 }));
  body.position.y = -0.94; base.add(body);
  const lacquer = new THREE.MeshStandardMaterial({ color: '#18202C', roughness: 0.32, metalness: 0.1 });
  const ring = (r1, r2, h, y) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, 72), lacquer); o.position.y = y; base.add(o); };
  ring(0.715, 0.745, 0.06, -0.745); ring(0.86, 0.89, 0.07, -1.145);
  const n = daysLeft();
  const plaqueTex = canvasTex(768, 224, (c, w, h) => {
    c.fillStyle = '#F5F9FC'; c.beginPath(); c.roundRect(4, 4, w - 8, h - 8, 46); c.fill();
    c.strokeStyle = '#18202C'; c.lineWidth = 6; c.beginPath(); c.roundRect(16, 16, w - 32, h - 32, 36); c.stroke();
    c.fillStyle = '#18202C'; c.textAlign = 'center'; c.textBaseline = 'alphabetic';
    c.font = '600 50px Finlandica, "Google Sans", sans-serif'; c.fillText('до Нового года', w / 2, 82);
    c.fillStyle = '#B92A26'; c.font = '700 104px Finlandica, "Google Sans", sans-serif';
    c.fillText(`${n} ${plural(n, 'день', 'дня', 'дней')}`, w / 2, 182);
  });
  const arc = 1.02;
  const plaque = new THREE.Mesh(new THREE.CylinderGeometry(0.778, 0.828, 0.245, 32, 1, true, -arc / 2, arc),
    new THREE.MeshBasicMaterial({ map: plaqueTex, transparent: true }));
  plaque.position.y = -0.945; base.add(plaque);

  const shade = new THREE.Mesh(new THREE.PlaneGeometry(2.25, 1.0), new THREE.MeshBasicMaterial({
    transparent: true, depthWrite: false,
    map: canvasTex(256, 96, (c, w, h) => {
      c.setTransform(1, 0, 0, h / w, 0, 0);
      const gr = c.createRadialGradient(w / 2, w / 2, 8, w / 2, w / 2, w / 2);
      gr.addColorStop(0, 'rgba(8,20,36,.62)'); gr.addColorStop(0.5, 'rgba(8,20,36,.3)'); gr.addColorStop(1, 'rgba(8,20,36,0)');
      c.fillStyle = gr; c.fillRect(0, 0, w, w);
    }),
  }));
  shade.rotation.x = -Math.PI / 2 + 0.12; shade.position.y = -1.2; shade.renderOrder = -5; scene.add(shade);

  // слова
  let words = [];
  function setWords(text) {
    for (const w of words) { globe.remove(w.s); w.s.material.map.dispose(); w.s.material.dispose(); }
    words = [];
    if (!text) { wake(); return; }
    const parts = text.replace(/[«»"]/g, '').split(/\s+/).filter(Boolean);
    const chunks = [];
    for (const p of parts) {
      const last = chunks[chunks.length - 1];
      if (last && (last.length < 3 || p.length < 3) && (last + ' ' + p).length < 11) chunks[chunks.length - 1] = last + ' ' + p;
      else chunks.push(p);
    }
    chunks.slice(0, 5).forEach((t, i, arr) => {
      const tex = canvasTex(512, 128, (c, w, h) => {
        let size = 92; c.font = `700 ${size}px Finlandica, "Google Sans", sans-serif`;
        const m = c.measureText(t).width; if (m > 480) { size *= 480 / m; c.font = `700 ${size}px Finlandica, "Google Sans", sans-serif`; }
        c.textAlign = 'center'; c.textBaseline = 'middle';
        c.lineWidth = 16; c.lineJoin = 'round'; c.strokeStyle = '#FFFFFF'; c.strokeText(t, w / 2, h / 2);
        c.fillStyle = '#B92A26'; c.fillText(t, w / 2, h / 2);
      });
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
      const k = arr.length > 3 ? 0.86 : 1; s.scale.set(0.82 * k, 0.205 * k, 1); s.renderOrder = 3;
      const a = (i / arr.length) * 6.283 + 0.9;
      globe.add(s);
      words.push({ s, a, i, n: arr.length, r: 0.34 + (i % 2) * 0.1, y: 0.02, p: Math.random() * 6, vis: 0 });
    });
    wake();
  }

  // состояние
  let energy = motion ? 0.9 : 0, baseE = 0, baseT = 0, drift = 1, time = 0;
  let ry = 0, rvy = 0, tilt = 0, tiltV = 0, ox = 0, oxV = 0, drag = null;
  let visible = true, raf = 0, last = 0, quiet = 0;

  function step(dt) {
    time += dt;
    baseE += (baseT - baseE) * Math.min(1, dt * 2.2);
    energy *= Math.exp(-dt * 0.85);
    const E = clamp(energy + baseE, 0, 1.5);
    const lift = E > 0.07;
    for (let i = 0; i < N; i++) {
      const k = i * 3;
      if (rest[i]) {
        if (lift && Math.random() < E * dt * 5) {
          rest[i] = 0;
          vel[k] = (Math.random() - 0.5) * E; vel[k + 1] = (0.5 + Math.random() * 1.5) * E; vel[k + 2] = (Math.random() - 0.5) * E;
        } else if (!lift && drift && Math.random() < dt * 0.035 * drift) toAir(i);
        continue;
      }
      const x = pos[k], y = pos[k + 1], z = pos[k + 2], p = ph[i];
      const nx = Math.sin(time * 1.7 + p + y * 5), ny = Math.sin(time * 2.3 + p * 1.7 + x * 5), nz = Math.cos(time * 1.9 + p + x * 4);
      const tx = -z * E * 2.1 - x * E * 1.5 + nx * (0.05 + E * 0.8);
      const tz = x * E * 2.1 - z * E * 1.5 + nz * (0.05 + E * 0.8);
      const ty = -0.13 - (p % 1) * 0.07 + ny * E * 1.15 + E * (0.34 - y * 0.75);
      const d = Math.min(1, dt * 3.2);
      vel[k] += (tx - vel[k]) * d; vel[k + 1] += (ty - vel[k + 1]) * d; vel[k + 2] += (tz - vel[k + 2]) * d;
      let X = x + vel[k] * dt, Y = y + vel[k + 1] * dt, Z = z + vel[k + 2] * dt;
      const r = Math.hypot(X, Y, Z);
      if (r > R - 0.02) { const s = (R - 0.02) / r; X *= s; Y *= s; Z *= s; vel[k + 1] *= 0.4; }
      const gy = dropHeight(X, Z);
      if (Y <= gy) { Y = gy; if (!lift || Math.random() < 0.5) rest[i] = 1; else vel[k + 1] = E * Math.random(); }
      pos[k] = X; pos[k + 1] = Y; pos[k + 2] = Z;
    }
    pg.attributes.position.needsUpdate = true;

    for (const w of words) {
      const up = clamp((E - 0.05) * 5, 0, 1);
      w.a += dt * (0.22 + E * 0.5);
      const lane = w.i - (w.n - 1) / 2;
      const ty = up > 0.02 ? 0.31 - lane * Math.max(0.185, 0.3 - w.n * 0.03) + Math.sin(time * 0.9 + w.p) * 0.02 * up : GROUND + 0.02;
      const target = up > 0.02 ? ty * up + (GROUND + 0.02) * (1 - up) : ty;
      w.y += (target - w.y) * Math.min(1, dt * 1.5);
      // слова держатся ближе к стеклу спереди, чтобы их можно было прочитать
      const sway = Math.sin(w.a + w.i * 1.3) * w.r * 0.6;
      w.s.position.set(sway - Math.sin(ry) * 0.1, w.y, 0.56);
      w.vis += ((up > 0.02 ? 1 : 0) - w.vis) * Math.min(1, dt * (up > 0.02 ? 3 : 0.9));
      w.s.material.opacity = clamp(w.vis, 0, 1);
      w.s.material.rotation = Math.sin(time * 0.8 + w.p) * (w.n > 2 ? 0.05 : 0.1) * up;
    }

    if (!drag) {
      const idle = motion ? Math.sin(time * 0.35) * 0.16 : 0;
      rvy += (idle - ry) * dt * 7; rvy *= Math.exp(-dt * 3.4); ry += rvy * dt;
    }
    tiltV += (-tilt * 46 - tiltV * 7) * dt; tilt += tiltV * dt;
    oxV += (-ox * 60 - oxV * 8) * dt; ox += oxV * dt;
    globe.rotation.set(0, ry, tilt); globe.position.x = ox;
    shade.position.x = ox;
    return E;
  }

  function fit() {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const t = Math.tan((camera.fov * Math.PI) / 360);
    const dist = Math.max(2.55 / (2 * t), 2.35 / (2 * t * camera.aspect));
    camera.position.set(0, 0.3, dist + 0.25);
    camera.lookAt(0, -0.1, 0);
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
  }

  function loop(now) {
    raf = 0;
    if (!visible || document.hidden) return;
    const dt = clamp((now - last) / 1000, 0, 0.05);
    last = now;
    const E = step(dt);
    renderer.render(scene, camera);
    // без анимации рендер засыпает, когда снег улёгся после действия человека
    quiet = !motion && E < 0.04 && !drag ? quiet + dt : 0;
    if (quiet < 9) raf = requestAnimationFrame(loop);
  }
  function wake() { quiet = 0; if (!raf && visible) { last = performance.now(); raf = requestAnimationFrame(loop); } }

  function shake(a = 1) {
    energy = clamp(energy + a, 0, 1.35);
    tiltV += (Math.random() > 0.5 ? 1 : -1) * 1.5 * a; oxV += (Math.random() - 0.5) * 1.6 * a;
    wake();
  }

  const el = renderer.domElement;
  el.addEventListener('pointerdown', (e) => {
    drag = { x: e.clientX, y: e.clientY, t: performance.now(), moved: 0 };
    el.setPointerCapture?.(e.pointerId); host.classList.add('is-held'); wake();
  });
  el.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    drag.x = e.clientX; drag.y = e.clientY; drag.moved += Math.abs(dx) + Math.abs(dy);
    ry = clamp(ry + dx * 0.006, -1.3, 1.3); rvy = 0;
    tiltV -= dx * 0.03; oxV += dx * 0.016;
    energy = clamp(energy + (Math.abs(dx) + Math.abs(dy)) * 0.0045, 0, 1.35);
  });
  const up = () => {
    if (!drag) return;
    if (drag.moved < 6) shake(0.95);
    drag = null; host.classList.remove('is-held'); host.dispatchEvent(new CustomEvent('shaken'));
  };
  el.addEventListener('pointerup', up);
  el.addEventListener('pointercancel', () => { drag = null; host.classList.remove('is-held'); });

  new ResizeObserver(() => { fit(); wake(); }).observe(host);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) wake(); }).observe(host);
  document.addEventListener('visibilitychange', wake);
  fit(); wake();

  return {
    shake, setWords,
    setStorm(v) { baseT = clamp(v, 0, 1); wake(); },
    setDrift(v) { drift = v; },
    // прокрутить время вперёд: для проверок и кадров
    advance(sec) { for (let t = 0; t < sec; t += 0.03) step(0.03); renderer.render(scene, camera); },
    get state() { return { energy, baseE, resting: rest.reduce((a, b) => a + b, 0) / N, words: words.length }; },
  };
}
