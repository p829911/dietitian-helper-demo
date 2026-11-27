import {useMemo, useState} from 'react';
import {AppShell} from '@astryxdesign/core/AppShell';
import {TopNav} from '@astryxdesign/core/TopNav';
import {SideNav, SideNavHeading, SideNavItem, SideNavSection} from '@astryxdesign/core/SideNav';
import {MetadataList, MetadataListItem} from '@astryxdesign/core/MetadataList';
import {ClickableCard} from '@astryxdesign/core/ClickableCard';
import {TabList, Tab} from '@astryxdesign/core/TabList';
import {StatusDot} from '@astryxdesign/core/StatusDot';
import {Stepper, Step} from '@astryxdesign/core/Stepper';
import {ProgressBar} from '@astryxdesign/core/ProgressBar';
import {HStack, VStack, StackItem} from '@astryxdesign/core/Stack';
import {Heading, Text} from '@astryxdesign/core/Text';
import {Card} from '@astryxdesign/core/Card';
import {Button} from '@astryxdesign/core/Button';
import {Badge} from '@astryxdesign/core/Badge';
import {Banner} from '@astryxdesign/core/Banner';
import {Grid} from '@astryxdesign/core/Grid';
import {List, ListItem} from '@astryxdesign/core/List';
import {Table} from '@astryxdesign/core/Table';
import type {TableColumn} from '@astryxdesign/core/Table';
import {Icon} from '@astryxdesign/core/Icon';
import {NumberInput} from '@astryxdesign/core/NumberInput';
import {Selector} from '@astryxdesign/core/Selector';
import {CheckboxInput} from '@astryxdesign/core/CheckboxInput';
import {TextInput} from '@astryxdesign/core/TextInput';
import {SegmentedControl, SegmentedControlItem} from '@astryxdesign/core/SegmentedControl';
import {useToast} from '@astryxdesign/core/Toast';
import {useMediaQuery} from '@astryxdesign/core/hooks';
import {Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis} from 'recharts';
import {
  ArrowDownTrayIcon,
  BeakerIcon,
  CalculatorIcon,
  CalendarDaysIcon,
  ClipboardDocumentCheckIcon,
  ClipboardDocumentListIcon,
  Cog6ToothIcon,
  DocumentArrowUpIcon,
  HomeIcon,
  PrinterIcon,
  ArchiveBoxIcon,
  ShoppingCartIcon,
  UserGroupIcon,
  BookOpenIcon,
  ChatBubbleLeftEllipsisIcon,
} from '@heroicons/react/24/outline';
import {
  DAYS,
  DEFAULT_SERVINGS,
  DEFAULT_STOCK,
  DELIVERY_LABELS,
  DIETS,
  DIET_LIMITS,
  DIET_NOTE,
  INGREDIENTS,
  ING,
  MEALS,
  MENU,
  RECIPES,
  VENDORS,
  buildOrder,
  dishFor,
  dishesFor,
  manwon,
  servingsPerDay,
  unitText,
  vendorOf,
  weight,
  won,
  type Diet,
  type OrderLine,
  type Servings,
  type Stock,
  type VendorId,
} from './data';

type Page = 'home' | 'menu' | 'servings' | 'recipes' | 'order' | 'inspect' | 'stock' | 'import' | 'calc' | 'settings';
type Go = (p: Page) => void;
type Sel = {vendor: VendorId; delivery: number | 'all'};

const C = {
  blue: 'var(--color-data-categorical-blue)',
  grid: 'var(--color-border)',
  tick: 'var(--color-text-secondary)',
};
const tick = {fontSize: 'var(--font-size-sm)', fill: C.tick};

// ---------------------------------------------------------------------------
// 공용
// ---------------------------------------------------------------------------

function PageTitle({title, desc, tag}: {title: string; desc: string; tag?: string}) {
  return (
    <VStack gap={1}>
      <HStack gap={2} vAlign="center">
        <Heading level={2}>{title}</Heading>
        {tag && <Badge variant="purple" label={tag} />}
      </HStack>
      <Text type="large" color="secondary">
        {desc}
      </Text>
    </VStack>
  );
}

function StatTile({label, value, hint, tone}: {label: string; value: string; hint: string; tone: 'blue' | 'green' | 'orange' | 'purple'}) {
  const isNarrow = useMediaQuery('(max-width: 600px)', false);
  return (
    <Card variant={tone} padding={5}>
      <VStack gap={1}>
        <Text type="body" color="secondary">
          {label}
        </Text>
        <Text type={isNarrow ? 'display-3' : 'display-2'} weight="semibold">
          {value}
        </Text>
        <Text type="supporting" color="secondary">
          {hint}
        </Text>
      </VStack>
    </Card>
  );
}

function download(filename: string, rows: (string | number)[][]) {
  const csv = rows.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\r\n');
  const blob = new Blob(['\uFEFF' + csv], {type: 'text/csv;charset=utf-8'});
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  URL.revokeObjectURL(a.href);
}

const linesFor = (order: OrderLine[], sel: Sel) =>
  order.filter(l => l.vendor === sel.vendor && (sel.delivery === 'all' || l.delivery === sel.delivery));

// 같은 품목을 여러 날 합칠 때
function mergeLines(lines: OrderLine[]): OrderLine[] {
  const m = new Map<string, OrderLine>();
  lines.forEach(l => {
    const p = m.get(l.ing.id);
    if (!p) m.set(l.ing.id, {...l, key: l.ing.id});
    else m.set(l.ing.id, {...p, netG: p.netG + l.netG, grossG: p.grossG + l.grossG, stockUsedG: p.stockUsedG + l.stockUsedG, units: p.units + l.units, amount: p.amount + l.amount});
  });
  return [...m.values()];
}

const deliveriesOf = (order: OrderLine[], v: VendorId) => [...new Set(order.filter(l => l.vendor === v).map(l => l.delivery))].sort((a, b) => a - b);

// ---------------------------------------------------------------------------
// 오늘
// ---------------------------------------------------------------------------

