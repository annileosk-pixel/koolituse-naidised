import * as THREE from 'three';
import { ALUS, REEGLID, VOORUD, yhik, moodud, maandumisKorgus, virn, hinda, kokkuvote, piirid } from './rules.js';
import { SCORM } from './scorm.js';

const $ = id => document.getElementById(id);
const PI2 = Math.PI / 2;
const POHI = -ALUS.H;                 // põranda kõrgus (aluse pealispind on z = 0)
const RIIUL = { x0: -2950, x1: -650, y0: 150, y1: 650, tasemed: [POHI + 100, POHI + 750, POHI + 1400], tipp: POHI + 2050 };
const HOLJUK = 60;                    // käes olev kast hõljub maandumiskohast nii palju kõrgemal
const ALUSE_KG = 25;

/* ---------- Seis ---------- */
let puude = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);     // telefon või tahvel
if (puude) { document.body.classList.add('puude'); document.getElementById('vaateVihje').textContent = 'Üks sõrm: pööra vaadet · kaks sõrme: suurenda ja nihuta · puuduta kaupa, et see kätte võtta.'; }
const S = { voor: 0, p: [[], []], kile: [false, false], esitus: null, parim: null, alustatud: false };
let kastid = [];                      // käimasoleva vooru kastide kirjeldused
const objektid = new Map();           // id → { k, mesh, mats, riiul }
let kaes = null;                      // { id, rot, tip, koht, lohistus, liikus }
let lukus = false;                    // animatsiooni ajal või pärast kiletamist ei saa kaste liigutada
let vaadeldav = null;
let punased = [];

/* ---------- Märgiste joonistamine ---------- */
function joonistaMark(ctx, tyyp, x, y, s, arv) {
  ctx.save();
  ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = '#111'; ctx.strokeStyle = '#111'; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (tyyp === 'orn') {
    ctx.beginPath(); ctx.moveTo(0.26, 0.1); ctx.lineTo(0.74, 0.1);
    ctx.bezierCurveTo(0.74, 0.42, 0.62, 0.54, 0.5, 0.56);
    ctx.bezierCurveTo(0.38, 0.54, 0.26, 0.42, 0.26, 0.1); ctx.fill();
    ctx.lineWidth = 0.06; ctx.beginPath(); ctx.moveTo(0.5, 0.54); ctx.lineTo(0.5, 0.84); ctx.stroke();
    ctx.lineWidth = 0.07; ctx.beginPath(); ctx.moveTo(0.32, 0.88); ctx.lineTo(0.68, 0.88); ctx.stroke();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 0.035;
    ctx.beginPath(); ctx.moveTo(0.56, 0.1); ctx.lineTo(0.47, 0.24); ctx.lineTo(0.56, 0.3); ctx.lineTo(0.5, 0.44); ctx.stroke();
  } else if (tyyp === 'ules') {
    ctx.lineWidth = 0.07; ctx.beginPath(); ctx.moveTo(0.14, 0.9); ctx.lineTo(0.86, 0.9); ctx.stroke();
    for (const cx of [0.32, 0.68]) {
      ctx.fillRect(cx - 0.05, 0.36, 0.1, 0.44);
      ctx.beginPath(); ctx.moveTo(cx, 0.08); ctx.lineTo(cx + 0.15, 0.38); ctx.lineTo(cx - 0.15, 0.38); ctx.closePath(); ctx.fill();
    }
  } else if (tyyp === 'kuiv') {
    ctx.beginPath(); ctx.arc(0.5, 0.56, 0.36, Math.PI, 0); ctx.closePath(); ctx.fill();
    ctx.lineWidth = 0.055; ctx.beginPath(); ctx.moveTo(0.5, 0.56); ctx.lineTo(0.5, 0.84);
    ctx.arc(0.43, 0.84, 0.07, 0, Math.PI); ctx.stroke();
    ctx.lineWidth = 0.04;
    for (const cx of [0.2, 0.35, 0.5, 0.65, 0.8]) { ctx.beginPath(); ctx.moveTo(cx + 0.02, 0.04); ctx.lineTo(cx - 0.02, 0.13); ctx.stroke(); }
  } else if (tyyp === 'maxkg') {
    ctx.lineWidth = 0.05; ctx.strokeRect(0.27, 0.66, 0.46, 0.26);
    ctx.lineWidth = 0.07; ctx.beginPath(); ctx.moveTo(0.12, 0.57); ctx.lineTo(0.88, 0.57); ctx.stroke();
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.font = '700 0.27px Arial, sans-serif'; ctx.fillText((arv == null ? '…' : arv) + ' kg', 0.5, 0.28);
    ctx.font = '700 0.19px Arial, sans-serif'; ctx.fillText('max', 0.5, 0.48);
  }
  ctx.restore();
}

function kastiMargid(k) {
  const m = [];
  if (k.orn) m.push(['orn']);
  if (k.ules) m.push(['ules']);
  if (k.maxkg != null) m.push(['maxkg', k.maxkg]);
  if (k.kuiv) m.push(['kuiv']);
  return m;
}

function sobitaTekst(ctx, tekst, kaal, suurus, laius) {
  ctx.font = `${kaal} ${suurus}px Arial, sans-serif`;
  const w = ctx.measureText(tekst).width;
  if (w > laius) { suurus = suurus * laius / w; ctx.font = `${kaal} ${suurus}px Arial, sans-serif`; }
  return suurus;
}

// Kasti etiketiga külg: papp + valge kleebis nime, sisu, kaalu ja märgistega.
function joonistaEtikett(ctx, k, W, H) {
  ctx.fillStyle = k.v; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(60,40,20,.07)'; ctx.lineWidth = 1;
  for (let y = 3; y < H; y += 7) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  const m = Math.min(W, H) * 0.07, sw = W - 2 * m, sh = H - 2 * m;
  ctx.fillStyle = '#fff'; ctx.strokeStyle = '#222'; ctx.lineWidth = Math.max(2, W * 0.006);
  ctx.beginPath(); ctx.roundRect(m, m, sw, sh, m * 0.5); ctx.fill(); ctx.stroke();
  const margid = kastiMargid(k);
  const sis = sw * 0.06, tl = sw - 2 * sis;
  ctx.fillStyle = '#111'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  const tekstiH = margid.length ? sh * 0.52 : sh * 0.8;
  let y = m + tekstiH * 0.1;
  let s = sobitaTekst(ctx, k.nimi.toUpperCase(), 700, tekstiH * 0.3, tl); y += s; ctx.fillText(k.nimi.toUpperCase(), W / 2, y);
  s = sobitaTekst(ctx, k.sisu, 400, tekstiH * 0.25, tl); y += s * 1.35; ctx.fillText(k.sisu, W / 2, y);
  const kaal = 'Kaal ' + k.kg + ' kg';
  s = sobitaTekst(ctx, kaal, 700, tekstiH * 0.25, tl); y += s * 1.3; ctx.fillText(kaal, W / 2, y);
  if (margid.length) {
    const vahe = sw * 0.04;
    const ms = Math.min(sh * 0.38, (tl - vahe * (margid.length - 1)) / margid.length);
    const kokku = ms * margid.length + vahe * (margid.length - 1);
    let x = W / 2 - kokku / 2;
    const my = m + sh - ms - sh * 0.05;
    for (const [t, arv] of margid) {
      ctx.strokeStyle = '#111'; ctx.lineWidth = Math.max(1.5, ms * 0.03); ctx.strokeRect(x, my, ms, ms);
      joonistaMark(ctx, t, x, my, ms, arv); x += ms + vahe;
    }
  }
}

function joonistaTranspordiEtikett(ctx, W, H, kg) {
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = '#111'; ctx.lineWidth = 6; ctx.strokeRect(3, 3, W - 6, H - 6);
  ctx.fillStyle = '#111'; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  ctx.font = '700 30px Arial, sans-serif'; ctx.fillText('TRANSPORDIETIKETT', 24, 46);
  ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(12, 60); ctx.lineTo(W - 12, 60); ctx.stroke();
  ctx.font = '400 22px Arial, sans-serif'; ctx.fillText('Saatja: Ehituskaupade logistikakeskus', 24, 94);
  ctx.font = '700 34px Arial, sans-serif'; ctx.fillText('Saaja: Näidisehitus OÜ', 24, 140);
  ctx.font = '400 24px Arial, sans-serif'; ctx.fillText('Tartu', 24, 172);
  ctx.beginPath(); ctx.moveTo(12, 190); ctx.lineTo(W - 12, 190); ctx.stroke();
  ctx.font = '700 26px Arial, sans-serif'; ctx.fillText('Alus 1 / 1', 24, 226);
  ctx.textAlign = 'right'; ctx.fillText('Brutokaal ' + kg + ' kg', W - 24, 226);
  let x = 40, i = 7;
  while (x < W - 44) {            // väljamõeldud vöötkood
    i = (i * 37 + 11) % 101; const w = 2 + (i % 4) * 2;
    ctx.fillRect(x, 246, w, 110); x += w + 3 + (i % 3) * 2;
  }
  ctx.textAlign = 'center'; ctx.font = '400 22px Arial, sans-serif';
  ctx.fillText('(00) 0 4740000 00000001 8', W / 2, 390);
}

