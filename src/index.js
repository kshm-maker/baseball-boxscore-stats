// Batting formulas adapted from Prospi DB's record-room aggregator.
// Keep missing observations unknown; never substitute zero for an omitted count.
const columns = ['ab', 'h', 'double', 'triple', 'hr', 'bb', 'hbp', 'sf'];

function counts(row, i) {
  const c = Object.fromEntries(columns.map(k => {
    const v = row[k] ?? null;
    if (v !== null && (!Number.isSafeInteger(v) || v < 0)) {
      throw new TypeError('Row ' + (i + 1) + ': ' + k + ' must be a nonnegative safe integer or null');
    }
    return [k, v];
  }));
  const extra = (c.double ?? 0) + (c.triple ?? 0) + (c.hr ?? 0);
  if ((c.h !== null && c.ab !== null && c.h > c.ab) ||
      (c.h !== null && extra > c.h) || (c.ab !== null && extra > c.ab)) {
    throw new RangeError('Row ' + (i + 1) + ': inconsistent hit counts');
  }
  return c;
}

function checkedSum(a, b) {
  const n = a + b;
  if (!Number.isSafeInteger(n)) throw new RangeError('Stat total exceeds safe integer range');
  return n;
}
function sum(rows, key) {
  if (!rows.length || rows.some(row => row[key] === null)) return null;
  return rows.reduce((n, row) => checkedSum(n, row[key]), 0);
}
function calc(values, fn) { return values.some(x => x === null) ? null : fn(...values); }
function ratio(n, d) { return n === null || d === null || d === 0 ? null : n / d; }
function summarize(rows) {
  const totals = Object.fromEntries(columns.map(k => [k, sum(rows, k)]));
  const {ab, h, double, triple, hr, bb, hbp, sf} = totals;
  const avg = ratio(h, ab);
  const obp = ratio(calc([h, bb, hbp], (h, bb, hbp) => h + bb + hbp),
                    calc([ab, bb, hbp, sf], (ab, bb, hbp, sf) => ab + bb + hbp + sf));
  const slg = ratio(calc([h, double, triple, hr], (h, d, t, hr) => h + d + 2*t + 3*hr), ab);
  return { games: new Set(rows.map(row => row.gameId)).size, ...totals, avg, obp, slg,
           ops: calc([obp, slg], (o, s) => o + s) };
}

/**
 * One batting line per player per game, one team per input file.
 * Team stats describe input rows only. Include every batter for true team totals.
 * `minAtBats` is an application-defined threshold, not an official title rule.
 */
export function aggregateBatting(input, {minAtBats = 0} = {}) {
  if (!Array.isArray(input)) throw new TypeError('Expected an array of batting lines');
  if (!Number.isSafeInteger(minAtBats) || minAtBats < 0) throw new TypeError('Invalid minAtBats');
  const groups = new Map();
  const seen = new Map();
  const rows = input.map((row, i) => {
    if (!row || typeof row.gameId !== 'string' || !row.gameId.trim() ||
        typeof row.playerId !== 'string' || !row.playerId.trim()) {
      throw new TypeError('Row ' + (i + 1) + ': nonempty gameId and playerId are required');
    }
    const game = seen.get(row.gameId) ?? new Set();
    if (game.has(row.playerId)) throw new RangeError('Row ' + (i+1) + ': duplicate game/player pair');
    game.add(row.playerId);
    seen.set(row.gameId, game);
    const clean = {gameId: row.gameId, ...counts(row, i)};
    const group = groups.get(row.playerId) ?? [];
    group.push(clean);
    groups.set(row.playerId, group);
    return clean;
  });
  const players = Array.from(groups, ([playerId, lines]) => {
    const stats = summarize(lines);
    return {playerId, ...stats, qualified: stats.avg !== null && stats.ab >= minAtBats};
  }).sort((a,b) => (b.avg ?? -1) - (a.avg ?? -1) || (a.playerId < b.playerId ? -1 : 1));
  const qualified = players.filter(p => p.qualified);
  const leaders = qualified.filter(p => p.avg === qualified[0]?.avg);
  return { team: summarize(rows), players, leaders };
}