function HomePage({order, servings, go, openOrder}: {order: OrderLine[]; servings: Servings; go: Go; openOrder: (s: Sel) => void}) {
  const perDay = servingsPerDay(servings);
  const total = order.reduce((a, l) => a + l.amount, 0);
  const items = new Set(order.filter(l => l.units > 0).map(l => l.ing.id)).size;
  const perMeal = total / (perDay * 7);
  const weekly = order.filter(l => l.vendor === 'food' && l.units > 0);
  const tomorrow = order.filter(l => l.delivery === 1 && l.units > 0);
  const byVendor = VENDORS.map(v => ({name: v.name, 금액: Math.round(order.filter(l => l.vendor === v.id).reduce((a, l) => a + l.amount, 0) / 10000)}));

  return (
    <VStack gap={8}>
      <VStack gap={1}>
        <Text type="body" color="secondary">
          11월 27일 금요일 · 다음 주 식단(11/30~12/6) 기준
        </Text>
        <Heading level={1}>영양사님, 오늘 할 일은 3가지예요</Heading>
        <Text type="large" color="secondary">
          ◇◇식품 주간 발주가 오늘 15시 마감이에요. 다음 주 식수만 확인하면 발주서가 자동으로 만들어져 있어요.
        </Text>
      </VStack>

      <Grid columns={{minWidth: 150, max: 4, repeat: 'fit'}} gap={4}>
        <StatTile tone="blue" label="다음 주 하루 식수" value={`${perDay}식`} hint={`하루 평균 · 치료식 ${perDay - MEALS.reduce((a, m) => a + servings['일반식'][m], 0)}식 포함`} />
        <StatTile tone="green" label="발주할 품목" value={`${items}가지`} hint="업체 4곳 · 재고 뺀 양" />
        <StatTile tone="orange" label="다음 주 재료비" value={manwon(total)} hint="예시 단가 기준" />
        <StatTile tone="purple" label="1식 재료비" value={won(perMeal)} hint="재료비 ÷ 총 식수" />
      </Grid>

      <HStack gap={6} vAlign="start" wrap="wrap">
        <StackItem size="fill">
          <VStack gap={4}>
            <Heading level={3}>먼저 할 일</Heading>
            <ClickableCard elevation="low" onClick={() => openOrder({vendor: 'food', delivery: 0})} label="◇◇식품 주간 발주">
              <VStack gap={2}>
                <HStack gap={2} vAlign="center">
                  <Badge variant="error" label="오늘 15:00 마감" />
                  <Badge variant="neutral" label="주 1회" />
                </HStack>
                <Text type="large" weight="semibold">
                  ◇◇식품 주간 발주 — 쌀·양념·김치·가공품
                </Text>
                <Text type="body" color="secondary">
                  {weekly.length}품목 · {won(weekly.reduce((a, l) => a + l.amount, 0))} · 11/28 (토) 납품. 재고 있는 품목은 이미 뺐어요.
                </Text>
              </VStack>
            </ClickableCard>
            <ClickableCard elevation="low" onClick={() => go('servings')} label="다음 주 식수 확인">
              <VStack gap={2}>
                <HStack gap={2} vAlign="center">
                  <Badge variant="warning" label="확인 필요" />
                </HStack>
                <Text type="large" weight="semibold">
                  다음 주 식수 확인 — 식종별 인원만
                </Text>
                <Text type="body" color="secondary">
                  일반식·당뇨식·저염식·죽식 끼니별 인원. 바꾸면 발주량이 바로 다시 계산돼요.
                </Text>
              </VStack>
            </ClickableCard>
            <ClickableCard elevation="low" onClick={() => openOrder({vendor: 'farm', delivery: 1})} label="내일 마감 발주">
              <VStack gap={2}>
                <HStack gap={2} vAlign="center">
                  <Badge variant="warning" label="내일 15:00 마감" />
                </HStack>
                <Text type="large" weight="semibold">
                  11/29 (일) 납품분 — 농산·축산·수산
                </Text>
                <Text type="body" color="secondary">
                  월요일 식단 재료 {tomorrow.length}품목 · {won(tomorrow.reduce((a, l) => a + l.amount, 0))}
                </Text>
              </VStack>
            </ClickableCard>
          </VStack>
        </StackItem>

        <VStack gap={4} width={340}>
          <Card>
            <VStack gap={3}>
              <Heading level={4}>업체별 다음 주 금액 (만 원)</Heading>
              <ResponsiveContainer width="100%" height={180}>
                <BarChart data={byVendor} margin={{top: 8, right: 8, left: -16, bottom: 0}}>
                  <CartesianGrid stroke={C.grid} vertical={false} />
                  <XAxis dataKey="name" tick={tick} axisLine={false} tickLine={false} />
                  <YAxis tick={tick} axisLine={false} tickLine={false} />
                  <Tooltip />
                  <Bar dataKey="금액" fill={C.blue} radius={[4, 4, 0, 0]} isAnimationActive={false} />
                </BarChart>
              </ResponsiveContainer>
            </VStack>
          </Card>
          <Card>
            <VStack gap={3}>
              <Heading level={4}>납품 일정</Heading>
              <List>
                {VENDORS.map(v => (
                  <ListItem
                    key={v.id}
                    label={v.name}
                    description={`${v.items} · ${v.rule}`}
                    startContent={<StatusDot variant={v.mode === 'weekly' ? 'warning' : 'success'} label={v.mode === 'weekly' ? '주 1회' : '매일'} />}
                  />
                ))}
              </List>
            </VStack>
          </Card>
        </VStack>
      </HStack>
    </VStack>
  );
}

// ---------------------------------------------------------------------------
// 식단표
// ---------------------------------------------------------------------------

