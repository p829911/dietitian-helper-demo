import {useMemo, useState} from 'react';
import {Banner} from '@astryxdesign/core/Banner';
import {Badge} from '@astryxdesign/core/Badge';
import {Button} from '@astryxdesign/core/Button';
import {Card} from '@astryxdesign/core/Card';
import {ClickableCard} from '@astryxdesign/core/ClickableCard';
import {CheckboxInput} from '@astryxdesign/core/CheckboxInput';
import {Dialog, DialogHeader} from '@astryxdesign/core/Dialog';
import {Drawer, DrawerHeader} from '@astryxdesign/core/Drawer';
import {FileInput} from '@astryxdesign/core/FileInput';
import {Grid} from '@astryxdesign/core/Grid';
import {Icon} from '@astryxdesign/core/Icon';
import {Layout, LayoutContent, LayoutFooter} from '@astryxdesign/core/Layout';
import {List, ListItem} from '@astryxdesign/core/List';
import {NumberInput} from '@astryxdesign/core/NumberInput';
import {SegmentedControl, SegmentedControlItem} from '@astryxdesign/core/SegmentedControl';
import {HStack, VStack, StackItem} from '@astryxdesign/core/Stack';
import {StatusDot} from '@astryxdesign/core/StatusDot';
import {Heading, Text} from '@astryxdesign/core/Text';
import {Token} from '@astryxdesign/core/Token';
import {Typeahead} from '@astryxdesign/core/Typeahead';
import type {SearchableItem} from '@astryxdesign/core/Typeahead';
import {useToast} from '@astryxdesign/core/Toast';
import {useMediaQuery} from '@astryxdesign/core/hooks';
import {
  ArrowDownTrayIcon,
  ArrowPathIcon,
  CheckBadgeIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  DocumentArrowUpIcon,
  SparklesIcon,
} from '@heroicons/react/24/outline';
import {POOL} from '../data/catalog';
import {DB_SIZE, dishInfo, searchDishes} from '../data/dishdb';
import {
  DIETS,
  DIET_NOTE,
  MEALS,
  SLOT_KEYS,
  SLOT_LABEL,
  addDays,
  autoGenerate,
  dayLabel,
  dayNutri,
  dietMeal,
  dishesOf,
  filledCount,
  fromIso,
  mealCost,
  mealNutri,
  missingRecipes,
  r0,
  recommend,
  servingsPerDay,
  slotOfKey,
  won,
  type Diet,
  type Meal,
  type MealPlan,
  type SlotKey,
  type WeekPlan,
} from '../data/plan';
import {applyImport, exportWeek, readMenuFile, sampleFile, type ImportResult} from '../excel';
import {useStore} from '../store';
import {Meter, PageHeader, SLOT_BADGE} from '../ui';

const fmtRange = (w: WeekPlan) => {
  const s = fromIso(w.start);
  return `${dayLabel(s)} – ${dayLabel(addDays(s, 6))}`;
};

