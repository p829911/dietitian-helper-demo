// 예시 데이터 + 계산 엔진. 병원·업체 이름과 숫자는 모두 예시.
// 환자 개인정보는 다루지 않는다(식수는 식종별 인원 숫자만).

export type VendorId = 'farm' | 'meat' | 'fish' | 'food';
export type Vendor = {id: VendorId; name: string; items: string; mode: 'daily' | 'weekly'; rule: string; deadline: string};

export const VENDORS: Vendor[] = [
  {id: 'farm', name: '○○농산', items: '채소·과일·두부', mode: 'daily', rule: '사용 전날 오후 납품', deadline: '납품 전날 15:00'},
  {id: 'meat', name: '△△축산', items: '육류·계란', mode: 'daily', rule: '사용 전날 오후 납품', deadline: '납품 전날 15:00'},
  {id: 'fish', name: '□□수산', items: '생선·해물', mode: 'daily', rule: '사용 전날 오후 납품', deadline: '납품 전날 15:00'},
  {id: 'food', name: '◇◇식품', items: '쌀·양념·김치·가공품', mode: 'weekly', rule: '주 1회 토요일 납품', deadline: '금요일 15:00'},
];
export const vendorOf = (id: VendorId) => VENDORS.find(v => v.id === id)!;

export type Ingredient = {
  id: string;
  name: string;
  vendor: VendorId;
  unit: string; // 납품 단위 이름
  perUnit: number; // 납품 단위 1개 = g
  yieldRate: number; // 가식부율(손질 후 먹는 부분 비율)
  price: number; // 납품 단위 1개 가격(원, 예시)
  storage: '냉장' | '냉동' | '실온';
};

const I = (
  id: string,
  name: string,
  vendor: VendorId,
  unit: string,
  perUnit: number,
  yieldRate: number,
  price: number,
  storage: Ingredient['storage'] = '냉장',
): Ingredient => ({id, name, vendor, unit, perUnit, yieldRate, price, storage});

export const INGREDIENTS: Ingredient[] = [
  // ◇◇식품 (주 1회)
  I('rice', '쌀', 'food', '20kg 포대', 20000, 1, 62000, '실온'),
  I('grain', '혼합잡곡', 'food', '4kg 봉', 4000, 1, 21000, '실온'),
  I('kimchi', '배추김치', 'food', '10kg 박스', 10000, 1, 32000),
  I('wkimchi', '백김치', 'food', '5kg 봉', 5000, 1, 21000),
  I('doenjang', '된장', 'food', '3kg 통', 3000, 1, 12000, '실온'),
  I('gochujang', '고추장', 'food', '3kg 통', 3000, 1, 14000, '실온'),
  I('soy', '진간장', 'food', '1.8L 병', 1900, 1, 6500, '실온'),
  I('sesame', '참기름', 'food', '1.8L 병', 1650, 1, 28000, '실온'),
  I('oil', '식용유', 'food', '18L 통', 16500, 1, 52000, '실온'),
  I('sugar', '설탕', 'food', '3kg 봉', 3000, 1, 5200, '실온'),
  I('noodle', '당면', 'food', '1kg 봉', 1000, 1, 6800, '실온'),
  I('somen', '소면', 'food', '3kg 봉', 3000, 1, 8900, '실온'),
  I('seaweed', '건미역', 'food', '1kg 봉', 1000, 1, 18000, '실온'),
  I('fishcake', '사각어묵', 'food', '1kg 봉', 1000, 1, 5800),
  I('yogurt', '떠먹는 요구르트', 'food', '박스(85g×24)', 2040, 1, 14400),
  // ○○농산 (매일)
  I('potato', '감자', 'farm', 'kg', 1000, 0.85, 2400, '실온'),
  I('onion', '양파', 'farm', 'kg', 1000, 0.9, 1800, '실온'),
  I('leek', '대파', 'farm', 'kg', 1000, 0.85, 3500),
  I('zucchini', '애호박', 'farm', 'kg', 1000, 0.95, 3800),
  I('radish', '무', 'farm', 'kg', 1000, 0.85, 1500),
  I('sprout', '콩나물', 'farm', '4kg 봉', 4000, 0.95, 6000),
  I('spinach', '시금치', 'farm', 'kg', 1000, 0.8, 6500),
  I('carrot', '당근', 'farm', 'kg', 1000, 0.88, 2200),
  I('cabbage', '양배추', 'farm', 'kg', 1000, 0.85, 1600),
  I('cucumber', '오이', 'farm', 'kg', 1000, 0.95, 4200),
  I('garlic', '다진마늘', 'farm', 'kg', 1000, 1, 9000),
  I('tomato', '방울토마토', 'farm', 'kg', 1000, 0.97, 9500),
  I('apple', '사과', 'farm', '5kg 박스', 5000, 0.85, 25000),
  I('tofu', '판두부', 'farm', '3kg 판', 3000, 1, 7500),
  // △△축산 (매일)
  I('pork', '돼지 앞다리', 'meat', 'kg', 1000, 0.95, 11000),
  I('chicken', '닭 정육', 'meat', 'kg', 1000, 0.95, 8500),
  I('beef', '소고기 국거리', 'meat', 'kg', 1000, 0.95, 26000),
  I('egg', '계란', 'meat', '판(30구)', 1650, 0.88, 7800),
  // □□수산 (매일)
  I('mackerel', '순살 고등어', 'fish', 'kg', 1000, 0.95, 13000, '냉동'),
  I('pollack', '동태', 'fish', 'kg', 1000, 0.85, 9500, '냉동'),
  I('squid', '오징어', 'fish', 'kg', 1000, 0.8, 16000, '냉동'),
];
export const ING: Record<string, Ingredient> = Object.fromEntries(INGREDIENTS.map(i => [i.id, i]));

