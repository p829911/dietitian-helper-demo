// 엑셀 식단표 가져오기·내보내기 (SheetJS). 파일은 브라우저 안에서만 읽고 어디에도 보내지 않는다.
import * as XLSX from 'xlsx';
import {POOL_BY_NAME} from './data/catalog';
import {dishInfo, matchDish} from './data/dishdb';
import {MEALS, SLOT_KEYS, addDays, dayLabel, dishesOf, fromIso, md, slotOfKey, type Meal, type MealPlan, type WeekPlan} from './data/plan';

export type ImportedMeal = {dayIdx: number; meal: Meal; dishes: {raw: string; name: string; kind: 'pool' | 'db' | 'similar' | 'new'; suggestion?: string}[]};
export type ImportResult = {format: string; sheet: string; meals: ImportedMeal[]; skipped: string[]};

const MEAL_WORDS: [RegExp, Meal][] = [
  [/조식|아침|조$/, '조식'],
  [/중식|점심|중$/, '중식'],
  [/석식|저녁|석$/, '석식'],
];
const mealOf = (s: string): Meal | null => {
  const t = s.replace(/\s/g, '');
  for (const [re, m] of MEAL_WORDS) if (re.test(t)) return m;
  return null;
};
const WEEKDAYS = ['월', '화', '수', '목', '금', '토', '일'];

// 날짜·요일 셀 → 주 시작일 기준 0~6
function dayIdxOf(v: unknown, start: Date): number | null {
  if (v instanceof Date) {
    const diff = Math.round((new Date(v.getFullYear(), v.getMonth(), v.getDate()).getTime() - start.getTime()) / 86400000);
    return diff >= 0 && diff < 7 ? diff : null;
  }
  const s = String(v ?? '').trim();
  if (!s) return null;
  const m = s.match(/(\d{1,2})\s*[/.월-]\s*(\d{1,2})/);
  if (m) {
    for (let i = 0; i < 7; i++) {
      const d = addDays(start, i);
      if (d.getMonth() + 1 === Number(m[1]) && d.getDate() === Number(m[2])) return i;
    }
  }
  const w = s.replace(/[()\s요일]/g, '');
  const wi = WEEKDAYS.findIndex(x => w === x || w.endsWith(x));
  if (wi >= 0 && w.length <= 3) return wi; // 월요일 시작 주
  return null;
}

const splitDishes = (cell: unknown) =>
  String(cell ?? '')
    .split(/\r?\n|,|\/|·|\|/)
    .map(s => s.replace(/^[\s\-•*]+|[\s]+$/g, '').replace(/\(?[\d.]+\)?$/g, '').replace(/[\d.]+(?=\s*$)/, '').trim())
    .filter(s => s.length >= 2 && !/^(kcal|열량|합계|비고)/i.test(s));

export async function readMenuFile(file: File, weekStart: string): Promise<ImportResult> {
  const buf = await file.arrayBuffer();
  const wb = XLSX.read(buf, {type: 'array', cellDates: true});
  const sheetName = wb.SheetNames[0];
  const rows = XLSX.utils.sheet_to_json<unknown[]>(wb.Sheets[sheetName], {header: 1, raw: true, defval: ''});
  const start = fromIso(weekStart);
  const meals = new Map<string, ImportedMeal>();
  const skipped: string[] = [];
  const add = (dayIdx: number, meal: Meal, cell: unknown) => {
    const key = `${dayIdx}-${meal}`;
    const cur = meals.get(key) ?? {dayIdx, meal, dishes: []};
    splitDishes(cell).forEach(raw => cur.dishes.push({raw, ...matchDish(raw)}));
    if (cur.dishes.length) meals.set(key, cur);
  };

  // 형식 A: 세로형 — 머리글에 '날짜'와 '끼니/구분/식사'
  const hIdx = rows.findIndex(r => r.some(c => /날짜|일자/.test(String(c))) && r.some(c => /끼니|구분|식사/.test(String(c))));
  if (hIdx >= 0) {
    const h = rows[hIdx].map(String);
    const di = h.findIndex(c => /날짜|일자/.test(c));
    const mi = h.findIndex(c => /끼니|구분|식사/.test(c));
    rows.slice(hIdx + 1).forEach(r => {
      const d = dayIdxOf(r[di], start);
      const m = mealOf(String(r[mi]));
      if (d === null || !m) return;
      r.forEach((c, i) => i !== di && i !== mi && add(d, m, c));
    });
    return {format: '세로형(날짜·끼니 열)', sheet: sheetName, meals: [...meals.values()], skipped};
  }

  // 형식 B: 달력형 — 한 행에 날짜(또는 요일) 3개 이상, 왼쪽 열에 조식/중식/석식
  let dateRow = -1;
  let cols: {col: number; day: number}[] = [];
  rows.forEach((r, ri) => {
    if (dateRow >= 0) return;
    const found = r.map((c, ci) => ({col: ci, day: dayIdxOf(c, start)})).filter((x): x is {col: number; day: number} => x.day !== null);
    if (found.length >= 3) {
      dateRow = ri;
      cols = found;
    }
  });
  if (dateRow >= 0) {
    let curMeal: Meal | null = null;
    rows.slice(dateRow + 1).forEach(r => {
      const label = String(r[0] ?? '') + String(r[1] ?? '');
      const m = mealOf(label);
      if (m) curMeal = m;
      if (!curMeal) return;
      cols.forEach(({col, day}) => add(day, curMeal!, r[col]));
    });
    return {format: '달력형(날짜가 가로)', sheet: sheetName, meals: [...meals.values()], skipped};
  }
  throw new Error('날짜와 끼니(조식·중식·석식)를 찾지 못했어요. 예시 양식을 참고해 주세요.');
}

