// 식단·식수·추천·자동 작성·발주 계산
import {ING, INGREDIENTS, POOL, POOL_BY_NAME, VENDORS, recipeCost, vendorOf, type Ingredient, type PoolDish, type Slot, type VendorId} from './catalog';
import {ZERO, addN, dishInfo, type Nutri} from './dishdb';

// ---------------------------------------------------------------------------
// 날짜
// ---------------------------------------------------------------------------
const WD = ['일', '월', '화', '수', '목', '금', '토'];
export const TODAY = new Date(2026, 10, 27); // 데모 기준일 11/27(금)
export const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
export const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const fromIso = (s: string) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
};
export const md = (d: Date) => `${d.getMonth() + 1}/${d.getDate()}`;
export const dayLabel = (d: Date) => `${md(d)} (${WD[d.getDay()]})`;
export const wd = (d: Date) => WD[d.getDay()];
export const DEFAULT_START = '2026-11-30';

// ---------------------------------------------------------------------------
// 식단 구조
// ---------------------------------------------------------------------------
export type Meal = '조식' | '중식' | '석식';
export const MEALS: Meal[] = ['조식', '중식', '석식'];
export type SlotKey = '밥' | '국' | '주찬' | '부찬1' | '부찬2' | '김치' | '후식';
export const SLOT_KEYS: SlotKey[] = ['밥', '국', '주찬', '부찬1', '부찬2', '김치', '후식'];
export const slotOfKey = (k: SlotKey): Slot => (k === '부찬1' || k === '부찬2' ? '부찬' : k);
export const SLOT_LABEL: Record<SlotKey, string> = {밥: '밥', 국: '국', 주찬: '주찬', 부찬1: '부찬', 부찬2: '부찬', 김치: '김치', 후식: '후식'};

export type MealPlan = Partial<Record<SlotKey, string>> & {extra?: string[]};
export type DayPlan = Record<Meal, MealPlan>;
export type WeekPlan = {start: string; days: DayPlan[]; confirmedAt?: string};

export const emptyDay = (): DayPlan => ({조식: {}, 중식: {}, 석식: {}});
export const emptyWeek = (start: string): WeekPlan => ({start, days: Array.from({length: 7}, emptyDay)});
export const dishesOf = (m: MealPlan) => [...SLOT_KEYS.map(k => m[k]).filter((x): x is string => !!x), ...(m.extra ?? [])];
export const filledCount = (w: WeekPlan) => w.days.reduce((a, d) => a + MEALS.filter(m => dishesOf(d[m]).length > 0).length, 0);

const M = (s: string): MealPlan => {
  const [밥, 국, 주찬, 부찬1, 부찬2, 김치, 후식] = s.split(' ');
  return {밥, 국, 주찬, 부찬1, 부찬2, 김치, ...(후식 ? {후식} : {})};
};
// 기본 예시 주간 식단(일반식)
export const SAMPLE_WEEK: WeekPlan = {
  start: DEFAULT_START,
  days: [
    {조식: M('쌀밥 달걀국 두부조림 시금치나물 콩자반 배추김치'), 중식: M('쌀밥 쇠고기미역국 제육볶음 콩나물무침 감자조림 배추김치 요구르트'), 석식: M('쌀밥 시금치된장국 고등어구이 애호박볶음 무생채 깍두기')},
    {조식: M('쌀밥 콩나물국 달걀말이 고사리나물 어묵볶음 배추김치'), 중식: M('잡곡밥 소고기무국 닭볶음탕 오이무침 숙주나물 배추김치 사과'), 석식: M('쌀밥 어묵국 두부부침 가지나물 멸치볶음 깍두기')},
    {조식: M('쌀밥 감자국 메추리알장조림 비름나물 연근조림 배추김치'), 중식: M('흑미밥 북엇국 돼지불고기 잡채 상추겉절이 배추김치 귤'), 석식: M('쌀밥 동태찌개 애호박볶음 청포묵무침 마늘쫑볶음 백김치')},
    {조식: M('쌀밥 배추된장국 달걀찜 무나물 우엉조림 배추김치'), 중식: M('쌀밥 쇠고기미역국 소불고기 시금치나물 도라지생채 배추김치 방울토마토'), 석식: M('쌀밥 콩나물국 오징어볶음 느타리버섯볶음 오이무침 깍두기')},
    {조식: M('쌀밥 달걀국 두부조림 브로콜리무침 미역줄기볶음 배추김치'), 중식: M('보리밥 김치찌개 삼치구이 호박전 숙주나물 열무김치 요구르트'), 석식: M('쌀밥 소고기무국 돼지고기장조림 고사리나물 무생채 배추김치')},
    {조식: M('쌀밥 어묵국 달걀말이 감자조림 가지나물 배추김치'), 중식: M('쌀밥 육개장 코다리조림 깻잎찜 도토리묵무침 배추김치 바나나'), 석식: M('잡곡밥 시금치된장국 닭찜 콩나물무침 연근조림 깍두기')},
    {조식: M('쌀밥 콩나물국 달걀찜 애호박볶음 콩자반 배추김치'), 중식: M('카레라이스 달걀국 탕수육 오이무침 무나물 배추김치 요구르트'), 석식: M('쌀밥 순두부찌개 갈치조림 비름나물 마늘쫑볶음 오이소박이')},
  ],
};
// '김구이없음' 같은 자리는 비워 둔다(데모 데이터 정리)
SAMPLE_WEEK.days.forEach(d => MEALS.forEach(m => SLOT_KEYS.forEach(k => d[m][k] && !POOL_BY_NAME[d[m][k]!] && delete d[m][k])));

