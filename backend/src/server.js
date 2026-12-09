const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');

const { pool, initDb } = require('./db');
const { seedSettings, getSettings, setSettings, votingOpen } = require('./settings');
const providers = require('./providers');
const pay = require('./payments');

const app = express();
app.set('trust proxy', 1); // Railway est derrière un proxy
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));

/* ------------------------------- CORS ------------------------------- */
const FRONTS = (process.env.FRONTEND_URL || '')
  .split(',').map((s) => s.trim().replace(/\/$/, '')).filter(Boolean);
const originAllowed = (o) => {
  if (!o || !FRONTS.length) return true;
  const origin = o.replace(/\/$/, '');
  return FRONTS.some((f) => (f.startsWith('*.') ? origin.endsWith(f.slice(1)) : f === origin));
};
app.use(cors({ origin: (o, cb) => cb(null, originAllowed(o)) }));

app.use(express.json({
  limit: '6mb',
  verify: (req, _res, buf) => { if (req.url.startsWith('/api/webhooks')) req.rawBody = buf.toString('utf8'); },
}));

const limiter = (windowMs, limit) => rateLimit({ windowMs, limit, standardHeaders: true, legacyHeaders: false });
app.use('/api', limiter(60_000, 300));
const h = (fn) => (req, res, next) => fn(req, res, next).catch(next);

/* ------------------------------ Helpers ----------------------------- */
const { PACKS, STEP, MAX_AMOUNT, votesForAmount } = require('./packs');
const sha = (s) => crypto.createHash('sha256').update(String(s)).digest('hex');
// Cote public : JAMAIS le nombre de votes, seulement le pourcentage dans la categorie (si l'admin l'autorise).
// Le nombre de votes (`votes`) n'est renvoye que pour l'admin.
const pub = (r, show, admin = false) => {
  const total = Number(r.cat_total) || 0;
  return {
    id: r.id, number: r.number, name: r.name, category: r.category, filiere: r.filiere, bio: r.bio,
    photo: r.photo_id ? `/api/images/${r.photo_id}` : null, active: r.active,
    ...(admin ? { votes: r.votes } : {}),
    percent: !admin && show ? (total > 0 ? Math.round((r.votes / total) * 1000) / 10 : 0) : null,
    likes: r.likes || 0, liked: !!r.liked,
  };
};

const SALT = () => process.env.LIKE_SALT || process.env.JWT_SECRET || process.env.ADMIN_PASSWORD || 'fmsp';
// Identifiant anonyme du visiteur = empreinte de son IP (IPv6 regroupe par /64). L'IP brute n'est jamais stockee.
const ipKey = (req) => {
  let a = String(req.ip || '').replace(/^::ffff:/i, '');
  if (a.includes(':')) {
    const [hd, tl = ''] = a.split('::');
    const head = hd ? hd.split(':') : [];
    const tail = tl ? tl.split(':') : [];
    const full = [...head, ...Array(Math.max(0, 8 - head.length - tail.length)).fill('0'), ...tail];
    a = full.slice(0, 4).map((x) => x.padStart(4, '0')).join(':');
  }
  return sha(`${a}|${SALT()}`);
};
// Identifiant anonyme de l'appareil (envoye par le navigateur) : il survit aux changements d'IP.
const deviceKey = (req) => {
  const d = String(req.headers['x-device-id'] || '');
  return /^[A-Za-z0-9-]{16,64}$/.test(d) ? sha(`dev|${d}|${SALT()}`) : null;
};
const LIKES_SQL = `(SELECT COUNT(*)::int FROM candidate_likes l WHERE l.candidate_id=c.id) AS likes`;
const CAT_TOTAL_SQL = `(SELECT COALESCE(SUM(v.votes),0)::int FROM candidates v WHERE v.active AND v.category=c.category) AS cat_total`;
const likedSql = (ip, dev) => `EXISTS(SELECT 1 FROM candidate_likes l WHERE l.candidate_id=c.id AND (l.ip_hash=${ip} OR (l.device_hash IS NOT NULL AND l.device_hash=${dev}::text))) AS liked`;
const clean = (v, max) => String(v == null ? '' : v).trim().slice(0, max);
const frontBase = (req) => {
  const o = (req.headers.origin || '').replace(/\/$/, '');
  return o && originAllowed(o) && FRONTS.length ? o : FRONTS[0] || o || 'http://localhost:3000';
};
const availableProviders = (s) => {
  const ok = providers.configured();
  return s.providers_enabled.split(',').map((x) => x.trim()).filter((id) => ok[id]);
};

