// 가계부(발주·구매 지출 장부). 이 PC 브라우저에만 저장. 금액·업체는 예시.
import {VENDORS, type VendorId} from './catalog';
import {addDays, fromIso, iso} from './plan';

export type LedgerKind = '발주' | '추가 구매' | '반품·조정';
export const LEDGER_KINDS: LedgerKind[] = ['발주', '추가 구매', '반품·조정'];
export type Payee = VendorId | 'other';

export type LedgerEntry = {
  id: string;
  date: string; // 납품·구매일 (YYYY-MM-DD)
  payee: Payee;
  payeeName?: string; // 기타 거래처 이름
  kind: LedgerKind;
  amount: number; // 실제 금액(원). 반품·조정은 음수
  planned?: number; // 계산된 발주 금액(발주에서 기록할 때)
  memo?: string;
  paid: boolean; // 대금 지급(정산) 완료
  orderRef?: string; // `${weekStart}|${vendor}|${delivery}` — 같은 발주서 중복 기록 방지
};

export const payeeName = (e: Pick<LedgerEntry, 'payee' | 'payeeName'>) => (e.payee === 'other' ? e.payeeName || '기타' : VENDORS.find(v => v.id === e.payee)!.name);
export const newId = () => Math.random().toString(36).slice(2, 10);
export const monthKey = (d: string) => d.slice(0, 7);
export const monthLabel = (m: string) => `${Number(m.slice(0, 4))}년 ${Number(m.slice(5, 7))}월`;
export const shiftMonth = (m: string, n: number) => {
  const d = new Date(Number(m.slice(0, 4)), Number(m.slice(5, 7)) - 1 + n, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};
export const daysInMonth = (m: string) => new Date(Number(m.slice(0, 4)), Number(m.slice(5, 7)), 0).getDate();

// 예시 장부: 10월 전체 + 11/1~11/27
function rng(seed: number) {
  let a = seed;
  return () => {
    a = (a * 1664525 + 1013904223) % 4294967296;
    return a / 4294967296;
  };
}
export function sampleLedger(): LedgerEntry[] {
  const r = rng(42);
  const out: LedgerEntry[] = [];
  const round = (n: number) => Math.round(n / 100) * 100;
  for (let d = fromIso('2026-10-01'); d <= fromIso('2026-11-27'); d = addDays(d, 1)) {
    const day = iso(d);
    const paid = day < '2026-11-16';
    const add = (payee: Payee, base: number, spread: number, kind: LedgerKind = '발주', memo?: string, payeeNameX?: string) => {
      const planned = round(base + (r() - 0.5) * spread);
      const amount = kind === '발주' ? round(planned * (0.97 + r() * 0.06)) : planned;
      out.push({id: newId(), date: day, payee, payeeName: payeeNameX, kind, amount, planned: kind === '발주' ? planned : undefined, memo, paid});
    };
    add('farm', 300000, 120000);
    add('meat', 280000, 100000);
    add('fish', 120000, 60000);
    if (d.getDay() === 6) add('food', 1500000, 300000);
    if (r() < 0.12) add('other', 45000, 40000, '추가 구매', '식수 늘어 급히 추가', '△△마트');
    if (r() < 0.05) add('farm', -30000, 20000, '반품·조정', '시든 채소 반품');
  }
  return out;
}

export const DEFAULT_MONTH_BUDGET = 27000000;
