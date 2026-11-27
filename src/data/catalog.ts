// 거래 업체·식재료·레시피(예시). 업체명·단가는 모두 예시.

export type VendorId = 'farm' | 'meat' | 'fish' | 'food';
export type Vendor = {id: VendorId; name: string; items: string; mode: 'daily' | 'weekly'; rule: string; deadline: string; tone: 'green' | 'red' | 'blue' | 'orange'};

export const VENDORS: Vendor[] = [
  {id: 'farm', name: '○○농산', items: '채소·과일·두부', mode: 'daily', rule: '사용 전날 오후 납품', deadline: '납품 전날 15:00', tone: 'green'},
  {id: 'meat', name: '△△축산', items: '육류·계란', mode: 'daily', rule: '사용 전날 오후 납품', deadline: '납품 전날 15:00', tone: 'red'},
  {id: 'fish', name: '□□수산', items: '생선·해물', mode: 'daily', rule: '사용 전날 오후 납품', deadline: '납품 전날 15:00', tone: 'blue'},
  {id: 'food', name: '◇◇식품', items: '쌀·양념·김치·가공품', mode: 'weekly', rule: '주 1회, 식단 시작 이틀 전 납품', deadline: '납품 전날 15:00', tone: 'orange'},
];
export const vendorOf = (id: VendorId) => VENDORS.find(v => v.id === id)!;

export type Storage = '냉장' | '냉동' | '실온';
export type Ingredient = {
  id: string;
  name: string;
  vendor: VendorId;
  unit: string; // 납품 단위
  perUnit: number; // 납품 단위 1개 = g
  yieldRate: number; // 가식부율
  price: number; // 납품 단위 가격(예시)
  storage: Storage;
  allergens: number[]; // 알레르기 유발물질 번호
};

// 알레르기 번호(학교급식 식단표에서 흔히 쓰는 번호 체계)
export const ALLERGENS: Record<number, string> = {
  1: '난류', 2: '우유', 3: '메밀', 4: '땅콩', 5: '대두', 6: '밀', 7: '고등어', 8: '게', 9: '새우', 10: '돼지고기',
  11: '복숭아', 12: '토마토', 13: '아황산류', 14: '호두', 15: '닭고기', 16: '쇠고기', 17: '오징어', 18: '조개류', 19: '잣',
};