/* ---------- 3D-stseen ---------- */
const louend = $('louend');
const renderer = new THREE.WebGLRenderer({ canvas: louend, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const stseen = new THREE.Scene();
const kaamera = new THREE.PerspectiveCamera(35, 1.5, 100, 40000);
kaamera.up.set(0, 0, 1);

// Kaamera tiirleb alati ümber kaubaaluse. Kaugelt vaadates nihutatakse pilti nii, et ka riiul mahuks ära;
// lähemale suumides jääb alus ekraani keskele.
const ALGVAADE = { az: 0.38, el: 0.46, d: 6100, sx: 600, sy: 400, sz: 330 };
const LAHIVAADE = { az: 0.5, el: 0.5, d: 3500, sx: 600, sy: 400, sz: 330 };
const ALUSEVAADE = { az: 0.95, el: 0.36, d: 3900, sx: 600, sy: 400, sz: 320 };
const kaam = { ...ALGVAADE };
const vaateSuurus = new THREE.Vector2();
function uuendaKaamera() {
  const c = Math.cos(kaam.el);
  kaamera.position.set(kaam.sx + kaam.d * c * Math.sin(kaam.az), kaam.sy - kaam.d * c * Math.cos(kaam.az), kaam.sz + kaam.d * Math.sin(kaam.el));
  kaamera.lookAt(kaam.sx, kaam.sy, kaam.sz);
  renderer.getSize(vaateSuurus);
  const W = vaateSuurus.x, H = vaateSuurus.y, k = Math.min(1, Math.max(0, (kaam.d - 3600) / 2500));
  kaamera.setViewOffset(W, H, -0.27 * k * Math.cos(kaam.az) * W, -0.07 * k * H, W, H);
}

stseen.add(new THREE.HemisphereLight(0xffffff, 0xb7b0a6, 1.9));
const paike = new THREE.DirectionalLight(0xffffff, 1.6);
paike.position.set(1800, -3200, 5200); paike.target.position.set(-400, 400, 0);
paike.castShadow = true; paike.shadow.mapSize.set(2048, 2048);
Object.assign(paike.shadow.camera, { left: -3600, right: 3600, top: 3600, bottom: -3600, near: 500, far: 12000 });
paike.shadow.bias = -0.0005;
stseen.add(paike, paike.target);

function plokk(sx, sy, sz, x, y, z, mat, vanem = stseen) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), mat);
  m.position.set(x + sx / 2, y + sy / 2, z + sz / 2); m.castShadow = true; m.receiveShadow = true;
  vanem.add(m); return m;
}

// Põrand
{
  const p = new THREE.Mesh(new THREE.PlaneGeometry(30000, 30000), new THREE.MeshLambertMaterial({ color: 0xcfd6dc }));
  p.position.z = POHI; p.receiveShadow = true; stseen.add(p);
}
// EUR-alus (pealispind z = 0)
{
  const puit = new THREE.MeshLambertMaterial({ color: 0xc9a66b }), puit2 = new THREE.MeshLambertMaterial({ color: 0xb8935a });
  for (const [y, w] of [[0, 145], [187, 100], [327, 145], [513, 100], [655, 145]]) plokk(1200, w, 22, 0, y, -22, puit);
  for (const x of [0, 527, 1055]) {
    plokk(145, 800, 22, x, 0, -44, puit2);
    for (const y of [0, 350, 700]) plokk(145, 100, 78, x, y, -122, puit2);
  }
  for (const [y, w] of [[0, 100], [327, 145], [700, 100]]) plokk(1200, w, 22, 0, y, -144, puit);
}
// Riiul
{
  const post = new THREE.MeshLambertMaterial({ color: 0x2d5f8b }), tala = new THREE.MeshLambertMaterial({ color: 0xe07b1a });
  const plaat = new THREE.MeshLambertMaterial({ color: 0xd8c39a });
  const k = RIIUL.tipp - POHI;
  for (const x of [RIIUL.x0 - 60, RIIUL.x1]) for (const y of [RIIUL.y0, RIIUL.y1 - 60]) plokk(60, 60, k, x, y, POHI, post);
  for (const z of RIIUL.tasemed) {
    plokk(RIIUL.x1 - RIIUL.x0, RIIUL.y1 - RIIUL.y0 - 20, 30, RIIUL.x0, RIIUL.y0 + 10, z - 30, plaat);
    for (const y of [RIIUL.y0, RIIUL.y1 - 40]) plokk(RIIUL.x1 - RIIUL.x0, 40, 90, RIIUL.x0, y, z - 100, tala);
  }
}
// Kõrguse piir (1000 mm)
{
  const g = new THREE.BufferGeometry().setFromPoints([[0, 0], [ALUS.L, 0], [ALUS.L, ALUS.W], [0, ALUS.W], [0, 0]].map(([x, y]) => new THREE.Vector3(x, y, ALUS.MAXK)));
  const joon = new THREE.Line(g, new THREE.LineDashedMaterial({ color: 0xb3261e, dashSize: 60, gapSize: 40, transparent: true, opacity: 0.7 }));
  joon.computeLineDistances(); stseen.add(joon);
  const c = document.createElement('canvas'); c.width = 256; c.height = 64;
  const x = c.getContext('2d'); x.fillStyle = '#b3261e'; x.font = '700 34px Arial, sans-serif'; x.textAlign = 'center'; x.fillText('max 1000 mm', 128, 44);
  const silt = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthTest: false }));
  silt.scale.set(420, 105, 1); silt.position.set(ALUS.L, ALUS.W, ALUS.MAXK + 70); stseen.add(silt);
}
// Maandumiskoha märk
const jalg = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0x0f6e84, transparent: true, opacity: 0.45, depthWrite: false }));
jalg.visible = false; stseen.add(jalg);

const kastiGrupp = new THREE.Group(); stseen.add(kastiGrupp);
const kileGrupp = new THREE.Group(); stseen.add(kileGrupp);

function tekstuur(canvas) {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return t;
}

// Ämber: kooniline silinder, etikett kohaliku +x suuna poole (nagu kastil).
function looAmber(k) {
  const r = k.w / 2;
  const geo = new THREE.CylinderGeometry(r, r * 0.86, k.h, 40); geo.rotateX(PI2);     // telg püsti (z)
  const mm = 1.28, W = Math.round(2 * Math.PI * r * mm), H = Math.round(k.h * mm);
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d');
  x.fillStyle = k.v; x.fillRect(0, 0, W, H);
  x.fillStyle = 'rgba(40,60,80,.16)'; x.fillRect(0, H * 0.05, W, H * 0.035); x.fillRect(0, H * 0.13, W, H * 0.02);
  const e = document.createElement('canvas'); e.width = Math.round(W * 0.3); e.height = Math.round(H * 0.74);
  joonistaEtikett(e.getContext('2d'), k, e.width, e.height);
  x.drawImage(e, Math.round(W * 0.25 - e.width / 2), Math.round(H * 0.2));               // u = 0,25 on +x suund
  const c2 = document.createElement('canvas'); c2.width = c2.height = 256;
  const y = c2.getContext('2d'); y.fillStyle = '#dfe4e8'; y.fillRect(0, 0, 256, 256);
  y.strokeStyle = 'rgba(40,60,80,.35)'; y.lineWidth = 6;
  for (const rr of [118, 96]) { y.beginPath(); y.arc(128, 128, rr, 0, Math.PI * 2); y.stroke(); }
  const mats = [
    new THREE.MeshLambertMaterial({ map: tekstuur(c) }),
    new THREE.MeshLambertMaterial({ map: tekstuur(c2) }),
    new THREE.MeshLambertMaterial({ color: new THREE.Color(k.v) }),
  ];
  const mesh = new THREE.Mesh(geo, mats);
  mesh.castShadow = true; mesh.receiveShadow = true; mesh.rotation.order = 'ZYX'; mesh.userData.id = k.id;
  mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, 40), new THREE.LineBasicMaterial({ color: 0x6b7780 })));
  kastiGrupp.add(mesh);
  return { k, mesh, mats, riiul: null };
}