// 가져온 메뉴를 칸(밥·국·주찬…)에 나눠 담기
export function toMealPlan(dishes: string[]): MealPlan {
  const m: MealPlan = {};
  const extra: string[] = [];
  dishes.forEach(name => {
    const slot = dishInfo(name).slot;
    const key = SLOT_KEYS.find(k => slotOfKey(k) === slot && !m[k]);
    if (key) m[key] = name;
    else extra.push(name);
  });
  if (extra.length) m.extra = extra;
  return m;
}

export function applyImport(w: WeekPlan, res: ImportResult, useSuggestion: boolean): WeekPlan {
  const next: WeekPlan = {...w, days: w.days.map(d => ({...d})), confirmedAt: undefined};
  res.meals.forEach(im => {
    next.days[im.dayIdx] = {...next.days[im.dayIdx], [im.meal]: toMealPlan(im.dishes.map(d => (useSuggestion && d.kind === 'similar' && d.suggestion ? d.suggestion : d.name)))};
  });
  return next;
}

// 내보내기: 달력형 식단표
export function exportWeek(w: WeekPlan, filename: string) {
  const start = fromIso(w.start);
  const header = ['구분', ...w.days.map((_, i) => dayLabel(addDays(start, i)))];
  const rows: string[][] = [header];
  MEALS.forEach(m => rows.push([m, ...w.days.map(d => dishesOf(d[m]).join('\n'))]));
  const ws = XLSX.utils.aoa_to_sheet(rows);
  ws['!cols'] = [{wch: 8}, ...w.days.map(() => ({wch: 16}))];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, '주간식단');
  XLSX.writeFile(wb, filename);
}

// 예시 양식(달력형, 병원에서 흔한 모양) — 가져오기 시험용
export function sampleFile(weekStart: string) {
  const start = fromIso(weekStart);
  const sample = [
    ['쌀밥\n아욱된장국\n계란찜\n시금치나물\n김구이\n배추김치', '쌀밥\n북엇국\n두부조림\n숙주나물\n멸치볶음\n깍두기', '쌀밥\n콩나물국\n달걀말이\n가지나물\n연근조림\n배추김치'],
    ['잡곡밥\n쇠고기미역국\n제육볶음\n오이무침\n잡채\n배추김치\n요구르트', '쌀밥\n감자국\n닭볶음탕\n도라지생채\n애호박볶음\n배추김치\n사과', '흑미밥\n김치찌개\n고등어구이\n무생채\n고사리나물\n백김치\n귤'],
    ['쌀밥\n시금치된장국\n코다리조림\n호박전\n비름나물\n깍두기', '쌀밥\n어묵국\n오징어볶음\n느타리버섯볶음\n청포묵무침\n배추김치', '쌀밥\n소고기무국\n돼지불고기\n상추겉절이\n콩자반\n열무김치'],
  ];
  const rows: string[][] = [['구분', ...[0, 1, 2].map(i => `${md(addDays(start, i))}(${['월', '화', '수'][i]})`)]];
  MEALS.forEach((m, mi) => rows.push([m, ...[0, 1, 2].map(d => sample[mi][d])]));
  const ws = XLSX.utils.aoa_to_sheet(rows);
  ws['!cols'] = [{wch: 8}, {wch: 18}, {wch: 18}, {wch: 18}];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, '식단표');
  XLSX.writeFile(wb, '예시_식단표.xlsx');
}

// 발주서 엑셀
export function exportOrder(title: string, rows: (string | number)[][], filename: string) {
  const ws = XLSX.utils.aoa_to_sheet([[title], [], ...rows]);
  ws['!cols'] = [{wch: 14}, {wch: 18}, {wch: 16}, {wch: 12}, {wch: 12}];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, '발주서');
  XLSX.writeFile(wb, filename);
}

export const isPool = (n: string) => !!POOL_BY_NAME[n];
