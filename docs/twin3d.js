import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';

const HUB_GEO = {
  'Dallas Main Hub': { lat: 32.78, lon: -96.80, citySize: 1.35 },
  'Houston Hub':     { lat: 29.76, lon: -95.37, citySize: 1.30 },
  'Austin Hub':      { lat: 30.27, lon: -97.74, citySize: 1.05 },
  'San Antonio Hub': { lat: 29.42, lon: -98.49, citySize: 1.00 },
  'Fort Worth Hub':  { lat: 32.75, lon: -97.33, citySize: 0.95 },
  'El Paso Hub':     { lat: 31.76, lon: -106.48, citySize: 0.90 }
};

const TEXAS_BORDER = [
  [-103.00, 36.50], [-100.00, 36.50], [-100.00, 34.56], [-99.20, 34.25],
  [-98.00, 34.05], [-96.70, 33.85], [-95.20, 33.90], [-94.04, 33.55],
  [-94.04, 32.00], [-93.52, 31.00], [-93.85, 29.75], [-94.80, 29.30],
  [-96.40, 28.55], [-97.20, 27.60], [-97.15, 25.95], [-98.25, 26.08],
  [-99.50, 27.50], [-100.50, 28.70], [-101.40, 29.78], [-102.50, 29.75],
  [-103.30, 29.00], [-104.50, 29.85], [-105.60, 31.00], [-106.62, 31.88],
  [-106.52, 32.00], [-103.06, 32.00]
];

const lonToX = (lon) => ((lon + 100.05) / 6.65) * 19;
const latToY = (lat) => ((lat - 31.2) / 5.4) * 15.5;
const latToZ = (lat) => -latToY(lat);

let telemetry = null;
let scene, camera, renderer, labelRenderer, controls;
let hemiLight, dirLight, moonLight;
let texasMesh, texasEdge, landPlane, oceanPlane, sunMesh, moonMesh, starField;
let clouds = [], cloudSprites = [], windowMats = [], lampBulbs = [], clickTargets = [], trucks = [], workers = [];
let isPlaying = true, speedMult = 1, isNight = false;

const container = document.getElementById('canvas-3d');
const labelContainer = document.getElementById('labels-3d');
const hoverTip = document.getElementById('hover-tooltip');
const raycaster = new THREE.Raycaster();
const mouseVec = new THREE.Vector2();

function syncTabs() {
  const hash = window.location.hash === '#ai' ? 'ai' : '3d';
  document.getElementById('view-3d').classList.toggle('active', hash === '3d');
  document.getElementById('view-ai').classList.toggle('active', hash === 'ai');
  document.getElementById('nav-3d').classList.toggle('active', hash === '3d');
  document.getElementById('nav-ai').classList.toggle('active', hash === 'ai');
  document.getElementById('active-route-label').textContent =
    hash === 'ai' ? '06 // SEAM AI COPILOT (GEMINI)' : '05 // 3D TEXAS OPERATIONS WORLD';
  if (hash === '3d' && renderer) onResize();
}
document.querySelectorAll('.rail-btn').forEach((b) => b.addEventListener('click', () => {
  window.location.hash = '#' + b.dataset.tab;
}));
window.addEventListener('hashchange', syncTabs);

function setEnvMode(night) {
  isNight = night;
  document.documentElement.setAttribute('data-theme', night ? 'night' : 'day');
  document.getElementById('btn-day').classList.toggle('active', !night);
  document.getElementById('btn-night').classList.toggle('active', night);
  if (!scene) return;

  scene.fog = new THREE.FogExp2(night ? 0x050d21 : 0xcbe7fb, night ? 0.011 : 0.0085);
  hemiLight.intensity = night ? 0.35 : 1.1;
  hemiLight.color.setHex(night ? 0x3b82f6 : 0xe0f2fe);
  hemiLight.groundColor.setHex(night ? 0x061224 : 0x4d7c0f);

  dirLight.intensity = night ? 0.35 : 1.55;
  dirLight.color.setHex(night ? 0x60a5fa : 0xfffbeb);
  moonLight.intensity = night ? 1.1 : 0.0;

  if (texasMesh) texasMesh.material.color.setHex(night ? 0x102521 : 0x74a35d);
  if (texasEdge) texasEdge.material.color.setHex(night ? 0x38bdf8 : 0x0466c8);
  if (landPlane) landPlane.material.color.setHex(night ? 0x0b1624 : 0x5c8b49);
  if (oceanPlane) oceanPlane.material.color.setHex(night ? 0x031026 : 0x0284c7);

  if (sunMesh) sunMesh.visible = !night;
  if (moonMesh) moonMesh.visible = night;
  if (starField) starField.visible = night;
  cloudSprites.forEach((sp) => {
    sp.material.color.setHex(night ? 0x33415c : 0xffffff);
    sp.material.opacity = night ? 0.28 : 0.78;
  });

  windowMats.forEach((m) => { m.emissiveIntensity = night ? 1.85 : 0.12; });
  lampBulbs.forEach((m) => { m.emissiveIntensity = night ? 2.5 : 0.08; });
  trucks.forEach((t) => {
    if (t.headBeam) t.headBeam.visible = night;
    t.headlight.material.emissiveIntensity = night ? 2.6 : 0.4;
  });
}