// Kanister: virnastatav. Kere peal on kaks õlga, mille vahel on kork ja sang; järgmine kanister toetub õlgadele.
// Etikett kohaliku +x suuna poole.
function looKanister(k) {
  const hb = k.h * 0.8, lisa = k.h - hb, varv = new THREE.Color(k.v);
  const geo = new THREE.BoxGeometry(k.w, hb, k.d); geo.rotateX(PI2); geo.translate(0, 0, -lisa / 2);
  const mm = 1.28, c = document.createElement('canvas'); c.width = Math.round(k.d * mm); c.height = Math.round(hb * mm);
  joonistaEtikett(c.getContext('2d'), k, c.width, c.height);
  const kulg = () => new THREE.MeshLambertMaterial({ color: varv });
  const kereMats = [new THREE.MeshLambertMaterial({ map: tekstuur(c) }), kulg(), kulg(), kulg(), kulg(), kulg()];
  const mesh = new THREE.Mesh(geo, kereMats);
  mesh.castShadow = true; mesh.receiveShadow = true; mesh.rotation.order = 'ZYX'; mesh.userData.id = k.id;
  const joon = new THREE.LineBasicMaterial({ color: 0x2c3540 });
  mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo), joon));
  const mats = [...kereMats];
  const osa = (g, mat, x, y, z, servad) => {
    const m = new THREE.Mesh(g, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; mesh.add(m); mats.push(mat);
    if (servad) m.add(new THREE.LineSegments(new THREE.EdgesGeometry(g), joon));
  };
  const ylaZ = k.h / 2 - lisa / 2, olaD = k.d * 0.22;
  for (const sy of [-1, 1]) osa(new THREE.BoxGeometry(k.w, olaD, lisa), kulg(), 0, sy * (k.d / 2 - olaD / 2), ylaZ, true);     // õlad
  osa(new THREE.BoxGeometry(k.w * 0.24, k.d - 2 * olaD, lisa * 0.34), kulg(), -k.w * 0.2, 0, k.h / 2 - lisa * 0.3, false);        // sang õlgade vahel
  const kg = new THREE.CylinderGeometry(k.w * 0.15, k.w * 0.15, lisa * 0.7, 20); kg.rotateX(PI2);
  osa(kg, new THREE.MeshLambertMaterial({ color: 0xc23b22 }), k.w * 0.22, 0, k.h / 2 - lisa + lisa * 0.35, false);                // kork
  kastiGrupp.add(mesh);
  return { k, mesh, mats, riiul: null };
}

function looKast(k) {
  if (k.kuju === 'amber') return looAmber(k);
  if (k.kuju === 'kanister') return looKanister(k);
  const geo = new THREE.BoxGeometry(k.w, k.h, k.d); geo.rotateX(PI2);   // kohalik: x = w, y = d, z = h (üles)
  const mm = 1.28;
  const c = document.createElement('canvas'); c.width = Math.round(k.d * mm); c.height = Math.round(k.h * mm);
  joonistaEtikett(c.getContext('2d'), k, c.width, c.height);
  const c2 = document.createElement('canvas'); c2.width = c2.height = 128;
  const x2 = c2.getContext('2d'); x2.fillStyle = k.v; x2.fillRect(0, 0, 128, 128);
  x2.fillStyle = 'rgba(120,85,45,.55)'; x2.fillRect(0, 52, 128, 24);
  const kulg = () => new THREE.MeshLambertMaterial({ color: new THREE.Color(k.v) });
  const mats = [
    new THREE.MeshLambertMaterial({ map: tekstuur(c) }), kulg(),
    new THREE.MeshLambertMaterial({ map: tekstuur(c2) }), kulg(), kulg(), kulg(),
  ];
  const mesh = new THREE.Mesh(geo, mats);
  mesh.castShadow = true; mesh.receiveShadow = true; mesh.rotation.order = 'ZYX'; mesh.userData.id = k.id;
  mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color: 0x4f3a22 })));
  kastiGrupp.add(mesh);
  return { k, mesh, mats, riiul: null };
}

function seaKoht(o, x, y, z, rot, tip) {
  const m = moodud(o.k, rot, tip);
  o.mesh.position.set(x + m.sx / 2, y + m.sy / 2, z + m.sz / 2); o.gabariit = m;
  o.mesh.rotation.set(tip ? PI2 : 0, 0, rot * PI2);
}

function seaLabipaistvus(o, a) { for (const m of o.mats) { m.transparent = a < 1; m.opacity = a; } }
function seaPunane(ids) {
  for (const id of punased) objektid.get(id)?.mats.forEach(m => m.emissive.setHex(0));
  punased = ids.filter(id => objektid.has(id));
  for (const id of punased) objektid.get(id).mats.forEach(m => m.emissive.setHex(0x8a1410));
}
let valguTaimer = 0;
function valguta(ids) { seaPunane(ids); clearTimeout(valguTaimer); valguTaimer = setTimeout(() => seaPunane([]), 900); }

/* ---------- Animatsioonid ---------- */
const animid = [];
function animeeri(kestus, samm, valmis) { animid.push({ t0: performance.now(), kestus, samm, valmis }); }
const sujuv = t => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
function kaameraSihile(siht, kestus = 700) {
  const a = { ...kaam };
  animeeri(kestus, t => { const e = sujuv(t); for (const v in siht) kaam[v] = a[v] + (siht[v] - a[v]) * e; });
}
function liigutaKast(o, x, y, z, rot, tip, kestus = 160) {
  const a = o.mesh.position.clone(); seaKoht(o, x, y, z, rot, tip); const b = o.mesh.position.clone();
  o.mesh.position.copy(a);
  animeeri(kestus, t => o.mesh.position.lerpVectors(a, b, sujuv(t)));
}

function suurus() {
  const r = $('lava').getBoundingClientRect();
  renderer.setSize(Math.max(200, r.width), Math.max(200, r.height), false);
  const suhe = Math.max(200, r.width) / Math.max(200, r.height);
  kaamera.aspect = suhe;
  kaamera.fov = suhe >= 1.3 ? 35 : Math.min(78, 2 * Math.atan(Math.tan(35 * Math.PI / 360) * 1.3 / suhe) * 180 / Math.PI);   // püstisel ekraanil sama laiune vaade
  kaamera.updateProjectionMatrix();
}
new ResizeObserver(suurus).observe($('lava'));

function kaader(nyyd) {
  for (let i = animid.length - 1; i >= 0; i--) {
    const a = animid[i], t = Math.min(1, (nyyd - a.t0) / a.kestus);
    a.samm(t);
    if (t >= 1) { animid.splice(i, 1); a.valmis?.(); }
  }
  uuendaKaamera();
  if (kaes && animid.length && !tiir && !nihe) uuendaKaes();
  $('nuppLahendus').hidden = S.voor !== 0 || lukus;
  $('puuteNupud').hidden = !(puude && kaes);
  renderer.render(stseen, kaamera);
  requestAnimationFrame(kaader);
}

/* ---------- Voor ---------- */
const paigutus = () => S.p[S.voor];

function algaVoor() {
  for (const o of objektid.values()) { kastiGrupp.remove(o.mesh); o.mesh.geometry.dispose(); o.mats.forEach(m => { m.map?.dispose(); m.dispose(); }); }
  objektid.clear(); kileGrupp.clear(); punased = []; kaes = null; vaadeldav = null; jalg.visible = false;
  kastid = VOORUD[S.voor].kastid;
  const vaba = RIIUL.tasemed.map(() => RIIUL.x0 + 50);      // iga taseme järgmine vaba koht
  for (const k of [...kastid].sort((p, q) => q.h - p.h)) {      // kõrgemad riiulil vasakule, et need madalamaid ei varjaks
    const o = looKast(k);
    let tase = vaba.findIndex(x => x + k.d <= RIIUL.x1 - 50);
    if (tase < 0) tase = vaba.length - 1;
    o.riiul = { x: vaba[tase], y: RIIUL.y0 + 30, z: RIIUL.tasemed[tase], rot: 3, tip: 0 };
    vaba[tase] += k.d + 60;
    objektid.set(k.id, o);
    const p = paigutus().find(q => q.id === k.id);
    if (p) seaKoht(o, p.x, p.y, p.z, p.rot, p.tip); else seaKoht(o, o.riiul.x, o.riiul.y, o.riiul.z, 3, 0);
  }
  lukus = S.kile[S.voor];
  if (lukus) { naitaKile(false); Object.assign(kaam, ALUSEVAADE); } else Object.assign(kaam, ALGVAADE);
  $('vooruSilt').textContent = VOORUD[S.voor].nimi;
  $('vooruKirjeldus').textContent = S.voor === 0
    ? 'Harjutusvoor: kui kaup ei sobi valitud kohta, saad kohe teada, miks.'
    : 'Kontrollvoor: tagasisidet saad pärast koorma esitamist.';
  $('nuppKontrolli').textContent = S.voor === 0 ? 'Kontrolli koormat' : 'Esita koorem';
  uuendaKaart(null); uuendaSeis();
}