function MenuPage() {
  const [diet, setDiet] = useState<Diet>('일반식');
  const rows = DAYS.map((d, i) => ({id: d, day: d, meals: MENU[i]}));
  const mealCol = (mi: number): TableColumn<(typeof rows)[number]> => ({
    key: MEALS[mi],
    header: MEALS[mi],
    renderCell: r => (
      <VStack gap={0.5}>
        {dishesFor(r.meals[mi], diet).map(d =>
          r.meals[mi].includes(d) ? (
            <Text key={d} type="body">
              {d}
            </Text>
          ) : (
            <Text key={d} type="body" weight="semibold" color="accent">
              {d} ↺
            </Text>
          ),
        )}
      </VStack>
    ),
  });
  return (
    <VStack gap={6}>
      <PageTitle title="식단표" desc="엑셀에서 가져온 다음 주 일반식 식단이에요. 치료식을 고르면 바뀌는 메뉴가 ↺ 표시로 보여요." />
      <HStack gap={3} vAlign="center" wrap="wrap">
        <SegmentedControl label="식종" value={diet} onChange={v => setDiet(v as Diet)}>
          {DIETS.map(d => (
            <SegmentedControlItem key={d} value={d} label={d} />
          ))}
        </SegmentedControl>
        <Text type="body" color="secondary">
          {DIET_NOTE[diet]}
        </Text>
      </HStack>
      <Card>
        <Table data={rows} idKey="id" density="balanced" verticalAlign="top" columns={[{key: 'day', header: '날짜', width: {type: 'pixel', value: 110}}, mealCol(0), mealCol(1), mealCol(2)]} />
      </Card>
      <Text type="supporting" color="secondary">
        대체 규칙(밥→죽 등)은 설정에서 병원 식사처방지침에 맞게 바꿀 수 있어요.
      </Text>
    </VStack>
  );
}

// ---------------------------------------------------------------------------
// 식수
// ---------------------------------------------------------------------------

function ServingsPage({servings, setServings, go}: {servings: Servings; setServings: (s: Servings) => void; go: Go}) {
  const rows = DIETS.map(d => ({id: d, diet: d}));
  const perDay = servingsPerDay(servings);
  return (
    <VStack gap={6}>
      <PageTitle title="식수" desc="식종별 끼니 인원만 넣어요. 환자 이름·병실은 넣지 않아요. 숫자를 바꾸면 발주량이 바로 다시 계산돼요." />
      <Card>
        <Table
          data={rows}
          idKey="id"
          density="balanced"
          columns={[
            {
              key: 'diet',
              header: '식종',
              renderCell: r => (
                <VStack gap={0.5}>
                  <Text type="large" weight="semibold">
                    {r.diet}
                  </Text>
                  <Text type="supporting" color="secondary">
                    {DIET_NOTE[r.diet]}
                  </Text>
                </VStack>
              ),
            },
            ...MEALS.map(
              (m): TableColumn<(typeof rows)[number]> => ({
                key: m,
                header: m,
                width: {type: 'pixel', value: 150},
                renderCell: r => (
                  <NumberInput
                    label={`${r.diet} ${m}`}
                    isLabelHidden
                    value={servings[r.diet][m]}
                    min={0}
                    isIntegerOnly
                    units="명"
                    hasNumberSteppers
                    onChange={v => setServings({...servings, [r.diet]: {...servings[r.diet], [m]: v}})}
                  />
                ),
              }),
            ),
          ]}
        />
      </Card>
      <HStack gap={4} vAlign="center" wrap="wrap">
        {MEALS.map(m => (
          <Text key={m} type="large">
            {m}{" "}<Text as="span" weight="bold">{DIETS.reduce((a, d) => a + servings[d][m], 0)}명</Text>
          </Text>
        ))}
        <Text type="large" color="secondary">
          · 하루 {perDay}식 · 주 {perDay * 7}식
        </Text>
      </HStack>
      <HStack gap={2}>
        <Button label="발주 품목 보기" onClick={() => go('order')} />
        <Button label="지난주와 같게" variant="secondary" onClick={() => setServings(DEFAULT_SERVINGS)} />
      </HStack>
      <Text type="supporting" color="secondary">
        다음 단계: 날짜별로 다르게 넣기, 병동 식수표 엑셀 붙여넣기.
      </Text>
    </VStack>
  );
}

// ---------------------------------------------------------------------------
// 레시피
// ---------------------------------------------------------------------------

function RecipesPage() {
  const names = Object.keys(RECIPES);
  const [dish, setDish] = useState('제육볶음');
  const [n, setN] = useState(100);
  const r = RECIPES[dish];
  const rows = Object.entries(r).map(([id, g]) => ({id, ing: ING[id], g}));
  const usedIn = DAYS.flatMap((d, di) => MEALS.filter((_, mi) => DIETS.some(diet => MENU[di][mi].some(x => dishFor(x, diet) === dish))).map(m => `${d} ${m}`));
  return (
    <VStack gap={6}>
      <PageTitle title="레시피" desc="메뉴별 1인 정미량(손질 후 실제 들어가는 양)이에요. 가식부율로 나눠서 구매량을 계산해요." />
      <HStack gap={4} vAlign="end" wrap="wrap">
        <Selector label="메뉴" hasSearch searchPlaceholder="메뉴 찾기" value={dish} onChange={v => v && setDish(v)} options={names.map(x => ({value: x, label: x}))} />
        <NumberInput label="몇 명분" value={n} min={1} isIntegerOnly units="명" onChange={setN} width={160} />
      </HStack>
      <Card>
        <Table
          data={rows}
          idKey="id"
          density="balanced"
          columns={[
            {key: 'name', header: '재료', renderCell: x => <Text type="large">{x.ing.name}</Text>},
            {key: 'g', header: '1인 정미량', renderCell: x => `${x.g}g`},
            {key: 'y', header: '가식부율', renderCell: x => `${Math.round(x.ing.yieldRate * 100)}%`},
            {key: 'buy', header: `${n}명분 구매량`, renderCell: x => <Text weight="semibold">{weight((x.g * n) / x.ing.yieldRate)}</Text>},
            {key: 'v', header: '업체', renderCell: x => vendorOf(x.ing.vendor).name},
          ]}
        />
      </Card>
      <Card variant="muted">
        <VStack gap={2}>
          <Text weight="semibold">다음 주에 나오는 끼니 ({usedIn.length}번)</Text>
          <Text color="secondary">{usedIn.join(' · ') || '없음'}</Text>
        </VStack>
      </Card>
    </VStack>
  );
}

// ---------------------------------------------------------------------------
// 발주
// ---------------------------------------------------------------------------