document.getElementById('btn-day').addEventListener('click', () => setEnvMode(false));
document.getElementById('btn-night').addEventListener('click', () => setEnvMode(true));

async function boot() {
  syncTabs();
  try {
    const res = await fetch('./data/telemetry_summary.json');
    telemetry = await res.json();
    hydrateKPIs(telemetry);
    init3D(telemetry);
  } catch (err) {
    console.error('Failed loading telemetry_summary.json:', err);
  }
}

function hydrateKPIs(data) {
  const s = data.summary || data.kpis || {};
  const ord = Number(s.total_orders || 0);
  const deliv = Number(s.delivered_orders || ord);
  const otd = Number(s.otd_pct || 0);
  const actVeh = Number(s.active_vehicles || 33);
  const totVeh = Number(s.total_vehicles || 45);
  const maint = Number(s.maintenance_vehicles ?? (totVeh - actVeh));
  const drv = Number(s.active_drivers || 55);
  const csat = Number(s.avg_csat || 4.17);

  document.getElementById('kpi-otd').textContent = `${otd.toFixed(1)}%`;
  document.getElementById('kpi-delivered').textContent = deliv.toLocaleString();
  document.getElementById('kpi-orders').textContent = ord.toLocaleString();
  document.getElementById('kpi-daily').textContent = (ord / 730).toFixed(1);
  document.getElementById('kpi-fleet').textContent = `${actVeh} / ${totVeh}`;
  document.getElementById('kpi-alerts').textContent = maint;
  document.getElementById('kpi-drivers').textContent = `${drv} Drivers`;
  document.getElementById('kpi-csat').textContent = csat.toFixed(2);
}

function getOtdColor(otd) {
  if (otd >= 80.5) return 0x10b981;
  if (otd >= 79.0) return 0x0466c8;
  return 0xf43f5e;
}

function init3D(data) {
  scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0xcbe7fb, 0.0085);

  const w = container.clientWidth || 1000;
  const h = container.clientHeight || 600;
  camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 350);
  camera.position.set(0, 17, 26);

  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setSize(w, h);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  container.appendChild(renderer.domElement);

  labelRenderer = new CSS2DRenderer();
  labelRenderer.setSize(w, h);
  labelContainer.appendChild(labelRenderer.domElement);

  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.maxPolarAngle = Math.PI / 2.15;
  controls.minDistance = 4.5;
  controls.maxDistance = 62;
  controls.target.set(-1, 0.8, 0.5);

  hemiLight = new THREE.HemisphereLight(0xe0f2fe, 0x4d7c0f, 1.1);
  scene.add(hemiLight);

  dirLight = new THREE.DirectionalLight(0xfffbeb, 1.55);
  dirLight.position.set(24, 34, 18);
  dirLight.castShadow = true;
  dirLight.shadow.mapSize.set(2048, 2048);
  dirLight.shadow.camera.left = -30; dirLight.shadow.camera.right = 30;
  dirLight.shadow.camera.top = 30; dirLight.shadow.camera.bottom = -30;
  scene.add(dirLight);

  moonLight = new THREE.DirectionalLight(0x60a5fa, 0.0);
  moonLight.position.set(-20, 28, -16);
  scene.add(moonLight);

  buildSkyAndTerrain();
  buildRealisticCitiesAndWorld(data);
  populateLeftFeed(data);
  bindViewportControls();

  window.addEventListener('resize', onResize);
  renderer.domElement.addEventListener('pointerdown', onCanvasClick);
  renderer.domElement.addEventListener('pointermove', onCanvasHover);
  renderer.domElement.addEventListener('pointerleave', () => hideHoverTip());

  animate();
}

