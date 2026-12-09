// Packs de votes : montant payé (FCFA) -> nombre de votes.
// Au-delà de 10 000 F la règle continue au même rythme (11 votes pour 1 000 F).
const PACKS = [
  { amount: 100, votes: 1 },
  { amount: 500, votes: 6 },
  { amount: 1000, votes: 12 },
  { amount: 2000, votes: 24 },
  { amount: 5000, votes: 55 },
  { amount: 10000, votes: 110 },
  { amount: 20000, votes: 220 },
  { amount: 50000, votes: 550 },
  { amount: 100000, votes: 1100 },
];
const DESC = [...PACKS].sort((a, b) => b.amount - a.amount);
const STEP = 100;
const MAX_AMOUNT = 1_000_000;

// Montant libre = on le décompose en packs, du plus grand au plus petit.
function votesForAmount(amount) {
  let left = amount;
  let votes = 0;
  for (const p of DESC) {
    const k = Math.floor(left / p.amount);
    if (k > 0) { votes += k * p.votes; left -= k * p.amount; }
  }
  return votes;
}

module.exports = { PACKS, STEP, MAX_AMOUNT, votesForAmount };