function OrderPage({order, sel, setSel, go}: {order: OrderLine[]; sel: Sel; setSel: (s: Sel) => void; go: Go}) {
  const showToast = useToast();
  const isNarrow = useMediaQuery('(max-width: 700px)', false);
  const v = vendorOf(sel.vendor);
  const dates = deliveriesOf(order, sel.vendor);
  const raw = linesFor(order, sel);
  const lines = sel.delivery === 'all' ? mergeLines(raw) : raw;
  const toOrder = lines.filter(l => l.units > 0);
  const sum = lines.reduce((a, l) => a + l.amount, 0);
  const total = order.reduce((a, l) => a + l.amount, 0);
  const dateLabel = sel.delivery === 'all' ? '다음 주 전체' : `${DELIVERY_LABELS[sel.delivery]} 납품`;

  const cols: TableColumn<OrderLine>[] = [
    {
      key: 'name',
      header: '품목',
      renderCell: l => (
        <VStack gap={0.5}>
          <Text type="large" weight="semibold">
            {l.ing.name}
          </Text>
          <Text type="supporting" color="secondary">
            {l.ing.storage} · 가식부율 {Math.round(l.ing.yieldRate * 100)}%
          </Text>
        </VStack>
      ),
    },
    {key: 'net', header: '필요량(정미)', renderCell: l => weight(l.netG)},
    {key: 'gross', header: '구매량', renderCell: l => weight(l.grossG)},
    {key: 'stock', header: '재고 사용', renderCell: l => (l.stockUsedG > 0 ? `−${weight(l.stockUsedG)}` : '—')},
    {
      key: 'units',
      header: '발주',
      renderCell: l => (l.units > 0 ? <Text type="large" weight="bold">{unitText(l.ing, l.units)}</Text> : <Badge variant="neutral" label="재고로 충분" />),
    },
    {key: 'amount', header: '금액', align: 'end', renderCell: l => (l.amount ? won(l.amount) : '—')},
  ];

  const sheet = () => [
    ['업체', v.name, '납품', dateLabel],
    ['품목', '규격', '수량', '금액'],
    ...toOrder.map(l => [l.ing.name, l.ing.unit, l.units, l.amount]),
    ['합계', '', '', sum],
  ];
  const sms = () => `[○○병원 영양실 발주] ${v.name} / ${dateLabel}\n` + toOrder.map(l => `- ${l.ing.name} ${unitText(l.ing, l.units)}`).join('\n') + '\n감사합니다.';

  return (
    <VStack gap={6}>
      <PageTitle title="발주 품목 리스트" desc="식단 × 식수 × 레시피로 계산했어요. 업체와 납품일을 고르면 그대로 발주서가 돼요." />
      <Banner status="info" title="계산식" description="발주량 = 1인 정미량 × 식수 ÷ 가식부율 − 재고 → 납품 단위로 올림. 매일 업체는 사용 전날, ◇◇식품은 토요일에 한 번 납품." />
      <Grid columns={{minWidth: 150, max: 4, repeat: 'fit'}} gap={4}>
        <StatTile tone="blue" label={`${v.name} · ${dateLabel}`} value={`${toOrder.length}품목`} hint={v.items} />
        <StatTile tone="green" label="이 발주서 금액" value={manwon(sum)} hint={`${won(sum)} · 예시 단가`} />
        <StatTile tone="orange" label="발주 마감" value={v.mode === 'weekly' ? '오늘 15시' : '전날 15시'} hint={v.deadline} />
        <StatTile tone="purple" label="다음 주 전체" value={manwon(total)} hint="4개 업체 합계" />
      </Grid>

      <TabList value={sel.vendor} onChange={x => setSel({vendor: x as VendorId, delivery: deliveriesOf(order, x as VendorId)[0] ?? 'all'})} hasDivider>
        {VENDORS.map(x => (
          <Tab key={x.id} value={x.id} label={x.name} endContent={<Badge variant="blue" label={String(new Set(order.filter(l => l.vendor === x.id && l.units > 0).map(l => l.ing.id)).size)} />} />
        ))}
      </TabList>

      <HStack gap={3} vAlign="end" wrap="wrap">
        <Selector
          label="납품일"
          value={String(sel.delivery)}
          onChange={x => x && setSel({...sel, delivery: x === 'all' ? 'all' : Number(x)})}
          options={[...dates.map(d => ({value: String(d), label: `${DELIVERY_LABELS[d]} 납품`})), ...(dates.length > 1 ? [{value: 'all', label: '다음 주 전체 합계'}] : [])]}
        />
        <Button label="엑셀로 받기" variant="secondary" icon={<Icon icon={ArrowDownTrayIcon} />} onClick={() => download(`발주서_${v.name}_${dateLabel}.csv`, sheet())} />
        <Button
          label="문자로 복사"
          variant="secondary"
          icon={<Icon icon={ChatBubbleLeftEllipsisIcon} />}
          onClick={() => {
            navigator.clipboard?.writeText(sms());
            showToast({body: '발주 문자를 복사했어요. 업체 문자창에 붙여넣으세요.', uniqueID: 'sms'});
          }}
        />
        <Button label="인쇄" variant="secondary" icon={<Icon icon={PrinterIcon} />} onClick={() => window.print()} />
        <Button label="검수표 만들기" icon={<Icon icon={ClipboardDocumentCheckIcon} />} onClick={() => go('inspect')} />
      </HStack>

      <Card>
        {isNarrow ? (
          <List>
            {lines.map(l => (
              <ListItem
                key={l.key}
                label={l.ing.name}
                description={`필요 ${weight(l.grossG)}${l.stockUsedG > 0 ? ` · 재고 −${weight(l.stockUsedG)}` : ''}${l.amount ? ` · ${won(l.amount)}` : ''}`}
                endContent={
                  l.units > 0 ? (
                    <Text type="large" weight="bold">
                      {unitText(l.ing, l.units)}
                    </Text>
                  ) : (
                    <Badge variant="neutral" label="재고 충분" />
                  )
                }
              />
            ))}
          </List>
        ) : (
          <Table<OrderLine> data={lines} columns={cols} idKey="key" density="balanced" hasHover />
        )}
      </Card>
      <HStack hAlign="end">
        <Text type="large" weight="bold">
          합계 {won(sum)}
        </Text>
      </HStack>
      <Card variant="muted">
        <VStack gap={2}>
          <Text weight="semibold">문자 미리보기</Text>
          <Text color="secondary">{sms()}</Text>
        </VStack>
      </Card>
    </VStack>
  );
}

