const crypto = require('crypto');

const MIN = { fapshi: 100, geniuspay: 200 };
const LABELS = {
  fapshi: 'MTN MoMo · Orange Money',
  geniuspay: 'Wave · Orange · MTN · Moov · Carte',
};

function env() {
  const fk = process.env.FAPSHI_API_KEY || '';
  return {
    fapshi: {
      user: process.env.FAPSHI_API_USER,
      key: fk,
      base: (process.env.FAPSHI_BASE_URL ||
        (fk.startsWith('FAK_TEST') ? 'https://sandbox.fapshi.com' : 'https://live.fapshi.com')).replace(/\/$/, ''),
      whSecret: process.env.FAPSHI_WEBHOOK_SECRET || '',
    },
    geniuspay: {
      key: process.env.GENIUSPAY_API_KEY,
      secret: process.env.GENIUSPAY_API_SECRET || '',
      base: (process.env.GENIUSPAY_BASE_URL || 'https://geniuspay.ci/api/v1/merchant').replace(/\/$/, ''),
      whSecret: process.env.GENIUSPAY_WEBHOOK_SECRET || '',
    },
  };
}

const configured = () => {
  const c = env();
  return { fapshi: !!(c.fapshi.user && c.fapshi.key), geniuspay: !!c.geniuspay.key };
};

async function http(url, opts = {}) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 20000);
  try {
    const res = await fetch(url, { ...opts, signal: ctrl.signal });
    const text = await res.text();
    let json = null;
    try { json = JSON.parse(text); } catch { /* réponse non JSON */ }
    return { ok: res.ok, status: res.status, json, text };
  } finally {
    clearTimeout(t);
  }
}

/* ------------------------------ Fapshi ------------------------------ */
async function createFapshi(p, { returnUrl }) {
  const c = env().fapshi;
  const body = {
    amount: p.amount,
    redirectUrl: returnUrl,
    externalId: p.reference,
    userId: p.reference,
    message: `Vote FMSP - ${p.votes} vote(s)`,
  };
  if (p.voter_email) body.email = p.voter_email;
  const r = await http(`${c.base}/initiate-pay`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', apiuser: c.user, apikey: c.key },
    body: JSON.stringify(body),
  });
  if (!r.ok || !r.json || !r.json.link) throw new Error((r.json && r.json.message) || `Fapshi HTTP ${r.status}`);
  return { url: r.json.link, providerRef: r.json.transId };
}

async function verifyFapshi(p) {
  const c = env().fapshi;
  const r = await http(`${c.base}/payment-status/${encodeURIComponent(p.provider_ref)}`, {
    headers: { apiuser: c.user, apikey: c.key },
  });
  if (!r.ok || !r.json) return { status: 'PENDING' };
  const s = String(r.json.status || '').toUpperCase();
  return {
    status: s === 'SUCCESSFUL' ? 'SUCCESS' : s === 'FAILED' || s === 'EXPIRED' ? 'FAILED' : 'PENDING',
    amount: r.json.amount,
  };
}

/* ----------------------------- GeniusPay ---------------------------- */
function geniusHeaders() {
  const c = env().geniuspay;
  const h = { 'Content-Type': 'application/json', Accept: 'application/json', 'X-API-Key': c.key };
  if (c.secret) h['X-API-Secret'] = c.secret;
  return h;
}

async function createGenius(p, { successUrl, errorUrl }) {
  const c = env().geniuspay;
  const customer = { name: p.voter_name || 'Votant FMSP' };
  if (p.voter_email) customer.email = p.voter_email;
  if (p.voter_phone && p.voter_phone.startsWith('+')) customer.phone = p.voter_phone;
  const r = await http(`${c.base}/payments`, {
    method: 'POST',
    headers: geniusHeaders(),
    body: JSON.stringify({
      amount: p.amount,
      currency: 'XOF',
      description: `Vote FMSP - ${p.votes} vote(s)`,
      customer,
      success_url: successUrl,
      error_url: errorUrl,
      metadata: { reference: p.reference, candidate_id: p.candidate_id },
    }),
  });
  const d = r.json && (r.json.data || r.json);
  const url = d && (d.checkout_url || d.payment_url);
  if (!r.ok || !url) {
    throw new Error((r.json && (r.json.message || (r.json.error && r.json.error.message))) || `GeniusPay HTTP ${r.status}`);
  }
  return { url, providerRef: d.reference || String(d.id) };
}

async function verifyGenius(p) {
  const c = env().geniuspay;
  const r = await http(`${c.base}/payments/${encodeURIComponent(p.provider_ref)}`, { headers: geniusHeaders() });
  if (!r.ok || !r.json) return { status: 'PENDING' };
  const d = r.json.data || r.json;
  const s = String(d.status || '').toLowerCase();
  return {
    status: ['completed', 'paid', 'success', 'successful'].includes(s)
      ? 'SUCCESS'
      : ['failed', 'cancelled', 'canceled', 'expired', 'refunded'].includes(s)
      ? 'FAILED'
      : 'PENDING',
    amount: d.amount,
  };
}

/* ------------------------------ Webhooks ----------------------------- */
function safeEq(a, b) {
  const x = Buffer.from(String(a));
  const y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

// GeniusPay : HMAC-SHA256 hex de "timestamp.corpsBrut" (X-Webhook-Signature / X-Webhook-Timestamp).
// On accepte aussi "corpsBrut" seul. Dans tous les cas, le statut est revérifié via l'API avant de créditer.
function geniusSignatureOk(raw, headers) {
  const secret = env().geniuspay.whSecret;
  if (!secret) return true;
  const sigH = String(headers['x-webhook-signature'] || headers['x-geniuspay-signature'] || '');
  const ts = String(headers['x-webhook-timestamp'] || headers['x-geniuspay-timestamp'] || '');
  if (!sigH) return false;
  const m = sigH.match(/v1=([a-f0-9]+)/i);
  const sig = (m ? m[1] : sigH.replace(/^sha256=/i, '')).trim().toLowerCase();
  if (ts) {
    const t = Number(ts);
    const sec = t > 1e12 ? t / 1000 : t;
    if (Number.isFinite(sec) && Math.abs(Date.now() / 1000 - sec) > 900) return false;
  }
  const hmac = (s) => crypto.createHmac('sha256', secret).update(s).digest('hex');
  return safeEq(sig, hmac(`${ts}.${raw}`)) || safeEq(sig, hmac(raw));
}

// Fapshi ne signe pas ses webhooks : secret partagé optionnel (en-tête x-wh-secret) + revérification via l'API.
function fapshiWebhookOk(headers) {
  const s = env().fapshi.whSecret;
  return !s || safeEq(headers['x-wh-secret'] || '', s);
}

const create = (provider, p, urls) => (provider === 'fapshi' ? createFapshi(p, urls) : createGenius(p, urls));
const verify = (p) =>
  p.provider === 'fapshi' ? verifyFapshi(p) : p.provider === 'geniuspay' ? verifyGenius(p) : Promise.resolve({ status: 'PENDING' });

module.exports = { MIN, LABELS, configured, create, verify, geniusSignatureOk, fapshiWebhookOk, safeEq };