/* ---------- Paneel ---------- */
function teade(liik, pealkiri, tekst) {
  const t = $('teade'); t.className = 'teade ' + liik; t.textContent = '';
  const s = document.createElement('strong'); s.textContent = pealkiri; t.append(s, tekst || '');
}

function uuendaKaart(id) {
  const k = id && objektid.get(id)?.k;
  $('kaart').classList.toggle('tyhi', !k);
  const c = $('kaardiEtikett'), ctx = c.getContext('2d');
  const dl = $('kaardiAndmed'); dl.textContent = '';
  if (!k) {
    $('kaardiPealkiri').textContent = 'Kaup';
    c.width = 480; c.height = 200; ctx.clearRect(0, 0, 480, 200);
    ctx.fillStyle = '#5c6b7a'; ctx.font = '400 22px Arial, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(puude ? 'Puuduta kaupa, et see kätte võtta' : 'Liigu hiirega kaubale või võta see kätte', 240, 106);
  } else {
    $('kaardiPealkiri').textContent = k.nimi;
    c.width = 480; c.height = Math.round(480 * k.h / k.d);
    joonistaEtikett(ctx, k, c.width, c.height);
    const rida = (a, b) => { const dt = document.createElement('dt'), dd = document.createElement('dd'); dt.textContent = a; dd.textContent = b; dl.append(dt, dd); };
    rida('Sisu', k.sisu);
    rida('Kaal', k.kg + ' kg');
    rida('Mõõdud', k.kuju === 'amber' ? `läbimõõt ${k.w} mm, kõrgus ${k.h} mm` : `${Math.max(k.w, k.d)} × ${Math.min(k.w, k.d)} × ${k.h} mm`);
    if (kaes && kaes.id === id) rida('Asend', kaes.tip ? 'külili' : 'püsti');
  }
  $('nuppPoora').disabled = $('nuppKulili').disabled = $('nuppTagasi').disabled = !kaes;
  // puuteekraanil näidatakse kauba andmeid 3D-vaate kohal, sest kaart jääb ekraanil allapoole
  const m = k ? [k.orn && 'kergesti purunev', k.ules && 'see pool üles', k.kuiv && 'hoida kuivas', k.maxkg && `peale kuni ${k.maxkg} kg`].filter(Boolean) : [];
  $('puuteInfo').textContent = k ? `${k.nimi} · ${k.kg} kg · ${k.sisu}${m.length ? ' · ' + m.join(', ') : ''}` : '';
  $('puuteInfo').hidden = !k;
}

function uuendaSeis() {
  const p = paigutus(), kv = kokkuvote(p, kastid);
  $('seisKastid').textContent = `${p.length} / ${kastid.length}`;
  $('seisKg').textContent = kv.kg + ' kg';
  $('seisKorgus').textContent = `${kv.korgus} / ${ALUS.MAXK} mm`;
  $('seisKorgus').classList.toggle('yle', kv.korgus > ALUS.MAXK);
  $('nuppKontrolli').disabled = lukus || !!kaes || p.length < kastid.length;
  $('nuppKontrolli').hidden = lukus;
  const e = $('nuppEdasi'); e.hidden = kiletab || (S.voor === 1 && !lukus);   // NÄIDIS: 1. voorust saab 2. vooru igal ajal, ka siis, kui 1. voor on pooleli      // 1. voorust saab 2. vooru tagasi ka siis, kui seal on juba käidud
  e.textContent = S.voor === 0 ? 'Edasi 2. vooru' : 'Alusta uuesti';
  $('nuppTagasi1').hidden = S.voor !== 1 || kiletab;
  $('nuppUuesti').hidden = !(lukus && S.voor === 0 && S.kile[0]);
}

function salvesta() {
  SCORM.salvestaSeis({ v: 2, voor: S.voor, kile: S.kile, e: S.esitus, parim: S.parim, a: S.alustatud, v2: S.v2 ? 1 : 0,
    p: S.p.map(l => l.map(q => [q.id, q.x, q.y, q.z, q.rot, q.tip])) });
}
function taasta() {
  const d = SCORM.loeSeis();
  if (!d || d.v !== 2) return;
  try {
    S.voor = d.voor ? 1 : 0; S.kile = [!!d.kile?.[0], !!d.kile?.[1]]; S.esitus = d.e || null; S.parim = d.parim ?? null; S.alustatud = !!d.a; S.v2 = !!d.v2;
    S.p = [0, 1].map(i => (d.p?.[i] || []).filter(q => VOORUD[i].kastid.some(k => k.id === q[0]))
      .map(q => ({ id: q[0], x: q[1], y: q[2], z: q[3], rot: q[4], tip: q[5] })));
  } catch (e) { /* vigane seis – alustame algusest */ }
}

/* ---------- Kastide liigutamine ---------- */
const kiir = new THREE.Raycaster(), hiir = new THREE.Vector2();
const tasand0 = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
function seaKiir(e) {
  const r = louend.getBoundingClientRect();
  hiir.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  kiir.setFromCamera(hiir, kaamera);
}
// Kiir tabab kauba gabariitkasti (sama, mida kasutavad reeglid), mitte 3D-mudeli üksikuid pindu.
// Nii ei satu kursor kanistri õlgade vahele ega ämbri kõrvalt mööda.
const abiKast = new THREE.Box3(), abiPunkt = new THREE.Vector3();
function tabamus(objektideLoend) {
  let parim = null;
  for (const o of objektideLoend) {
    const p = o.mesh.position, g = o.gabariit;
    abiKast.min.set(p.x - g.sx / 2, p.y - g.sy / 2, p.z - g.sz / 2); abiKast.max.set(p.x + g.sx / 2, p.y + g.sy / 2, p.z + g.sz / 2);
    if (!kiir.ray.intersectBox(abiKast, abiPunkt)) continue;
    const d = abiPunkt.distanceTo(kiir.ray.origin);
    if (parim && d >= parim.d) continue;
    const n = new THREE.Vector3(), e = 0.5;
    if (Math.abs(abiPunkt.z - abiKast.max.z) < e) n.set(0, 0, 1);
    else if (Math.abs(abiPunkt.x - abiKast.max.x) < e) n.set(1, 0, 0); else if (Math.abs(abiPunkt.x - abiKast.min.x) < e) n.set(-1, 0, 0);
    else if (Math.abs(abiPunkt.y - abiKast.max.y) < e) n.set(0, 1, 0); else if (Math.abs(abiPunkt.y - abiKast.min.y) < e) n.set(0, -1, 0);
    else n.set(0, 0, -1);
    parim = { d, id: o.k.id, point: abiPunkt.clone(), n };
  }
  return parim;
}
function kastHiireAll(e) {
  seaKiir(e);
  return tabamus([...objektid.values()])?.id ?? null;
}

const kaesObjektid = () => kaes ? [kaes, ...kaes.liikmed].map(l => ({ l, o: objektid.get(l.id) })) : [];