type Row = [string, string, VendorId, string, number, number, number, Storage?, number[]?];
const ROWS: Row[] = [
  // ◇◇식품
  ['rice', '쌀', 'food', '20kg 포대', 20000, 1, 62000, '실온'],
  ['grain', '혼합잡곡', 'food', '4kg 봉', 4000, 1, 21000, '실온'],
  ['blackrice', '흑미', 'food', '4kg 봉', 4000, 1, 24000, '실온'],
  ['barley', '보리쌀', 'food', '4kg 봉', 4000, 1, 14000, '실온'],
  ['kimchi', '배추김치', 'food', '10kg 박스', 10000, 1, 32000, '냉장'],
  ['wkimchi', '백김치', 'food', '5kg 봉', 5000, 1, 21000, '냉장'],
  ['kkakdugi', '깍두기', 'food', '10kg 박스', 10000, 1, 30000, '냉장'],
  ['yeolmu', '열무김치', 'food', '5kg 봉', 5000, 1, 19000, '냉장'],
  ['nabak', '나박김치', 'food', '5kg 봉', 5000, 1, 17000, '냉장'],
  ['sobagi', '오이소박이', 'food', '5kg 봉', 5000, 1, 26000, '냉장'],
  ['doenjang', '된장', 'food', '3kg 통', 3000, 1, 12000, '실온', [5, 6]],
  ['gochujang', '고추장', 'food', '3kg 통', 3000, 1, 14000, '실온', [5, 6]],
  ['soy', '진간장', 'food', '1.8L 병', 1900, 1, 6500, '실온', [5, 6]],
  ['sesame', '참기름', 'food', '1.8L 병', 1650, 1, 28000, '실온'],
  ['oil', '식용유', 'food', '18L 통', 16500, 1, 52000, '실온'],
  ['sugar', '설탕', 'food', '3kg 봉', 3000, 1, 5200, '실온'],
  ['flour', '밀가루(중력)', 'food', '3kg 봉', 3000, 1, 4800, '실온', [6]],
  ['starch', '감자전분', 'food', '1kg 봉', 1000, 1, 4200, '실온'],
  ['noodle', '당면', 'food', '1kg 봉', 1000, 1, 6800, '실온'],
  ['seaweed', '건미역', 'food', '1kg 봉', 1000, 1, 18000, '실온'],
  ['stem', '염장 미역줄기', 'food', '1kg 봉', 1000, 0.9, 5500, '냉장'],
  ['fishcake', '사각어묵', 'food', '1kg 봉', 1000, 1, 5800, '냉장', [5, 6]],
  ['anchovy', '볶음멸치', 'food', '1.5kg 박스', 1500, 1, 27000, '냉동'],
  ['bugeo', '북어채', 'food', '1kg 봉', 1000, 1, 23000, '실온'],
  ['quail', '깐 메추리알', 'food', '1kg 봉', 1000, 1, 8500, '냉장', [1]],
  ['mungmuk', '청포묵', 'food', '1kg 팩', 1000, 1, 4200, '냉장'],
  ['acornmuk', '도토리묵', 'food', '1kg 팩', 1000, 1, 4500, '냉장'],
  ['beans', '검정콩', 'food', '1kg 봉', 1000, 1, 9800, '실온', [5]],
  ['gosari', '삶은 고사리', 'food', '1kg 봉', 1000, 0.95, 9000, '냉장'],
  ['yogurt', '떠먹는 요구르트', 'food', '박스(85g×24)', 2040, 1, 14400, '냉장', [2]],
  ['soymilk', '두유', 'food', '박스(190mL×24)', 4560, 1, 13900, '실온', [5]],
  ['curry', '카레 분말', 'food', '1kg 봉', 1000, 1, 9800, '실온', [2, 6]],
  // ○○농산
  ['potato', '감자', 'farm', 'kg', 1000, 0.85, 2400, '실온'],
  ['onion', '양파', 'farm', 'kg', 1000, 0.9, 1800, '실온'],
  ['leek', '대파', 'farm', 'kg', 1000, 0.85, 3500, '냉장'],
  ['zucchini', '애호박', 'farm', 'kg', 1000, 0.95, 3800, '냉장'],
  ['radish', '무', 'farm', 'kg', 1000, 0.85, 1500, '냉장'],
  ['sprout', '콩나물', 'farm', '4kg 봉', 4000, 0.95, 6000, '냉장', [5]],
  ['mung', '숙주', 'farm', '4kg 봉', 4000, 0.95, 5600, '냉장'],
  ['spinach', '시금치', 'farm', 'kg', 1000, 0.8, 6500, '냉장'],
  ['carrot', '당근', 'farm', 'kg', 1000, 0.88, 2200, '냉장'],
  ['cabbage', '양배추', 'farm', 'kg', 1000, 0.85, 1600, '냉장'],
  ['napa', '알배추', 'farm', 'kg', 1000, 0.85, 2500, '냉장'],
  ['cucumber', '오이', 'farm', 'kg', 1000, 0.95, 4200, '냉장'],
  ['garlic', '다진마늘', 'farm', 'kg', 1000, 1, 9000, '냉장'],
  ['mushroom', '느타리버섯', 'farm', 'kg', 1000, 0.92, 5200, '냉장'],
  ['lotus', '연근', 'farm', 'kg', 1000, 0.8, 7800, '냉장'],
  ['burdock', '우엉', 'farm', 'kg', 1000, 0.85, 6800, '냉장'],
  ['gstem', '마늘쫑', 'farm', 'kg', 1000, 0.9, 8500, '냉장'],
  ['perilla', '깻잎', 'farm', 'kg', 1000, 0.95, 12000, '냉장'],
  ['eggplant', '가지', 'farm', 'kg', 1000, 0.92, 4800, '냉장'],
  ['broccoli', '브로콜리', 'farm', 'kg', 1000, 0.7, 6500, '냉장'],
  ['lettuce', '상추', 'farm', 'kg', 1000, 0.9, 7500, '냉장'],
  ['doraji', '깐도라지', 'farm', 'kg', 1000, 0.95, 11000, '냉장'],
  ['amaranth', '비름나물', 'farm', 'kg', 1000, 0.85, 7000, '냉장'],
  ['tofu', '판두부', 'farm', '3kg 판', 3000, 1, 7500, '냉장', [5]],
  ['sundubu', '순두부', 'farm', '봉(400g)', 400, 1, 1300, '냉장', [5]],
  ['tomato', '방울토마토', 'farm', 'kg', 1000, 0.97, 9500, '냉장', [12]],
  ['apple', '사과', 'farm', '5kg 박스', 5000, 0.85, 25000, '냉장'],
  ['tangerine', '귤', 'farm', '5kg 박스', 5000, 0.8, 16000, '실온'],
  ['banana', '바나나', 'farm', 'kg', 1000, 0.65, 3300, '실온'],
  // △△축산
  ['pork', '돼지 앞다리', 'meat', 'kg', 1000, 0.95, 11000, '냉장', [10]],
  ['porkrib', '돼지갈비', 'meat', 'kg', 1000, 0.8, 13500, '냉장', [10]],
  ['mince', '돼지 다짐육', 'meat', 'kg', 1000, 1, 10500, '냉장', [10]],
  ['porkloin', '돼지 등심', 'meat', 'kg', 1000, 0.95, 12500, '냉장', [10]],
  ['chicken', '닭 정육', 'meat', 'kg', 1000, 0.95, 8500, '냉장', [15]],
  ['chickencut', '닭 절단육', 'meat', 'kg', 1000, 0.75, 6800, '냉장', [15]],
  ['beef', '소고기 국거리', 'meat', 'kg', 1000, 0.95, 26000, '냉장', [16]],
  ['beefslice', '소고기 불고기용', 'meat', 'kg', 1000, 0.97, 28000, '냉장', [16]],
  ['duck', '오리 슬라이스', 'meat', 'kg', 1000, 0.97, 15000, '냉동'],
  ['egg', '계란', 'meat', '판(30구)', 1650, 0.88, 7800, '냉장', [1]],
  // □□수산
  ['mackerel', '순살 고등어', 'fish', 'kg', 1000, 0.95, 13000, '냉동', [7]],
  ['pollack', '동태', 'fish', 'kg', 1000, 0.85, 9500, '냉동'],
  ['squid', '오징어', 'fish', 'kg', 1000, 0.8, 16000, '냉동', [17]],
  ['samchi', '순살 삼치', 'fish', 'kg', 1000, 0.95, 15000, '냉동'],
  ['galchi', '갈치 토막', 'fish', 'kg', 1000, 0.85, 22000, '냉동'],
  ['kodari', '코다리', 'fish', 'kg', 1000, 0.8, 12000, '냉동'],
  ['flounder', '가자미', 'fish', 'kg', 1000, 0.75, 14000, '냉동'],
  ['atka', '임연수', 'fish', 'kg', 1000, 0.8, 11000, '냉동'],
];

