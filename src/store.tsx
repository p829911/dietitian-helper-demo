// 앱 상태: 이 PC 브라우저(localStorage)에만 저장. 환자 정보는 없음.
import {createContext, useContext, useEffect, useMemo, useState, type ReactNode} from 'react';
import {
  DEFAULT_SERVINGS,
  DEFAULT_START,
  DEFAULT_STOCK,
  DEFAULT_TARGETS,
  SAMPLE_WEEK,
  addDays,
  buildOrder,
  emptyWeek,
  fromIso,
  iso,
  type OrderLine,
  type Servings,
  type Stock,
  type Targets,
  type WeekPlan,
} from './data/plan';
import {DEFAULT_MONTH_BUDGET, sampleLedger, type LedgerEntry} from './data/ledger';

export type Page = 'home' | 'board' | 'nutrition' | 'orders' | 'inspect' | 'stock' | 'servings' | 'recipes' | 'fooddb' | 'print' | 'tools' | 'settings' | 'ledger';

type Store = {
  page: Page;
  go: (p: Page) => void;
  start: string;
  setStart: (s: string) => void;
  shiftWeek: (n: number) => void;
  week: WeekPlan;
  setWeek: (w: WeekPlan) => void;
  servings: Servings;
  setServings: (s: Servings) => void;
  stock: Stock;
  setStock: (s: Stock) => void;
  targets: Targets;
  setTargets: (t: Targets) => void;
  order: OrderLine[];
  ledger: LedgerEntry[];
  upsertEntry: (e: LedgerEntry) => void;
  removeEntry: (id: string) => void;
  monthBudget: number;
  setMonthBudget: (n: number) => void;
  reset: () => void;
};

const Ctx = createContext<Store | null>(null);
const KEY = 'dietitian-helper-demo-v2';

type Saved = {weeks: Record<string, WeekPlan>; servings: Servings; stock: Stock; targets: Targets; ledger: LedgerEntry[]; monthBudget: number};
const fresh = (): Saved => ({weeks: {[DEFAULT_START]: SAMPLE_WEEK}, servings: DEFAULT_SERVINGS, stock: DEFAULT_STOCK, targets: DEFAULT_TARGETS, ledger: sampleLedger(), monthBudget: DEFAULT_MONTH_BUDGET});
const initial = (): Saved => {
  try {
    const s = localStorage.getItem(KEY);
    if (s) return {...fresh(), ...JSON.parse(s)};
  } catch {
    /* 무시 */
  }
  return fresh();
};

export function StoreProvider({children}: {children: ReactNode}) {
  const [saved, setSaved] = useState<Saved>(initial);
  const [page, setPage] = useState<Page>('home');
  const [start, setStart] = useState(DEFAULT_START);

  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(saved));
  }, [saved]);

  const week = saved.weeks[start] ?? emptyWeek(start);
  const order = useMemo(() => (week.confirmedAt ? buildOrder(week, saved.servings, saved.stock) : []), [week, saved.servings, saved.stock]);

  const store: Store = {
    page,
    go: p => {
      setPage(p);
      window.scrollTo({top: 0});
    },
    start,
    setStart,
    shiftWeek: n => setStart(iso(addDays(fromIso(start), n * 7))),
    week,
    setWeek: w => setSaved(s => ({...s, weeks: {...s.weeks, [w.start]: w}})),
    servings: saved.servings,
    setServings: servings => setSaved(s => ({...s, servings})),
    stock: saved.stock,
    setStock: stock => setSaved(s => ({...s, stock})),
    targets: saved.targets,
    setTargets: targets => setSaved(s => ({...s, targets})),
    order,
    ledger: saved.ledger,
    upsertEntry: e => setSaved(s => ({...s, ledger: s.ledger.some(x => x.id === e.id) ? s.ledger.map(x => (x.id === e.id ? e : x)) : [...s.ledger, e]})),
    removeEntry: id => setSaved(s => ({...s, ledger: s.ledger.filter(x => x.id !== id)})),
    monthBudget: saved.monthBudget,
    setMonthBudget: monthBudget => setSaved(s => ({...s, monthBudget})),
    reset: () => {
      localStorage.removeItem(KEY);
      setSaved(fresh());
      setStart(DEFAULT_START);
    },
  };
  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}

export const useStore = () => useContext(Ctx)!;
