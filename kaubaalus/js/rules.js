// Kaubaaluse komplekteerimise reeglimootor. Kõik mõõdud millimeetrites.
// Puhas loogika ilma 3D-ta, et seda saaks eraldi testida.

export const ALUS = { L: 1200, W: 800, H: 144, MAXK: 1000 };

export const REEGLID = [
  { id: 'serv',    nimi: 'Kaup ei ulatu üle aluse serva' },
  { id: 'toetus',  nimi: 'Kaup toetub kogu põhjaga' },
  { id: 'raske',   nimi: 'Raske all, kerge peal' },
  { id: 'maxkg',   nimi: 'Virnastamispiirang on täidetud' },
  { id: 'orn',     nimi: 'Õrna kauba peal ei ole midagi' },
  { id: 'ules',    nimi: '„See pool üles" on täidetud' },
  { id: 'etikett', nimi: 'Etiketid on koorma välisküljel nähtaval' },
  { id: 'vedelik', nimi: 'Vedelik ei ole aluse nurgas' },
  { id: 'korgus',  nimi: 'Koorem ei ole liiga kõrge' },
  { id: 'tihe',    nimi: 'Koorem on tihe ja ühtlane, tühimikke ei ole' },
];

// Kaubakomplektid. w = laius (etiketiga külg on w-teljega risti), d = sügavus, h = kõrgus.
// lahendus = üks võimalik õige paigutus: [id, x, y, rot] ladumise järjekorras.
export const VOORUD = [
  {
    nimi: '1. voor',
    kastid: [
      { id: 'a1',  nimi: 'Põrandaplaadid',    sisu: '8 tk, keraamiline plaat', w: 400, d: 300, h: 300, kg: 30, ules: true, v: '#b98a5a' },
      { id: 'a2',  nimi: 'Seinavärv',         sisu: '10 l ämber, vedelik',     w: 300, d: 300, h: 300, kg: 15, ules: true, vedelik: true, kuju: 'amber', v: '#eef1f3' },
      { id: 'a3',  nimi: 'Tapeet',            sisu: '12 rulli',                w: 400, d: 300, h: 300, kg: 20, kuiv: true, v: '#c29763' },
      { id: 'a4',  nimi: 'Elektriradiaator',  sisu: '1 tk, kütteseade',        w: 500, d: 300, h: 600, kg: 9,  ules: true, kuiv: true, maxkg: 5, v: '#d1aa78' },
      { id: 'a5',  nimi: 'Laelambid',         sisu: '4 tk, klaas',             w: 400, d: 300, h: 300, kg: 6,  ules: true, orn: true, v: '#c79c66' },
      { id: 'a6',  nimi: 'Mineraalvill',      sisu: '1 pakk, soojustus',       w: 500, d: 300, h: 600, kg: 4,  kuiv: true, v: '#d6b283' },
      { id: 'a7',  nimi: 'Kruvid',            sisu: '24 karpi',                w: 400, d: 300, h: 300, kg: 24, v: '#bd9160' },
      { id: 'a8',  nimi: 'Naelad',            sisu: '20 karpi',                w: 400, d: 300, h: 300, kg: 22, v: '#b98a5a' },
      { id: 'a9',  nimi: 'Maalrirullid',      sisu: '12 tk',                   w: 400, d: 300, h: 300, kg: 4,  kuiv: true, v: '#dcbb8f' },
      { id: 'a10', nimi: 'Liivapaber',        sisu: '10 pakki',                w: 400, d: 300, h: 300, kg: 8,  kuiv: true, v: '#cfa772' },
      { id: 'a11', nimi: 'Puidukaitsevahend', sisu: '10 l ämber, vedelik',     w: 300, d: 300, h: 300, kg: 12, ules: true, vedelik: true, kuju: 'amber', v: '#e9e2cf' },
      { id: 'a12', nimi: 'Nakkekrunt',        sisu: '20 l kanister, vedelik',  w: 300, d: 300, h: 300, kg: 21, ules: true, vedelik: true, kuju: 'kanister', v: '#4f8fc0' },
      { id: 'a13', nimi: 'Puhastusvahend',    sisu: '20 l kanister, vedelik',  w: 300, d: 300, h: 300, kg: 20, ules: true, vedelik: true, kuju: 'kanister', v: '#e8edf0' },
      { id: 'a14', nimi: 'Tüüblid',           sisu: '20 karpi',                w: 400, d: 300, h: 300, kg: 5,  kuiv: true, v: '#d1aa78' },
    ],
    lahendus: [   // kaal on tasakaalus: raskuskese jääb aluse keskkohast alla 2 mm kaugusele
      ['a1', 0, 0, 3], ['a2', 300, 0, 3], ['a4', 600, 0, 3], ['a7', 900, 0, 3], ['a3', 0, 400, 1], ['a6', 300, 300, 1], ['a12', 600, 500, 1], ['a8', 900, 400, 1],
      ['a10', 0, 0, 3], ['a11', 300, 0, 3], ['a9', 900, 0, 3], ['a14', 0, 400, 1], ['a13', 600, 500, 1], ['a5', 900, 400, 1],
    ],
  },
  {
    nimi: '2. voor',
    kastid: [
      { id: 'b1',  nimi: 'Põrandaplaadid',    sisu: '8 tk, keraamiline plaat',  w: 400, d: 300, h: 200, kg: 28, ules: true, v: '#b98a5a' },
      { id: 'b2',  nimi: 'Plaadiliim',        sisu: '4 × 5 kg kotti',           w: 500, d: 300, h: 300, kg: 20, kuiv: true, v: '#c29763' },
      { id: 'b3',  nimi: 'Ketiõli',           sisu: '20 l kanister, vedelik',   w: 300, d: 300, h: 300, kg: 19, ules: true, vedelik: true, kuju: 'kanister', v: '#3d4a57' },
      { id: 'b4',  nimi: 'Puiduõli',          sisu: '8 × 2,5 l purki, vedelik', w: 500, d: 300, h: 300, kg: 24, ules: true, vedelik: true, maxkg: 10, v: '#d1aa78' },
      { id: 'b5',  nimi: 'Seinavalgustid',    sisu: '4 tk, klaas',              w: 400, d: 300, h: 300, kg: 4,  ules: true, orn: true, v: '#c79c66' },
      { id: 'b6',  nimi: 'Lambipirnid',       sisu: '60 tk, klaas',             w: 400, d: 300, h: 300, kg: 2,  ules: true, orn: true, v: '#d6b283' },
      { id: 'b7',  nimi: 'Mineraalvill',      sisu: '1 pakk, soojustus',        w: 500, d: 300, h: 300, kg: 3,  kuiv: true, v: '#dcbb8f' },
      { id: 'b8',  nimi: 'Ketassaag',         sisu: '1 tk, elektritööriist',    w: 400, d: 300, h: 300, kg: 13, ules: true, kuiv: true, maxkg: 20, v: '#bd9160' },
      { id: 'b9',  nimi: 'Põrandapesuvahend', sisu: '20 l kanister, vedelik',   w: 300, d: 300, h: 300, kg: 21, ules: true, vedelik: true, kuju: 'kanister', v: '#4f8fc0' },
      { id: 'b10', nimi: 'Tüüblid',           sisu: '20 karpi',                 w: 400, d: 300, h: 200, kg: 5,  kuiv: true, v: '#d1aa78' },
      { id: 'b12', nimi: 'Vuugisegu',         sisu: '6 × 3 kg kotti',           w: 400, d: 300, h: 200, kg: 18, kuiv: true, v: '#c29763' },
      { id: 'b13', nimi: 'Peegelplaadid',     sisu: '6 tk, klaas',              w: 500, d: 300, h: 300, kg: 5,  ules: true, orn: true, v: '#c79c66' },
      { id: 'b14', nimi: 'Fassaadivärv',      sisu: '10 l ämber, vedelik',      w: 300, d: 300, h: 300, kg: 15, ules: true, vedelik: true, kuju: 'amber', v: '#eef1f3' },
      { id: 'b15', nimi: 'Krunt',             sisu: '10 l ämber, vedelik',      w: 300, d: 300, h: 300, kg: 12, ules: true, vedelik: true, kuju: 'amber', v: '#e9e2cf' },
      { id: 'b16', nimi: 'Seinaplaadid',      sisu: '10 tk, keraamiline plaat', w: 400, d: 300, h: 300, kg: 24, ules: true, v: '#b98a5a' },
      { id: 'b17', nimi: 'Kruvid',            sisu: '24 karpi',                 w: 400, d: 300, h: 300, kg: 22, v: '#bd9160' },
      { id: 'b18', nimi: 'Maalriteip',        sisu: '48 rulli',                 w: 400, d: 300, h: 300, kg: 4,  kuiv: true, v: '#cfa772' },
    ],
  },
];