// ---------------------------------------------------------------------------
// 검수표
// ---------------------------------------------------------------------------

function InspectPage({order, sel, setSel}: {order: OrderLine[]; sel: Sel; setSel: (s: Sel) => void}) {
  const [checks, setChecks] = useState<Record<string, {qty: boolean; ok: boolean; temp: string}>>({});
  const delivery = sel.delivery === 'all' ? deliveriesOf(order, sel.vendor)[0] : sel.delivery;
  const lines = linesFor(order, {...sel, delivery}).filter(l => l.units > 0);
  const v = vendorOf(sel.vendor);
  const get = (k: string) => checks[k] ?? {qty: false, ok: false, temp: ''};
  const set = (k: string, p: Partial<{qty: boolean; ok: boolean; temp: string}>) => setChecks({...checks, [k]: {...get(k), ...p}});
  const done = lines.filter(l => get(l.key).qty && get(l.key).ok).length;

  return (
    <VStack gap={6}>
      <PageTitle title="검수표" desc="발주서에서 그대로 만들어져요. 물건 받을 때 수량·상태를 체크하고 냉장·냉동은 온도를 적어요." />
      <HStack gap={3} vAlign="end" wrap="wrap">
        <Selector label="업체" value={sel.vendor} onChange={x => x && setSel({vendor: x as VendorId, delivery: deliveriesOf(order, x as VendorId)[0]})} options={VENDORS.map(x => ({value: x.id, label: x.name}))} />
        <Selector
          label="납품일"
          value={String(delivery)}
          onChange={x => x && setSel({...sel, delivery: Number(x)})}
          options={deliveriesOf(order, sel.vendor).map(d => ({value: String(d), label: DELIVERY_LABELS[d]}))}
        />
        <Button label="인쇄" variant="secondary" icon={<Icon icon={PrinterIcon} />} onClick={() => window.print()} />
      </HStack>
      <Card>
        <VStack gap={2}>
          <HStack hAlign="between" vAlign="center">
            <Text type="large" weight="semibold">
              {v.name} · {DELIVERY_LABELS[delivery]} 납품
            </Text>
            <Text color="secondary">
              {done}/{lines.length} 확인
            </Text>
          </HStack>
          <ProgressBar label="검수 진행" isLabelHidden value={lines.length ? (done / lines.length) * 100 : 0} />
        </VStack>
      </Card>
      <Card>
        <Table<OrderLine>
          data={lines}
          idKey="key"
          density="balanced"
          columns={[
            {
              key: 'name',
              header: '품목',
              renderCell: l => (
                <VStack gap={0.5}>
                  <Text type="large" weight="semibold">
                    {l.ing.name}
                  </Text>
                  <Text type="supporting" color="secondary">
                    {l.ing.storage}
                  </Text>
                </VStack>
              ),
            },
            {key: 'units', header: '발주량', renderCell: l => unitText(l.ing, l.units)},
            {key: 'qty', header: '수량', renderCell: l => <CheckboxInput label="수량 맞음" value={get(l.key).qty} onChange={c => set(l.key, {qty: c})} />},
            {key: 'ok', header: '상태', renderCell: l => <CheckboxInput label="품질 양호" value={get(l.key).ok} onChange={c => set(l.key, {ok: c})} />},
            {
              key: 'temp',
              header: '품온(℃)',
              width: {type: 'pixel', value: 120},
              renderCell: l =>
                l.ing.storage === '실온' ? (
                  <Text color="secondary">—</Text>
                ) : (
                  <TextInput label={`${l.ing.name} 품온`} isLabelHidden value={get(l.key).temp} onChange={t => set(l.key, {temp: t})} placeholder={l.ing.storage === '냉동' ? '−18 이하' : '10 이하'} />
                ),
            },
          ]}
        />
      </Card>
      <Text type="supporting" color="secondary">
        온도 기준은 예시(냉장 10℃ 이하 · 냉동 −18℃ 이하)예요. 병원 HACCP 기준에 맞게 바꿀 수 있어요.
      </Text>
    </VStack>
  );
}

// ---------------------------------------------------------------------------
// 재고
// ---------------------------------------------------------------------------

function StockPage({stock, setStock}: {stock: Stock; setStock: (s: Stock) => void}) {
  const [vendor, setVendor] = useState<VendorId>('food');
  const rows = INGREDIENTS.filter(i => i.vendor === vendor);
  return (
    <VStack gap={6}>
      <PageTitle title="재고" desc="지금 창고에 있는 양이에요. 발주할 때 먼저 빼고 계산해요. (kg 단위)" />
      <TabList value={vendor} onChange={x => setVendor(x as VendorId)} hasDivider>
        {VENDORS.map(x => (
          <Tab key={x.id} value={x.id} label={x.name} />
        ))}
      </TabList>
      <Card>
        <Table
          data={rows}
          idKey="id"
          density="balanced"
          columns={[
            {key: 'name', header: '품목', renderCell: i => <Text type="large">{i.name}</Text>},
            {key: 'unit', header: '납품 단위', renderCell: i => i.unit},
            {
              key: 'stock',
              header: '현재 재고',
              width: {type: 'pixel', value: 180},
              renderCell: i => (
                <NumberInput
                  label={`${i.name} 재고`}
                  isLabelHidden
                  value={Math.round((stock[i.id] ?? 0) / 100) / 10}
                  min={0}
                  step={0.5}
                  units="kg"
                  onChange={x => setStock({...stock, [i.id]: x * 1000})}
                />
              ),
            },
            {key: 'units', header: '단위로', renderCell: i => `약 ${Math.floor((stock[i.id] ?? 0) / i.perUnit)} × ${i.unit}`},
          ]}
        />
      </Card>
      <Text type="supporting" color="secondary">
        다음 단계: 검수 완료하면 입고 자동 반영, 끼니 지나면 사용량 자동 차감.
      </Text>
    </VStack>
  );
}

// ---------------------------------------------------------------------------
// 엑셀 가져오기
// ---------------------------------------------------------------------------