function makeSoftCloudTexture() {
  const cvs = document.createElement('canvas');
  cvs.width = 128; cvs.height = 128;
  const ctx = cvs.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
  g.addColorStop(0.0, 'rgba(255,255,255,0.92)');
  g.addColorStop(0.45, 'rgba(248,250,252,0.55)');
  g.addColorStop(0.75, 'rgba(226,232,240,0.18)');
  g.addColorStop(1.0, 'rgba(255,255,255,0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(cvs);
}

function buildSkyAndTerrain() {
  sunMesh = new THREE.Mesh(
    new THREE.SphereGeometry(2.2, 24, 24),
    new THREE.MeshBasicMaterial({ color: 0xfef08a })
  );
  sunMesh.position.set(26, 28, -22);
  scene.add(sunMesh);

  moonMesh = new THREE.Mesh(
    new THREE.SphereGeometry(1.7, 24, 24),
    new THREE.MeshBasicMaterial({ color: 0xe2e8f0 })
  );
  moonMesh.position.set(-24, 26, -24);
  moonMesh.visible = false;
  scene.add(moonMesh);

  const starPos = [];
  for (let i = 0; i < 650; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI * 0.45;
    const r = 90 + Math.random() * 30;
    starPos.push(r * Math.sin(phi) * Math.cos(theta), r * Math.cos(phi) + 4, r * Math.sin(phi) * Math.sin(theta));
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starPos, 3));
  starField = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.45 }));
  starField.visible = false;
  scene.add(starField);

  // Soft Realistic Volumetric-Style Billowy Cloud Sprites
  const cloudTex = makeSoftCloudTexture();
  for (let c = 0; c < 15; c++) {
    const cg = new THREE.Group();
    const puffs = 5 + (c % 4);
    for (let p = 0; p < puffs; p++) {
      const mat = new THREE.SpriteMaterial({
        map: cloudTex,
        color: 0xffffff,
        transparent: true,
        opacity: 0.78,
        depthWrite: false
      });
      const sp = new THREE.Sprite(mat);
      const wScale = 2.6 + Math.random() * 2.4;
      const hScale = 1.2 + Math.random() * 0.9;
      sp.scale.set(wScale, hScale, 1);
      sp.position.set((p - puffs / 2) * 1.15, Math.random() * 0.55, (Math.random() - 0.5) * 1.1);
      cg.add(sp);
      cloudSprites.push(sp);
    }
    cg.position.set((Math.random() - 0.5) * 60, 11.5 + Math.random() * 5, (Math.random() - 0.5) * 46);
    scene.add(cg);
    clouds.push({ group: cg, speed: 0.22 + Math.random() * 0.3 });
  }

  landPlane = new THREE.Mesh(
    new THREE.CircleGeometry(95, 64),
    new THREE.MeshStandardMaterial({ color: 0x5c8b49, roughness: 0.95 })
  );
  landPlane.rotation.x = -Math.PI / 2;
  landPlane.position.y = -0.06;
  landPlane.receiveShadow = true;
  scene.add(landPlane);

  oceanPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(55, 45),
    new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.2, metalness: 0.35 })
  );
  oceanPlane.rotation.x = -Math.PI / 2;
  oceanPlane.position.set(19, -0.01, 14);
  scene.add(oceanPlane);

  const txShape = new THREE.Shape();
  TEXAS_BORDER.forEach(([lon, lat], i) => {
    const x = lonToX(lon), y = latToY(lat);
    if (i === 0) txShape.moveTo(x, y);
    else txShape.lineTo(x, y);
  });
  txShape.closePath();

  const txGeo = new THREE.ExtrudeGeometry(txShape, { depth: 0.38, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.06, bevelSegments: 2 });
  texasMesh = new THREE.Mesh(txGeo, new THREE.MeshStandardMaterial({ color: 0x74a35d, roughness: 0.9 }));
  texasMesh.rotation.x = -Math.PI / 2;
  texasMesh.receiveShadow = true;
  scene.add(texasMesh);

  const edgePts = TEXAS_BORDER.map(([lon, lat]) => new THREE.Vector3(lonToX(lon), 0.46, latToZ(lat)));
  edgePts.push(edgePts[0].clone());
  texasEdge = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(edgePts),
    new THREE.LineBasicMaterial({ color: 0x0466c8, transparent: true, opacity: 0.75 })
  );
  scene.add(texasEdge);

  for (let i = 0; i < 110; i++) {
    const tx = -16 + Math.random() * 31;
    const tz = -12 + Math.random() * 23;
    if (tx > 12 && tz > 6) continue;
    const tree = createTree(i % 2 === 0, 0.75 + Math.random() * 0.55);
    tree.position.set(tx, 0.44, tz);
    scene.add(tree);
  }
}

function createTree(isPine, scale = 1) {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.045 * scale, 0.065 * scale, 0.3 * scale, 6),
    new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 })
  );
  trunk.position.y = 0.15 * scale;
  g.add(trunk);

  const leafMat = new THREE.MeshStandardMaterial({ color: isPine ? 0x15803d : 0x22c55e, roughness: 0.85 });
  if (isPine) {
    const c1 = new THREE.Mesh(new THREE.ConeGeometry(0.26 * scale, 0.55 * scale, 7), leafMat);
    c1.position.y = 0.48 * scale; c1.castShadow = true;
    const c2 = new THREE.Mesh(new THREE.ConeGeometry(0.19 * scale, 0.42 * scale, 7), leafMat);
    c2.position.y = 0.72 * scale; c2.castShadow = true;
    g.add(c1, c2);
  } else {
    const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(0.26 * scale, 1), leafMat);
    crown.position.y = 0.46 * scale; crown.castShadow = true;
    g.add(crown);
  }
  return g;
}