// Pakkeüksuse nimetus käändes: 'nom' (kast), 'gen' (kasti), 'all' (kastile). suur = algab suure tähega.
const SONAD = { kast: { nom: 'kast', gen: 'kasti', all: 'kastile' }, amber: { nom: 'ämber', gen: 'ämbri', all: 'ämbrile' },
  kanister: { nom: 'kanister', gen: 'kanistri', all: 'kanistrile' } };
export function yhik(k, kaane = 'nom', suur = false) {
  const s = SONAD[k.kuju || 'kast'][kaane];
  return suur ? s[0].toUpperCase() + s.slice(1) : s;
}

// Kasti gabariit maailma telgedes. rot = 0..3 (90° sammud ümber püsttelje), tip = 1, kui kast on külili.
export function moodud(k, rot, tip) {
  let w = k.w, d = k.d, h = k.h;
  if (tip) { const t = d; d = h; h = t; }
  return (rot % 2) ? { sx: d, sy: w, sz: h } : { sx: w, sy: d, sz: h };
}

// Etiketi suund: kohalik +x külg. rot 0 → +x, 1 → +y, 2 → −x, 3 → −y.
export function etiketiSuund(rot) {
  return [[1, 0], [0, 1], [-1, 0], [0, -1]][rot % 4];
}