export const INGREDIENTS: Ingredient[] = ROWS.map(([id, name, vendor, unit, perUnit, yieldRate, price, storage = '냉장', allergens = []]) => ({
  id, name, vendor, unit, perUnit, yieldRate, price, storage, allergens,
}));
export const ING: Record<string, Ingredient> = Object.fromEntries(INGREDIENTS.map(i => [i.id, i]));

// ---------------------------------------------------------------------------
// 레시피가 있는 메뉴(추천·자동 작성 후보). 1인 정미량 g.
// db = 식약처 음식 영양DB의 이름(다르면), main = 주재료, method = 조리법
// ---------------------------------------------------------------------------

export type Slot = '밥' | '국' | '주찬' | '부찬' | '김치' | '후식';
export const SLOTS: Slot[] = ['밥', '국', '주찬', '부찬', '김치', '후식'];

export type PoolDish = {name: string; slot: Slot; db?: string; main: string; method: string; portion?: number; recipe: Record<string, number>; soft?: boolean; note?: string};

const R = (s: string) =>
  Object.fromEntries(
    s.split(',').map(p => {
      const [k, v] = p.trim().split(' ');
      return [k, Number(v)];
    }),
  );

type P = [string, Slot, string, string, string, Partial<PoolDish>?];
const POOL_ROWS: P[] = [
  // 밥
  ['쌀밥', '밥', '쌀', '밥', 'rice 90'],
  ['잡곡밥', '밥', '쌀', '밥', 'rice 60, grain 30'],
  ['흑미밥', '밥', '쌀', '밥', 'rice 80, blackrice 10'],
  ['보리밥', '밥', '쌀', '밥', 'rice 65, barley 25'],
  ['흰죽', '밥', '쌀', '죽', 'rice 35', {portion: 300, soft: true}],
  ['카레라이스', '밥', '돼지', '일품', 'rice 90, pork 30, potato 40, carrot 15, onion 30, curry 15, oil 3', {portion: 400}],
  // 국
  ['쇠고기미역국', '국', '소', '국', 'seaweed 3, beef 15, sesame 2, soy 3, garlic 2', {db: '미역국'}],
  ['시금치된장국', '국', '채소', '국', 'spinach 40, doenjang 12, leek 5, garlic 2', {db: '시금치 된장국'}],
  ['배추된장국', '국', '채소', '국', 'napa 50, doenjang 12, leek 5, garlic 2', {db: '된장국_배추'}],
  ['콩나물국', '국', '채소', '국', 'sprout 50, leek 5, garlic 2'],
  ['감자국', '국', '채소', '국', 'potato 50, onion 15, leek 5, garlic 2'],
  ['어묵국', '국', '가공', '국', 'fishcake 30, radish 30, leek 5'],
  ['소고기무국', '국', '소', '국', 'radish 50, beef 12, leek 5, soy 3, garlic 2', {db: '무국'}],
  ['달걀국', '국', '달걀', '국', 'egg 25, leek 5'],
  ['북엇국', '국', '생선', '국', 'bugeo 8, radish 30, egg 10, leek 5, sesame 1', {db: '북어국'}],
  ['김치찌개', '국', '돼지', '찌개', 'kimchi 50, pork 20, tofu 30, onion 10, leek 5', {portion: 180}],
  ['동태찌개', '국', '생선', '찌개', 'pollack 50, radish 30, tofu 20, leek 5, gochujang 5, garlic 2', {portion: 180}],
  ['순두부찌개', '국', '두부', '찌개', 'sundubu 100, pork 10, zucchini 15, onion 10, leek 5, gochujang 5', {db: '순두부찌개_김치', portion: 180}],
  ['육개장', '국', '소', '국', 'beef 25, sprout 25, gosari 15, leek 15, gochujang 5, oil 2, garlic 2'],
  ['미역냉국', '국', '채소', '냉국', 'seaweed 2, cucumber 20, sugar 3'],
  ['오이냉국', '국', '채소', '냉국', 'cucumber 40, seaweed 1, sugar 3'],
  // 주찬
  ['제육볶음', '주찬', '돼지', '볶음', 'pork 70, onion 25, leek 5, gochujang 15, sugar 3, oil 3, garlic 3'],
  ['돼지불고기', '주찬', '돼지', '볶음', 'pork 70, onion 25, carrot 10, leek 5, soy 10, sugar 4, sesame 2, garlic 3', {db: '돼지불고기_간장'}],
  ['소불고기', '주찬', '소', '볶음', 'beefslice 60, onion 25, carrot 10, leek 5, soy 10, sugar 4, sesame 2, garlic 3'],
  ['오리불고기', '주찬', '오리', '볶음', 'duck 70, onion 25, cabbage 20, gochujang 8, soy 5, oil 2'],
  ['닭볶음탕', '주찬', '닭', '찜', 'chickencut 90, potato 40, carrot 15, onion 15, soy 8, gochujang 8, sugar 3, garlic 3', {portion: 150}],
  ['닭찜', '주찬', '닭', '찜', 'chickencut 90, potato 30, carrot 15, onion 15, soy 10, sugar 3, garlic 3', {portion: 150}],
  ['닭강정', '주찬', '닭', '튀김', 'chicken 70, starch 15, oil 10, gochujang 8, sugar 8, garlic 2'],
  ['돼지갈비찜', '주찬', '돼지', '찜', 'porkrib 90, potato 30, carrot 15, radish 20, soy 10, sugar 4, garlic 3', {portion: 150}],
  ['돼지고기장조림', '주찬', '돼지', '조림', 'porkloin 50, quail 25, soy 10, sugar 3, garlic 2', {db: '메추리알 돼지고기장조림'}],
  ['함박스테이크', '주찬', '돼지', '구이', 'mince 70, onion 20, egg 10, flour 5, oil 3, soy 5, sugar 3'],
  ['탕수육', '주찬', '돼지', '튀김', 'porkloin 60, starch 15, oil 10, carrot 10, onion 15, cucumber 10, sugar 8'],
  ['고등어구이', '주찬', '생선', '구이', 'mackerel 70, oil 3'],
  ['고등어조림', '주찬', '생선', '조림', 'mackerel 70, radish 40, soy 8, gochujang 5, leek 5, garlic 2'],
  ['삼치구이', '주찬', '생선', '구이', 'samchi 70, oil 3'],
  ['갈치조림', '주찬', '생선', '조림', 'galchi 70, radish 40, soy 8, gochujang 5, leek 5, garlic 2', {db: '갈치조림_무'}],
  ['코다리조림', '주찬', '생선', '조림', 'kodari 70, soy 10, gochujang 5, sugar 4, leek 5, garlic 2'],
  ['가자미구이', '주찬', '생선', '구이', 'flounder 80, oil 3'],
  ['임연수구이', '주찬', '생선', '구이', 'atka 80, oil 3'],
  ['오징어볶음', '주찬', '오징어', '볶음', 'squid 60, cabbage 30, onion 20, carrot 10, gochujang 12, oil 3'],
  ['두부조림', '주찬', '두부', '조림', 'tofu 80, soy 6, leek 3, oil 2, garlic 2', {soft: true}],
  ['달걀찜', '주찬', '달걀', '찜', 'egg 60, leek 2', {soft: true}],
  ['두부부침', '주찬', '두부', '전', 'tofu 80, egg 10, flour 5, oil 4'],
  // 부찬
  ['시금치나물', '부찬', '채소', '나물', 'spinach 50, sesame 2, garlic 1, soy 2', {soft: true}],
  ['콩나물무침', '부찬', '채소', '무침', 'sprout 50, sesame 2, garlic 1, leek 2'],
  ['숙주나물', '부찬', '채소', '나물', 'mung 50, sesame 2, garlic 1', {soft: true}],
  ['애호박볶음', '부찬', '채소', '볶음', 'zucchini 50, onion 10, oil 2, garlic 1', {soft: true}],
  ['감자조림', '부찬', '채소', '조림', 'potato 50, carrot 5, soy 6, sugar 2, oil 2', {soft: true}],
  ['오이무침', '부찬', '채소', '무침', 'cucumber 50, gochujang 5, sugar 2, garlic 1'],
  ['무생채', '부찬', '채소', '무침', 'radish 50, gochujang 3, sugar 2, garlic 1'],
  ['도라지생채', '부찬', '채소', '무침', 'doraji 40, gochujang 5, sugar 3, garlic 1'],
  ['잡채', '부찬', '돼지', '볶음', 'noodle 15, pork 10, spinach 15, carrot 8, onion 15, soy 5, sugar 3, sesame 2, oil 3', {portion: 80}],
  ['어묵볶음', '부찬', '가공', '볶음', 'fishcake 40, onion 15, carrot 5, soy 4, sugar 2, oil 2'],
  ['멸치볶음', '부찬', '생선', '볶음', 'anchovy 12, sugar 3, oil 2, sesame 1', {portion: 20}],
  ['달걀말이', '부찬', '달걀', '전', 'egg 50, carrot 5, leek 3, oil 3', {soft: true}],
  ['연근조림', '부찬', '채소', '조림', 'lotus 40, soy 6, sugar 4, oil 1', {portion: 40}],
  ['우엉조림', '부찬', '채소', '조림', 'burdock 40, soy 6, sugar 4, oil 1', {portion: 40}],
  ['메추리알장조림', '부찬', '달걀', '조림', 'quail 40, soy 6, sugar 2', {portion: 45}],
  ['고사리나물', '부찬', '채소', '나물', 'gosari 45, soy 3, sesame 2, garlic 1', {soft: true}],
  ['비름나물', '부찬', '채소', '나물', 'amaranth 50, doenjang 4, sesame 2'],
  ['마늘쫑볶음', '부찬', '채소', '볶음', 'gstem 40, soy 4, sugar 2, oil 2', {portion: 45}],
  ['미역줄기볶음', '부찬', '채소', '볶음', 'stem 50, oil 2, garlic 1, sesame 1'],
  ['깻잎찜', '부찬', '채소', '찜', 'perilla 25, soy 6, leek 3, sesame 1', {portion: 30}],
  ['호박전', '부찬', '채소', '전', 'zucchini 50, egg 15, flour 8, oil 4'],
  ['느타리버섯볶음', '부찬', '채소', '볶음', 'mushroom 50, onion 10, oil 2, soy 2', {soft: true}],
  ['가지나물', '부찬', '채소', '나물', 'eggplant 50, soy 3, sesame 2, garlic 1', {soft: true}],
  ['청포묵무침', '부찬', '채소', '무침', 'mungmuk 50, cucumber 10, soy 3, sesame 1', {soft: true}],
  ['도토리묵무침', '부찬', '채소', '무침', 'acornmuk 50, cucumber 10, lettuce 10, soy 4, sesame 1'],
  ['콩자반', '부찬', '두부', '조림', 'beans 15, soy 5, sugar 3', {db: '콩조림(콩자반)', portion: 25}],
  ['무나물', '부찬', '채소', '나물', 'radish 60, sesame 2, garlic 1', {soft: true}],
  ['브로콜리무침', '부찬', '채소', '무침', 'broccoli 45, gochujang 4, sugar 2'],
  ['상추겉절이', '부찬', '채소', '무침', 'lettuce 35, soy 4, sugar 2, sesame 1'],
  // 김치
  ['배추김치', '김치', '김치', '김치', 'kimchi 40'],
  ['깍두기', '김치', '김치', '김치', 'kkakdugi 40'],
  ['백김치', '김치', '김치', '김치', 'wkimchi 40', {soft: true}],
  ['열무김치', '김치', '김치', '김치', 'yeolmu 40'],
  ['나박김치', '김치', '김치', '김치', 'nabak 60', {soft: true}],
  ['오이소박이', '김치', '김치', '김치', 'sobagi 40'],
  // 후식
  ['요구르트', '후식', '유제품', '후식', 'yogurt 85', {portion: 85, soft: true}],
  ['두유', '후식', '유제품', '후식', 'soymilk 190', {portion: 190, soft: true}],
  ['사과', '후식', '과일', '후식', 'apple 100', {portion: 100}],
  ['귤', '후식', '과일', '후식', 'tangerine 100', {portion: 100}],
  ['바나나', '후식', '과일', '후식', 'banana 100', {portion: 100, soft: true}],
  ['방울토마토', '후식', '과일', '후식', 'tomato 80', {portion: 80}],
];

