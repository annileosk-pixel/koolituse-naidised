// „Rada OÜ ladu on täis" — andmegeneraator. Iga õpilane saab oma ID põhjal oma arvud.
// ÄRA MUUDA pärast seda, kui õpilased on tööd alustanud: sama ID peab alati andma sama andmestiku.
// Loogika = arvuta2.py (01.11.2026) + jitter; kõik Pythoni kontrollid on siin samad.
const GEN = (function () {
  let VIIMANE_VIGA = null; const FAIL = k => { VIIMANE_VIGA = k; return null; };
  const r = (x, d = 0) => { const m = Math.pow(10, d); const v = Math.floor(x * m + 0.5 + 1e-9) / m; return d ? v : Math.round(v); };
  const ceil = x => Math.ceil(x - 1e-9);

  const CSF_TABEL = [["90 %", 1.60], ["95 %", 2.06], ["97,72 %", 2.50], ["99 %", 2.91], ["99,5 %", 3.20]];
  const CSF = Object.fromEntries(CSF_TABEL);
  const ART = [["Matkatool", 38.0, 12], ["Magamisalus", 29.0, 20], ["Matkapott (komplekt)", 44.0, 24], ["Termos 0,75 l", 21.0, 40],
    ["Veefilter", 57.0, 30], ["Kompass", 16.0, 100], ["Laetav pealamp", 24.0, 60], ["Vihmakate seljakotile", 12.0, 50]];
  const NIMED = ART.map(a => a[0]); const HIND = Object.fromEntries(ART.map(a => [a[0], a[1]])); const TKAL = Object.fromEntries(ART.map(a => [a[0], a[2]]));

  // Neli stsenaariumimalli (= arvuta2.py versioonid A–D). Jitter varieerib arve, mall hoiab loo kuju:
  // kes on süüdlane (X), mis seisab (Z), kas põhjus on partii või nõudlus, kas allahindlus tasub, kas renti on vaja.
  const MALLID = {
    A: { kohti: 80, d: [4.0, 2.6, 1.1, 0.2, 1.4, 0.9, 2.3, 1.5], k: [210, 45, 36, 560, 55, 30, 70, 25], X: "Matkatool", Z: "Termos 0,75 l", Q: 600, R: 140, pohjus: "partii", disc: 0.08, S: 46, H: 6.40, LT: 19, MAD: 3, tase: "99 %", ah: 0.50, tagasi: 0.75, vedu: 85, util: 0.40, rent: 1400, lisa: 12, tasub: true, rent_vaja: false },
    B: { kohti: 56, d: [2.1, 3.2, 1.4, 1.2, 1.8, 0.3, 2.9, 2.2], k: [48, 240, 34, 27, 62, 480, 42, 76], X: "Magamisalus", Z: "Kompass", Q: 720, R: 160, pohjus: "noudlus", disc: 0.06, S: 31, H: 9.00, LT: 23, MAD: 5, tase: "95 %", ah: 0.60, tagasi: 0.80, vedu: 60, util: 0.40, rent: 1400, lisa: 24, tasub: false, rent_vaja: true },
    C: { kohti: 60, d: [1.7, 1.2, 1.3, 1.0, 6.0, 0.8, 2.0, 1.9], k: [40, 56, 420, 31, 165, 74, 26, 46], X: "Veefilter", Z: "Matkapott (komplekt)", Q: 900, R: 210, pohjus: "partii", disc: 0.10, S: 52, H: 11.50, LT: 11, MAD: 7, tase: "97,72 %", ah: 0.50, tagasi: 0.70, vedu: 85, util: 0.40, rent: 1400, lisa: 16, tasub: true, rent_vaja: false },
    D: { kohti: 45, d: [1.3, 2.4, 2.4, 1.6, 1.1, 0.2, 2.1, 1.8], k: [44, 33, 310, 77, 39, 520, 60, 26], X: "Matkapott (komplekt)", Z: "Kompass", Q: 1000, R: 180, pohjus: "noudlus", disc: 0.07, S: 24, H: 7.80, LT: 26, MAD: 3, tase: "99 %", ah: 0.60, tagasi: 0.80, vedu: 60, util: 0.40, rent: 1400, lisa: 30, tasub: false, rent_vaja: true },
  };
  // Töövihiku E arvud, mida vältida (ül. 78 H ja S; D on seal 15 000+ — meie D jääb alla 2 500)
  const KEELATUD_H = [7.20, 6.60, 8.64]; const KEELATUD_S = [132, 145, 128];

  const ANDMESTIKUD = [
    ["Laosaldo artiklite kaupa (tk)", true], ["Laotöötajate töögraafik", false], ["Päevamüük artiklite kaupa (tk/päev)", true],
    ["Lao temperatuur ja niiskus", false], ["Tarneaeg ja hoitav reservvaru artikli kohta", true], ["Veoautode arv ja marsruudid", false],
    ["Tellimiskogus ja tellimuste sagedus artikli kohta", true], ["Klientide arv piirkonniti", false], ["Tellimiskulu ja säilituskulu tüki kohta", true],
    ["Tarnijate maksetähtajad", false], ["Alusekohad: tooteid alusel ja lao kohtade arv", true], ["Lao valvesüsteemi logid", false],
  ];
  const SAMMUD_OIGE = ["Küsi laojuhilt andmed: laosaldod, päevamüük, tellimiskogused, alusekohad", "Arvuta igale artiklile varu kestus ja alusekohad — leia, kui palju ruumi hoiab kinni aeglaselt liikuv kaup", "Vaata suurima ruumivõtja tellimisajalugu ja müügitrendi — leia, miks tema varu nii suureks on kasvanud", "Arvuta sellele artiklile uus tellimiskogus ja tellimuspunkt ning otsusta, mida teha seisva kaubaga", "Kontrolli, et väiksema varuga ei teki puudujääke, ja anna juhatusele vastus laoruumi kohta"];

  // ---- deterministlik juhuslikkus
  function hash(str) { let h = 2166136261 >>> 0; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h >>> 0; }
  function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const U = (rng, a, b) => a + (b - a) * rng();
  const valik = (rng, arr) => arr[Math.floor(rng() * arr.length)];
  const ymarda = (x, samm) => Math.round(x / samm) * samm;

  // ---- jitter: mallist konkreetne variant
  function varieeri(m, rng) {
    const v = { X: m.X, Z: m.Z, pohjus: m.pohjus, tasub: m.tasub, rent_vaja: m.rent_vaja };
    const iX = NIMED.indexOf(m.X), iZ = NIMED.indexOf(m.Z);
    v.d = m.d.map((x, i) => { let y = r(x * U(rng, 0.8, 1.25), 1); if (i === iX) y = Math.max(0.4, r(Math.round(y * 5) / 5, 1)); return Math.max(0.2, y); });  // X: d×365 täisarv
    const fk = U(rng, 0.85, 1.15);   // ühine tegur hoiab kestuste vahed alles, väike individuaalne müra teeb arvud erinevaks
    v.k = m.k.map((x, i) => (i === iX || i === iZ) ? Math.round(x * U(rng, 0.95, 1.2)) : Math.round(x * fk * U(rng, 0.96, 1.04)));
    v.kohti = Math.round(m.kohti * U(rng, 0.85, 1.15));
    v.Q = ymarda(m.Q * U(rng, 0.8, 1.2), 20); v.R = ymarda(m.R * U(rng, 0.8, 1.2), 10);
    v.disc = valik(rng, [0.05, 0.06, 0.07, 0.08, 0.09, 0.10, 0.12]);
    v.S = Math.round(m.S * U(rng, 0.8, 1.2)); v.H = r(m.H * U(rng, 0.8, 1.2), 1);
    v.LT = Math.max(7, m.LT + Math.round(U(rng, -4, 4))); v.MAD = Math.max(2, m.MAD + Math.round(U(rng, -1.4, 1.4)));
    v.tase = valik(rng, CSF_TABEL)[0];
    v.ah = valik(rng, [0.40, 0.50, 0.60]); v.tagasi = valik(rng, [0.65, 0.70, 0.75, 0.80]); v.vedu = valik(rng, [60, 75, 85, 95, 110]);
    v.util = valik(rng, [0.30, 0.40, 0.50]); v.rent = valik(rng, [1200, 1400, 1600, 1800]); v.lisa = Math.round(m.lisa * U(rng, 0.8, 1.3));
    // müük kuude kaupa süüdlasartiklil: partii → stabiilne ümber d×30; nõudlus → langev ~1,9×d×30 → d×30
    const kuu = v.d[iX] * 30;
    v.kuud = [];
    for (let i = 0; i < 6; i++) {
      if (m.pohjus === "partii") v.kuud.push(Math.round(kuu * U(rng, 0.97, 1.03)));
      else v.kuud.push(i === 5 ? Math.round(kuu) : Math.round(kuu * (1.9 - 1.1 * i / 5) * U(rng, 0.97, 1.03)));
    }
    return v;
  }

  // ---- arvutus + kontrollid (= arvuta2.py). Tagastab null, kui mõni kontroll ei pea.
  function arvuta(v) {
    const X = v.X, Z = v.Z;
    const d = {}, saldo = {}, kest = {}, kohad = {}, raha = {};
    NIMED.forEach((n, i) => { d[n] = v.d[i]; saldo[n] = r(v.d[i] * v.k[i]); });
    NIMED.forEach(n => { kest[n] = r(saldo[n] / d[n]); kohad[n] = ceil(saldo[n] / TKAL[n]); raha[n] = r(saldo[n] * HIND[n], 2); });
    const U_ = NIMED.reduce((s, n) => s + kohad[n], 0);
    const jarj = NIMED.slice().sort((a, b) => kest[b] - kest[a]);
    const ks = jarj.map(n => kest[n]);
    for (let i = 0; i < 7; i++) if (!(ks[i] - ks[i + 1] >= Math.max(4, 0.08 * ks[i]))) return FAIL("k1");
    const top3 = jarj.slice(0, 3); if (!(top3.includes(X) && top3.includes(Z))) return FAIL("k2");
    const jarj_raha = NIMED.slice().sort((a, b) => raha[b] - raha[a]);
    const rs = jarj_raha.map(n => raha[n]);
    for (let i = 0; i < 7; i++) if (!(rs[i] - rs[i + 1] >= 0.05 * rs[i])) return FAIL("k3");
    if (jarj_raha.join("|") === jarj.join("|")) return FAIL("k4");
    const aeglased = NIMED.filter(n => kest[n] > 150);
    if (!(aeglased.length === 2 && aeglased.includes(X) && aeglased.includes(Z))) return FAIL("k5");
    if (!NIMED.every(n => aeglased.includes(n) || kest[n] <= 120)) return FAIL("k6");
    const osak = r(aeglased.reduce((s, n) => s + kohad[n], 0) / U_ * 100, 1);
    const puudu = U_ - v.kohti; if (!(puudu >= 3 && puudu <= 45)) return FAIL("k7");
    const normaalne = jarj[6];
    // osa 3
    const dX = d[X]; const D = r(dX * 365); if (Math.abs(D - dX * 365) > 1e-6) return FAIL("k8");
    const Q = v.Q, R = v.R, hind = HIND[X];
    if (!(Q / dX >= 90)) return FAIL("k9");                       // partii peab olema selgelt suur (≥ 3 kuu müük)
    const saast = r(D * hind * v.disc, 2);
    const lisahoiu = r(Q / 2 * v.H, 2);
    const lisakohad = ceil(Q / 2 / TKAL[X]);
    const tasub = saast > lisahoiu; if (tasub !== v.tasub) return FAIL("k10");
    if (!(Math.abs(saast - lisahoiu) >= 0.08 * Math.max(saast, lisahoiu))) return FAIL("k11");   // vahe peab olema selge
    if (v.pohjus === "noudlus") { for (let i = 0; i < 5; i++) if (!(v.kuud[i] > v.kuud[i + 1])) return FAIL("k12"); }
    if (KEELATUD_H.some(h => Math.abs(h - v.H) < 1e-9) || KEELATUD_S.includes(v.S)) return FAIL("k13");
    // osa 4
    const eoq_t = Math.sqrt(2 * D * v.S / v.H); const eoq = r(eoq_t);
    const csf = CSF[v.tase]; const sq = Math.sqrt(v.LT);
    const SS = r(csf * v.MAD * sq); const kas = r(dX * v.LT); const ROP = kas + SS;
    const uus = r(eoq / 2 + SS); const enne_varu = r(Q / 2 + R);
    const kohad_enne = ceil(enne_varu / TKAL[X]); const kohad_par = ceil(uus / TKAL[X]); const vabaneb = kohad_enne - kohad_par;
    const ring_enne = r(D / enne_varu, 1); const ring_par = r(D / uus, 1);
    if (!(vabaneb >= 3 && SS < R && SS >= 5 && eoq < Q)) return FAIL("k14");
    if (!(ring_par - ring_enne >= 1.0)) return FAIL("k15");
    // osa 5
    const N = saldo[Z], c = HIND[Z]; const m = r(c * 1.6, 2);
    const k_ah = r(N * c - N * m * (1 - v.ah), 2);
    const k_tag = r(N * c * (1 - v.tagasi) + v.vedu, 2);
    const k_maha = r(N * c + N * v.util, 2);
    const kulud = { allahindlus: k_ah, tagastus: k_tag, mahakandmine: k_maha };
    const kj = Object.keys(kulud).sort((a, b) => kulud[a] - kulud[b]);
    const vals = kj.map(k => kulud[k]);
    if (!(vals[1] - vals[0] >= 0.08 * vals[1] && vals[2] - vals[1] >= 0.08 * vals[2])) return FAIL("k16");
    if (!(k_ah > 0)) return FAIL("k17");
    const odavaim = kj[0];
    const vabaneb_kokku = vabaneb + kohad[Z];
    const vajadus = puudu + v.lisa;
    const rent_vaja = vabaneb_kokku < vajadus; if (rent_vaja !== v.rent_vaja) return FAIL("k18");
    if (!(Math.abs(vabaneb_kokku - vajadus) >= 3)) return FAIL("k19");
    return {
      kohti: v.kohti, artiklid: NIMED.map(n => ({ nimi: n, hind: HIND[n], tkAl: TKAL[n], saldo: saldo[n], d: d[n], kest: kest[n], kohad: kohad[n], raha: raha[n] })),
      U: U_, jarj, jarj_raha, aeglased, top3, osak, X, Z, normaalne,
      d: dX, D, Q, R, hind, pohjus: v.pohjus, kuud: v.kuud, disc: v.disc, saast, lisahoiu, lisakohad, tasub,
      S: v.S, H: v.H, LT: v.LT, MAD: v.MAD, tase: v.tase, csf, eoq, eoq_t: r(eoq_t, 1), sq: r(sq, 2), SS, kas, ROP,
      uus, enne_varu, kohad_enne, kohad_par, vabaneb, ring_enne, ring_par,
      N, c, m, ah: v.ah, tagasi: v.tagasi, vedu: v.vedu, util: v.util, k_ah, k_tag, k_maha, kj, odavaim,
      puudu, kohadZ: kohad[Z], vabaneb_kokku, lisa: v.lisa, vajadus, rent_vaja, rent: v.rent,
    };
  }

  // ---- avalik: genereeri(seed) — deterministlik; sama seed → sama andmestik
  function genereeri(seed) {
    const s = String(seed === undefined || seed === null ? "" : seed).trim();
    const h = hash(s || "0");
    const rng = mulberry32(h);
    const mk = "ABCD"[Math.floor(rng() * 4)];
    for (let katse = 0; katse < 500; katse++) {
      const v = varieeri(MALLID[mk], rng);
      const out = arvuta(v);
      if (out) return Object.assign(out, { seed: s, mall: mk, katse });
    }
    // tagavara (ei tohiks kunagi juhtuda): mall ise, ilma jitterita
    const m = MALLID[mk]; const v = Object.assign({}, m, { d: m.d, k: m.k, kuud: m.pohjus === "partii" ? [118, 124, 121, 119, 123, 120] : [182, 171, 148, 121, 102, 96] });
    return Object.assign(arvuta(v), { seed: s, mall: mk, katse: -1 });
  }
  return { genereeri, hash, viga: () => VIIMANE_VIGA, CSF_TABEL, ANDMESTIKUD, SAMMUD_OIGE, MALLID, NIMED };
})();
const CSF_TABEL = GEN.CSF_TABEL, ANDMESTIKUD = GEN.ANDMESTIKUD, SAMMUD_OIGE = GEN.SAMMUD_OIGE;
if (typeof module !== "undefined") module.exports = GEN;