// 레시피: 1인 정미량(g, 손질 후 실제 들어가는 양)
export const RECIPES: Record<string, Record<string, number>> = {
  쌀밥: {rice: 90},
  잡곡밥: {rice: 60, grain: 30},
  흰죽: {rice: 35},
  계란국: {egg: 25, leek: 5},
  콩나물국: {sprout: 50, leek: 5, garlic: 2},
  감자국: {potato: 50, onion: 15, leek: 5, garlic: 2},
  어묵국: {fishcake: 30, radish: 30, leek: 5},
  시금치된장국: {spinach: 40, doenjang: 12, leek: 5, garlic: 2},
  쇠고기미역국: {seaweed: 3, beef: 15, sesame: 2, soy: 3, garlic: 2},
  소고기무국: {radish: 50, beef: 12, leek: 5, soy: 3, garlic: 2},
  동태찌개: {pollack: 50, radish: 30, tofu: 20, leek: 5, gochujang: 5, garlic: 2},
  제육볶음: {pork: 70, onion: 25, leek: 5, gochujang: 15, sugar: 3, oil: 3, garlic: 3},
  닭볶음탕: {chicken: 80, potato: 40, carrot: 15, onion: 15, soy: 8, gochujang: 8, sugar: 3, garlic: 3},
  고등어구이: {mackerel: 70, oil: 3},
  오징어볶음: {squid: 60, cabbage: 30, onion: 20, carrot: 10, gochujang: 12, oil: 3},
  소불고기: {beef: 60, onion: 25, carrot: 10, leek: 5, soy: 10, sugar: 4, sesame: 2, garlic: 3},
  계란말이: {egg: 50, carrot: 5, leek: 3, oil: 3},
  계란찜: {egg: 50, leek: 2},
  두부조림: {tofu: 70, soy: 6, leek: 3, oil: 2, garlic: 2},
  잡채: {noodle: 15, pork: 10, spinach: 15, carrot: 8, onion: 15, soy: 5, sugar: 3, sesame: 2, oil: 3},
  감자조림: {potato: 50, carrot: 5, soy: 6, sugar: 2, oil: 2},
  애호박볶음: {zucchini: 50, onion: 10, oil: 2, garlic: 1},
  시금치나물: {spinach: 50, sesame: 2, garlic: 1, soy: 2},
  콩나물무침: {sprout: 50, sesame: 2, garlic: 1, leek: 2},
  오이무침: {cucumber: 50, gochujang: 5, sugar: 2, garlic: 1},
  양배추쌈: {cabbage: 50, doenjang: 5},
  잔치국수: {somen: 90, zucchini: 20, egg: 15, carrot: 5, soy: 5},
  배추김치: {kimchi: 40},
  백김치: {wkimchi: 40},
  요구르트: {yogurt: 85},
  방울토마토: {tomato: 80},
  사과: {apple: 100},
};