function vota(id) {
  const o = objektid.get(id), p = paigutus(), i = p.findIndex(q => q.id === id);
  if (i >= 0) {
    const v = virn(p, kastid, id);
    if (v.kinni) { teade('viga', `${yhik(o.k, 'gen', true)} ei saa võtta`, 'Selle peal olev kaup toetub ka kõrvalolevale kaubale. Tõsta enne pealmine kaup ära.'); valguta(v.ids); return false; }
    const b = p[i];
    const liikmed = v.ids.slice(1).map(lid => { const q = p.find(z => z.id === lid); return { id: lid, dx: q.x - b.x, dy: q.y - b.y, dz: q.z - b.z, rot: q.rot, tip: q.tip }; });
    kaes = { id, rot: b.rot, tip: b.tip, koht: null, liikmed };
    for (let j = p.length - 1; j >= 0; j--) if (v.ids.includes(p[j].id)) p.splice(j, 1);
  } else kaes = { id, rot: 3, tip: 0, koht: null, liikmed: [] };
  seaPunane([]); for (const { o: m } of kaesObjektid()) seaLabipaistvus(m, 0.82);
  louend.classList.add('kaes');
  uuendaKaart(id); uuendaSeis(); salvesta();
  if (kaes.liikmed.length) teade('info', `Tõstad virna: ${kaes.liikmed.length + 1} kaupa korraga`, 'Pealmine kaup liigub alumisega kaasa. Klõpsa alusel, et virn maha panna. Virna ei saa pöörata; pööramiseks tõsta kaubad ükshaaval.');
  else if (puude) teade('info', `${yhik(o.k, 'nom', true)} on käes`, `Lohista sõrmega aluse kohale ja vajuta nuppu „Pane maha". Kaup liigub sõrmest veidi kõrgemal, et see oleks näha.`);
  else teade('info', `${yhik(o.k, 'nom', true)} on käes`, `Liiguta hiir aluse kohale ja klõpsa, et ${yhik(o.k)} maha panna. R pöörab, T keerab külili.`);
  return true;
}

let viimaneSyndmus = null;
const PUUTENIHE = 70;        // puuteekraanil hoitakse kaupa sõrmest nii palju kõrgemal (px)
function uuendaKaes(e) {
  if (!kaes) return;
  if (e) viimaneSyndmus = e = e.pointerType === 'touch' ? { clientX: e.clientX, clientY: e.clientY - PUUTENIHE } : e; else e = viimaneSyndmus;
  if (!e) return;
  const o = objektid.get(kaes.id), m = moodud(o.k, kaes.rot, kaes.tip);
  seaKiir(e);
  const h = tabamus(paigutus().map(q => objektid.get(q.id)));
  let pt = null;
  if (h) {
    const n = h.n;
    pt = h.point.clone();
    if (n.z < 0.5) pt.addScaledVector(n, (Math.abs(n.x) > 0.5 ? m.sx / 2 : m.sy / 2) + 1);   // küljele osutades pane kast selle kõrvale
  } else {
    pt = new THREE.Vector3(); if (!kiir.ray.intersectPlane(tasand0, pt)) pt = null;
  }
  if (!pt) return;
  const alal = pt.x > -350 && pt.x < ALUS.L + 350 && pt.y > -350 && pt.y < ALUS.W + 350;
  let x, y, z;
  if (alal) {
    const lukk = (v, s, max) => Math.min(max + 200 - s, Math.max(-200, Math.round((v - s / 2) / 100) * 100));
    x = lukk(pt.x, m.sx, ALUS.L); y = lukk(pt.y, m.sy, ALUS.W);
    z = maandumisKorgus(paigutus(), kastid, x, y, m.sx, m.sy);
    for (const l of kaes.liikmed) {                                  // virna iga liige peab mahtuma
      const lm = moodud(objektid.get(l.id).k, l.rot, l.tip);
      z = Math.max(z, maandumisKorgus(paigutus(), kastid, x + l.dx, y + l.dy, lm.sx, lm.sy) - l.dz);
    }
    kaes.koht = { x, y, z };
    jalg.visible = true; jalg.scale.set(m.sx, m.sy, 1); jalg.position.set(x + m.sx / 2, y + m.sy / 2, z + 3);
  } else {
    kaes.koht = null; jalg.visible = false;
    x = pt.x - m.sx / 2; y = pt.y - m.sy / 2; z = Math.max(0, pt.z);
  }
  seaKoht(o, x, y, z + HOLJUK, kaes.rot, kaes.tip);
  for (const l of kaes.liikmed) seaKoht(objektid.get(l.id), x + l.dx, y + l.dy, z + l.dz + HOLJUK, l.rot, l.tip);
}

function vabastaKaes() { kaes = null; jalg.visible = false; louend.classList.remove('kaes'); }

function pane() {
  if (!kaes) return;
  const o = objektid.get(kaes.id), p = paigutus();
  if (!kaes.koht) { teade('info', `${yhik(o.k, 'nom', true)} on käes`, `Liiguta ${yhik(o.k)} aluse kohale ja klõpsa siis uuesti. Riiulile tagasi saad selle klahviga Esc.`); return; }
  const { x, y, z } = kaes.koht;
  const uued = [{ id: kaes.id, x, y, z, rot: kaes.rot, tip: kaes.tip },
    ...kaes.liikmed.map(l => ({ id: l.id, x: x + l.dx, y: y + l.dy, z: z + l.dz, rot: l.rot, tip: l.tip }))];
  if (S.voor === 0) {
    const vead = hinda([...p, ...uued], kastid).filter(v => v.reegel !== 'tihe');   // vahesid saab hinnata alles siis, kui koorem on valmis
    if (vead.length) {
      const jrk = ['orn', 'maxkg', 'raske', 'ules', 'serv', 'vedelik', 'korgus', 'toetus', 'etikett'];   // kõige sisulisem põhjus enne
      const v = [...vead].sort((a, b) => jrk.indexOf(a.reegel) - jrk.indexOf(b.reegel))[0];
      teade('viga', uued.length > 1 ? 'Siia see virn ei sobi' : `Siia see ${yhik(o.k)} ei sobi`, v.tekst); valguta(v.ids);
      return;
    }
  }
  for (const u of uued) { const m = objektid.get(u.id); p.push(u); seaLabipaistvus(m, 1); liigutaKast(m, u.x, u.y, u.z, u.rot, u.tip); }
  vabastaKaes();
  uuendaKaart(uued[0].id); uuendaSeis(); salvesta();
  if (p.length === kastid.length) {
    teade('info', 'Kogu kaup on alusel', S.voor === 0 ? 'Vajuta nuppu „Kontrolli koormat".' : 'Vaata koorem veel kord üle ja vajuta nuppu „Esita koorem".');
  } else if (S.voor === 0) teade('ok', 'Sobib!', 'Võta riiulilt järgmine kaup.');
  else teade('info', uued.length > 1 ? 'Virn on alusel' : `${yhik(o.k, 'nom', true)} on alusel`, 'Võta riiulilt järgmine kaup.');
}

function riiulile() {
  if (!kaes) return;
  const o = objektid.get(kaes.id), mitu = kaes.liikmed.length + 1;
  for (const { o: m } of kaesObjektid()) { const r = m.riiul; seaLabipaistvus(m, 1); liigutaKast(m, r.x, r.y, r.z, r.rot, r.tip, 260); }
  vabastaKaes();
  uuendaKaart(null); uuendaSeis(); salvesta();
  teade('info', mitu > 1 ? 'Virn on riiulil tagasi' : `${yhik(o.k, 'nom', true)} on riiulil tagasi`, 'Klõpsa kaubal, et see uuesti kätte võtta.');
}
function virnaKeeld() {
  if (!kaes?.liikmed.length) return false;
  teade('info', 'Virna ei saa pöörata', 'Pane virn maha ja tõsta kaubad ükshaaval, kui tahad neid pöörata.'); return true;
}
function poora() { if (kaes && !virnaKeeld()) { kaes.rot = (kaes.rot + 1) % 4; uuendaKaes(); } }
function kulili() { if (kaes && !virnaKeeld()) { kaes.tip = kaes.tip ? 0 : 1; uuendaKaes(); uuendaKaart(kaes.id); } }

// Näidislahendus (ainult harjutusvoorus): laob kogu kauba ühe võimaliku õige paigutuse järgi.
let naidis = false, kiletab = false;
function naitaLahendust() {
  if (lukus || S.voor !== 0) return;
  if (kaes) riiulile();
  const p = paigutus(); p.length = 0;
  VOORUD[0].lahendus.forEach(([id, x, y, rot], i) => {
    const o = objektid.get(id), m = moodud(o.k, rot, 0), z = maandumisKorgus(p, kastid, x, y, m.sx, m.sy);
    p.push({ id, x, y, z, rot, tip: 0 }); liigutaKast(o, x, y, z, rot, 0, 350 + i * 110);
  });
  lukus = true; naidis = true;                       // ladumise ja kiletamise ajal kaupa liigutada ei saa
  seaPunane([]); uuendaKaart(null); uuendaSeis(); $('nuppEdasi').hidden = true; kaameraSihile(LAHIVAADE, 800);
  teade('info', 'Näidislahendus', 'See on üks võimalik õige paigutus: nurkades kastid, vedelikud nende vahel, raske all ja kaal tasakaalus. Kohe mähitakse koorem kilesse.');
  animeeri(350 + VOORUD[0].lahendus.length * 110 + 1500, () => {}, () => kiletaJaLopeta());
}

