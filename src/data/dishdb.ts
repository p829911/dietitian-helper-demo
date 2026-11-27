// 식약처 '전국통합식품영양성분정보(음식) 표준데이터'(공공데이터포털 15100070) 스냅샷.
// 100g당 값. 프랜차이즈 외식은 빼고, 같은 이름은 가정식 > 산업체급식 > 학교급식 > 외식 순으로 하나만 남김.
import RAW from './dishes.json';
import {EXTRA_NUTRITION, PORTION, POOL_BY_NAME, type Slot} from './catalog';

type RawRow = [string, string, number, number | null, number | null, number | null, number | null, number | null, number | null, string];
export type DbDish = {name: string; cat: string; per100: Nutri; origin: string};
export type Nutri = {kcal: number; carb: number; pro: number; fat: number; na: number; k: number; p: number};

export const ZERO: Nutri = {kcal: 0, carb: 0, pro: 0, fat: 0, na: 0, k: 0, p: 0};
export const addN = (a: Nutri, b: Nutri): Nutri => ({kcal: a.kcal + b.kcal, carb: a.carb + b.carb, pro: a.pro + b.pro, fat: a.fat + b.fat, na: a.na + b.na, k: a.k + b.k, p: a.p + b.p});
const scaleN = (a: Nutri, f: number): Nutri => ({kcal: a.kcal * f, carb: a.carb * f, pro: a.pro * f, fat: a.fat * f, na: a.na * f, k: a.k * f, p: a.p * f});

export const DB: DbDish[] = (RAW as RawRow[]).map(([name, cat, kcal, carb, pro, fat, na, k, p, origin]) => ({
  name,
  cat,
  origin,
  per100: {kcal, carb: carb ?? 0, pro: pro ?? 0, fat: fat ?? 0, na: na ?? 0, k: k ?? 0, p: p ?? 0},
}));
const BY_NAME = new Map(DB.map(d => [d.name, d]));
export const DB_SIZE = DB.length;

export const norm = (s: string) => s.replace(/[\s()_·\-,]/g, '').replace(/계란/g, '달걀').replace(/쇠고기/g, '소고기');
const BY_NORM = new Map<string, DbDish>();
DB.forEach(d => {
  const k = norm(d.name);
  if (!BY_NORM.has(k)) BY_NORM.set(k, d);
});

export function slotFromCat(cat: string, pro: number): Slot {
  if (['밥', '죽', '면'].includes(cat)) return '밥';
  if (['국', '찌개'].includes(cat)) return '국';
  if (cat === '김치') return '김치';
  if (['유제품', '빵·떡'].includes(cat)) return '후식';
  if (['볶음', '구이', '조림', '찜', '튀김', '전'].includes(cat)) return pro >= 8 ? '주찬' : '부찬';
  return '부찬';
}

export type DishInfo = {name: string; slot: Slot; portion: number; n: Nutri; source: '레시피' | '영양DB' | '참고값' | '없음'; dbName?: string; cat?: string; hasRecipe: boolean};

const cache = new Map<string, DishInfo>();
export function dishInfo(name: string): DishInfo {
  const hit = cache.get(name);
  if (hit) return hit;
  const pool = POOL_BY_NAME[name];
  let info: DishInfo;
  if (pool) {
    const portion = pool.portion ?? PORTION[pool.slot];
    const extra = EXTRA_NUTRITION[name];
    const db = BY_NAME.get(pool.db ?? name);
    const per100: Nutri = extra ? {kcal: extra[0], carb: extra[1], pro: extra[2], fat: extra[3], na: extra[4], k: extra[5], p: extra[6]} : (db?.per100 ?? ZERO);
    info = {name, slot: pool.slot, portion, n: scaleN(per100, portion / 100), source: extra ? '참고값' : '레시피', dbName: db?.name, cat: db?.cat, hasRecipe: true};
  } else {
    const db = BY_NAME.get(name) ?? BY_NORM.get(norm(name));
    if (db) {
      const slot = slotFromCat(db.cat, db.per100.pro);
      const portion = /김구이|조미김|^김$|김자반/.test(name) ? 5 : db.cat === '젓갈' ? 15 : db.cat === '장아찌' ? 20 : db.cat === '죽' ? 300 : db.cat === '면' ? 400 : PORTION[slot];
      info = {name, slot, portion, n: scaleN(db.per100, portion / 100), source: '영양DB', dbName: db.name, cat: db.cat, hasRecipe: false};
    } else {
      info = {name, slot: '부찬', portion: PORTION['부찬'], n: ZERO, source: '없음', hasRecipe: false};
    }
  }
  cache.set(name, info);
  return info;
}

// 검색: 레시피 있는 메뉴 먼저, 그다음 영양DB
export type SearchHit = {id: string; label: string; info: DishInfo};
export function searchDishes(q: string, slot?: Slot, limit = 30): SearchHit[] {
  const k = norm(q);
  const out: SearchHit[] = [];
  const seen = new Set<string>();
  const push = (name: string) => {
    if (seen.has(name)) return;
    seen.add(name);
    out.push({id: name, label: name, info: dishInfo(name)});
  };
  Object.values(POOL_BY_NAME)
    .filter(p => (!slot || p.slot === slot) && (!k || norm(p.name).includes(k)))
    .forEach(p => push(p.name));
  if (k) {
    for (const d of DB) {
      if (out.length >= limit) break;
      if (norm(d.name).includes(k)) push(d.name);
    }
  }
  return out.slice(0, limit);
}

export function matchDish(raw: string): {name: string; kind: 'pool' | 'db' | 'similar' | 'new'; suggestion?: string} {
  const s = raw.trim();
  if (POOL_BY_NAME[s]) return {name: s, kind: 'pool'};
  const k = norm(s);
  const pool = Object.values(POOL_BY_NAME).find(p => norm(p.name) === k || (p.db && norm(p.db) === k));
  if (pool) return {name: pool.name, kind: 'pool'};
  if (BY_NAME.has(s) || BY_NORM.has(k)) return {name: s, kind: 'db'};
  const sim = Object.values(POOL_BY_NAME).find(p => k.length >= 2 && (norm(p.name).includes(k) || k.includes(norm(p.name))));
  if (sim) return {name: s, kind: 'similar', suggestion: sim.name};
  const simDb = DB.find(d => k.length >= 2 && norm(d.name).includes(k));
  if (simDb) return {name: s, kind: 'similar', suggestion: simDb.name};
  return {name: s, kind: 'new'};
}