/* ------------------------------ Public ------------------------------ */
app.get('/', (_req, res) => res.send('FMSP Vote API — OK'));
app.get('/health', h(async (_req, res) => { await pool.query('SELECT 1'); res.json({ ok: true }); }));

app.get('/api/config', h(async (_req, res) => {
  const s = await getSettings();
  res.json({
    title: s.event_title, season: s.event_season, votePrice: PACKS[0].amount, packs: PACKS, packStep: STEP,
    votingOpen: votingOpen(s), deadline: s.voting_deadline || null, showVotes: s.show_votes === 'true',
    rules: s.rules, whatsapp: s.contact_whatsapp,
    providers: availableProviders(s).map((id) => ({ id, label: providers.LABELS[id], min: providers.MIN[id] })),
  });
}));

app.get('/api/candidates', h(async (req, res) => {
  const s = await getSettings();
  const show = s.show_votes === 'true';
  // Ordre d'affichage = numeros attribues dans l'admin. Le classement (?sort=rank) trie par resultats si l'admin les affiche.
  const rank = req.query.sort === 'rank' && show;
  const cat = ['MISS', 'MASTER'].includes(req.query.category) ? req.query.category : null;
  const { rows } = await pool.query(
    `SELECT c.*, ${LIKES_SQL}, ${CAT_TOTAL_SQL}, ${likedSql('$1', '$2')}
     FROM candidates c WHERE c.active ${cat ? 'AND c.category=$3' : ''}
     ORDER BY ${rank ? 'c.votes DESC, COALESCE(c.number, 9999), c.id' : 'COALESCE(c.number, 9999), c.id'}`,
    cat ? [ipKey(req), deviceKey(req), cat] : [ipKey(req), deviceKey(req)]
  );
  res.set('Cache-Control', 'no-store');
  res.json(rows.map((r) => pub(r, show)));
}));

// Fiche d'un seul candidat (utilisee par la page /candidat/[id] et pour le SEO / partage)
app.get('/api/candidates/:id', h(async (req, res) => {
  const s = await getSettings();
  const { rows } = await pool.query(
    `SELECT c.*, ${LIKES_SQL}, ${CAT_TOTAL_SQL}, ${likedSql('$2', '$3')}
     FROM candidates c WHERE c.id=$1 AND c.active`,
    [Number(req.params.id) || 0, ipKey(req), deviceKey(req)]
  );
  if (!rows[0]) return res.status(404).json({ error: 'Candidat introuvable.' });
  res.set('Cache-Control', 'no-store');
  res.json(pub(rows[0], s.show_votes === 'true'));
}));

/* Likes : un seul par IP et par candidat. POST = liker, DELETE = retirer. Les deux sont idempotents :
   repeter l'action ne change rien, donc liker / unliker en boucle ne cree jamais de like en plus. */
const likeState = async (id, ip, dev) => (await pool.query(
  `SELECT (SELECT COUNT(*)::int FROM candidate_likes WHERE candidate_id=$1) AS likes,
          EXISTS(SELECT 1 FROM candidate_likes WHERE candidate_id=$1 AND (ip_hash=$2 OR ($3::text IS NOT NULL AND device_hash=$3))) AS liked`,
  [id, ip, dev])).rows[0];

app.post('/api/candidates/:id/like', limiter(60_000, 60), h(async (req, res) => {
  const id = Number(req.params.id) || 0;
  if (!(await pool.query('SELECT 1 FROM candidates WHERE id=$1 AND active', [id])).rows[0]) return res.status(404).json({ error: 'Candidat introuvable.' });
  const ip = ipKey(req);
  const dev = deviceKey(req);
  // Deja like depuis cette IP OU cet appareil ? Alors on n'ajoute rien (meme si l'IP a change depuis).
  const has = await pool.query(
    `SELECT 1 FROM candidate_likes WHERE candidate_id=$1 AND (ip_hash=$2 OR ($3::text IS NOT NULL AND device_hash=$3))`, [id, ip, dev]);
  if (!has.rows.length) {
    await pool.query('INSERT INTO candidate_likes(candidate_id, ip_hash, device_hash) VALUES($1,$2,$3) ON CONFLICT DO NOTHING', [id, ip, dev]);
  } else if (dev) {
    // Like retrouve par l'IP : on y rattache l'appareil pour qu'il reste reconnu quand l'IP changera.
    await pool.query(
      `UPDATE candidate_likes SET device_hash=$3 WHERE candidate_id=$1 AND ip_hash=$2 AND device_hash IS NULL
         AND NOT EXISTS (SELECT 1 FROM candidate_likes WHERE candidate_id=$1 AND device_hash=$3)`, [id, ip, dev]);
  }
  res.set('Cache-Control', 'no-store');
  res.json(await likeState(id, ip, dev));
}));