/* ---------- Hiir ja klaviatuur ---------- */
// Vasak klahv: klõps võtab või paneb kauba, lohistamine pöörab vaadet (ka siis, kui kaup on käes).
// Parem klahv: lohistamine nihutab vaadet. Rullik suurendab. Nooleklahvid ja + / − teevad sama klaviatuurilt.
let tiir = null, nihe = null, all = null;
const piira = (v, a, b) => Math.min(b, Math.max(a, v));
function suumi(k) { kaam.d = piira(kaam.d * k, 1700, 9500); uuendaKaes(); }
louend.addEventListener('contextmenu', e => e.preventDefault());
// Puuteekraan: üks sõrm pöörab vaadet või liigutab käes olevat kaupa, kaks sõrme suurendavad ja nihutavad.
// Kaup pannakse maha nupust „Pane maha", mitte sõrme tõstmisel, et koht oleks enne näha.
const sormed = new Map(); let naps = null;
function nihuta(dxPx, dyPx) {
  const mm = 0.63 * kaam.d / Math.max(200, louend.clientHeight), dx = dxPx * mm, dy = dyPx * mm / Math.max(0.35, Math.sin(kaam.el));
  const c = Math.cos(kaam.az), sn = Math.sin(kaam.az);
  kaam.sx = piira(kaam.sx - c * dx - sn * dy, -3000, 1900); kaam.sy = piira(kaam.sy - sn * dx + c * dy, -1000, 1800);
}
function napsuSeis() { const [a, b] = [...sormed.values()]; return { d: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; }
louend.addEventListener('pointerdown', e => {
  try { louend.setPointerCapture(e.pointerId); } catch {}
  if (e.pointerType === 'touch') {
    if (!puude) { puude = true; document.body.classList.add('puude'); $('vaateVihje').textContent = 'Üks sõrm: pööra vaadet · kaks sõrme: suurenda ja nihuta · puuduta kaupa, et see kätte võtta.'; }
    sormed.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (sormed.size === 2) { naps = napsuSeis(); tiir = null; all = null; return; }
    if (sormed.size > 2) return;
    all = { x: e.clientX, y: e.clientY, liikus: false, vottis: false, kaesAlgul: !!kaes, puude: true };
    if (kaes) { uuendaKaes(e); return; }
    const id = lukus ? null : kastHiireAll(e);
    if (id) { all.vottis = vota(id); if (all.vottis) uuendaKaes({ clientX: e.clientX, clientY: e.clientY + PUUTENIHE, pointerType: 'touch' }); }   // võtmise hetkel jääb kaup sõrme alla
    else tiir = { x: e.clientX, y: e.clientY };
    return;
  }
  all = { x: e.clientX, y: e.clientY, liikus: false, vottis: false, kaesAlgul: !!kaes };
  if (e.button !== 0) { nihe = { x: e.clientX, y: e.clientY }; return; }
  if (kaes) return;
  const id = lukus ? null : kastHiireAll(e);
  if (id) { all.vottis = vota(id); if (all.vottis) uuendaKaes(e); }
  else tiir = { x: e.clientX, y: e.clientY };
});
louend.addEventListener('pointermove', e => {
  if (e.pointerType === 'touch') {
    if (!sormed.has(e.pointerId)) return;
    sormed.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (sormed.size >= 2 && naps) {
      const n = napsuSeis();
      if (n.d > 10 && naps.d > 10) kaam.d = piira(kaam.d * naps.d / n.d, 1700, 9500);
      nihuta(n.x - naps.x, n.y - naps.y); naps = n; uuendaKaes();
      return;
    }
    if (all && Math.hypot(e.clientX - all.x, e.clientY - all.y) > 8) all.liikus = true;
    if (tiir) {
      kaam.az -= (e.clientX - tiir.x) * 0.006; kaam.el = piira(kaam.el + (e.clientY - tiir.y) * 0.005, 0.12, 1.35);
      tiir = { x: e.clientX, y: e.clientY };
    } else if (kaes && all && (all.liikus || all.kaesAlgul)) uuendaKaes(e);
    return;
  }
  if (all && Math.hypot(e.clientX - all.x, e.clientY - all.y) > 8) all.liikus = true;
  if (nihe) { nihuta(e.clientX - nihe.x, e.clientY - nihe.y); nihe = { x: e.clientX, y: e.clientY }; return; }
  if (!tiir && kaes && all && all.kaesAlgul && all.liikus && (e.buttons & 1)) tiir = { x: e.clientX, y: e.clientY };   // kaup käes + lohistamine = vaate pööramine
  if (tiir) {
    kaam.az -= (e.clientX - tiir.x) * 0.006;
    kaam.el = piira(kaam.el + (e.clientY - tiir.y) * 0.005, 0.12, 1.35);
    tiir = { x: e.clientX, y: e.clientY };
  } else if (kaes) uuendaKaes(e);
  else if (!lukus) {
    const id = kastHiireAll(e);
    if (id !== vaadeldav) { vaadeldav = id; if (id) uuendaKaart(id); }
  }
});
function puuteLopp(e) {
  sormed.delete(e.pointerId);
  if (sormed.size < 2) naps = null;
  if (sormed.size === 0) { tiir = null; all = null; }
}
louend.addEventListener('pointercancel', e => { if (e.pointerType === 'touch') puuteLopp(e); else { tiir = nihe = all = null; } });
louend.addEventListener('pointerup', e => {
  if (e.pointerType === 'touch') { puuteLopp(e); return; }
  const a = all; all = null;
  if (nihe) { nihe = null; if (kaes) uuendaKaes(e); return; }
  if (tiir) { tiir = null; if (kaes) uuendaKaes(e); return; }
  if (!kaes || e.button !== 0 || !a) return;
  uuendaKaes(e);
  if (a.vottis) { if (a.liikus) pane(); }      // lohistamine riiulilt: lahtilaskmisel pannakse kaup maha
  else pane();                                  // klõps, kui kaup on juba käes
});
louend.addEventListener('wheel', e => { e.preventDefault(); suumi(Math.exp(e.deltaY * 0.001)); }, { passive: false });

window.addEventListener('keydown', e => {
  if (!$('juhis').hidden || !$('tulemus').hidden) return;
  const k = e.key.toLowerCase();
  if (k === 'r') poora(); else if (k === 't') kulili(); else if (k === 'escape') riiulile();
  else if (k === 'arrowleft') { e.preventDefault(); kaameraSihile({ az: kaam.az + 0.3 }, 180); }
  else if (k === 'arrowright') { e.preventDefault(); kaameraSihile({ az: kaam.az - 0.3 }, 180); }
  else if (k === 'arrowup') { e.preventDefault(); kaameraSihile({ el: piira(kaam.el + 0.15, 0.12, 1.35) }, 180); }
  else if (k === 'arrowdown') { e.preventDefault(); kaameraSihile({ el: piira(kaam.el - 0.15, 0.12, 1.35) }, 180); }
  else if (k === '+' || k === '=') suumi(0.85); else if (k === '-') suumi(1.18);
});
$('nuppPoora').addEventListener('click', poora);
$('nuppKulili').addEventListener('click', kulili);
$('nuppTagasi').addEventListener('click', riiulile);
$('vaadeV').addEventListener('click', () => kaameraSihile({ az: kaam.az + Math.PI / 4 }, 400));
$('vaadeP').addEventListener('click', () => kaameraSihile({ az: kaam.az - Math.PI / 4 }, 400));
$('vaadeAlg').addEventListener('click', () => kaameraSihile(ALGVAADE, 500));
$('vaadeAlus').addEventListener('click', () => kaameraSihile(lukus ? ALUSEVAADE : { ...LAHIVAADE, az: kaam.az, el: kaam.el }, 500));
$('suumS').addEventListener('click', () => kaameraSihile({ d: piira(kaam.d * 0.8, 1700, 9500) }, 200));
$('suumV').addEventListener('click', () => kaameraSihile({ d: piira(kaam.d * 1.25, 1700, 9500) }, 200));
$('nuppLahendus').addEventListener('click', naitaLahendust);
$('pPane').addEventListener('click', () => { if (kaes && !kaes.koht) teade('info', 'Vali enne koht', 'Lohista kaup sõrmega aluse kohale, siis vajuta „Pane maha".'); else pane(); });
$('pPoora').addEventListener('click', poora); $('pKulili').addEventListener('click', kulili); $('pRiiul').addEventListener('click', riiulile);

/* ---------- Kiletamine ja transpordietikett ---------- */
// Kiletamine nagu päris laos:
//  1) all tehakse kolm ringi nii, et kile haarab ka kaubaaluse ülaserva;
//  2) edasi liigub kile üles poole laiuse kaupa (ülekate 50%), nii et igal pool on vähemalt kaks kihti;
//  3) üleval tehakse üks täisring;
//  4) kile tõmmatakse sirgjooneliselt üle koorma pealispinna (kattekile), servad ulatuvad külgedele;
//  5) alles siis kinnitatakse transpordietikett.
// Iga kiht on poolläbipaistev, seega paistavad mitmekordsed kohad tihedamad.
function naitaKile(animeeritult, valmis) {
  kileGrupp.clear();
  const b = piirid(paigutus(), kastid), v = 6, H = b.z1;
  const X0 = b.x0 - v, X1 = b.x1 + v, Y0 = b.y0 - v, Y1 = b.y1 + v, cx = (X0 + X1) / 2, cy = (Y0 + Y1) / 2, hx = (X1 - X0) / 2, hy = (Y1 - Y0) / 2;
  const ALT = -70, YLA = H + 40, W = Math.min(500, YLA - ALT), SAMM = W / 2;      // kilerulli laius 500 mm
  const tousuTiire = Math.max(0, (YLA - W - ALT) / SAMM), T = 3 + tousuTiire + 1;
  const zAll = t => t <= 3 ? ALT : Math.min(YLA - W, ALT + (t - 3) * SAMM);
  const serv = (th, t) => { const c = Math.cos(th), sn = Math.sin(th), k = (1 + 0.0015 * t) / Math.max(Math.abs(c) / hx, Math.abs(sn) / hy); return [cx + c * k, cy + sn * k]; };

  // spiraalne kilelint ümber koorma
  const nurgad = []; for (let i = 0; i < 72; i++) nurgad.push(i * Math.PI / 36);
  for (const [a, c] of [[hx, hy], [-hx, hy], [-hx, -hy], [hx, -hy]]) nurgad.push((Math.atan2(c, a) + Math.PI * 2) % (Math.PI * 2));
  nurgad.sort((p, q) => p - q);
  const ts = [], pos = [], uv = [], idx = [];
  for (let r = 0; r <= Math.ceil(T); r++) for (const a of nurgad) {
    const t = r + a / (Math.PI * 2); if (t > T) break;
    const [x, y] = serv(a, t), z = zAll(t);
    ts.push(t); pos.push(x, y, z, x, y, z + W); uv.push(t * 3, 0, t * 3, 1);
  }
  for (let i = 0; i < ts.length - 1; i++) idx.push(2 * i, 2 * i + 2, 2 * i + 1, 2 * i + 1, 2 * i + 2, 2 * i + 3);
  const lg = new THREE.BufferGeometry();
  lg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); lg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); lg.setIndex(idx); lg.computeVertexNormals();
  const kc = document.createElement('canvas'); kc.width = 4; kc.height = 64;
  const kx = kc.getContext('2d'); kx.fillStyle = '#d9edf8'; kx.fillRect(0, 0, 4, 64); kx.fillStyle = '#ffffff'; kx.fillRect(0, 0, 4, 3); kx.fillRect(0, 61, 4, 3);   // kile servad heledamad
  const kt = tekstuur(kc); kt.wrapS = THREE.RepeatWrapping;
  const kileMat = op => new THREE.MeshBasicMaterial({ map: kt, color: 0xe6f3fb, transparent: true, opacity: op, depthWrite: false, side: THREE.DoubleSide });
  const lint = new THREE.Mesh(lg, kileMat(0.2)); lint.renderOrder = 2; kileGrupp.add(lint);
  const naitaTiiruni = t => { let n = 0; while (n < ts.length && ts[n] <= t) n++; lg.setDrawRange(0, Math.max(0, n - 1) * 6); };

  // kattekile koorma peal: tõmmatakse sirgelt ühest lühemast servast teiseni, servad ripuvad 130 mm üle ääre
  const kL = X1 - X0 + 8, kW = Y1 - Y0 + 8;
  const kg = new THREE.BoxGeometry(1, kW, 130); kg.translate(0.5, 0, 0);                 // algus x = 0, et kile saaks ühest servast kasvada
  const kate = new THREE.Mesh(kg, kileMat(0.36)); kate.renderOrder = 1; kate.position.set(X0 - 4, cy, YLA + 4 - 65); kate.scale.x = kL; kileGrupp.add(kate);

  const c = document.createElement('canvas'); c.width = 600; c.height = 420;
  joonistaTranspordiEtikett(c.getContext('2d'), 600, 420, kokkuvote(paigutus(), kastid).kg + ALUSE_KG);
  const eg = new THREE.PlaneGeometry(330, 231); eg.rotateX(PI2); eg.rotateZ(PI2);       // näoga +x suunas ehk aluse lühemal küljel
  const etikett = new THREE.Mesh(eg, new THREE.MeshLambertMaterial({ map: tekstuur(c) }));
  etikett.renderOrder = 3; etikett.position.set(X1 + 14, cy, Math.max(140, Math.min(H - 140, H * 0.55)));
  kileGrupp.add(etikett);

  if (!animeeritult) { naitaTiiruni(T + 1); return; }
  etikett.scale.setScalar(0.001); naitaTiiruni(-1); kate.visible = false;
  // kilerull ja rullilt koormani jooksev kile
  const rg = new THREE.CylinderGeometry(55, 55, W, 24); rg.rotateX(PI2);
  const rull = new THREE.Mesh(rg, new THREE.MeshLambertMaterial({ color: 0xcfe6f3 })); rull.castShadow = true; kileGrupp.add(rull);
  const sudaG = new THREE.CylinderGeometry(22, 22, W + 60, 16); sudaG.rotateX(PI2);
  rull.add(new THREE.Mesh(sudaG, new THREE.MeshLambertMaterial({ color: 0x8a6a45 })));
  const jg = new THREE.BufferGeometry(); jg.setAttribute('position', new THREE.Float32BufferAttribute(new Array(12).fill(0), 3)); jg.setIndex([0, 2, 1, 1, 2, 3]);
  const jooks = new THREE.Mesh(jg, kileMat(0.3)); jooks.renderOrder = 2; jooks.frustumCulled = false; kileGrupp.add(jooks);
  const R = Math.hypot(hx, hy) + 240;
  kaameraSihile(ALUSEVAADE, 900);
  animeeri(T * 1250, u => {
    const t = u * T, th = t * Math.PI * 2, z = zAll(t), [x, y] = serv(th, t), ra = th + 0.32;
    naitaTiiruni(t);
    rull.position.set(cx + R * Math.cos(ra), cy + R * Math.sin(ra), z + W / 2);
    const p = jg.attributes.position; p.setXYZ(0, x, y, z); p.setXYZ(1, x, y, z + W); p.setXYZ(2, rull.position.x, rull.position.y, z); p.setXYZ(3, rull.position.x, rull.position.y, z + W); p.needsUpdate = true;
  }, () => {
    kileGrupp.remove(rull); kileGrupp.remove(jooks); naitaTiiruni(T + 1);
    // kattekile: rull liigub sirgelt üle koorma pealispinna
    const pg = new THREE.CylinderGeometry(45, 45, kW + 80, 20);                          // telg y-suunas ehk risti liikumissuunaga
    const pealRull = new THREE.Mesh(pg, new THREE.MeshLambertMaterial({ color: 0xcfe6f3 })); pealRull.castShadow = true; kileGrupp.add(pealRull);
    kate.visible = true; kate.scale.x = 1;
    kaameraSihile({ az: 0.75, el: 0.62, d: 3900 }, 600);
    animeeri(1700, u => {
      const pikkus = Math.max(1, kL * sujuv(u));
      kate.scale.x = pikkus; pealRull.position.set(X0 - 4 + pikkus, cy, YLA + 4 + 50);
    }, () => {
      kileGrupp.remove(pealRull);
      animeeri(500, u => etikett.scale.setScalar(Math.max(0.001, sujuv(u))), valmis);
    });
  });
}

