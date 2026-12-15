// Shared helpers for lombirdi.com
const T = {
  ARI: {name: 'Cardinals', c: '#97233F', a: '#FFB612'},
  PHI: {name: 'Eagles', c: '#004C54', a: '#A5ACAF'},
  ATL: {name: 'Falcons', c: '#1d1d1f', a: '#A71930'},
  SEA: {name: 'Seahawks', c: '#002244', a: '#69BE28'},
  BAL: {name: 'Ravens', c: '#241773', a: '#9E7C0C'},
};
const ORDER = ['ARI', 'PHI', 'ATL', 'SEA', 'BAL'];
const city = (t, d) => {
  if (t === 'ARI') return d < '1960-03-15' ? 'Chicago' : d < '1988-03-15' ? 'St. Louis' : d < '1994-03-15' ? 'Phoenix' : 'Arizona';
  return {PHI: 'Philadelphia', ATL: 'Atlanta', SEA: 'Seattle', BAL: 'Baltimore'}[t];
};
const full = (t, d) => city(t, d || '9999') + ' ' + T[t].name;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const chip = (t, d, short) => `<span class="chip" style="--c:${T[t].c};--a:${T[t].a}"><i></i>${esc(short ? T[t].name : full(t, d))}</span>`;
const today = () => {const n = new Date(); return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, '0')}-${String(n.getDate()).padStart(2, '0')}`;};
const days = (a, b) => Math.round((Date.parse(b || today()) - Date.parse(a)) / 864e5);
const fmt = d => new Date(d + 'T12:00:00Z').toLocaleDateString('en-US', {month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC'});
const num = n => n.toLocaleString('en-US');
const score = g => `${T[g.away].name} ${g.away_score} at ${T[g.home].name} ${g.home_score}${g.ot ? ' (OT)' : ''}`;
const plural = (n, w) => `${num(n)} ${w}${n === 1 ? '' : 's'}`;

async function loadData() {
  const r = await fetch('data/lombirdi.json', {cache: 'no-cache'});
  const d = await r.json();
  d.reigns.forEach(r => {r.days = days(r.start, r.end); r.current = !r.end;});
  return d;
}

function teamStats(d) {
  const s = Object.fromEntries(ORDER.map(t => [t, {t, reigns: 0, days: 0, longest: 0, defenses: 0, w: 0, l: 0, tie: 0}]));
  d.reigns.forEach(r => {const x = s[r.team]; x.reigns++; x.days += r.days; x.longest = Math.max(x.longest, r.days); x.defenses += r.defenses;});
  d.games.filter(g => g.title).forEach(g => [g.home, g.away].forEach(t => {
    const x = s[t]; if (!g.winner) x.tie++; else if (g.winner === t) x.w++; else x.l++;
  }));
  return s;
}

// The trophy: a football with wings on a stand
const trophy = `<svg viewBox="0 0 120 170" aria-hidden="true"><defs><linearGradient id="sv" x1="0" x2="1"><stop offset="0" stop-color="#9aa0a6"/><stop offset=".45" stop-color="#fff"/><stop offset="1" stop-color="#7d838a"/></linearGradient></defs>
<path d="M60 38 C30 30 8 18 2 4 C16 14 30 16 40 17 C26 10 20 4 18 0 C32 9 44 14 54 22Z" fill="url(#sv)"/><path d="M60 38 C90 30 112 18 118 4 C104 14 90 16 80 17 C94 10 100 4 102 0 C88 9 76 14 66 22Z" fill="url(#sv)"/>
<g transform="rotate(-38 60 40)"><ellipse cx="60" cy="40" rx="15" ry="26" fill="url(#sv)"/><path d="M60 22v36M55 30h10M55 36h10M55 42h10M55 48h10" stroke="#888" stroke-width="1.6"/></g>
<path d="M52 64 L68 64 L64 128 L56 128Z" fill="url(#sv)"/><path d="M36 128h48l6 22H30Z" fill="url(#sv)"/><rect x="26" y="150" width="68" height="14" rx="2" fill="#2a2a2e"/></svg>`;

function nav(cur) {
  const l = [['index.html', 'Current holder'], ['history.html', 'History'], ['stats.html', 'Stats']];
  return `<nav><div class="wrap"><a class="brand" href="index.html">${trophy}Lombirdi</a>${l.map(([h, t]) => `<a class="l" href="${h}"${cur === h ? ' aria-current="page"' : ''}>${t}</a>`).join('')}</div></nav>`;
}
function foot(d) {
  return `<footer><div class="wrap"><p>An unofficial fan site for the five NFL bird teams. Not affiliated with or endorsed by the NFL or any team. Idea from r/BIRDTEAMS.</p>
  <p>Game data: FiveThirtyEight (through 1998) and <a href="https://github.com/nflverse/nfldata">nflverse</a> (1999 on). Last updated ${esc(d ? d.generated.slice(0, 10) : '')}.</p></div></footer>`;
}

// Label table cells for the stacked mobile layout
new MutationObserver(() => {
  for (const c of document.querySelectorAll('.stack td:not([data-l])')) {
    let i = 0, p = c; while ((p = p.previousElementSibling)) i += p.colSpan;
    c.dataset.l = c.closest('table').rows[0].cells[i]?.textContent || '';
  }
}).observe(document, {childList: true, subtree: true});