function ImportPage() {
  const showToast = useToast();
  const map = [
    {id: '1', col: 'A열 "날짜"', to: '날짜', ok: true},
    {id: '2', col: 'B열 "구분"', to: '끼니(조·중·석)', ok: true},
    {id: '3', col: 'C~H열 "메뉴1~6"', to: '메뉴', ok: true},
    {id: '4', col: 'I열 "비고"', to: '가져오지 않음', ok: false},
  ];
  return (
    <VStack gap={6}>
      <PageTitle title="엑셀 가져오기" desc="지금 쓰시는 식단표·레시피 엑셀을 그대로 올리면 열을 맞춰서 가져와요. 한 번 맞춰 두면 다음부터는 자동." />
      <Banner status="warning" title="실제 엑셀 양식을 받으면 여기를 맞춰요" description="지금은 예시 양식이에요. 쓰시는 식단표·레시피 파일 하나만 보내 주세요(환자 이름 없는 것)." />
      <Grid columns={{minWidth: 300, max: 2, repeat: 'fit'}} gap={4}>
        <Card>
          <VStack gap={4}>
            <Heading level={4}>가져오는 순서</Heading>
            <Stepper activeStep={1} orientation="vertical" label="가져오기 단계">
              <Step step={0} label="파일 올리기" description="식단표_12월1주.xlsx" status="success" />
              <Step step={1} label="열 맞추기" description="어느 열이 날짜·끼니·메뉴인지 한 번만 고르면 기억해요" />
              <Step step={2} label="새 메뉴 레시피 채우기" description="처음 보는 메뉴만 1인량을 넣어요(레시피 엑셀이 있으면 같이 가져와요)" />
              <Step step={3} label="확인 → 식단표에 반영" />
            </Stepper>
            <HStack gap={2}>
              <Button label="파일 고르기" icon={<Icon icon={DocumentArrowUpIcon} />} onClick={() => showToast({body: '데모: 실제 양식을 받으면 동작해요', uniqueID: 'up'})} />
            </HStack>
          </VStack>
        </Card>
        <Card>
          <VStack gap={4}>
            <Heading level={4}>열 맞추기 (예시)</Heading>
            <List>
              {map.map(m => (
                <ListItem key={m.id} label={m.col} description={`→ ${m.to}`} startContent={<StatusDot variant={m.ok ? 'success' : 'neutral'} label={m.ok ? '연결' : '제외'} />} />
              ))}
            </List>
            <Text type="supporting" color="secondary">
              새 메뉴 2개 발견: 버섯들깨탕, 연근조림 → 레시피만 넣으면 돼요.
            </Text>
          </VStack>
        </Card>
      </Grid>
      <Card variant="muted">
        <VStack gap={3}>
          <Text weight="semibold">예시 양식 받기 — 이 모양이면 바로 가져와요</Text>
          <HStack gap={2} wrap="wrap">
            <Button
              label="식단표 양식"
              variant="secondary"
              icon={<Icon icon={ArrowDownTrayIcon} />}
              onClick={() => download('식단표_양식.csv', [['날짜', '끼니', '메뉴1', '메뉴2', '메뉴3', '메뉴4', '메뉴5', '메뉴6'], ...DAYS.flatMap((d, di) => MEALS.map((m, mi) => [d, m, ...MENU[di][mi]]))])}
            />
            <Button
              label="레시피 양식"
              variant="secondary"
              icon={<Icon icon={ArrowDownTrayIcon} />}
              onClick={() => download('레시피_양식.csv', [['메뉴', '재료', '1인 정미량(g)', '가식부율(%)'], ...Object.entries(RECIPES).flatMap(([dish, r]) => Object.entries(r).map(([id, g]) => [dish, ING[id].name, g, Math.round(ING[id].yieldRate * 100)]))])}
            />
          </HStack>
        </VStack>
      </Card>
    </VStack>
  );
}

// ---------------------------------------------------------------------------
// 임상 계산기 (환자 정보 저장 안 함)
// ---------------------------------------------------------------------------

const STRESS = [
  {value: '1.0', label: '없음 (1.0)'},
  {value: '1.2', label: '수술 후·감염 (1.2)'},
  {value: '1.3', label: '다발 외상·패혈증 (1.3)'},
  {value: '1.5', label: '중증 화상 (1.5)'},
];
const PROTEIN = [
  {value: '1.0', label: '일반 (1.0 g/kg)'},
  {value: '1.3', label: '수술·욕창·감염 (1.3 g/kg)'},
  {value: '1.2', label: '투석 중 (1.2 g/kg)'},
  {value: '0.7', label: '만성콩팥병, 투석 전 (0.7 g/kg)'},
];
const FORMULAS = [
  {value: 'a', label: '○○ 1.0 (1.0 kcal/mL, 단백질 40 g/L, 수분 84%)', kcal: 1.0, pro: 40, water: 0.84},
  {value: 'b', label: '○○ 1.5 (1.5 kcal/mL, 단백질 60 g/L, 수분 76%)', kcal: 1.5, pro: 60, water: 0.76},
  {value: 'c', label: '○○ 당뇨용 (1.0 kcal/mL, 단백질 45 g/L, 수분 85%)', kcal: 1.0, pro: 45, water: 0.85},
];

function Result({label, value, hint}: {label: string; value: string; hint?: string}) {
  return (
    <MetadataListItem label={label}>
      <VStack gap={0}>
        <Text type="large" weight="semibold">
          {value}
        </Text>
        {hint && (
          <Text type="supporting" color="secondary">
            {hint}
          </Text>
        )}
      </VStack>
    </MetadataListItem>
  );
}