function buildRealisticCitiesAndWorld(data) {
  const hubs = data.hubs || [];
  const drivers = data.drivers || [];
  const vehicles = data.vehicles || [];
  const hubPosMap = {};

  hubs.forEach((h, idx) => {
    const meta = HUB_GEO[h.hubname] || { lat: h.lat || 31.0, lon: h.lon || -98.0, citySize: 1.0 };
    const x = lonToX(meta.lon);
    const z = latToZ(meta.lat);
    const otdCol = getOtdColor(Number(h.otd_pct || 79.5));
    const s = meta.citySize;

    hubPosMap[h.hubname] = new THREE.Vector3(x, 0.46, z);

    const cityGroup = new THREE.Group();
    cityGroup.position.set(x, 0.45, z);

    const pad = new THREE.Mesh(
      new THREE.CylinderGeometry(2.5 * s, 2.6 * s, 0.06, 24),
      new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.85 })
    );
    pad.position.y = 0.03; pad.receiveShadow = true;
    cityGroup.add(pad);

    const bCount = s > 1.2 ? 7 : 4;
    for (let b = 0; b < bCount; b++) {
      const angle = -Math.PI * 0.85 + (b / Math.max(1, bCount - 1)) * Math.PI * 0.7;
      const dist = (1.55 + (b % 2) * 0.35) * s;
      const bw = 0.42 + (b % 3) * 0.14;
      const bh = (0.75 + ((b * 37) % 10) * 0.14) * s;
      const bldg = new THREE.Group();
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(bw, bh, bw),
        new THREE.MeshStandardMaterial({ color: b % 2 === 0 ? 0x475569 : 0x64748b, roughness: 0.45, metalness: 0.3 })
      );
      body.position.y = bh / 2; body.castShadow = true;
      bldg.add(body);

      const winM = new THREE.MeshStandardMaterial({ color: 0xbae6fd, emissive: 0xfef08a, emissiveIntensity: 0.15, roughness: 0.2 });
      windowMats.push(winM);
      const winStrip = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.02, bh * 0.72, bw * 0.7), winM);
      winStrip.position.y = bh * 0.52;
      bldg.add(winStrip);

      bldg.position.set(Math.cos(angle) * dist, 0.06, Math.sin(angle) * dist - 0.35);
      cityGroup.add(bldg);
    }

    const wW = 1.9 * s, wH = 0.65 * s, wD = 1.15 * s;
    const wh = new THREE.Mesh(
      new THREE.BoxGeometry(wW, wH, wD),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.55, metalness: 0.15 })
    );
    wh.position.set(0, wH / 2 + 0.06, 0.15);
    wh.castShadow = true; wh.receiveShadow = true;
    cityGroup.add(wh);

    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(wW + 0.08, 0.06, wD + 0.08),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45 })
    );
    roof.position.set(0, wH + 0.07, 0.15);
    cityGroup.add(roof);

    const fascia = new THREE.Mesh(
      new THREE.BoxGeometry(wW + 0.10, 0.08, wD + 0.10),
      new THREE.MeshStandardMaterial({ color: otdCol, emissive: otdCol, emissiveIntensity: 0.3 })
    );
    fascia.position.set(0, wH + 0.02, 0.15);
    cityGroup.add(fascia);

    for (let d = -1; d <= 1; d++) {
      const door = new THREE.Mesh(
        new THREE.BoxGeometry(0.30 * s, 0.35 * s, 0.04),
        new THREE.MeshStandardMaterial({ color: 0x0f172a })
      );
      door.position.set(d * 0.48 * s, 0.24 * s, 0.15 + wD / 2 + 0.02);
      cityGroup.add(door);

      const box = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.14, 0.14),
        new THREE.MeshStandardMaterial({ color: d === 0 ? 0xf59e0b : 0x0466c8 })
      );
      box.position.set(d * 0.48 * s, 0.13, 0.15 + wD / 2 + 0.28);
      box.castShadow = true;
      cityGroup.add(box);
    }

    [-1.45 * s, 1.45 * s].forEach((lx) => {
      const t = createTree(false, 0.85);
      t.position.set(lx, 0.06, 0.8 * s);
      cityGroup.add(t);

      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, 0.9, 6), new THREE.MeshStandardMaterial({ color: 0x334155 }));
      pole.position.set(lx * 0.72, 0.5, 1.15 * s);
      cityGroup.add(pole);

      const bulbM = new THREE.MeshStandardMaterial({ color: 0xfef9c3, emissive: 0xfde047, emissiveIntensity: 0.08 });
      lampBulbs.push(bulbM);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), bulbM);
      bulb.position.set(lx * 0.72, 0.96, 1.15 * s);
      cityGroup.add(bulb);
    });

    cityGroup.traverse((c) => { if (c.isMesh) c.userData = { kind: 'hub', payload: h }; });
    scene.add(cityGroup);
    clickTargets.push(cityGroup);

    const badgeEl = document.createElement('div');
    badgeEl.className = 'hub-3d-pill';
    const shortName = h.hubname.replace(' Main Hub', '').replace(' Hub', '');
    badgeEl.innerHTML = `<span class="p-dot" style="background:#${otdCol.toString(16).padStart(6, '0')}"></span><span>${shortName}</span><span class="p-otd">${Number(h.otd_pct).toFixed(1)}%</span>`;
    badgeEl.addEventListener('click', (e) => {
      e.stopPropagation();
      inspectHub(h);
      focusTarget(x, z);
    });
    const labelObj = new CSS2DObject(badgeEl);
    labelObj.position.set(x, 0.65 + wH + 0.85, z);
    scene.add(labelObj);

    for (let w = 0; w < 6; w++) {
      const drvData = drivers[(idx * 6 + w) % Math.max(1, drivers.length)];
      const vestColors = [0xf59e0b, 0x0466c8, 0x10b981, 0xec4899, 0x6366f1, 0xf97316];
      const person = createWorkerMesh(vestColors[w % vestColors.length]);
      const ang = (w / 6) * Math.PI * 2;
      const rad = (0.95 + (w % 2) * 0.45) * s;
      const px = x + Math.cos(ang) * rad;
      const pz = z + Math.sin(ang) * rad;
      person.group.position.set(px, 0.51, pz);
      person.group.traverse((c) => { if (c.isMesh) c.userData = { kind: 'driver', payload: drvData, hub: h.hubname }; });
      scene.add(person.group);
      clickTargets.push(person.group);

      workers.push({
        ...person,
        originX: px, originZ: pz,
        axis: w % 2 === 0 ? 'x' : 'z',
        range: 0.45 * s,
        phase: Math.random() * Math.PI * 2,
        speed: 1.7 + Math.random() * 1.1
      });
    }
  });

  const routes = [
    ['Dallas Main Hub', 'Fort Worth Hub'],
    ['Dallas Main Hub', 'Austin Hub'],
    ['Austin Hub', 'San Antonio Hub'],
    ['Dallas Main Hub', 'Houston Hub'],
    ['Houston Hub', 'San Antonio Hub'],
    ['Fort Worth Hub', 'El Paso Hub']
  ];

  const roadCurves = [];
  routes.forEach(([a, b]) => {
    const p1 = hubPosMap[a], p2 = hubPosMap[b];
    if (!p1 || !p2) return;
    const mid = p1.clone().add(p2).multiplyScalar(0.5);
    mid.x += (p1.z - p2.z) * 0.07;
    mid.z += (p2.x - p1.x) * 0.07;
    mid.y = 0.46;

    const curve = new THREE.CatmullRomCurve3([p1.clone().setY(0.46), mid, p2.clone().setY(0.46)]);
    roadCurves.push({ curve, from: a, to: b });

    const roadMesh = new THREE.Mesh(
      buildFlatRoadGeometry(curve, 0.58, 52),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85, side: THREE.DoubleSide })
    );
    scene.add(roadMesh);

    const pts = curve.getPoints(52);
    const centerLine = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(pts.map((p) => new THREE.Vector3(p.x, 0.48, p.z))),
      new THREE.LineDashedMaterial({ color: 0xfacc15, dashSize: 0.35, gapSize: 0.25 })
    );
    centerLine.computeLineDistances();
    scene.add(centerLine);
  });

  const totalTrucks = Math.min(22, vehicles.length);
  for (let i = 0; i < totalTrucks; i++) {
    const v = vehicles[i];
    const rc = roadCurves[i % roadCurves.length];
    if (!rc) continue;

    const isAlert = v.vehicle_status === 'Maintenance' || v.maintenance_count_alert === 1 || v.breakdown >= 20;
    const isVan = (v.vehicle_model || '').includes('Sprinter') || (v.vehicle_model || '').includes('Transit') || (v.vehicle_model || '').includes('ProMaster');
    const truckObj = createTruckMesh(isAlert, isVan);
    const routeLbl = `${rc.from.replace(' Main Hub','').replace(' Hub','')} ↔ ${rc.to.replace(' Main Hub','').replace(' Hub','')}`;

    truckObj.group.traverse((c) => {
      if (c.isMesh) c.userData = { kind: 'vehicle', payload: v, route: routeLbl };
    });
    scene.add(truckObj.group);
    clickTargets.push(truckObj.group);

    trucks.push({
      ...truckObj,
      curve: rc.curve,
      routeName: routeLbl,
      payload: v,
      t: Math.random(),
      dir: i % 2 === 0 ? 1 : -1,
      speed: 0.032 + (i % 4) * 0.011
    });
  }
}