// ---------------------------------------------------------------------------
// 식종(치료식) 변환
// ---------------------------------------------------------------------------
export type Diet = '일반식' | '당뇨식' | '저염식' | '죽식';
export const DIETS: Diet[] = ['일반식', '당뇨식', '저염식', '죽식'];
export const DIET_NOTE: Record<Diet, string> = {
  일반식: '기본 식단',
  당뇨식: '흰밥→잡곡밥, 당면·튀김·단 후식 대체',
  저염식: '김치→백김치, 국 1/2 제공(나트륨 계산 반영)',
  죽식: '밥→흰죽, 질긴 반찬→부드러운 반찬',
};
const SOFT_MAIN = ['달걀찜', '두부조림'];
const SOFT_SIDE = ['시금치나물', '애호박볶음', '무나물', '숙주나물', '가지나물'];
export function dietDish(name: string | undefined, key: SlotKey, diet: Diet, salt = 0): string | undefined {
  if (!name || diet === '일반식') return name;
  const p = POOL_BY_NAME[name];
  if (diet === '당뇨식') {
    if (['쌀밥', '흰죽', '카레라이스'].includes(name)) return '잡곡밥';
    if (['잡채', '탕수육', '닭강정'].includes(name)) return key === '주찬' ? '두부조림' : '시금치나물';
    if (['요구르트', '바나나'].includes(name)) return '방울토마토';
    return name;
  }
  if (diet === '저염식') {
    if (p?.slot === '김치') return '백김치';
    return name;
  }
  // 죽식
  if (key === '밥') return '흰죽';
  if (p?.soft) return name;
  if (key === '주찬') return SOFT_MAIN[salt % 2];
  if (key === '부찬1' || key === '부찬2') return SOFT_SIDE[(salt + (key === '부찬2' ? 1 : 0)) % SOFT_SIDE.length];
  if (key === '김치') return '백김치';
  if (key === '후식') return '바나나';
  return name;
}
export function dietMeal(m: MealPlan, diet: Diet, salt = 0): MealPlan {
  if (diet === '일반식') return m;
  const out: MealPlan = {};
  SLOT_KEYS.forEach(k => {
    const d = dietDish(m[k], k, diet, salt);
    if (d) out[k] = d;
  });
  if (m.extra) out.extra = m.extra;
  // 같은 메뉴가 두 칸에 생기면 하나만
  if (out.부찬1 && out.부찬1 === out.부찬2) out.부찬2 = SOFT_SIDE.find(s => s !== out.부찬1);
  return out;
}

// ---------------------------------------------------------------------------
// 영양
// ---------------------------------------------------------------------------
export type Targets = {dayKcal: number; dayPro: number; dayNa: number; mealBudget: number; avoidDays: number};
export const DEFAULT_TARGETS: Targets = {dayKcal: 1800, dayPro: 65, dayNa: 4000, mealBudget: 3000, avoidDays: 4};