function CalcPage() {
  const [tab, setTab] = useState('energy');
  const [sex, setSex] = useState('여');
  const [age, setAge] = useState(72);
  const [h, setH] = useState(156);
  const [w, setW] = useState(48);
  const [act, setAct] = useState('1.2');
  const [stress, setStress] = useState('1.2');
  const [pro, setPro] = useState('1.3');
  const [target, setTarget] = useState(1500);
  const [formula, setFormula] = useState('a');
  const [mode, setMode] = useState('cont');
  const [hours, setHours] = useState(20);
  const [times, setTimes] = useState(5);

  const m = h / 100;
  const bmi = w / (m * m);
  const ibw = m * m * (sex === '남' ? 22 : 21);
  const useW = bmi >= 30 ? ibw + 0.25 * (w - ibw) : w;
  const hb = sex === '남' ? 66.47 + 13.75 * useW + 5.003 * h - 6.755 * age : 655.1 + 9.563 * useW + 1.85 * h - 4.676 * age;
  const mf = 10 * useW + 6.25 * h - 5 * age + (sex === '남' ? 5 : -161);
  const f = Number(act) * Number(stress);
  const fm = FORMULAS.find(x => x.value === formula)!;
  const mlDay = target / fm.kcal;
  const r0 = (n: number) => Math.round(n).toLocaleString('ko-KR');

  return (
    <VStack gap={6}>
      <PageTitle title="임상 계산기" desc="숫자만 넣고 계산해요. 이름·등록번호 칸이 없고 아무것도 저장하지 않아요." />
      <TabList value={tab} onChange={setTab} hasDivider>
        <Tab value="energy" label="열량·단백질·수분" />
        <Tab value="tube" label="경관영양" />
      </TabList>

      {tab === 'energy' && (
        <Grid columns={{minWidth: 300, max: 2, repeat: 'fit'}} gap={4}>
          <Card>
            <VStack gap={4}>
              <SegmentedControl label="성별" value={sex} onChange={setSex} layout="fill">
                <SegmentedControlItem value="여" label="여" />
                <SegmentedControlItem value="남" label="남" />
              </SegmentedControl>
              <Grid columns={{minWidth: 110, max: 3, repeat: 'fit'}} gap={3}>
                <NumberInput label="나이" value={age} onChange={setAge} units="세" isIntegerOnly min={18} />
                <NumberInput label="키" value={h} onChange={setH} units="cm" min={100} />
                <NumberInput label="체중" value={w} onChange={setW} units="kg" min={20} />
              </Grid>
              <Selector
                label="활동계수"
                value={act}
                onChange={x => x && setAct(x)}
                options={[
                  {value: '1.2', label: '침상 안정 (1.2)'},
                  {value: '1.3', label: '보행 가능 (1.3)'},
                ]}
              />
              <Selector label="스트레스계수" value={stress} onChange={x => x && setStress(x)} options={STRESS} />
              <Selector label="단백질 기준" value={pro} onChange={x => x && setPro(x)} options={PROTEIN} />
            </VStack>
          </Card>
          <Card>
            <VStack gap={4}>
              <MetadataList label={{position: 'start', width: 120}}>
                <Result label="BMI" value={`${bmi.toFixed(1)} kg/m²`} hint={bmi < 18.5 ? '저체중' : bmi < 23 ? '정상' : bmi < 25 ? '비만 전 단계' : '비만'} />
                <Result label="표준체중" value={`${ibw.toFixed(1)} kg`} hint={`키(m)² × ${sex === '남' ? 22 : 21} · 현재 ${Math.round((w / ibw) * 100)}%`} />
                {bmi >= 30 && <Result label="조정체중" value={`${useW.toFixed(1)} kg`} hint="비만이라 계산에 조정체중 사용" />}
                <Result label="Harris-Benedict" value={`${r0(hb * f)} kcal`} hint={`기초 ${r0(hb)} × ${act} × ${stress}`} />
                <Result label="Mifflin-St Jeor" value={`${r0(mf * f)} kcal`} hint={`기초 ${r0(mf)} × ${act} × ${stress}`} />
                <Result label="체중당" value={`${r0(useW * 25)}~${r0(useW * 30)} kcal`} hint="25~30 kcal/kg" />
                <Result label="단백질" value={`${r0(useW * Number(pro))} g`} hint={`${pro} g/kg`} />
                <Result label="수분" value={`${r0(useW * 30)}~${r0(useW * 35)} mL`} hint="30~35 mL/kg" />
              </MetadataList>
              <Button label="이 열량으로 경관영양 계산" variant="secondary" onClick={() => (setTarget(Math.round((mf * f) / 50) * 50), setTab('tube'))} />
            </VStack>
          </Card>
        </Grid>
      )}

      {tab === 'tube' && (
        <Grid columns={{minWidth: 300, max: 2, repeat: 'fit'}} gap={4}>
          <Card>
            <VStack gap={4}>
              <Selector label="제품 (예시)" value={formula} onChange={x => x && setFormula(x)} options={FORMULAS.map(({value, label}) => ({value, label}))} />
              <NumberInput label="목표 열량" value={target} onChange={setTarget} units="kcal" step={50} min={0} />
              <SegmentedControl label="주입 방법" value={mode} onChange={setMode} layout="fill">
                <SegmentedControlItem value="cont" label="연속 주입" />
                <SegmentedControlItem value="bolus" label="간헐 주입" />
              </SegmentedControl>
              {mode === 'cont' ? (
                <NumberInput label="하루 주입 시간" value={hours} onChange={setHours} units="시간" min={1} max={24} isIntegerOnly />
              ) : (
                <NumberInput label="하루 횟수" value={times} onChange={setTimes} units="회" min={1} max={8} isIntegerOnly />
              )}
              <NumberInput label="체중 (수분 계산용)" value={w} onChange={setW} units="kg" min={20} />
            </VStack>
          </Card>
          <Card>
            <MetadataList label={{position: 'start', width: 120}}>
              <Result label="하루 양" value={`${r0(mlDay)} mL`} hint={`${target} kcal ÷ ${fm.kcal} kcal/mL`} />
              {mode === 'cont' ? <Result label="속도" value={`${r0(mlDay / hours)} mL/h`} hint={`${hours}시간 연속`} /> : <Result label="1회 양" value={`${r0(mlDay / times)} mL`} hint={`하루 ${times}회`} />}
              <Result label="단백질" value={`${r0((mlDay / 1000) * fm.pro)} g`} hint={`체중당 ${((mlDay / 1000) * fm.pro / w).toFixed(2)} g/kg`} />
              <Result label="제품 속 수분" value={`${r0(mlDay * fm.water)} mL`} />
              <Result label="추가 물" value={`${r0(Math.max(0, w * 30 - mlDay * fm.water))} mL`} hint="30 mL/kg 기준 부족분(세척수 포함)" />
            </MetadataList>
          </Card>
        </Grid>
      )}
      <Text type="supporting" color="secondary">
        출처: Harris & Benedict(1919), Mifflin 등(Am J Clin Nutr 1990), ASPEN·KSPEN 영양지원 지침의 체중당 범위. 계산 보조 도구이며 최종 판단은 영양사·의료진이 해요. 제품은 예시 성분이에요.
      </Text>
    </VStack>
  );
}