function buildFlatRoadGeometry(curve, width, segments) {
  const pts = curve.getSpacedPoints(segments);
  const positions = [], indices = [];
  const up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < pts.length; i++) {
    const tangent = curve.getTangentAt(i / segments).normalize();
    const side = new THREE.Vector3().crossVectors(tangent, up).normalize().multiplyScalar(width / 2);
    const l = pts[i].clone().sub(side), r = pts[i].clone().add(side);
    positions.push(l.x, 0.465, l.z, r.x, 0.465, r.z);
    if (i < pts.length - 1) {
      const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
      indices.push(a, c, b, b, c, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createWorkerMesh(vestColor) {
  const g = new THREE.Group();
  const skin = new THREE.MeshStandardMaterial({ color: 0xfdba74, roughness: 0.7 });
  const vest = new THREE.MeshStandardMaterial({ color: vestColor, roughness: 0.5 });
  const pants = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.8 });

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), skin);
  head.position.y = 0.31;
  const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.062, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xffffff }));
  helmet.position.y = 0.32;
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.14, 0.065), vest);
  torso.position.y = 0.20; torso.castShadow = true;

  const legL = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.13, 0.045), pants);
  legL.position.set(-0.028, 0.07, 0);
  const legR = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.13, 0.045), pants);
  legR.position.set(0.028, 0.07, 0);

  const armL = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.11, 0.035), vest);
  armL.position.set(-0.078, 0.20, 0);
  const armR = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.11, 0.035), vest);
  armR.position.set(0.078, 0.20, 0);

  g.add(head, helmet, torso, legL, legR, armL, armR);
  return { group: g, legL, legR, armL, armR };
}