export function BoardPage() {
  const {week, setWeek, shiftWeek, targets, go} = useStore();
  const showToast = useToast();
  const isNarrow = useMediaQuery('(max-width: 760px)', false);
  const [diet, setDiet] = useState<Diet>('일반식');
  const [edit, setEdit] = useState<{day: number; meal: Meal} | null>(null);
  const [autoOpen, setAutoOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [mobileDay, setMobileDay] = useState('0');
  const start = fromIso(week.start);
  const filled = filledCount(week);
  const avg = useMemo(() => {
    const days = week.days.filter(d => MEALS.some(m => dishesOf(d[m]).length));
    if (!days.length) return null;
    const sum = days.map(d => dayNutri(d, diet)).reduce((a, n) => ({kcal: a.kcal + n.kcal, na: a.na + n.na, pro: a.pro + n.pro}), {kcal: 0, na: 0, pro: 0});
    return {kcal: sum.kcal / days.length, na: sum.na / days.length, pro: sum.pro / days.length};
  }, [week, diet]);

  const update = (w: WeekPlan) => setWeek({...w, confirmedAt: undefined});
  const days = isNarrow ? [Number(mobileDay)] : [0, 1, 2, 3, 4, 5, 6];

  return (
    <VStack gap={6}>
      <PageHeader
        eyebrow="식단 작성"
        title={fmtRange(week)}
        desc={
          filled
            ? `${filled}/21끼 작성 · 하루 평균 ${r0(avg?.kcal ?? 0)}kcal · 단백질 ${r0(avg?.pro ?? 0)}g · 나트륨 ${r0(avg?.na ?? 0)}mg`
            : '아직 비어 있어요. 엑셀로 가져오거나 자동 작성으로 채워 보세요.'
        }
        actions={
          <>
            <Button label="이전 주" variant="secondary" icon={<Icon icon={ChevronLeftIcon} />} isIconOnly onClick={() => shiftWeek(-1)} />
            <Button label="다음 주" variant="secondary" icon={<Icon icon={ChevronRightIcon} />} isIconOnly onClick={() => shiftWeek(1)} />
          </>
        }
      />

      <HStack gap={2} wrap="wrap" vAlign="center">
        <Button label="엑셀 가져오기" variant="secondary" icon={<Icon icon={DocumentArrowUpIcon} />} onClick={() => setImportOpen(true)} />
        <Button label="자동 작성" variant="secondary" icon={<Icon icon={SparklesIcon} />} onClick={() => setAutoOpen(true)} />
        <Button label="엑셀로 받기" variant="secondary" icon={<Icon icon={ArrowDownTrayIcon} />} isDisabled={!filled} onClick={() => exportWeek(week, `식단표_${week.start}.xlsx`)} />
        <StackItem size="fill" />
        {week.confirmedAt ? (
          <Button variant="primary" label="발주 품목 보기" icon={<Icon icon={CheckBadgeIcon} />} onClick={() => go('orders')} />
        ) : (
          <Button variant="primary" label="식단 확정하기" icon={<Icon icon={CheckBadgeIcon} />} isDisabled={!filled} onClick={() => setConfirmOpen(true)} />
        )}
      </HStack>

      {week.confirmedAt && (
        <Banner status="success" title={`${week.confirmedAt}에 확정한 식단이에요`} description="메뉴를 고치면 확정이 풀리고, 다시 확정하면 발주 품목이 새로 계산돼요." />
      )}

      <HStack gap={3} vAlign="center" wrap="wrap">
        <SegmentedControl label="식종 보기" value={diet} onChange={v => setDiet(v as Diet)} layout={isNarrow ? "fill" : "hug"}>
          {DIETS.map(d => (
            <SegmentedControlItem key={d} value={d} label={d} />
          ))}
        </SegmentedControl>
        <Text type="body" color="secondary">
          {diet === '일반식' ? '끼니를 누르면 메뉴를 고치고 추천 세트를 볼 수 있어요.' : `${DIET_NOTE[diet]} — 바뀌는 메뉴는 ↺ 표시`}
        </Text>
      </HStack>

      {isNarrow && (
        <SegmentedControl label="요일" value={mobileDay} onChange={setMobileDay} layout="fill" size="sm">
          {week.days.map((_, i) => (
            <SegmentedControlItem key={i} value={String(i)} label={dayLabel(addDays(start, i)).slice(-2, -1)} />
          ))}
        </SegmentedControl>
      )}

      <Grid columns={isNarrow ? 1 : 7} gap={2}>
        {days.map(i => {
          const d = week.days[i];
          const dn = dayNutri(d, diet, i);
          const has = MEALS.some(m => dishesOf(d[m]).length);
          const kcalOk = Math.abs(dn.kcal / targets.dayKcal - 1) <= 0.12;
          const naOk = dn.na <= targets.dayNa;
          return (
            <VStack key={i} gap={2}>
              <VStack gap={0.5} padding={1}>
                <Text type="body" weight="bold">
                  {dayLabel(addDays(start, i))}
                </Text>
                {has ? (
                  <VStack gap={0}>
                    <HStack gap={1} vAlign="center">
                      <StatusDot variant={kcalOk ? "success" : "warning"} label={kcalOk ? "열량 기준 안" : "열량 확인"} />
                      <Text type="supporting" color="secondary">{r0(dn.kcal)}kcal</Text>
                    </HStack>
                    <HStack gap={1} vAlign="center">
                      <StatusDot variant={naOk ? "success" : "error"} label={naOk ? "나트륨 기준 안" : "나트륨 초과"} />
                      <Text type="supporting" color="secondary">Na {r0(dn.na)}mg</Text>
                    </HStack>
                    </VStack>
                ) : (
                  <Text type="supporting" color="secondary">
                    비어 있음
                  </Text>
                )}
              </VStack>
              {MEALS.map(m => {
                const base = d[m];
                const shown = dietMeal(base, diet, i);
                const names = dishesOf(shown);
                const orig = new Set(dishesOf(base));
                const n = mealNutri(shown, diet);
                return (
                  <ClickableCard key={m} label={`${dayLabel(addDays(start, i))} ${m} 고치기`} padding={3} elevation="low" onClick={() => setEdit({day: i, meal: m})}>
                    <VStack gap={1.5}>
                      <HStack hAlign="between" vAlign="center">
                        <Badge variant={m === '조식' ? 'yellow' : m === '중식' ? 'green' : 'blue'} label={m} />
                        {names.length > 0 && (
                          <Text type="supporting" color="secondary">
                            {r0(n.kcal)}
                          </Text>
                        )}
                      </HStack>
                      {names.length ? (
                        <VStack gap={0.5}>
                          {names.map((x, k) => (
                            <Text key={k} type="supporting" weight={orig.has(x) ? undefined : 'semibold'} color={orig.has(x) ? (dishInfo(x).source === '없음' ? 'secondary' : 'primary') : 'accent'}>
                              {x}
                              {orig.has(x) ? '' : ' ↺'}
                            </Text>
                          ))}
                        </VStack>
                      ) : (
                        <Text type="supporting" color="secondary">
                          + 메뉴 넣기
                        </Text>
                      )}
                    </VStack>
                  </ClickableCard>
                );
              })}
            </VStack>
          );
        })}
      </Grid>
      <Text type="supporting" color="secondary">
        영양가: 식약처 음식 영양성분DB({r0(DB_SIZE)}개 음식, 공공데이터포털) × 1인 기본 제공량. 과일·유제품은 참고값. 회색 글씨는 DB에 없는 메뉴예요.
      </Text>

      {edit && (
        <MealEditor
          dayIdx={edit.day}
          meal={edit.meal}
          onClose={() => setEdit(null)}
          onChange={mp => {
            const days = week.days.map((d, i) => (i === edit.day ? {...d, [edit.meal]: mp} : d));
            update({...week, days});
          }}
        />
      )}
      <AutoDialog
        isOpen={autoOpen}
        onClose={() => setAutoOpen(false)}
        onDone={(n: number) => showToast({body: `${n}끼를 자동으로 채웠어요. 마음에 안 드는 끼니는 눌러서 바꾸세요.`, uniqueID: 'auto'})}
      />
      <ImportDialog isOpen={importOpen} onClose={() => setImportOpen(false)} />
      <ConfirmDialog isOpen={confirmOpen} onClose={() => setConfirmOpen(false)} />
    </VStack>
  );
}

// ---------------------------------------------------------------------------
// 끼니 편집 (오른쪽 서랍)
// ---------------------------------------------------------------------------

function DishPicker({slotKey, value, onChange}: {slotKey: SlotKey; value?: string; onChange: (v?: string) => void}) {
  const slot = slotOfKey(slotKey);
  const source = useMemo(
    () => ({
      search: (q: string): SearchableItem[] => searchDishes(q, q ? undefined : slot, 30).map(h => ({id: h.id, label: h.label})),
      bootstrap: (): SearchableItem[] => searchDishes("", slot, 30).map(h => ({id: h.id, label: h.label})),
    }),
    [slot],
  );
  const item: SearchableItem | null = value ? {id: value, label: value} : null;
  return (
    <HStack gap={3} vAlign="center">
      <StackItem>
        <VStack width={64}>
          <Badge variant={SLOT_BADGE[slot]} label={SLOT_LABEL[slotKey]} />
        </VStack>
      </StackItem>
      <StackItem size="fill">
        <Typeahead
          label={`${SLOT_LABEL[slotKey]} 메뉴`}
          isLabelHidden
          placeholder={`${SLOT_LABEL[slotKey]} 검색 (예: ${slot === '국' ? '미역국' : slot === '주찬' ? '제육' : slot === '부찬' ? '나물' : slot === '김치' ? '김치' : slot === '후식' ? '요구르트' : '밥'})`}
          searchSource={source}
          hasEntriesOnFocus
          debounceMs={0}
          maxMenuItems={12}
          value={item}
          onChange={x => onChange(x?.id)}
          emptySearchText="영양DB에 없어요. 그대로 쓰려면 엑셀로 가져오세요."
          renderItem={x => {
            const info = dishInfo(x.id);
            return (
              <HStack gap={2} vAlign="center" hAlign="between" width="100%">
                <VStack gap={0}>
                  <Text type="body">{x.label}</Text>
                  <Text type="supporting" color="secondary">
                    {info.cat ?? info.slot} · {info.portion}g · {r0(info.n.kcal)}kcal · Na {r0(info.n.na)}mg
                  </Text>
                </VStack>
                {info.hasRecipe ? <Badge variant="green" label="레시피" /> : <Badge variant="neutral" label="영양DB" />}
              </HStack>
            );
          }}
        />
      </StackItem>
    </HStack>
  );
}

function MealEditor({dayIdx, meal, onClose, onChange}: {dayIdx: number; meal: Meal; onClose: () => void; onChange: (m: MealPlan) => void}) {
  const {week, targets} = useStore();
  const [seed, setSeed] = useState(1);
  const [keep, setKeep] = useState(false);
  const mp = week.days[dayIdx][meal];
  const n = mealNutri(mp);
  const cost = mealCost(mp);
  const kT = (targets.dayKcal - 150) / 3 + (meal === '중식' ? 50 : 0);
  const keepPart: MealPlan = keep ? Object.fromEntries(SLOT_KEYS.filter(k => mp[k]).map(k => [k, mp[k]])) : {};
  const recs = useMemo(() => recommend(week, dayIdx, meal, targets, seed, keepPart), [week, dayIdx, meal, targets, seed, keep]); // eslint-disable-line react-hooks/exhaustive-deps
  const title = `${dayLabel(addDays(fromIso(week.start), dayIdx))} ${meal}`;
  const kcalTotal = n.carb * 4 + n.pro * 4 + n.fat * 9 || 1;

  return (
    <Drawer isOpen onOpenChange={o => !o && onClose()} label={title} width={600} purpose="form" experimental={{isFullWidthOnMobile: true}}>
      <Layout
        header={<DrawerHeader title={title} subtitle="일반식 기준 · 칸에 메뉴 이름을 치면 영양DB에서 찾아줘요" onOpenChange={o => !o && onClose()} hasDivider />}
        content={
          <LayoutContent>
            <VStack gap={6}>
              <VStack gap={2}>
                {SLOT_KEYS.map(k => (
                  <DishPicker key={k} slotKey={k} value={mp[k]} onChange={v => onChange({...mp, [k]: v})} />
                ))}
                {(mp.extra ?? []).length > 0 && (
                  <HStack gap={1} wrap="wrap" vAlign="center">
                    <Text type="supporting" color="secondary">
                      그 외:
                    </Text>
                    {mp.extra!.map(x => (
                      <Token key={x} label={x} onRemove={() => onChange({...mp, extra: mp.extra!.filter(e => e !== x)})} />
                    ))}
                  </HStack>
                )}
              </VStack>

              <Card variant="muted" padding={4}>
                <VStack gap={3}>
                  <HStack hAlign="between" vAlign="center">
                    <Text weight="semibold">이 끼니 영양</Text>
                    <Text type="supporting" color="secondary">
                      탄 {r0(((n.carb * 4) / kcalTotal) * 100)}% · 단 {r0(((n.pro * 4) / kcalTotal) * 100)}% · 지 {r0(((n.fat * 9) / kcalTotal) * 100)}% · 재료비 {won(cost)}
                    </Text>
                  </HStack>
                  <Meter label="열량" value={n.kcal} target={kT} unit="kcal" mode="near" />
                  <Meter label="단백질" value={n.pro} target={targets.dayPro / 3} unit="g" mode="min" />
                  <Meter label="나트륨" value={n.na} target={targets.dayNa / 3} unit="mg" mode="max" />
                </VStack>
              </Card>

              <VStack gap={3}>
                <HStack hAlign="between" vAlign="center" wrap="wrap" gap={2}>
                  <Heading level={4}>추천 세트</Heading>
                  <HStack gap={2} vAlign="center">
                    <CheckboxInput label="고른 메뉴는 두고 나머지만" value={keep} onChange={setKeep} />
                    <Button label="다른 추천" size="sm" variant="ghost" icon={<Icon icon={ArrowPathIcon} />} onClick={() => setSeed(s => s + 1)} />
                  </HStack>
                </HStack>
                <Text type="supporting" color="secondary">
                  레시피가 있는 {POOL.length}개 메뉴에서 열량·단백질·나트륨·재료비와 이번 주 겹침을 따져 골랐어요.
                </Text>
                {recs.map((c, i) => (
                  <Card key={i} padding={4} elevation="low">
                    <VStack gap={2}>
                      <HStack hAlign="between" vAlign="center">
                        <Text weight="semibold">추천 {i + 1}</Text>
                        <Button variant="primary" label="이 세트로" size="sm" onClick={() => onChange(c.meal)} />
                      </HStack>
                      <Text type="large">{dishesOf(c.meal).join(' · ')}</Text>
                      <HStack gap={1} wrap="wrap">
                        {c.reasons.map(r => (
                          <Token key={r} label={r} size="sm" color="green" />
                        ))}
                      </HStack>
                      <Text type="supporting" color="secondary">
                        {r0(c.n.kcal)}kcal · 단백질 {r0(c.n.pro)}g · 나트륨 {r0(c.n.na)}mg · 1인 재료비 {won(c.cost)}
                      </Text>
                    </VStack>
                  </Card>
                ))}
              </VStack>
            </VStack>
          </LayoutContent>
        }
        footer={
          <LayoutFooter>
            <HStack gap={2} hAlign="between">
              <Button label="끼니 비우기" variant="ghost" onClick={() => onChange({})} />
              <Button variant="primary" label="완료" onClick={onClose} />
            </HStack>
          </LayoutFooter>
        }
      />
    </Drawer>
  );
}

// ---------------------------------------------------------------------------
// 자동 작성
// ---------------------------------------------------------------------------

function AutoDialog({isOpen, onClose, onDone}: {isOpen: boolean; onClose: () => void; onDone: (n: number) => void}) {
  const {week, setWeek, targets, setTargets} = useStore();
  const [scope, setScope] = useState('empty');
  const [t, setT] = useState(targets);
  const [seed, setSeed] = useState(7);
  const empty = 21 - filledCount(week);
  return (
    <Dialog isOpen={isOpen} onOpenChange={o => !o && onClose()} width={560} purpose="form">
      <Layout
        header={<DialogHeader title="식단 자동 작성" subtitle="기준을 정하면 한 주를 한 번에 채워요" onOpenChange={o => !o && onClose()} />}
        content={
          <LayoutContent>
            <VStack gap={4}>
              <SegmentedControl label="범위" value={scope} onChange={setScope} layout="fill">
                <SegmentedControlItem value="empty" label={`빈 끼니만 (${empty})`} />
                <SegmentedControlItem value="all" label="이번 주 전부 새로" />
              </SegmentedControl>
              <Grid columns={{minWidth: 200, max: 2, repeat: 'fit'}} gap={3}>
                <NumberInput label="하루 열량 목표" value={t.dayKcal} onChange={v => setT({...t, dayKcal: v})} units="kcal" step={50} />
                <NumberInput label="하루 단백질 최소" value={t.dayPro} onChange={v => setT({...t, dayPro: v})} units="g" />
                <NumberInput label="하루 나트륨 상한" value={t.dayNa} onChange={v => setT({...t, dayNa: v})} units="mg" step={100} />
                <NumberInput label="1식 재료비 상한" value={t.mealBudget} onChange={v => setT({...t, mealBudget: v})} units="원" step={100} />
                <NumberInput label="같은 메뉴 피하는 기간" value={t.avoidDays} onChange={v => setT({...t, avoidDays: v})} units="일" min={1} max={6} isIntegerOnly />
              </Grid>
              <List>
                <ListItem label="조식은 가볍게" description="달걀·두부·생선 주찬 위주, 후식 없음" />
                <ListItem label="중식엔 후식" description="과일·요구르트 중 하나" />
                <ListItem label="한 끼 안에서 조리법·주재료가 겹치지 않게" description="볶음+볶음, 돼지+돼지 피하기, 채소 반찬 하나 이상" />
              </List>
            </VStack>
          </LayoutContent>
        }
        footer={
          <LayoutFooter>
            <HStack gap={2} hAlign="end">
              <Button label="취소" variant="secondary" onClick={onClose} />
              <Button
                variant="primary"
                label="만들기"
                icon={<Icon icon={SparklesIcon} />}
                onClick={() => {
                  setTargets(t);
                  const before = filledCount(week);
                  const next = autoGenerate(week, t, seed, scope === 'empty');
                  setSeed(s => s + 1);
                  setWeek(next);
                  onDone(scope === 'empty' ? 21 - before : 21);
                  onClose();
                }}
              />
            </HStack>
          </LayoutFooter>
        }
      />
    </Dialog>
  );
}

// ---------------------------------------------------------------------------
// 엑셀 가져오기
// ---------------------------------------------------------------------------

function ImportDialog({isOpen, onClose}: {isOpen: boolean; onClose: () => void}) {
  const {week, setWeek} = useStore();
  const showToast = useToast();
  const [file, setFile] = useState<File | null>(null);
  const [res, setRes] = useState<ImportResult | null>(null);
  const [err, setErr] = useState('');
  const [useSug, setUseSug] = useState(true);
  const all = res?.meals.flatMap(m => m.dishes) ?? [];
  const count = (k: string) => all.filter(d => d.kind === k).length;
  const odd = [...new Map(all.filter(d => d.kind === 'similar' || d.kind === 'new').map(d => [d.raw, d])).values()];

  const pick = async (f: File | File[] | null) => {
    const one = Array.isArray(f) ? f[0] : f;
    setFile(one ?? null);
    setRes(null);
    setErr('');
    if (!one) return;
    try {
      setRes(await readMenuFile(one, week.start));
    } catch (e) {
      setErr(e instanceof Error ? e.message : '파일을 읽지 못했어요');
    }
  };
  const close = () => {
    setFile(null);
    setRes(null);
    setErr('');
    onClose();
  };

  return (
    <Dialog isOpen={isOpen} onOpenChange={o => !o && close()} width={640} purpose="form">
      <Layout
        header={<DialogHeader title="엑셀 식단표 가져오기" subtitle={`${fmtRange(week)} 주에 넣어요 · 파일은 이 PC 밖으로 나가지 않아요`} onOpenChange={o => !o && close()} />}
        content={
          <LayoutContent>
            <VStack gap={4}>
              <FileInput label="식단표 파일" mode="dropzone" accept=".xlsx,.xls,.csv" value={file} onChange={pick} placeholder="엑셀 파일을 끌어다 놓거나 눌러서 고르기" description="날짜가 가로로 놓인 달력형, 또는 날짜·끼니 열이 있는 세로형 둘 다 읽어요. 한 칸에 메뉴 여러 개(줄바꿈)도 돼요." />
              <HStack gap={2} vAlign="center">
                <Button label="예시 식단표 받기" size="sm" variant="ghost" icon={<Icon icon={ArrowDownTrayIcon} />} onClick={() => sampleFile(week.start)} />
                <Text type="supporting" color="secondary">
                  받아서 그대로 올려 보면 어떻게 들어가는지 볼 수 있어요.
                </Text>
              </HStack>
              {err && <Banner status="error" title="읽지 못했어요" description={err} />}
              {res && (
                <VStack gap={3}>
                  <Banner status="success" title={`${res.format}으로 읽었어요 · ${res.meals.length}끼 · 메뉴 ${all.length}개`} description={`시트: ${res.sheet}`} />
                  <Grid columns={{minWidth: 120, max: 4, repeat: 'fit'}} gap={2}>
                    <Card variant="green" padding={3}>
                      <VStack gap={0}>
                        <Text type="supporting">레시피 있음</Text>
                        <Text type="display-3" weight="bold">{count("pool")}</Text>
                      </VStack>
                      </Card>
                    <Card variant="blue" padding={3}>
                      <VStack gap={0}>
                        <Text type="supporting">영양DB에서 찾음</Text>
                        <Text type="display-3" weight="bold">{count("db")}</Text>
                      </VStack>
                      </Card>
                    <Card variant="yellow" padding={3}>
                      <VStack gap={0}>
                        <Text type="supporting">비슷한 이름</Text>
                        <Text type="display-3" weight="bold">{count("similar")}</Text>
                      </VStack>
                      </Card>
                    <Card variant="muted" padding={3}>
                      <VStack gap={0}>
                        <Text type="supporting">새 메뉴</Text>
                        <Text type="display-3" weight="bold">{count("new")}</Text>
                      </VStack>
                      </Card>
                  </Grid>
                  {odd.length > 0 && (
                    <List>
                      {odd.map(d => (
                        <ListItem
                          key={d.raw}
                          label={d.raw}
                          description={d.kind === 'similar' ? `비슷한 메뉴: ${d.suggestion}` : '영양DB에 없어요 — 레시피·영양을 나중에 넣을 수 있어요'}
                          startContent={<StatusDot variant={d.kind === 'similar' ? 'warning' : 'neutral'} label={d.kind} />}
                        />
                      ))}
                    </List>
                  )}
                  {count('similar') > 0 && <CheckboxInput label="비슷한 이름은 찾은 메뉴로 바꿔 넣기" value={useSug} onChange={setUseSug} />}
                </VStack>
              )}
            </VStack>
          </LayoutContent>
        }
        footer={
          <LayoutFooter>
            <HStack gap={2} hAlign="end">
              <Button label="취소" variant="secondary" onClick={close} />
              <Button
                variant="primary"
                label="이 주 식단에 넣기"
                isDisabled={!res || !res.meals.length}
                onClick={() => {
                  setWeek(applyImport(week, res!, useSug));
                  showToast({body: `${res!.meals.length}끼를 가져왔어요.`, uniqueID: 'imp'});
                  close();
                }}
              />
            </HStack>
          </LayoutFooter>
        }
      />
    </Dialog>
  );
}

// ---------------------------------------------------------------------------
// 확정
// ---------------------------------------------------------------------------

function ConfirmDialog({isOpen, onClose}: {isOpen: boolean; onClose: () => void}) {
  const {week, setWeek, servings, targets, go} = useStore();
  const filled = filledCount(week);
  const missing = missingRecipes(week);
  const off = week.days.filter(d => MEALS.some(m => dishesOf(d[m]).length)).filter(d => {
    const n = dayNutri(d);
    return n.na > targets.dayNa || Math.abs(n.kcal / targets.dayKcal - 1) > 0.12;
  }).length;
  const now = new Date();
  const stamp = `${now.getMonth() + 1}/${now.getDate()} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  return (
    <Dialog isOpen={isOpen} onOpenChange={o => !o && onClose()} width={520} purpose="form">
      <Layout
        header={<DialogHeader title="식단 확정하기" subtitle={fmtRange(week)} onOpenChange={o => !o && onClose()} />}
        content={
          <LayoutContent>
            <VStack gap={3}>
              <Text>확정하면 식단 × 식수 × 레시피로 발주할 품목을 바로 계산해요.</Text>
              <List>
                <ListItem label={`작성한 끼니 ${filled}/21`} startContent={<StatusDot variant={filled === 21 ? 'success' : 'warning'} label="끼니" />} description={filled === 21 ? '모두 채웠어요' : '빈 끼니는 발주에서 빠져요'} />
                <ListItem
                  label={`하루 식수 ${servingsPerDay(servings)}식`}
                  startContent={<StatusDot variant="success" label="식수" />}
                  description={`일반식 ${servings.일반식.중식} · 당뇨식 ${servings.당뇨식.중식} · 저염식 ${servings.저염식.중식} · 죽식 ${servings.죽식.중식} (중식 기준)`}
                />
                <ListItem
                  label={missing.length ? `레시피 없는 메뉴 ${missing.length}개` : '모든 메뉴에 레시피가 있어요'}
                  startContent={<StatusDot variant={missing.length ? 'warning' : 'success'} label="레시피" />}
                  description={missing.length ? `${missing.slice(0, 5).join(', ')}${missing.length > 5 ? ' …' : ''} — 발주량 계산에서 빠져요` : '발주량을 모두 계산할 수 있어요'}
                />
                <ListItem label={off ? `영양 기준 벗어난 날 ${off}일` : '영양 기준 안이에요'} startContent={<StatusDot variant={off ? 'warning' : 'success'} label="영양" />} description={`하루 ${r0(targets.dayKcal)}kcal ±12%, 나트륨 ${r0(targets.dayNa)}mg 이하`} />
              </List>
            </VStack>
          </LayoutContent>
        }
        footer={
          <LayoutFooter>
            <HStack gap={2} hAlign="end">
              <Button label="더 고치기" variant="secondary" onClick={onClose} />
              <Button
                variant="primary"
                label="확정하고 발주 품목 보기"
                icon={<Icon icon={CheckBadgeIcon} />}
                onClick={() => {
                  setWeek({...week, confirmedAt: stamp});
                  onClose();
                  go('orders');
                }}
              />
            </HStack>
          </LayoutFooter>
        }
      />
    </Dialog>
  );
}