app.delete('/api/candidates/:id/like', limiter(60_000, 60), h(async (req, res) => {
  const id = Number(req.params.id) || 0;
  const ip = ipKey(req);
  const dev = deviceKey(req);
  await pool.query(
    `DELETE FROM candidate_likes WHERE candidate_id=$1 AND (ip_hash=$2 OR ($3::text IS NOT NULL AND device_hash=$3))`, [id, ip, dev]);
  res.set('Cache-Control', 'no-store');
  res.json(await likeState(id, ip, dev));
}));

app.get('/api/images/:id', h(async (req, res) => {
  const { rows } = await pool.query('SELECT mime, data FROM images WHERE id=$1', [Number(req.params.id) || 0]);
  if (!rows[0]) return res.sendStatus(404);
  res.set({ 'Content-Type': rows[0].mime, 'Cache-Control': 'public, max-age=31536000, immutable' });
  res.send(rows[0].data);
}));

app.post('/api/payments', limiter(60_000, 12), h(async (req, res) => {
  const s = await getSettings();
  if (!votingOpen(s)) return res.status(400).json({ error: 'Les votes sont fermés.' });

  const { candidateId, amount: rawAmount, provider, name, email, phone } = req.body || {};
  const amount = parseInt(rawAmount, 10);
  if (!Number.isInteger(amount) || amount < STEP || amount > MAX_AMOUNT || amount % STEP !== 0) {
    return res.status(400).json({ error: `Montant invalide (multiple de ${STEP} FCFA, entre ${STEP} et ${MAX_AMOUNT}).` });
  }
  const n = votesForAmount(amount); // le serveur calcule toujours les votes : le client ne peut pas les imposer
  if (!availableProviders(s).includes(provider)) return res.status(400).json({ error: "Moyen de paiement indisponible." });

  const cand = (await pool.query('SELECT * FROM candidates WHERE id=$1 AND active', [Number(candidateId) || 0])).rows[0];
  if (!cand) return res.status(404).json({ error: 'Candidat introuvable.' });

  if (amount < providers.MIN[provider]) {
    return res.status(400).json({ error: `Montant minimum avec ce moyen de paiement : ${providers.MIN[provider]} FCFA.` });
  }
  const voterEmail = clean(email, 120);
  if (voterEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(voterEmail)) return res.status(400).json({ error: 'Adresse email invalide.' });

  const reference = 'FMSP-' + crypto.randomBytes(6).toString('hex').toUpperCase();
  const ins = await pool.query(
    `INSERT INTO payments(reference, provider, candidate_id, votes, amount, voter_name, voter_email, voter_phone)
     VALUES($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
    [reference, provider, cand.id, n, amount, clean(name, 80), voterEmail, clean(phone, 30)]
  );
  const base = frontBase(req);
  const returnUrl = `${base}/paiement/retour?ref=${reference}`;
  try {
    const r = await providers.create(provider, ins.rows[0], {
      returnUrl, successUrl: `${returnUrl}&s=ok`, errorUrl: `${returnUrl}&s=error`,
    });
    await pool.query('UPDATE payments SET provider_ref=$2 WHERE id=$1', [ins.rows[0].id, r.providerRef]);
    res.json({ reference, url: r.url });
  } catch (e) {
    console.error('Création paiement échouée:', provider, e.message);
    await pool.query(`UPDATE payments SET status='FAILED', note=$2 WHERE id=$1`, [ins.rows[0].id, e.message.slice(0, 300)]);
    res.status(502).json({ error: "Impossible d'initier le paiement. Réessayez dans un instant." });
  }
}));

app.get('/api/payments/:ref/status', h(async (req, res) => {
  let p = await pay.byRef(req.params.ref);
  if (!p) return res.status(404).json({ error: 'Paiement introuvable.' });
  if (p.status !== 'SUCCESS') p = await pay.checkAndCredit(p);
  const c = p.candidate_id ? (await pool.query('SELECT name FROM candidates WHERE id=$1', [p.candidate_id])).rows[0] : null;
  res.json({ status: p.status, votes: p.votes, amount: p.amount, candidate: c ? c.name : null });
}));

/* ------------------------------ Webhooks ---------------------------- */
app.post('/api/webhooks/fapshi', h(async (req, res) => {
  if (!providers.fapshiWebhookOk(req.headers)) return res.status(401).json({ error: 'unauthorized' });
  const b = req.body || {};
  const { rows } = await pool.query(
    `SELECT * FROM payments WHERE provider='fapshi' AND (provider_ref=$1 OR reference=$2) LIMIT 1`,
    [String(b.transId || ''), String(b.externalId || '')]
  );
  if (rows[0]) await pay.checkAndCredit(rows[0]);
  res.json({ received: true });
}));

app.post('/api/webhooks/geniuspay', h(async (req, res) => {
  if (!providers.geniusSignatureOk(req.rawBody || '', req.headers)) return res.status(401).json({ error: 'invalid signature' });
  const d = (req.body && req.body.data) || {};
  const { rows } = await pool.query(
    `SELECT * FROM payments WHERE provider='geniuspay' AND (provider_ref=$1 OR reference=$2) LIMIT 1`,
    [String(d.reference || ''), String((d.metadata && d.metadata.reference) || '')]
  );
  if (rows[0]) await pay.checkAndCredit(rows[0]);
  res.json({ received: true });
}));

/* ------------------------------- Admin ------------------------------ */
const JWT_SECRET = process.env.JWT_SECRET || sha(`${process.env.ADMIN_EMAIL}|${process.env.ADMIN_PASSWORD}|fmsp`);

app.post('/api/admin/login', limiter(15 * 60_000, 10), (req, res) => {
  const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD) return res.status(503).json({ error: 'Admin non configuré (ADMIN_EMAIL / ADMIN_PASSWORD).' });
  const { email, password } = req.body || {};
  const ok =
    providers.safeEq(sha(String(email || '').trim().toLowerCase()), sha(ADMIN_EMAIL.trim().toLowerCase())) &&
    providers.safeEq(sha(password || ''), sha(ADMIN_PASSWORD));
  if (!ok) return res.status(401).json({ error: 'Identifiants incorrects.' });
  res.json({ token: jwt.sign({ role: 'admin' }, JWT_SECRET, { expiresIn: '12h' }) });
});

const admin = express.Router();
admin.use((req, res, next) => {
  try {
    const t = (req.headers.authorization || '').replace(/^Bearer /, '');
    if (jwt.verify(t, JWT_SECRET).role === 'admin') return next();
  } catch { /* token invalide */ }
  res.status(401).json({ error: 'Non autorisé.' });
});

admin.get('/stats', h(async (_req, res) => {
  const t = (await pool.query(`
    SELECT COALESCE(SUM(amount) FILTER (WHERE status='SUCCESS'),0)::int AS revenue,
           COALESCE(SUM(votes) FILTER (WHERE status='SUCCESS'),0)::int AS votes,
           COUNT(*) FILTER (WHERE status='SUCCESS' AND provider<>'MANUAL')::int AS paid,
           COUNT(*) FILTER (WHERE status='PENDING')::int AS pending,
           COUNT(*) FILTER (WHERE status IN ('FAILED','REVIEW'))::int AS failed
    FROM payments`)).rows[0];
  const byProvider = (await pool.query(`
    SELECT provider, COALESCE(SUM(amount),0)::int AS amount, COUNT(*)::int AS count
    FROM payments WHERE status='SUCCESS' AND provider<>'MANUAL' GROUP BY provider`)).rows;
  const daily = (await pool.query(`
    SELECT to_char(paid_at,'YYYY-MM-DD') AS day, SUM(amount)::int AS amount, SUM(votes)::int AS votes
    FROM payments WHERE status='SUCCESS' AND provider<>'MANUAL' AND paid_at > NOW() - INTERVAL '14 days'
    GROUP BY 1 ORDER BY 1`)).rows;
  res.json({ ...t, byProvider, daily });
}));

admin.get('/candidates', h(async (_req, res) => {
  const { rows } = await pool.query(`SELECT c.*, ${LIKES_SQL} FROM candidates c ORDER BY c.category, COALESCE(c.number, 9999), c.id`);
  res.json(rows.map((r) => pub(r, true, true)).map((c, i) => ({ ...c, photo_id: rows[i].photo_id })));
}));

const candFields = (b) => ({
  number: b.number === '' || b.number == null ? null : parseInt(b.number, 10) || null,
  name: clean(b.name, 80), category: b.category, filiere: clean(b.filiere, 80), bio: clean(b.bio, 800),
  photo_id: b.photo_id ? parseInt(b.photo_id, 10) : null, active: b.active !== false,
});
const candError = (f) => (!f.name ? 'Nom requis.' : !['MISS', 'MASTER'].includes(f.category) ? 'Catégorie invalide.' : null);

admin.post('/candidates', h(async (req, res) => {
  const f = candFields(req.body || {});
  const err = candError(f);
  if (err) return res.status(400).json({ error: err });
  const { rows } = await pool.query(
    `INSERT INTO candidates(number,name,category,filiere,bio,photo_id,active) VALUES($1,$2,$3,$4,$5,$6,$7) RETURNING id`,
    [f.number, f.name, f.category, f.filiere, f.bio, f.photo_id, f.active]
  );
  res.json({ id: rows[0].id });
}));

admin.put('/candidates/:id', h(async (req, res) => {
  const f = candFields(req.body || {});
  const err = candError(f);
  if (err) return res.status(400).json({ error: err });
  await pool.query(
    `UPDATE candidates SET number=$2,name=$3,category=$4,filiere=$5,bio=$6,photo_id=$7,active=$8 WHERE id=$1`,
    [req.params.id, f.number, f.name, f.category, f.filiere, f.bio, f.photo_id, f.active]
  );
  res.json({ ok: true });
}));

admin.delete('/candidates/:id', h(async (req, res) => {
  await pool.query('DELETE FROM candidates WHERE id=$1', [req.params.id]);
  res.json({ ok: true });
}));

// Ajustement manuel de votes (votes en espèces, correction…) — tracé dans la table payments.
admin.post('/candidates/:id/adjust', h(async (req, res) => {
  const delta = parseInt((req.body || {}).delta, 10);
  if (!delta || Math.abs(delta) > 100000) return res.status(400).json({ error: 'Valeur invalide.' });
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const u = await client.query('UPDATE candidates SET votes = GREATEST(0, votes + $1) WHERE id=$2 RETURNING id', [delta, req.params.id]);
    if (!u.rows[0]) { await client.query('ROLLBACK'); return res.status(404).json({ error: 'Candidat introuvable.' }); }
    await client.query(
      `INSERT INTO payments(reference,provider,candidate_id,votes,amount,status,credited,note,paid_at)
       VALUES($1,'MANUAL',$2,$3,0,'SUCCESS',TRUE,$4,NOW())`,
      ['MAN-' + crypto.randomBytes(5).toString('hex').toUpperCase(), req.params.id, delta, clean((req.body || {}).note, 200) || 'Ajustement manuel']
    );
    await client.query('COMMIT');
    res.json({ ok: true });
  } catch (e) { await client.query('ROLLBACK'); throw e; } finally { client.release(); }
}));

admin.post('/images', h(async (req, res) => {
  const m = /^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/.exec((req.body || {}).dataUrl || '');
  if (!m) return res.status(400).json({ error: 'Image invalide (PNG, JPEG ou WebP).' });
  const buf = Buffer.from(m[2], 'base64');
  if (buf.length > 3 * 1024 * 1024) return res.status(400).json({ error: 'Image trop lourde (max 3 Mo).' });
  const { rows } = await pool.query('INSERT INTO images(mime,data) VALUES($1,$2) RETURNING id', [m[1], buf]);
  res.json({ id: rows[0].id, url: `/api/images/${rows[0].id}` });
}));

admin.get('/payments', h(async (req, res) => {
  const where = [];
  const args = [];
  if (['PENDING', 'SUCCESS', 'FAILED', 'REVIEW'].includes(req.query.status)) { args.push(req.query.status); where.push(`p.status=$${args.length}`); }
  if (req.query.q) { args.push(`%${clean(req.query.q, 60)}%`); where.push(`(p.reference ILIKE $${args.length} OR p.voter_name ILIKE $${args.length} OR p.voter_phone ILIKE $${args.length} OR c.name ILIKE $${args.length})`); }
  const { rows } = await pool.query(
    `SELECT p.*, c.name AS candidate FROM payments p LEFT JOIN candidates c ON c.id=p.candidate_id
     ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY p.id DESC LIMIT 1000`, args);
  res.json(rows);
}));

admin.post('/payments/:id/recheck', h(async (req, res) => {
  const p = await pay.byId(req.params.id);
  if (!p) return res.status(404).json({ error: 'Introuvable.' });
  res.json(await pay.checkAndCredit(p));
}));

admin.post('/payments/:id/force', h(async (req, res) => {
  const p = await pay.byId(req.params.id);
  if (!p || p.provider === 'MANUAL') return res.status(404).json({ error: 'Introuvable.' });
  res.json(await pay.credit(p.id));
}));

/* Supprimer une transaction. `revert=1` retire aussi du candidat les votes qu'elle avait credites. */
admin.delete('/payments/:id', h(async (req, res) => {
  const id = Number(req.params.id) || 0;
  const revert = req.query.revert === '1';
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const p = (await client.query('SELECT * FROM payments WHERE id=$1 FOR UPDATE', [id])).rows[0];
    if (!p) { await client.query('ROLLBACK'); return res.status(404).json({ error: 'Transaction introuvable.' }); }
    let reverted = 0;
    if (revert && p.credited && p.status === 'SUCCESS' && p.candidate_id) {
      await client.query('UPDATE candidates SET votes = GREATEST(0, votes - $1) WHERE id=$2', [p.votes, p.candidate_id]);
      reverted = p.votes;
    }
    await client.query('DELETE FROM payments WHERE id=$1', [id]);
    await client.query('COMMIT');
    res.json({ ok: true, reverted });
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
}));

/* Remet les votes de TOUS les candidats a zero. Options : vider l'historique des paiements (hors paiements en attente) et les likes. */
admin.post('/reset-votes', h(async (req, res) => {
  const b = req.body || {};
  if (b.confirm !== 'REINITIALISER') return res.status(400).json({ error: 'Confirmation invalide.' });
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const cands = (await client.query('UPDATE candidates SET votes = 0 WHERE votes <> 0')).rowCount;
    const payments = b.clearPayments ? (await client.query(`DELETE FROM payments WHERE status <> 'PENDING'`)).rowCount : 0;
    const likes = b.clearLikes ? (await client.query('DELETE FROM candidate_likes')).rowCount : 0;
    await client.query('COMMIT');
    res.json({ ok: true, candidates: cands, payments, likes });
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
}));

admin.get('/settings', h(async (_req, res) => res.json(await getSettings())));
admin.put('/settings', h(async (req, res) => {
  const b = req.body || {};
  const patch = {};
  if (b.vote_price !== undefined) {
    const v = parseInt(b.vote_price, 10);
    if (!Number.isInteger(v) || v < 100) return res.status(400).json({ error: 'Prix du vote : minimum 100 FCFA.' });
    patch.vote_price = v;
  }
  if (b.voting_deadline !== undefined) {
    if (b.voting_deadline && Number.isNaN(Date.parse(b.voting_deadline))) return res.status(400).json({ error: 'Date limite invalide.' });
    patch.voting_deadline = b.voting_deadline || '';
  }
  if (b.voting_open !== undefined) patch.voting_open = b.voting_open ? 'true' : 'false';
  if (b.show_votes !== undefined) patch.show_votes = b.show_votes ? 'true' : 'false';
  if (b.providers_enabled !== undefined) {
    patch.providers_enabled = String(b.providers_enabled).split(',').filter((x) => ['fapshi', 'geniuspay'].includes(x.trim())).join(',');
  }
  for (const k of ['event_title', 'event_season', 'contact_whatsapp', 'rules']) if (b[k] !== undefined) patch[k] = clean(b[k], k === 'rules' ? 1000 : 120);
  await setSettings(patch);
  res.json(await getSettings());
}));
app.use('/api/admin', admin);

/* ------------------------------- Erreurs ---------------------------- */
app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(err.status || 500).json({ error: err.status && err.status < 500 ? err.message : 'Erreur serveur.' });
});

/* -------------------------------- Boot ------------------------------ */
(async () => {
  await initDb();
  await seedSettings();
  const port = process.env.PORT || 4000;
  app.listen(port, () => console.log(`🚀 API FMSP Vote sur le port ${port}`));
  if (!process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD) console.warn('⚠️  ADMIN_EMAIL / ADMIN_PASSWORD non définis : /admin inaccessible');
  setInterval(() => pay.reconcile().catch((e) => console.error('reconcile', e.message)), 120_000);
})().catch((e) => { console.error(e); process.exit(1); });