function kiletaJaLopeta() {
  lukus = true; kiletab = true; S.kile[S.voor] = true; seaPunane([]); uuendaSeis(); $('nuppUuesti').hidden = true; salvesta();
  uuendaKaart(null);
  teade('ok', 'Koorem on õigesti laotud', 'Kiletamine: all kolm ringi koos alusega, üles kahe kihina, siis kile üle pealispinna ja lõpuks etikett.');
  naitaKile(true, () => {
    const tekst = 'Koorem on kiletatud ja väljastamiseks valmis. Transpordietikett kinnitati aluse lühemale küljele. ';
    if (S.voor === 0 && naidis) teade('ok', 'Näidislahendus on kiletatud', 'Koorem on kiletatud ja etikett on aluse lühemal küljel. Lao nüüd ise uuesti või mine edasi 2. vooru.');
    else if (S.voor === 0) teade('ok', '1. voor on tehtud', tekst + 'Teises voorus saad tagasisidet alles siis, kui kogu kaup on alusel.');
    else teade('ok', 'Harjutus on tehtud', tekst + `Sinu tulemus on ${S.esitus.pr}%.`);
    kiletab = false; uuendaSeis();
  });
}

/* ---------- Kontroll ja esitamine ---------- */
function kontrolli() {
  if (kaes || paigutus().length < kastid.length) return;
  const vead = hinda(paigutus(), kastid);
  if (S.voor === 0) {
    if (vead.length) { teade('viga', 'Koorem ei ole veel korras', vead[0].tekst); seaPunane(vead[0].ids); return; }
    kiletaJaLopeta(); return;
  }
  const rikutud = new Set(vead.map(v => v.reegel));
  const tulemused = REEGLID.map(r => ({ id: r.id, nimi: r.nimi, oige: !rikutud.has(r.id) }));
  const oigeid = tulemused.filter(t => t.oige).length, pr = Math.round(oigeid / REEGLID.length * 100);
  const esimene = !S.esitus;
  if (esimene) {
    S.esitus = { pr, oigeid };
    S.parim = Math.max(S.parim ?? 0, pr);
    SCORM.esita(S.parim, tulemused);
  }
  salvesta();
  seaPunane([...new Set(vead.flatMap(v => v.ids))]);
  $('tulemusePealkiri').textContent = vead.length ? 'Koormas on vigu' : 'Koorem on õigesti laotud';
  $('tulemuseKokkuvote').textContent = esimene
    ? `Täitsid ${oigeid} reeglit ${REEGLID.length}-st. Sinu tulemus on ${pr}%.`
    : (vead.length ? `Praegu on täidetud ${oigeid} reeglit ${REEGLID.length}-st. ` : 'Nüüd on kõik reeglid täidetud. ') + `Kirja läks esimese esituse tulemus: ${S.esitus.pr}%.`;
  const ul = $('tulemuseLoend'); ul.textContent = '';
  for (const t of tulemused) {
    const li = document.createElement('li'); li.className = t.oige ? 'oige' : 'vale';
    const s = document.createElement('strong'); s.textContent = t.nimi; li.append(s);
    for (const v of vead.filter(q => q.reegel === t.id)) { const d = document.createElement('div'); d.textContent = v.tekst; li.append(d); }
    ul.append(li);
  }
  $('tulemusSulge').textContent = vead.length ? 'Paranda koormat' : 'Mähi koorem kilesse';
  $('tulemus').dataset.korras = vead.length ? '' : '1';
  $('tulemus').hidden = false; $('tulemusSulge').focus();
}
$('nuppKontrolli').addEventListener('click', kontrolli);
$('tulemusSulge').addEventListener('click', () => {
  $('tulemus').hidden = true;
  if ($('tulemus').dataset.korras) kiletaJaLopeta();
  else teade('info', 'Paranda koormat', 'Vigaselt paigutatud kaup on märgitud punasega. Tõsta see ümber ja esita koorem uuesti, siis saab koorma kilesse mähkida.');
});