function createTruckMesh(isAlert, isVan) {
  const g = new THREE.Group();
  const cabCol = isAlert ? 0xf43f5e : 0x0466c8;
  const len = isVan ? 0.38 : 0.58;

  const trailer = new THREE.Mesh(
    new THREE.BoxGeometry(0.25, 0.22, len),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35, metalness: 0.15 })
  );
  trailer.position.set(0, 0.17, -0.10); trailer.castShadow = true;
  g.add(trailer);

  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.255, 0.045, len * 0.85), new THREE.MeshStandardMaterial({ color: cabCol }));
  stripe.position.set(0, 0.17, -0.10);
  g.add(stripe);

  const cab = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.19, 0.20), new THREE.MeshStandardMaterial({ color: cabCol, roughness: 0.3 }));
  cab.position.set(0, 0.15, len / 2 + 0.02); cab.castShadow = true;
  g.add(cab);

  const glass = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.08, 0.02), new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.1, metalness: 0.8 }));
  glass.position.set(0, 0.18, len / 2 + 0.12);
  g.add(glass);

  const wheelGeo = new THREE.CylinderGeometry(0.055, 0.055, 0.27, 10);
  wheelGeo.rotateZ(Math.PI / 2);
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.9 });
  [-0.22, len / 2 + 0.02].forEach((wz) => {
    const axle = new THREE.Mesh(wheelGeo, wheelMat);
    axle.position.set(0, 0.055, wz);
    g.add(axle);
  });

  const hlMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfef08a, emissiveIntensity: 0.4 });
  const headlight = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.04, 0.02), hlMat);
  headlight.position.set(0, 0.10, len / 2 + 0.13);
  g.add(headlight);

  const beamGeo = new THREE.ConeGeometry(0.28, 0.9, 12, 1, true);
  beamGeo.rotateX(-Math.PI / 2);
  const headBeam = new THREE.Mesh(beamGeo, new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.24, side: THREE.DoubleSide }));
  headBeam.position.set(0, 0.10, len / 2 + 0.58);
  headBeam.visible = false;
  g.add(headBeam);

  let beacon = null;
  if (isAlert) {
    beacon = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), new THREE.MeshBasicMaterial({ color: 0xf43f5e }));
    beacon.position.set(0, 0.29, len / 2 + 0.02);
    g.add(beacon);
  }
  return { group: g, headlight, headBeam, beacon };
}

function populateLeftFeed(data) {
  const hubBox = document.getElementById('hub-quick-list');
  const hubs = [...(data.hubs || [])].sort((a, b) => b.total_orders - a.total_orders);
  hubBox.innerHTML = '';
  hubs.forEach((h) => {
    const cls = h.otd_pct >= 80.5 ? 'q-good' : h.otd_pct >= 79.0 ? 'q-warn' : 'q-bad';
    const row = document.createElement('div');
    row.className = 'q-item';
    row.innerHTML = `<span>${h.hubname.replace(' Main Hub','').replace(' Hub','')}</span><span class="q-pill ${cls}">${h.otd_pct.toFixed(1)}%</span>`;
    row.addEventListener('click', () => {
      const geo = HUB_GEO[h.hubname];
      if (geo) focusTarget(lonToX(geo.lon), latToZ(geo.lat));
      inspectHub(h);
    });
    hubBox.appendChild(row);
  });

  const alertBox = document.getElementById('alert-fleet-list');
  const vehs = [...(data.vehicles || [])].sort((a, b) => b.breakdown - a.breakdown).slice(0, 5);
  alertBox.innerHTML = '';
  vehs.forEach((v) => {
    const isMaint = v.vehicle_status === 'Maintenance';
    const row = document.createElement('div');
    row.className = 'q-item';
    row.innerHTML = `<span>${v.vehicle_code} • ${v.vehicle_model.split(' ')[0]}</span><span class="q-pill ${isMaint ? 'q-bad' : 'q-warn'}">${v.breakdown} BD</span>`;
    row.addEventListener('click', () => inspectVehicle(v, 'TX Highway'));
    alertBox.appendChild(row);
  });
}

function inspectHub(h) {
  const util = Math.min(100, (h.avg_daily_orders / h.hub_capacity) * 100);
  const col = getOtdColor(h.otd_pct);
  document.getElementById('insp-type').textContent = 'TEXAS CITY WAREHOUSE';
  document.getElementById('insp-title').textContent = h.hubname;
  document.getElementById('insp-ring-val').textContent = `${h.otd_pct.toFixed(1)}%`;
  document.getElementById('insp-ring-lbl').textContent = 'OTD %';
  const ring = document.getElementById('insp-ring');
  ring.style.stroke = `#${col.toString(16).padStart(6, '0')}`;
  ring.style.strokeDasharray = `${((h.otd_pct / 100) * 201.1).toFixed(1)} 201.1`;

  document.getElementById('insp-meta').innerHTML = `
    <div class="im-box"><div class="im-v">${h.total_orders.toLocaleString()}</div><div class="im-l">Total Orders</div></div>
    <div class="im-box"><div class="im-v">${h.hub_capacity}</div><div class="im-l">Rated Cap</div></div>
    <div class="im-box"><div class="im-v">${h.avg_daily_orders.toFixed(1)}/d</div><div class="im-l">Daily Avg</div></div>
    <div class="im-box"><div class="im-v">${h.avg_proc_hours.toFixed(2)}h</div><div class="im-l">Dock Proc</div></div>
  `;
  document.getElementById('insp-bar-title').textContent = 'Capacity Utilization';
  document.getElementById('insp-bar-pct').textContent = `${util.toFixed(1)}%`;
  document.getElementById('insp-bar-fill').style.width = `${Math.max(4, util * 8)}%`;
  document.getElementById('inspector-card').classList.remove('hidden');
}