function kattuvus1(a0, a1, b0, b1) { return Math.max(0, Math.min(a1, b1) - Math.max(a0, b0)); }

function risttahukad(paigutus, kastid) {
  return paigutus.map(p => {
    const k = kastid.find(x => x.id === p.id);
    const m = moodud(k, p.rot, p.tip);
    return { p, k, x0: p.x, x1: p.x + m.sx, y0: p.y, y1: p.y + m.sy, z0: p.z, z1: p.z + m.sz };
  });
}

// Kõrgus, millele kast antud põhjapinnaga maandub.
export function maandumisKorgus(paigutus, kastid, x, y, sx, sy) {
  let z = 0;
  for (const r of risttahukad(paigutus, kastid)) {
    if (kattuvus1(x, x + sx, r.x0, r.x1) > 0 && kattuvus1(y, y + sy, r.y0, r.y1) > 0) z = Math.max(z, r.z1);
  }
  return z;
}

// Virn: kaup ise ja kõik, mis selle peal seisab. kinni = true, kui mõni pealmine toetub ka kaubale,
// mis virna ei kuulu (siis ei saa virna ühes tükis tõsta).
export function virn(paigutus, kastid, id) {
  const rs = risttahukad(paigutus, kastid);
  const alus = rs.find(r => r.p.id === id);
  if (!alus) return { ids: [], kinni: false };
  const peal = (a, b) => b.z0 === a.z1 && kattuvus1(a.x0, a.x1, b.x0, b.x1) > 0 && kattuvus1(a.y0, a.y1, b.y0, b.y1) > 0;
  const hulk = [alus];
  for (let i = 0; i < hulk.length; i++) for (const b of rs) if (!hulk.includes(b) && peal(hulk[i], b)) hulk.push(b);
  const kinni = hulk.slice(1).some(b => rs.some(a => !hulk.includes(a) && peal(a, b)));
  return { ids: hulk.map(r => r.p.id), kinni };
}

