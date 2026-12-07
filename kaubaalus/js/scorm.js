// SCORM 1.2 ühenduskiht. Kui LMS-i ei leita (nt GitHub Pages), töötab harjutus edasi ja seis hoitakse brauseris.
const VOTI = 'kaubaalus3d-naidis-v1';

function otsiAknast(aken) {
  let n = 0;
  try {
    while (aken && n++ < 10) {
      try { if (aken.API) return aken.API; } catch (e) { /* teise päritoluga aken */ }
      if (!aken.parent || aken.parent === aken) break;
      aken = aken.parent;
    }
  } catch (e) { /* teise päritoluga aken */ }
  return null;
}

function leiaAPI() {
  let api = otsiAknast(window);
  if (!api) { try { if (window.opener) api = otsiAknast(window.opener); } catch (e) { /* - */ } }
  return api;
}

const api = null;   // NÄIDIS: tulemust ei saadeta Moodle'isse
let lopetatud = false;

function sea(nimi, vaartus) { try { return api.LMSSetValue(nimi, String(vaartus)); } catch (e) { return 'false'; } }
function loe(nimi) { try { return api.LMSGetValue(nimi) || ''; } catch (e) { return ''; } }

export const SCORM = {
  aktiivne: false,

  alusta() {
    if (api) {
      try { this.aktiivne = String(api.LMSInitialize('')) === 'true'; } catch (e) { this.aktiivne = false; }
    }
    if (this.aktiivne) {
      const olek = loe('cmi.core.lesson_status');
      if (!olek || olek === 'not attempted') { sea('cmi.core.lesson_status', 'incomplete'); this.kinnita(); }
    }
    window.addEventListener('pagehide', () => this.lopeta());
    window.addEventListener('beforeunload', () => this.lopeta());
  },

  loeSeis() {
    let s = this.aktiivne ? loe('cmi.suspend_data') : '';
    if (!s) { try { s = localStorage.getItem(VOTI) || ''; } catch (e) { s = ''; } }
    try { return s ? JSON.parse(s) : null; } catch (e) { return null; }
  },

  salvestaSeis(seis) {
    const s = JSON.stringify(seis);
    try { localStorage.setItem(VOTI, s); } catch (e) { /* privaatne aken */ }
    if (this.aktiivne && s.length <= 4000) { sea('cmi.suspend_data', s); this.kinnita(); }
    return s.length;
  },

  // tulemused: [{ id, nimi, oige }]
  esita(protsent, tulemused) {
    if (!this.aktiivne) return;
    sea('cmi.core.score.min', 0);
    sea('cmi.core.score.max', 100);
    sea('cmi.core.score.raw', protsent);
    tulemused.forEach((t, i) => {
      sea(`cmi.interactions.${i}.id`, 'reegel_' + t.id);
      sea(`cmi.interactions.${i}.type`, 'true-false');
      sea(`cmi.interactions.${i}.student_response`, t.oige ? 't' : 'f');
      sea(`cmi.interactions.${i}.result`, t.oige ? 'correct' : 'wrong');
    });
    sea('cmi.core.lesson_status', 'completed');
    this.kinnita();
  },

  kinnita() { if (this.aktiivne) { try { api.LMSCommit(''); } catch (e) { /* - */ } } },

  lopeta() {
    if (!this.aktiivne || lopetatud) return;
    lopetatud = true;
    try { api.LMSCommit(''); api.LMSFinish(''); } catch (e) { /* - */ }
  },
};

window.SCORM = SCORM;