export function mealNutri(m: MealPlan, diet: Diet = '일반식'): Nutri {
  return dishesOf(m).reduce((a, name) => {
    const info = dishInfo(name);
    let n = info.n;
    if (diet === '저염식' && info.slot === '국') n = {...n, kcal: n.kcal / 2, carb: n.carb / 2, pro: n.pro / 2, fat: n.fat / 2, na: n.na / 2, k: n.k / 2, p: n.p / 2};
    return addN(a, n);
  }, ZERO);
}
export const dayNutri = (d: DayPlan, diet: Diet = '일반식', salt = 0) => MEALS.reduce((a, m) => addN(a, mealNutri(dietMeal(d[m], diet, salt), diet)), ZERO);
export const mealCost = (m: MealPlan) => dishesOf(m).reduce((a, n) => a + recipeCost(n), 0);
export const missingRecipes = (w: WeekPlan) => [...new Set(w.days.flatMap(d => MEALS.flatMap(m => dishesOf(d[m]))).filter(n => !POOL_BY_NAME[n]))];

// ---------------------------------------------------------------------------
// 추천·자동 작성
// ---------------------------------------------------------------------------
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const bySlot = (s: Slot) => POOL.filter(p => p.slot === s && p.method !== '죽');
const pickW = <T,>(r: () => number, items: T[], w: (t: T) => number) => {
  const ws = items.map(w);
  const sum = ws.reduce((a, b) => a + b, 0);
  let x = r() * sum;
  for (let i = 0; i < items.length; i++) if ((x -= ws[i]) <= 0) return items[i];
  return items[items.length - 1];
};
const RICE_W: Record<string, number> = {쌀밥: 6, 잡곡밥: 2, 흑미밥: 1, 보리밥: 1, 카레라이스: 0.3};
const KIMCHI_W: Record<string, number> = {배추김치: 6, 깍두기: 2, 백김치: 0.6, 열무김치: 0.8, 나박김치: 0.5, 오이소박이: 0.6};

export type Candidate = {meal: MealPlan; score: number; n: Nutri; cost: number; reasons: string[]};

function recentNames(w: WeekPlan, dayIdx: number, meal: Meal, days: number) {
  const s = new Map<string, number>(); // name -> distance(days)
  w.days.forEach((d, i) =>
    MEALS.forEach(m => {
      if (i === dayIdx && m === meal) return;
      const dist = Math.abs(i - dayIdx);
      if (dist > days) return;
      dishesOf(d[m]).forEach(n => s.set(n, Math.min(s.get(n) ?? 99, dist)));
    }),
  );
  return s;
}

function scoreMeal(m: MealPlan, meal: Meal, w: WeekPlan, dayIdx: number, t: Targets): Candidate {
  const n = mealNutri(m);
  const cost = mealCost(m);
  const recent = recentNames(w, dayIdx, meal, t.avoidDays);
  const sameDayMains = MEALS.filter(x => x !== meal)
    .map(x => w.days[dayIdx][x].주찬)
    .filter(Boolean)
    .map(x => POOL_BY_NAME[x!]?.main);
  const kTarget = (t.dayKcal - 150) / 3 + (meal === '중식' ? 50 : 0);
  const naLim = t.dayNa / 3;
  let score = 0;
  const reasons: string[] = [];
  score -= Math.abs(n.kcal - kTarget) / 40;
  score -= Math.max(0, n.na - naLim) / 60 + n.na / 1500;
  score += Math.min(n.pro, t.dayPro / 3 + 5) / 8;
  score -= Math.max(0, cost - t.mealBudget) / 150;
  const main = POOL_BY_NAME[m.주찬 ?? ''];
  const s1 = POOL_BY_NAME[m.부찬1 ?? ''];
  const s2 = POOL_BY_NAME[m.부찬2 ?? ''];
  const methods = [main?.method, s1?.method, s2?.method].filter(Boolean);
  if (new Set(methods).size === methods.length) {
    score += 2;
    reasons.push('조리법 안 겹침');
  } else score -= 3;
  const mains = [main?.main, s1?.main, s2?.main].filter(x => x && x !== '채소');
  if (new Set(mains).size !== mains.length) score -= 4;
  if ([s1, s2].some(s => s?.main === '채소')) score += 1.5;
  else score -= 2;
  if (main && sameDayMains.includes(main.main)) score -= 5;
  let repeat = 0;
  (['국', '주찬', '부찬1', '부찬2'] as SlotKey[]).forEach(k => {
    const d = recent.get(m[k] ?? '');
    if (d !== undefined) repeat += (k === '주찬' || k === '국' ? 7 : 3) * (1 + (t.avoidDays - d) / t.avoidDays);
  });
  score -= repeat;
  if (repeat === 0) reasons.push(`${t.avoidDays}일 안 겹침`);
  if (meal === '조식' && main && !['달걀', '두부', '생선'].includes(main.main)) score -= 2;
  if (n.na < naLim * 0.85) reasons.push('나트륨 낮음');
  if (n.pro >= t.dayPro / 3) reasons.push('단백질 충분');
  if (cost <= t.mealBudget * 0.85) reasons.push('재료비 적음');
  return {meal: m, score, n, cost, reasons};
}

