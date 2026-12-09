// Estadio de Mi Equipo: cuatro instalaciones con niveles 0..5. Se mejoran con monedas y dan monedas en cada partido de liga.
export const STADIUM_MAX = 5;
export const FACILITIES = Object.freeze([
  { id: 'stands', name: 'Gradas', icon: '🏟️', desc: 'Más aforo: más entradas vendidas.', base: 1500 },
  { id: 'shop', name: 'Tienda oficial', icon: '👕', desc: 'Camisetas y bufandas: ingresos fijos por partido.', base: 1200 },
  { id: 'pitch', name: 'Césped', icon: '🌱', desc: 'Césped de mejor calidad: más ambiente y un campo más bonito.', base: 1000 },
  { id: 'lights', name: 'Focos y videomarcador', icon: '💡', desc: 'Partidos de noche y patrocinadores: multiplica la taquilla.', base: 1800 },
]);
export function migrateStadium(s) {
  const st = s.stadium && typeof s.stadium === 'object' && !Array.isArray(s.stadium) ? s.stadium : {};
  for (const f of FACILITIES) { const v = st[f.id]; st[f.id] = Number.isInteger(v) && v >= 0 ? Math.min(STADIUM_MAX, v) : 0; }
  s.stadium = st; return s;
}
export const capacity = st => 8000 + st.stands * 7000;                  // 8.000 a 43.000 espectadores
export const fillRate = (st, won) => Math.min(1, 0.55 + st.pitch * 0.05 + st.lights * 0.03 + (won ? 0.1 : 0));
export function upgradeCost(id, lv) { const f = FACILITIES.find(x => x.id === id); return f ? Math.round(f.base * (1 + lv * 0.9) / 50) * 50 : Infinity; }
export function stadiumIncome(st, gf = 0, ga = 0) {
  const won = gf > ga, fans = Math.round(capacity(st) * fillRate(st, won));
  const tickets = Math.round(fans * 0.012 * (1 + st.lights * 0.12));
  const shop = st.shop * 50 + (won ? st.shop * 15 : 0);
  return { fans, tickets, shop, total: tickets + shop };
}
export function stadiumLevel(st) { return FACILITIES.reduce((a, f) => a + st[f.id], 0); }
export function buyUpgrade(s, id) {
  migrateStadium(s); const lv = s.stadium[id], cost = upgradeCost(id, lv);
  if (!FACILITIES.some(f => f.id === id) || lv >= STADIUM_MAX || !Number.isSafeInteger(s.coins) || s.coins < cost) return null;
  s.coins -= cost; s.stadium[id] = lv + 1; return { id, lv: lv + 1, cost };
}