function inspectVehicle(v, routeName) {
  const isMaint = v.vehicle_status === 'Maintenance';
  document.getElementById('insp-type').textContent = `LIVE FLEET • ${routeName || 'TX HIGHWAY'}`;
  document.getElementById('insp-title').textContent = `${v.vehicle_code} (${v.vehicle_model})`;
  document.getElementById('insp-ring-val').textContent = `${v.otd_pct.toFixed(1)}%`;
  document.getElementById('insp-ring-lbl').textContent = 'UNIT OTD';
  const ring = document.getElementById('insp-ring');
  ring.style.stroke = isMaint ? '#f43f5e' : '#0466c8';
  ring.style.strokeDasharray = `${((v.otd_pct / 100) * 201.1).toFixed(1)} 201.1`;

  document.getElementById('insp-meta').innerHTML = `
    <div class="im-box"><div class="im-v">${v.vehicle_status}</div><div class="im-l">Status</div></div>
    <div class="im-box"><div class="im-v">${v.breakdown}</div><div class="im-l">Breakdowns</div></div>
    <div class="im-box"><div class="im-v">${v.total_orders.toLocaleString()}</div><div class="im-l">Orders</div></div>
    <div class="im-box"><div class="im-v">${v.age_years.toFixed(1)}y</div><div class="im-l">Asset Age</div></div>
  `;
  document.getElementById('insp-bar-title').textContent = 'Maintenance Risk Exposure';
  document.getElementById('insp-bar-pct').textContent = `${v.breakdown} / 28 BD`;
  document.getElementById('insp-bar-fill').style.width = `${Math.min(100, (v.breakdown / 28) * 100)}%`;
  document.getElementById('inspector-card').classList.remove('hidden');
}

function inspectDriver(d, hubName) {
  document.getElementById('insp-type').textContent = `DRIVER / STAFF • ${hubName}`;
  document.getElementById('insp-title').textContent = d.drivername;
  document.getElementById('insp-ring-val').textContent = `${d.otd_pct.toFixed(1)}%`;
  document.getElementById('insp-ring-lbl').textContent = 'DRIVER OTD';
  const ring = document.getElementById('insp-ring');
  ring.style.stroke = d.performance_rating >= 4 ? '#10b981' : d.performance_rating <= 2 ? '#f43f5e' : '#0466c8';
  ring.style.strokeDasharray = `${((d.otd_pct / 100) * 201.1).toFixed(1)} 201.1`;

  document.getElementById('insp-meta').innerHTML = `
    <div class="im-box"><div class="im-v">${d.employment_type}</div><div class="im-l">Tier</div></div>
    <div class="im-box"><div class="im-v">${d.performance_rating}.0 ★</div><div class="im-l">Rating</div></div>
    <div class="im-box"><div class="im-v">${d.total_orders.toLocaleString()}</div><div class="im-l">Orders</div></div>
    <div class="im-box"><div class="im-v">${d.experience_years} yrs</div><div class="im-l">Tenure</div></div>
  `;
  document.getElementById('insp-bar-title').textContent = 'Customer Satisfaction (CSAT)';
  document.getElementById('insp-bar-pct').textContent = `${d.avg_csat.toFixed(2)} / 5.0`;
  document.getElementById('insp-bar-fill').style.width = `${(d.avg_csat / 5) * 100}%`;
  document.getElementById('inspector-card').classList.remove('hidden');
}

function showHoverTip(e, rect, u) {
  let html = '';
  if (u.kind === 'vehicle') {
    const v = u.payload;
    html = `
      <div class='ht-tag'>LIVE FLEET • ${u.route}</div>
      <div class='ht-title'>${v.vehicle_code} • ${v.vehicle_model}</div>
      <div class='ht-grid'>
        <span class='ht-k'>Status</span><span class='ht-v'>${v.vehicle_status}</span>
        <span class='ht-k'>Breakdowns</span><span class='ht-v'>${v.breakdown}</span>
        <span class='ht-k'>OTD %</span><span class='ht-v'>${v.otd_pct.toFixed(1)}%</span>
        <span class='ht-k'>Orders</span><span class='ht-v'>${v.total_orders.toLocaleString()}</span>
      </div>`;
  } else if (u.kind === 'driver') {
    const d = u.payload;
    html = `
      <div class='ht-tag'>DRIVER • ${u.hub}</div>
      <div class='ht-title'>${d.drivername}</div>
      <div class='ht-grid'>
        <span class='ht-k'>Tier</span><span class='ht-v'>${d.employment_type}</span>
        <span class='ht-k'>OTD %</span><span class='ht-v'>${d.otd_pct.toFixed(1)}%</span>
        <span class='ht-k'>Rating</span><span class='ht-v'>${d.performance_rating}.0 ★</span>
        <span class='ht-k'>Orders</span><span class='ht-v'>${d.total_orders.toLocaleString()}</span>
      </div>`;
  } else if (u.kind === 'hub') {
    const h = u.payload;
    html = `
      <div class='ht-tag'>TEXAS HUB WAREHOUSE</div>
      <div class='ht-title'>${h.hubname}</div>
      <div class='ht-grid'>
        <span class='ht-k'>Orders</span><span class='ht-v'>${h.total_orders.toLocaleString()}</span>
        <span class='ht-k'>OTD %</span><span class='ht-v'>${h.otd_pct.toFixed(1)}%</span>
        <span class='ht-k'>Capacity</span><span class='ht-v'>${h.hub_capacity} units</span>
        <span class='ht-k'>Dock Proc</span><span class='ht-v'>${h.avg_proc_hours.toFixed(2)}h</span>
      </div>`;
  }
  if (!html) return hideHoverTip();
  hoverTip.innerHTML = html;
  hoverTip.classList.remove('hidden');
  const px = Math.min(rect.width - 250, Math.max(12, e.clientX - rect.left + 16));
  const py = Math.min(rect.height - 135, Math.max(12, e.clientY - rect.top - 20));
  hoverTip.style.left = `${px}px`;
  hoverTip.style.top = `${py}px`;
}

