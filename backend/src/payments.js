const { pool } = require('./db');
const providers = require('./providers');

const byId = async (id) => (await pool.query('SELECT * FROM payments WHERE id=$1', [id])).rows[0];
const byRef = async (ref) => (await pool.query('SELECT * FROM payments WHERE reference=$1', [ref])).rows[0];

// Crédit atomique et idempotent : un paiement ne peut créditer qu'une seule fois.
async function credit(id) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { rows } = await client.query(
      `UPDATE payments SET status='SUCCESS', credited=TRUE, paid_at=NOW(), note=''
       WHERE id=$1 AND credited=FALSE RETURNING *`,
      [id]
    );
    if (rows.length && rows[0].candidate_id) {
      await client.query('UPDATE candidates SET votes = votes + $1 WHERE id=$2', [rows[0].votes, rows[0].candidate_id]);
    }
    await client.query('COMMIT');
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
  return byId(id);
}

// Interroge l'opérateur (source de vérité) puis crédite si le paiement est confirmé.
async function checkAndCredit(p) {
  if (p.credited || !p.provider_ref) return p;
  const v = await providers.verify(p);
  if (v.status === 'SUCCESS') {
    if (v.amount != null && Number(v.amount) < p.amount) {
      await pool.query(`UPDATE payments SET status='REVIEW', note=$2 WHERE id=$1 AND credited=FALSE`, [
        p.id,
        `Montant reçu (${v.amount}) inférieur au montant attendu (${p.amount})`,
      ]);
      return byId(p.id);
    }
    return credit(p.id);
  }
  if (v.status === 'FAILED') {
    await pool.query(
      `UPDATE payments SET status='FAILED' WHERE id=$1 AND status IN ('PENDING','REVIEW') AND credited=FALSE`,
      [p.id]
    );
  }
  return byId(p.id);
}

// Filet de sécurité : Fapshi n'envoie son webhook qu'une fois, on revérifie donc les paiements en attente.
async function reconcile() {
  const { rows } = await pool.query(
    `SELECT * FROM payments
     WHERE status='PENDING' AND provider_ref IS NOT NULL AND created_at > NOW() - INTERVAL '3 hours'
     ORDER BY id DESC LIMIT 50`
  );
  for (const p of rows) {
    try { await checkAndCredit(p); } catch (e) { console.error('reconcile', p.reference, e.message); }
  }
}

module.exports = { byId, byRef, credit, checkAndCredit, reconcile };