function randomMeal(r: () => number, meal: Meal, keep: MealPlan = {}): MealPlan {
  const rice = keep.밥 ?? pickW(r, bySlot('밥'), p => (meal === '조식' && p.name === '카레라이스' ? 0 : RICE_W[p.name] ?? 0.5)).name;
  const isCurry = rice === '카레라이스';
  const pick = (s: Slot, w: (p: PoolDish) => number = () => 1) => pickW(r, bySlot(s), w).name;
  const m: MealPlan = {
    밥: rice,
    국: keep.국 ?? pick('국', p => (isCurry && p.method === '찌개' ? 0 : meal === '조식' && p.method === '찌개' ? 0.3 : 1)),
    주찬: keep.주찬 ?? pick('주찬', p => (meal === '조식' ? (['달걀', '두부', '생선'].includes(p.main) ? 2 : 0.3) : 1)),
    부찬1: keep.부찬1 ?? pick('부찬'),
    부찬2: keep.부찬2 ?? pick('부찬'),
    김치: keep.김치 ?? pick('김치', p => KIMCHI_W[p.name] ?? 0.5),
  };
  if (keep.후식 || meal === '중식') m.후식 = keep.후식 ?? pick('후식');
  if (m.부찬1 === m.부찬2) m.부찬2 = pick('부찬');
  return m;
}

export function recommend(w: WeekPlan, dayIdx: number, meal: Meal, t: Targets, seed = 1, keep: MealPlan = {}, count = 3): Candidate[] {
  const r = rng(seed * 7919 + dayIdx * 31 + MEALS.indexOf(meal));
  const cands: Candidate[] = [];
  for (let i = 0; i < 500; i++) cands.push(scoreMeal(randomMeal(r, meal, keep), meal, w, dayIdx, t));
  cands.sort((a, b) => b.score - a.score);
  const out: Candidate[] = [];
  for (const c of cands) {
    if (out.some(o => o.meal.주찬 === c.meal.주찬 || o.meal.국 === c.meal.국)) continue;
    out.push(c);
    if (out.length === count) break;
  }
  return out;
}

export function autoGenerate(w: WeekPlan, t: Targets, seed: number, onlyEmpty: boolean): WeekPlan {
  const next: WeekPlan = {...w, days: w.days.map(d => ({조식: {...d.조식}, 중식: {...d.중식}, 석식: {...d.석식}})), confirmedAt: undefined};
  if (!onlyEmpty) next.days = next.days.map(() => emptyDay());
  next.days.forEach((d, i) =>
    MEALS.forEach(m => {
      if (onlyEmpty && dishesOf(d[m]).length > 0) return;
      d[m] = recommend(next, i, m, t, seed, {}, 1)[0].meal;
    }),
  );
  return next;
}