// Tagastab rikkumiste loendi: { reegel, ids, tekst }.
export function hinda(paigutus, kastid) {
  const rs = risttahukad(paigutus, kastid);
  const vead = [];
  const lisa = (reegel, ids, tekst) => vead.push({ reegel, ids, tekst });
  const n = k => '„' + k.nimi + '"';

  // Toetajad ja koormused (ülevalt alla).
  const toed = new Map();
  for (const a of rs) {
    const t = [];
    if (a.z0 > 0) for (const b of rs) {
      if (b === a || b.z1 !== a.z0) continue;
      const pind = kattuvus1(a.x0, a.x1, b.x0, b.x1) * kattuvus1(a.y0, a.y1, b.y0, b.y1);
      if (pind > 0) t.push({ b, pind });
    }
    toed.set(a, t);
  }
  const koormus = new Map(rs.map(r => [r, 0]));
  for (const a of [...rs].sort((p, q) => q.z0 - p.z0)) {
    const t = toed.get(a);
    const kokku = t.reduce((s, e) => s + e.pind, 0);
    if (!kokku) continue;
    const mass = a.k.kg + koormus.get(a);
    for (const e of t) koormus.set(e.b, koormus.get(e.b) + mass * e.pind / kokku);
  }

  for (const a of rs) {
    const k = a.k;
    // 1. Üle serva
    if (a.x0 < 0 || a.y0 < 0 || a.x1 > ALUS.L || a.y1 > ALUS.W)
      lisa('serv', [k.id], `${yhik(k, 'nom', true)} ${n(k)} ulatub üle aluse serva. Pakend ei tohi aluse servast üle ulatuda.`);
    // 2. Toetus: kogu põhi peab toetuma; ämbri peale sobib ainult ämber, kanistri peale ainult kanister
    if (a.z0 > 0) {
      const pohi = (a.x1 - a.x0) * (a.y1 - a.y0);
      const toetatud = toed.get(a).reduce((s, e) => s + e.pind, 0);
      const vale = toed.get(a).find(e => (e.b.k.kuju === 'amber' || e.b.k.kuju === 'kanister') && e.b.k.kuju !== k.kuju);
      if (vale)
        lisa('toetus', [k.id, vale.b.k.id], vale.b.k.kuju === 'amber'
          ? `${yhik(k, 'nom', true)} ${n(k)} on ämbri ${n(vale.b.k)} peal. Ämbri peale sobib ainult teine ämber, sest muu kaup ei toetu ümmargusele kaanele kindlalt.`
          : `${yhik(k, 'nom', true)} ${n(k)} on kanistri ${n(vale.b.k)} peal. Kanistri peale sobib ainult teine kanister, mis haakub selle ülaosaga.`);
      else if (toetatud / pohi < 0.999)
        lisa('toetus', [k.id], `${yhik(k, 'nom', true)} ${n(k)} ei toetu kogu põhjaga: osa põhjast jääb õhku. Aseta kaup täpselt alumise kauba peale.`);
    }
    // 3. Raske kerge peal
    for (const e of toed.get(a)) {
      if (k.kg > e.b.k.kg)
        lisa('raske', [k.id, e.b.k.id], `Raskem ${yhik(k)} ${n(k)} (${k.kg} kg) on kergema ${yhik(e.b.k, 'gen')} ${n(e.b.k)} (${e.b.k.kg} kg) peal. Raske kaup käib alla, kerge peale.`);
    }
    // 4. ja 5. Koormus kasti peal
    const peal = koormus.get(a);
    if (k.orn && peal > 0) {
      lisa('orn', [k.id], `Õrna kauba ${n(k)} peale ei tohi midagi laduda.`);
    } else if (k.maxkg != null && peal > k.maxkg + 0.01) {
      lisa('maxkg', [k.id], `${yhik(k, 'all', true)} ${n(k)} tohib laduda kuni ${k.maxkg} kg, praegu on selle peal ${Math.round(peal * 10) / 10} kg.`);
    }
    // 6. See pool üles
    if (k.ules && a.p.tip)
      lisa('ules', [k.id], `${yhik(k, 'nom', true)} ${n(k)} on külili, kuid märgis „See pool üles" keelab seda.`);
    // 7. Etikett väljapoole: etiketiga külje ees ei tohi olla teist kaupa (kõigi eesolijate kate kokku üle 10%)
    const [dx, dy] = etiketiSuund(a.p.rot);
    const ees = rs.filter(b => b !== a && (dx > 0 ? b.x0 >= a.x1 : dx < 0 ? b.x1 <= a.x0 : dy > 0 ? b.y0 >= a.y1 : b.y1 <= a.y0));
    const N = 12, loend = new Map(); let kaetud = 0;
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
      const fu = 0.031 + 0.938 * (i + 0.5) / N, fz = 0.031 + 0.938 * (j + 0.5) / N;      // proovipunktid ei satu kunagi täpselt kauba servale
      const u = dx ? a.y0 + (a.y1 - a.y0) * fu : a.x0 + (a.x1 - a.x0) * fu, z = a.z0 + (a.z1 - a.z0) * fz;
      const b = ees.find(b => z > b.z0 && z < b.z1 && (dx ? (u > b.y0 && u < b.y1) : (u > b.x0 && u < b.x1)));
      if (b) { kaetud++; loend.set(b, (loend.get(b) || 0) + 1); }
    }
    if (kaetud / (N * N) > 0.1) {
      const katja = [...loend].sort((p, q) => q[1] - p[1])[0][0];
      lisa('etikett', [k.id, katja.k.id], `${yhik(k, 'gen', true)} ${n(k)} etikett jääb ${yhik(katja.k, 'gen')} ${n(katja.k)} taha peitu. Etikett peab jääma koorma välisküljele nähtavale.` +
        (k.vedelik ? ' Vedelik ei tohi olla peidus.' : ''));
    }
    // 8. Vedelik nurgas
    if (k.vedelik) {
      const servX = a.x0 <= 0 || a.x1 >= ALUS.L, servY = a.y0 <= 0 || a.y1 >= ALUS.W;
      if (servX && servY)
        lisa('vedelik', [k.id], `Vedelikuga ${yhik(k)} ${n(k)} on aluse nurgas. Nurk saab kõige kergemini lööke, seepärast vedelikku nurka ei laota.`);
    }
    // 9. Kõrgus
    if (a.z1 > ALUS.MAXK)
      lisa('korgus', [k.id], `Koorem on liiga kõrge: ${yhik(k, 'gen')} ${n(k)} ülaserv on ${a.z1} mm kõrgusel. Kaupa võib laduda kuni ${ALUS.MAXK} mm kõrguseni aluse pinnast.`);
  }
  // 10. Tihedus: kahe vastastikku asetseva kauba vahele ei tohi jääda tühja vahet (kile tõmbab kauba kokku ja see nihkub).
  const paarid = new Set();
  for (const a of rs) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const N = 6, loend = new Map(); let vahega = 0;
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
      const fu = 0.031 + 0.938 * (i + 0.5) / N, fz = 0.031 + 0.938 * (j + 0.5) / N;      // proovipunktid ei satu kunagi täpselt kauba servale
      const u = dx ? a.y0 + (a.y1 - a.y0) * fu : a.x0 + (a.x1 - a.x0) * fu, z = a.z0 + (a.z1 - a.z0) * fz;
      let lahim = null, kaugus = Infinity;
      for (const b of rs) {
        if (b === a || z <= b.z0 || z >= b.z1 || (dx ? (u <= b.y0 || u >= b.y1) : (u <= b.x0 || u >= b.x1))) continue;
        const k = dx > 0 ? b.x0 - a.x1 : dx < 0 ? a.x0 - b.x1 : dy > 0 ? b.y0 - a.y1 : a.y0 - b.y1;
        if (k >= 0 && k < kaugus) { kaugus = k; lahim = b; }
      }
      if (lahim && kaugus > 0) { vahega++; loend.set(lahim, (loend.get(lahim) || 0) + 1); }
    }
    if (vahega / (N * N) > 0.1) {
      const b = [...loend].sort((p, q) => q[1] - p[1])[0][0], voti = [a.k.id, b.k.id].sort().join('|');
      if (!paarid.has(voti)) {
        paarid.add(voti);
        lisa('tihe', [a.k.id, b.k.id], `${yhik(a.k, 'gen', true)} ${n(a.k)} ja ${yhik(b.k, 'gen')} ${n(b.k)} vahele jääb tühi vahe. Kile tõmbab kauba kokku ja see nihkub paigast; lao kaup tihedalt üksteise vastu.`);
      }
    }
  }
  // Koorem peab olema ühtlane plokk: selle välispiiride sees ei tohi olla tühja ruumi (ebaühtlane pealispind, auk nurgas).
  if (rs.length > 1 && !vead.some(v => v.reegel === 'tihe')) {
    const X0 = Math.min(...rs.map(r => r.x0)), X1 = Math.max(...rs.map(r => r.x1)), Y0 = Math.min(...rs.map(r => r.y0)), Y1 = Math.max(...rs.map(r => r.y1)), Z1 = Math.max(...rs.map(r => r.z1));
    const maht = (X1 - X0) * (Y1 - Y0) * Z1, taidetud = rs.reduce((s, r) => s + (r.x1 - r.x0) * (r.y1 - r.y0) * (r.z1 - r.z0), 0);
    if (maht > 0 && 1 - taidetud / maht > 0.02) {
      const madalad = rs.filter(a => a.z1 < Z1 && !rs.some(b => b !== a && b.z0 >= a.z1 && kattuvus1(a.x0, a.x1, b.x0, b.x1) > 0 && kattuvus1(a.y0, a.y1, b.y0, b.y1) > 0));
      lisa('tihe', madalad.map(r => r.k.id), `Koorem ei ole ühtlane: ${Math.round((1 - taidetud / maht) * 100)}% koorma mahust on tühi (pealispind on eri kõrgusel või koormas on auk). Lao kaup ühtlase kõrgusega tihedaks plokiks, muidu ei hoia kile seda koos.`);
    }
  }
  return vead;
}

export function kokkuvote(paigutus, kastid) {
  const rs = risttahukad(paigutus, kastid);
  return {
    kg: rs.reduce((s, r) => s + r.k.kg, 0),
    korgus: rs.reduce((s, r) => Math.max(s, r.z1), 0),
  };
}

// Koorma välispiirid (kiletamise jaoks).
export function piirid(paigutus, kastid) {
  const rs = risttahukad(paigutus, kastid);
  return {
    x0: Math.min(...rs.map(r => r.x0)), x1: Math.max(...rs.map(r => r.x1)),
    y0: Math.min(...rs.map(r => r.y0)), y1: Math.max(...rs.map(r => r.y1)),
    z1: Math.max(...rs.map(r => r.z1)),
  };
}