export const POOL: PoolDish[] = POOL_ROWS.map(([name, slot, main, method, recipe, extra]) => ({name, slot, main, method, recipe: R(recipe), ...extra}));
export const POOL_BY_NAME: Record<string, PoolDish> = Object.fromEntries(POOL.map(p => [p.name, p]));

// 1인 기본 제공량(g)
export const PORTION: Record<Slot, number> = {밥: 230, 국: 200, 주찬: 100, 부찬: 60, 김치: 40, 후식: 100};

// 과일·유제품은 음식DB에 없어 참고값(100g당) 사용
export const EXTRA_NUTRITION: Record<string, [number, number, number, number, number, number, number]> = {
  // kcal, 탄수화물, 단백질, 지방, 나트륨, 칼륨, 인
  요구르트: [98, 15, 3.5, 2.7, 50, 150, 95],
  두유: [60, 6, 3.5, 2.5, 60, 170, 50],
  사과: [53, 14, 0.2, 0.2, 1, 107, 11],
  귤: [39, 9.8, 0.7, 0.1, 1, 150, 12],
  바나나: [89, 23, 1.1, 0.3, 1, 358, 22],
  방울토마토: [20, 4.2, 0.9, 0.2, 5, 250, 24],
};

export const recipeCost = (name: string) => {
  const p = POOL_BY_NAME[name];
  if (!p) return 0;
  return Object.entries(p.recipe).reduce((a, [id, g]) => a + (g / ING[id].yieldRate / ING[id].perUnit) * ING[id].price, 0);
};

export const allergensOf = (name: string) => {
  const p = POOL_BY_NAME[name];
  if (!p) return [];
  return [...new Set(Object.keys(p.recipe).flatMap(id => ING[id].allergens))].sort((a, b) => a - b);
};