// ---------------------------------------------------------------------------
// 식수
// ---------------------------------------------------------------------------
export type Servings = Record<Diet, Record<Meal, number>>;
export const DEFAULT_SERVINGS: Servings = {
  일반식: {조식: 108, 중식: 110, 석식: 108},
  당뇨식: {조식: 16, 중식: 16, 석식: 16},
  저염식: {조식: 12, 중식: 12, 석식: 12},
  죽식: {조식: 7, 중식: 7, 석식: 7},
};
export const servingsPerDay = (s: Servings) => DIETS.reduce((a, d) => a + MEALS.reduce((b, m) => b + s[d][m], 0), 0);

// ---------------------------------------------------------------------------
// 재고·발주
// ---------------------------------------------------------------------------
export type Stock = Record<string, number>;
export const DEFAULT_STOCK: Stock = {
  rice: 120000, grain: 4000, kimchi: 15000, wkimchi: 3000, doenjang: 4000, gochujang: 5000, soy: 6000, sesame: 1500, oil: 10000,
  sugar: 3000, noodle: 2000, seaweed: 800, onion: 10000, potato: 15000, garlic: 2000, egg: 3300, flour: 2000, starch: 1000, anchovy: 500,
};

export type OrderLine = {key: string; vendor: VendorId; delivery: string; ing: Ingredient; netG: number; grossG: number; stockUsedG: number; units: number; amount: number; dishes: string[]};

export function buildOrder(w: WeekPlan, servings: Servings, stock: Stock): OrderLine[] {
  const start = fromIso(w.start);
  const need: Record<string, Record<string, {g: number; dishes: Set<string>}>> = {};
  w.days.forEach((d, di) =>
    MEALS.forEach(meal =>
      DIETS.forEach(diet => {
        const n = servings[diet][meal];
        if (!n) return;
        const mp = dietMeal(d[meal], diet, di);
        dishesOf(mp).forEach(dish => {
          const p = POOL_BY_NAME[dish];
          if (!p) return;
          const half = diet === '저염식' && p.slot === '국' ? 0.5 : 1;
          Object.entries(p.recipe).forEach(([id, g]) => {
            const v = vendorOf(ING[id].vendor);
            const del = iso(v.mode === 'weekly' ? addDays(start, -2) : addDays(start, di - 1));
            need[id] ??= {};
            need[id][del] ??= {g: 0, dishes: new Set()};
            need[id][del].g += g * n * half;
            need[id][del].dishes.add(dish);
          });
        });
      }),
    ),
  );
  const lines: OrderLine[] = [];
  Object.entries(need).forEach(([id, byDay]) => {
    const ing = ING[id];
    let left = stock[id] ?? 0;
    Object.keys(byDay)
      .sort()
      .forEach(del => {
        const netG = byDay[del].g;
        const grossG = netG / ing.yieldRate;
        const used = Math.min(left, grossG);
        left -= used;
        const units = Math.ceil(Math.max(0, grossG - used) / ing.perUnit - 1e-9);
        lines.push({key: `${id}-${del}`, vendor: ing.vendor, delivery: del, ing, netG, grossG, stockUsedG: used, units, amount: units * ing.price, dishes: [...byDay[del].dishes]});
      });
  });
  return lines.sort((a, b) => a.delivery.localeCompare(b.delivery) || INGREDIENTS.indexOf(a.ing) - INGREDIENTS.indexOf(b.ing));
}
export const vendorTotals = (lines: OrderLine[]) => VENDORS.map(v => ({v, lines: lines.filter(l => l.vendor === v.id), amount: lines.filter(l => l.vendor === v.id).reduce((a, l) => a + l.amount, 0)}));

// ---------------------------------------------------------------------------
// 표시
// ---------------------------------------------------------------------------
export const won = (n: number) => `${Math.round(n).toLocaleString('ko-KR')}원`;
export const manwon = (n: number) => `${(n / 10000).toLocaleString('ko-KR', {maximumFractionDigits: n >= 1e6 ? 0 : 1})}만 원`;
export const weight = (g: number) => (g >= 1000 ? `${(g / 1000).toLocaleString('ko-KR', {maximumFractionDigits: 1})}kg` : `${Math.round(g)}g`);
export const unitText = (ing: Ingredient, units: number) => (ing.unit === 'kg' ? `${units}kg` : `${units} × ${ing.unit}`);
export const r0 = (n: number) => Math.round(n).toLocaleString('ko-KR');