// ---------------------------------------------------------------------------
// 설정
// ---------------------------------------------------------------------------

function SettingsPage() {
  const [limits, setLimits] = useState(Object.fromEntries(DIET_LIMITS.map(l => [l.id, l.value])));
  return (
    <VStack gap={6}>
      <PageTitle title="설정" desc="병원 식사처방지침과 거래 업체에 맞게 바꿔요." />
      <Card>
        <VStack gap={4}>
          <Heading level={4}>치료식 기준값 (예시)</Heading>
          <Grid columns={{minWidth: 220, max: 3, repeat: 'fit'}} gap={4}>
            {DIET_LIMITS.map(l => (
              <NumberInput key={l.id} label={`${l.diet} · ${l.item}`} value={limits[l.id]} onChange={x => setLimits({...limits, [l.id]: x})} units={l.unit} />
            ))}
          </Grid>
          <Text type="supporting" color="secondary">
            식단 영양가 계산(다음 단계)에서 이 값을 넘는 끼니를 빨간색으로 표시해요. 영양성분은 식약처 식품영양성분DB 사용.
          </Text>
        </VStack>
      </Card>
      <Card>
        <VStack gap={4}>
          <Heading level={4}>거래 업체 · 납품 규칙</Heading>
          <Table
            data={VENDORS}
            idKey="id"
            density="balanced"
            columns={[
              {key: 'name', header: '업체'},
              {key: 'items', header: '품목'},
              {key: 'rule', header: '납품'},
              {key: 'deadline', header: '발주 마감'},
            ]}
          />
        </VStack>
      </Card>
    </VStack>
  );
}

// ---------------------------------------------------------------------------
// 앱 셸
// ---------------------------------------------------------------------------

const NAV: {title: string; items: {key: Page; label: string; icon: typeof HomeIcon}[]}[] = [
  {title: '', items: [{key: 'home', label: '오늘', icon: HomeIcon}]},
  {
    title: '급식',
    items: [
      {key: 'menu', label: '식단표', icon: CalendarDaysIcon},
      {key: 'servings', label: '식수', icon: UserGroupIcon},
      {key: 'recipes', label: '레시피', icon: BookOpenIcon},
      {key: 'import', label: '엑셀 가져오기', icon: DocumentArrowUpIcon},
    ],
  },
  {
    title: '발주',
    items: [
      {key: 'order', label: '발주 품목', icon: ShoppingCartIcon},
      {key: 'inspect', label: '검수표', icon: ClipboardDocumentListIcon},
      {key: 'stock', label: '재고', icon: ArchiveBoxIcon},
    ],
  },
  {title: '임상', items: [{key: 'calc', label: '계산기', icon: CalculatorIcon}]},
];

export default function App() {
  const [page, setPage] = useState<Page>('home');
  const [servings, setServings] = useState<Servings>(DEFAULT_SERVINGS);
  const [stock, setStock] = useState<Stock>(DEFAULT_STOCK);
  const [sel, setSel] = useState<Sel>({vendor: 'food', delivery: 0});
  const order = useMemo(() => buildOrder(servings, stock), [servings, stock]);
  const itemCount = new Set(order.filter(l => l.units > 0).map(l => l.ing.id)).size;

  const go = (p: Page) => {
    setPage(p);
    window.scrollTo({top: 0});
  };
  const openOrder = (s: Sel) => {
    setSel(s);
    go('order');
  };

  return (
    <AppShell
      height="auto"
      variant="wash"
      contentPadding={8}
      banner={<Banner status="warning" title="화면 예시(데모)" description="병원·업체 이름과 숫자, 단가는 모두 예시예요. 실제 엑셀을 받으면 그 양식에 맞춰요." />}
      topNav={
        <TopNav
          heading={
            <HStack gap={2} vAlign="center">
              <Icon icon={BeakerIcon} size="md" />
              <Text type="large" weight="bold">
                영양사 도우미
              </Text>
            </HStack>
          }
          endContent={
            <HStack gap={2} vAlign="center">
              <StatusDot variant="success" label="저장됨" />
              <Text type="supporting" color="secondary">
                이 PC에만 저장
              </Text>
            </HStack>
          }
        />
      }
      sideNav={
        <SideNav
          header={<SideNavHeading heading="○○병원 영양실" subheading="직영 급식 · 하루 약 380식" />}
          footer={<SideNavItem label="설정" icon={<Icon icon={Cog6ToothIcon} />} isSelected={page === 'settings'} onClick={() => go('settings')} />}
        >
          {NAV.map(g => (
            <SideNavSection key={g.title || 'top'} title={g.title}>
              {g.items.map(i => (
                <SideNavItem
                  key={i.key}
                  label={i.label}
                  icon={<Icon icon={i.icon} />}
                  isSelected={page === i.key}
                  onClick={() => go(i.key)}
                  endContent={i.key === 'order' ? <Badge variant="blue" label={String(itemCount)} /> : undefined}
                />
              ))}
            </SideNavSection>
          ))}
        </SideNav>
      }
    >
      <VStack gap={6} maxWidth={1180}>
        {page === 'home' && <HomePage order={order} servings={servings} go={go} openOrder={openOrder} />}
        {page === 'menu' && <MenuPage />}
        {page === 'servings' && <ServingsPage servings={servings} setServings={setServings} go={go} />}
        {page === 'recipes' && <RecipesPage />}
        {page === 'order' && <OrderPage order={order} sel={sel} setSel={setSel} go={go} />}
        {page === 'inspect' && <InspectPage order={order} sel={sel} setSel={setSel} />}
        {page === 'stock' && <StockPage stock={stock} setStock={setStock} />}
        {page === 'import' && <ImportPage />}
        {page === 'calc' && <CalcPage />}
        {page === 'settings' && <SettingsPage />}
      </VStack>
    </AppShell>
  );
}