// 식종(일반식·치료식)
export type Diet = '일반식' | '당뇨식' | '저염식' | '죽식';
export const DIETS: Diet[] = ['일반식', '당뇨식', '저염식', '죽식'];
export const DIET_NOTE: Record<Diet, string> = {
  일반식: '기본 식단',
  당뇨식: '쌀밥→잡곡밥, 면·당면·단 후식 대체',
  저염식: '김치→백김치, 국은 1/2·간 약하게(재료는 같음)',
  죽식: '밥→흰죽, 질긴 볶음→계란찜, 생채→나물',
};
export const SWAPS: Record<Diet, Record<string, string>> = {
  일반식: {},
  당뇨식: {쌀밥: '잡곡밥', 잔치국수: '잡곡밥', 잡채: '시금치나물', 요구르트: '방울토마토'},
  저염식: {배추김치: '백김치'},
  죽식: {
    쌀밥: '흰죽',
    잡곡밥: '흰죽',
    잔치국수: '흰죽',
    배추김치: '백김치',
    제육볶음: '계란찜',
    오징어볶음: '계란찜',
    닭볶음탕: '계란찜',
    소불고기: '계란찜',
    잡채: '계란찜',
    오이무침: '시금치나물',
    콩나물무침: '애호박볶음',
    양배추쌈: '시금치나물',
    사과: '요구르트',
  },
};
export const dishFor = (dish: string, diet: Diet) => SWAPS[diet][dish] ?? dish;
export const dishesFor = (dishes: string[], diet: Diet) => [...new Set(dishes.map(d => dishFor(d, diet)))];

// 다음 주 식단(일반식 기준)
export type Meal = '조식' | '중식' | '석식';
export const MEALS: Meal[] = ['조식', '중식', '석식'];
export const DAYS = ['11/30 (월)', '12/1 (화)', '12/2 (수)', '12/3 (목)', '12/4 (금)', '12/5 (토)', '12/6 (일)'];

export const MENU: string[][][] = [
  [
    ['쌀밥', '계란국', '두부조림', '시금치나물', '배추김치'],
    ['쌀밥', '쇠고기미역국', '제육볶음', '콩나물무침', '배추김치', '요구르트'],
    ['쌀밥', '시금치된장국', '고등어구이', '감자조림', '배추김치'],
  ],
  [
    ['쌀밥', '콩나물국', '계란말이', '애호박볶음', '배추김치'],
    ['잡곡밥', '소고기무국', '닭볶음탕', '오이무침', '배추김치', '사과'],
    ['쌀밥', '어묵국', '두부조림', '시금치나물', '배추김치'],
  ],
  [
    ['쌀밥', '감자국', '계란말이', '콩나물무침', '배추김치'],
    ['잔치국수', '잡채', '배추김치', '요구르트'],
    ['쌀밥', '동태찌개', '애호박볶음', '양배추쌈', '배추김치'],
  ],
  [
    ['쌀밥', '시금치된장국', '두부조림', '감자조림', '배추김치'],
    ['쌀밥', '쇠고기미역국', '소불고기', '시금치나물', '배추김치', '방울토마토'],
    ['쌀밥', '콩나물국', '오징어볶음', '오이무침', '배추김치'],
  ],
  [
    ['쌀밥', '계란국', '애호박볶음', '콩나물무침', '배추김치'],
    ['잡곡밥', '감자국', '제육볶음', '양배추쌈', '배추김치', '요구르트'],
    ['쌀밥', '소고기무국', '고등어구이', '시금치나물', '배추김치'],
  ],
  [
    ['쌀밥', '어묵국', '계란말이', '감자조림', '배추김치'],
    ['쌀밥', '동태찌개', '두부조림', '오이무침', '배추김치', '사과'],
    ['쌀밥', '시금치된장국', '닭볶음탕', '콩나물무침', '배추김치'],
  ],
  [
    ['쌀밥', '콩나물국', '계란찜', '애호박볶음', '배추김치'],
    ['쌀밥', '쇠고기미역국', '잡채', '시금치나물', '배추김치', '요구르트'],
    ['쌀밥', '감자국', '오징어볶음', '양배추쌈', '배추김치'],
  ],
];

// 식수: 식종 × 끼니 (다음 주 매일 같다고 가정)
export type Servings = Record<Diet, Record<Meal, number>>;
export const DEFAULT_SERVINGS: Servings = {
  일반식: {조식: 82, 중식: 86, 석식: 80},
  당뇨식: {조식: 18, 중식: 18, 석식: 18},
  저염식: {조식: 14, 중식: 14, 석식: 14},
  죽식: {조식: 11, 중식: 11, 석식: 10},
};
export const servingsPerDay = (s: Servings) => DIETS.reduce((a, d) => a + MEALS.reduce((b, m) => b + s[d][m], 0), 0);

// 현재 재고(g)
export type Stock = Record<string, number>;
export const DEFAULT_STOCK: Stock = {
  rice: 120000,
  grain: 4000,
  kimchi: 15000,
  wkimchi: 3000,
  doenjang: 4000,
  gochujang: 5000,
  soy: 6000,
  sesame: 1500,
  oil: 10000,
  sugar: 3000,
  noodle: 2000,
  somen: 3000,
  seaweed: 800,
  onion: 10000,
  potato: 15000,
  garlic: 2000,
  egg: 3300,
};