function hideHoverTip() {
  hoverTip.classList.add('hidden');
  if (renderer) renderer.domElement.style.cursor = 'grab';
}

function onCanvasHover(e) {
  const rect = renderer.domElement.getBoundingClientRect();
  mouseVec.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  mouseVec.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(mouseVec, camera);
  const hits = raycaster.intersectObjects(clickTargets, true);
  if (hits.length > 0 && hits[0].object.userData?.kind) {
    renderer.domElement.style.cursor = 'pointer';
    showHoverTip(e, rect, hits[0].object.userData);
  } else {
    hideHoverTip();
  }
}

function onCanvasClick(e) {
  const rect = renderer.domElement.getBoundingClientRect();
  mouseVec.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  mouseVec.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(mouseVec, camera);
  const hits = raycaster.intersectObjects(clickTargets, true);
  if (hits.length > 0) {
    const u = hits[0].object.userData;
    if (u?.kind === 'hub') inspectHub(u.payload);
    else if (u?.kind === 'vehicle') inspectVehicle(u.payload, u.route);
    else if (u?.kind === 'driver') inspectDriver(u.payload, u.hub);
  }
}

function focusTarget(x, z) {
  controls.target.set(x, 0.7, z);
  camera.position.set(x - 1.2, 4.8, z + 6.5);
}

function bindViewportControls() {
  document.getElementById('insp-close').addEventListener('click', () => {
    document.getElementById('inspector-card').classList.add('hidden');
  });
  document.getElementById('btn-play').addEventListener('click', (e) => {
    isPlaying = !isPlaying;
    e.target.textContent = isPlaying ? '⏸ Pause' : '▶ Play';
  });
  document.getElementById('btn-speed').addEventListener('click', (e) => {
    speedMult = speedMult === 1 ? 2 : speedMult === 2 ? 3 : 1;
    e.target.textContent = `⚡ ${speedMult}x Speed`;
  });
  document.getElementById('btn-reset').addEventListener('click', () => {
    camera.position.set(0, 17, 26);
    controls.target.set(-1, 0.8, 0.5);
  });
  document.getElementById('btn-cam-dfw').addEventListener('click', () => {
    focusTarget(lonToX(-96.95), latToZ(32.77));
  });
  document.getElementById('btn-cam-hou').addEventListener('click', () => {
    focusTarget(lonToX(-95.37), latToZ(29.76));
  });
  document.getElementById('btn-cam-west').addEventListener('click', () => {
    focusTarget(lonToX(-106.48), latToZ(31.76));
  });
}

function onResize() {
  if (!renderer || !container) return;
  const w = container.clientWidth || 1000;
  const h = container.clientHeight || 600;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
  labelRenderer.setSize(w, h);
}

const clock = new THREE.Clock();
const upVec = new THREE.Vector3(0, 1, 0);

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);

  if (isPlaying) {
    const tNow = clock.elapsedTime;
    clouds.forEach((c) => {
      c.group.position.x += dt * c.speed * speedMult;
      if (c.group.position.x > 30) c.group.position.x = -30;
    });

    trucks.forEach((tr) => {
      tr.t += dt * tr.speed * speedMult * tr.dir;
      if (tr.t > 1) { tr.t = 1; tr.dir = -1; }
      if (tr.t < 0) { tr.t = 0; tr.dir = 1; }
      const pos = tr.curve.getPointAt(tr.t);
      const nextT = Math.max(0, Math.min(1, tr.t + 0.01 * tr.dir));
      const nextPos = tr.curve.getPointAt(nextT);
      const tangent = nextPos.clone().sub(pos).normalize();
      const laneOffset = new THREE.Vector3().crossVectors(tangent, upVec).normalize().multiplyScalar(0.14);

      tr.group.position.copy(pos).add(laneOffset);
      tr.group.position.y = 0.465;
      tr.group.lookAt(nextPos.clone().add(laneOffset).setY(0.465));

      if (tr.beacon) tr.beacon.visible = Math.sin(tNow * 8) > 0;
    });

    workers.forEach((w) => {
      const cycle = Math.sin(tNow * w.speed * speedMult + w.phase);
      const offset = cycle * w.range;
      const swing = Math.sin(tNow * w.speed * 4 * speedMult + w.phase) * 0.45;
      if (w.axis === 'x') {
        w.group.position.x = w.originX + offset;
        w.group.rotation.y = Math.cos(tNow * w.speed * speedMult + w.phase) > 0 ? Math.PI / 2 : -Math.PI / 2;
      } else {
        w.group.position.z = w.originZ + offset;
        w.group.rotation.y = Math.cos(tNow * w.speed * speedMult + w.phase) > 0 ? 0 : Math.PI;
      }
      w.legL.rotation.x = swing;
      w.legR.rotation.x = -swing;
      w.armL.rotation.x = -swing * 0.8;
      w.armR.rotation.x = swing * 0.8;
    });
  }

  controls.update();
  renderer.render(scene, camera);
  labelRenderer.render(scene, camera);
}

boot();