$('nuppUuesti').addEventListener('click', () => {      // 1. voor uuesti tühjalt aluselt
  if (S.voor !== 0) return;
  S.p[0] = []; S.kile[0] = false; naidis = false; algaVoor(); salvesta();
  teade('info', '1. voor', 'Alus on tühi. Klõpsa riiulil kaubal, et see kätte võtta.');
});
$('nuppTagasi1').addEventListener('click', () => {    // 2. voorust tagasi 1. vooru; 2. vooru paigutus jääb alles
  if (S.voor !== 1 || kiletab) return;
  if (kaes) riiulile();
  S.voor = 0; naidis = false; algaVoor(); salvesta();
  teade('info', '1. voor', lukus ? 'See on sinu 1. vooru koorem. Võid selle uuesti laduda või minna tagasi 2. vooru.' : 'Klõpsa riiulil kaubal, et see kätte võtta. 2. vooru paigutus on alles.');
});
$('nuppEdasi').addEventListener('click', () => {
  naidis = false;
  if (S.voor === 0) { if (kaes) riiulile(); S.voor = 1; S.v2 = true; }
  else { S.voor = 0; S.p = [[], []]; S.kile = [false, false]; S.esitus = null; S.v2 = false; }
  algaVoor(); salvesta();
  teade('info', VOORUD[S.voor].nimi, (puude ? 'Puuduta riiulil kaupa, et see kätte võtta.' : 'Klõpsa riiulil kaubal, et see kätte võtta.'));
});

/* ---------- Juhis ---------- */
for (const c of document.querySelectorAll('canvas[data-mark]')) joonistaMark(c.getContext('2d'), c.dataset.mark, 8, 8, 80, c.dataset.mark === 'maxkg' ? 15 : null);
$('nuppReeglid').addEventListener('click', () => { $('juhisSulge').textContent = 'Tagasi ladumise juurde'; $('juhis').hidden = false; $('juhisSulge').focus(); });
$('juhisSulge').addEventListener('click', () => {
  $('juhis').hidden = true;
  if (!S.alustatud) { S.alustatud = true; salvesta(); }
});

/* ---------- Käivitus ---------- */
SCORM.alusta();
taasta();
suurus();
algaVoor();
if (S.alustatud) { $('juhis').hidden = true; }
if (lukus) teade('ok', S.voor === 0 ? '1. voor on tehtud' : 'Harjutus on tehtud', S.voor === 0 ? 'Vajuta nuppu „Edasi 2. vooru".' : `Sinu tulemus on ${S.esitus?.pr ?? 0}%.`);
else teade('info', VOORUD[S.voor].nimi, (puude ? 'Puuduta riiulil kaupa, et see kätte võtta.' : 'Klõpsa riiulil kaubal, et see kätte võtta.'));
requestAnimationFrame(kaader);

// Abivahend testimiseks: maailma punkt → ekraani koordinaadid.
window.__dbg = {
  seis: () => JSON.parse(JSON.stringify({ ...S, kaes, lukus })),
  kaam: () => ({ ...kaam }),
  puude: () => puude,
  ekraan(x, y, z) {
    uuendaKaamera(); kaamera.updateMatrixWorld();
    const v = new THREE.Vector3(x, y, z).project(kaamera), r = louend.getBoundingClientRect();
    return { x: r.left + (v.x + 1) / 2 * r.width, y: r.top + (1 - v.y) / 2 * r.height };
  },
  // Ekraanipunkt, kus see kaup on päriselt hiirega tabatav (keskpunkt võib olla teise kauba taga).
  kast(id) {
    const o = objektid.get(id); o.mesh.updateMatrixWorld(true);
    const kast = new THREE.Box3().setFromObject(o.mesh), c = kast.getCenter(new THREE.Vector3()), r = louend.getBoundingClientRect();
    const katsed = [c, [c.x, kast.min.y, c.z], [c.x, c.y, kast.max.z], [kast.max.x, c.y, c.z], [kast.min.x, c.y, c.z], [c.x, kast.max.y, c.z],
      [c.x, kast.min.y, kast.max.z - 40], [kast.max.x - 40, kast.min.y, c.z], [kast.max.x, kast.min.y + 40, kast.max.z - 40]];
    for (const k of katsed) {
      const v = Array.isArray(k) ? new THREE.Vector3(...k) : k, e = this.ekraan(v.x, v.y, v.z);
      if (kastHiireAll({ clientX: e.x, clientY: e.y }) === id) return e;
    }
    return this.ekraan(c.x, c.y, c.z);
  },
};
