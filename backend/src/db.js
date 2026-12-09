const { Pool } = require('pg');

const url = process.env.DATABASE_URL;
if (!url) console.error('⚠️  DATABASE_URL manquant');

const needSsl =
  process.env.PGSSL === 'true' ||
  (url && /(proxy\.rlwy\.net|neon\.tech|supabase\.co|render\.com)/.test(url));

const pool = new Pool({
  connectionString: url,
  ssl: needSsl ? { rejectUnauthorized: false } : undefined,
  max: Number(process.env.PG_POOL_MAX || 10),
});
pool.on('error', (e) => console.error('PG pool error:', e.message));

// Les tables sont créées automatiquement au démarrage (idempotent).
const SCHEMA = `
CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);

CREATE TABLE IF NOT EXISTS images (
  id SERIAL PRIMARY KEY,
  mime TEXT NOT NULL,
  data BYTEA NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS candidates (
  id SERIAL PRIMARY KEY,
  number INT,
  name TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('MISS','MASTER')),
  filiere TEXT NOT NULL DEFAULT '',
  bio TEXT NOT NULL DEFAULT '',
  photo_id INT REFERENCES images(id) ON DELETE SET NULL,
  votes INT NOT NULL DEFAULT 0,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS payments (
  id SERIAL PRIMARY KEY,
  reference TEXT UNIQUE NOT NULL,
  provider TEXT NOT NULL,
  provider_ref TEXT,
  candidate_id INT REFERENCES candidates(id) ON DELETE SET NULL,
  votes INT NOT NULL,
  amount INT NOT NULL,
  voter_name TEXT NOT NULL DEFAULT '',
  voter_email TEXT NOT NULL DEFAULT '',
  voter_phone TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'PENDING',
  credited BOOLEAN NOT NULL DEFAULT FALSE,
  note TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  paid_at TIMESTAMPTZ
);

-- Likes : 1 ligne max par (candidat, IP). La cle primaire garantit qu'on ne peut jamais cumuler plusieurs likes.
CREATE TABLE IF NOT EXISTS candidate_likes (
  candidate_id INT NOT NULL REFERENCES candidates(id) ON DELETE CASCADE,
  ip_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (candidate_id, ip_hash)
);

-- Un like est aussi rattache a l'appareil (identifiant anonyme), pour rester reconnu meme si l'IP change (4G, Wi-Fi...).
ALTER TABLE candidate_likes ADD COLUMN IF NOT EXISTS device_hash TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS uq_likes_device ON candidate_likes(candidate_id, device_hash) WHERE device_hash IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_payments_status ON payments(status);
CREATE INDEX IF NOT EXISTS idx_payments_provider_ref ON payments(provider_ref);
CREATE INDEX IF NOT EXISTS idx_candidates_cat ON candidates(category, votes DESC);
`;

async function initDb(retries = 15) {
  for (let i = 1; i <= retries; i++) {
    try {
      await pool.query(SCHEMA);
      console.log('✅ Base de données prête (tables créées / vérifiées)');
      return;
    } catch (e) {
      console.error(`DB indisponible (${i}/${retries}) : ${e.message}`);
      await new Promise((r) => setTimeout(r, 3000));
    }
  }
  throw new Error('Impossible de se connecter à la base de données');
}

module.exports = { pool, initDb };