// ---------------------------------------------------------------------------
// 계산: 발주량 = 1인 정미량 × 식수 ÷ 가식부율 → 재고 차감 → 납품 단위로 올림
// 납품일: 매일 업체 = 사용 전날, 주 1회 업체 = 11/28 (토)
// ---------------------------------------------------------------------------

export const DELIVERY_LABELS = ['11/28 (토)', '11/29 (일)', ...DAYS.slice(0, 6)];
// 납품일 인덱스: 0 = 11/28, 1 = 11/29, k = DAYS[k-2]
const deliveryIndex = (v: Vendor, dayIdx: number) => (v.mode === 'weekly' ? 0 : dayIdx + 1);

export type OrderLine = {
  key: string;
  vendor: VendorId;
  delivery: number;
  ing: Ingredient;
  netG: number; // 정미량 합계
  grossG: number; // 가식부율 반영 구매량
  stockUsedG: number;
  units: number;
  amount: number;
};

export function computeNeeds(servings: Servings) {
  // [ingId][deliveryIdx] = 정미량 g
  const need: Record<string, Record<number, number>> = {};
  MENU.forEach((day, di) =>
    day.forEach((dishes, mi) => {
      const meal = MEALS[mi];
      DIETS.forEach(diet => {
        const n = servings[diet][meal];
        if (!n) return;
        dishesFor(dishes, diet).forEach(dish => {
          const r = RECIPES[dish];
          if (!r) return;
          Object.entries(r).forEach(([ingId, g]) => {
            const v = vendorOf(ING[ingId].vendor);
            const d = deliveryIndex(v, di);
            need[ingId] ??= {};
            need[ingId][d] = (need[ingId][d] ?? 0) + g * n;
          });
        });
      });
    }),
  );
  return need;
}

export function buildOrder(servings: Servings, stock: Stock): OrderLine[] {
  const need = computeNeeds(servings);
  const lines: OrderLine[] = [];
  Object.entries(need).forEach(([ingId, byDay]) => {
    const ing = ING[ingId];
    let left = stock[ingId] ?? 0;
    Object.keys(byDay)
      .map(Number)
      .sort((a, b) => a - b)
      .forEach(d => {
        const netG = byDay[d];
        const grossG = netG / ing.yieldRate;
        const used = Math.min(left, grossG);
        left -= used;
        const units = Math.ceil(Math.max(0, grossG - used) / ing.perUnit - 1e-9);
        lines.push({key: `${ingId}-${d}`, vendor: ing.vendor, delivery: d, ing, netG, grossG, stockUsedG: used, units, amount: units * ing.price});
      });
  });
  return lines.sort((a, b) => a.delivery - b.delivery || INGREDIENTS.indexOf(a.ing) - INGREDIENTS.indexOf(b.ing));
}

// ---------------------------------------------------------------------------
// 표시용
// ---------------------------------------------------------------------------

export const won = (n: number) => `${Math.round(n).toLocaleString('ko-KR')}원`;
export const manwon = (n: number) => `${(n / 10000).toLocaleString('ko-KR', {maximumFractionDigits: n >= 1e6 ? 0 : 1})}만 원`;
export const weight = (g: number) => (g >= 1000 ? `${(g / 1000).toLocaleString('ko-KR', {maximumFractionDigits: 1})}kg` : `${Math.round(g)}g`);
export const unitText = (ing: Ingredient, units: number) => (ing.unit === 'kg' ? `${units}kg` : `${units} × ${ing.unit}`);

// 치료식 기준값(예시 — 병원 식사처방지침에 맞게 수정)
export const DIET_LIMITS = [
  {id: 'na', diet: '저염식', item: '나트륨', value: 2000, unit: 'mg/일 이하'},
  {id: 'dm-kcal', diet: '당뇨식', item: '열량', value: 1800, unit: 'kcal/일'},
  {id: 'dm-carb', diet: '당뇨식', item: '탄수화물 비율', value: 55, unit: '% 이하'},
  {id: 'renal-pro', diet: '저단백(신장)식', item: '단백질', value: 40, unit: 'g/일 이하'},
  {id: 'renal-k', diet: '저단백(신장)식', item: '칼륨', value: 2000, unit: 'mg/일 이하'},
  {id: 'hp', diet: '고단백식', item: '단백질', value: 90, unit: 'g/일 이상'},
];
