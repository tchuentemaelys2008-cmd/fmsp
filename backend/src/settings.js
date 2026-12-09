const { pool } = require('./db');

const DEFAULTS = {
  event_title: 'Parrainage Miss/Master FMSP',
  event_season: '2026-2027',
  vote_price: '100',
  voting_open: 'true',
  voting_deadline: '',
  show_votes: 'true',
  providers_enabled: 'fapshi,geniuspay',
  contact_whatsapp: '',
  rules: 'Les votes sont comptabilisés après confirmation du paiement. Aucun remboursement après validation.',
};

async function seedSettings() {
  for (const [k, v] of Object.entries(DEFAULTS)) {
    await pool.query('INSERT INTO settings(key,value) VALUES($1,$2) ON CONFLICT (key) DO NOTHING', [k, v]);
  }
}

async function getSettings() {
  const { rows } = await pool.query('SELECT key,value FROM settings');
  const s = { ...DEFAULTS };
  rows.forEach((r) => { if (r.key in DEFAULTS) s[r.key] = r.value; });
  return s;
}

async function setSettings(patch) {
  for (const k of Object.keys(DEFAULTS)) {
    if (patch[k] === undefined) continue;
    await pool.query(
      'INSERT INTO settings(key,value) VALUES($1,$2) ON CONFLICT (key) DO UPDATE SET value=EXCLUDED.value',
      [k, String(patch[k])]
    );
  }
}

const votingOpen = (s) =>
  s.voting_open === 'true' && (!s.voting_deadline || Date.now() < Date.parse(s.voting_deadline));

module.exports = { DEFAULTS, seedSettings, getSettings, setSettings, votingOpen };
