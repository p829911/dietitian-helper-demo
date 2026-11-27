import {useState} from 'react';
import {Banner} from '@astryxdesign/core/Banner';
import {Button} from '@astryxdesign/core/Button';
import {Card} from '@astryxdesign/core/Card';
import {CheckboxInput} from '@astryxdesign/core/CheckboxInput';
import {Grid} from '@astryxdesign/core/Grid';
import {Icon} from '@astryxdesign/core/Icon';
import {NumberInput} from '@astryxdesign/core/NumberInput';
import {ProgressBar} from '@astryxdesign/core/ProgressBar';
import {Selector} from '@astryxdesign/core/Selector';
import {HStack, VStack} from '@astryxdesign/core/Stack';
import {TabList, Tab} from '@astryxdesign/core/TabList';
import {Table} from '@astryxdesign/core/Table';
import {Heading, Text} from '@astryxdesign/core/Text';
import {TextInput} from '@astryxdesign/core/TextInput';
import {useToast} from '@astryxdesign/core/Toast';
import {PrinterIcon} from '@heroicons/react/24/outline';
import {INGREDIENTS, VENDORS, type VendorId} from '../data/catalog';
import {DEFAULT_SERVINGS, DIETS, DIET_NOTE, MEALS, dayLabel, fromIso, servingsPerDay, unitText, type OrderLine} from '../data/plan';
import {useStore} from '../store';
import {PageHeader} from '../ui';

// ---------------------------------------------------------------------------
// 검수표
// ---------------------------------------------------------------------------
export function InspectPage() {
  const {order, week, go} = useStore();
  const dates = [...new Set(order.map(l => l.delivery))].sort();
  const [vendor, setVendor] = useState<VendorId>('food');
  const vDates = dates.filter(d => order.some(l => l.delivery === d && l.vendor === vendor));
  const [date, setDate] = useState<string>('');
  const cur = vDates.includes(date) ? date : vDates[0];
  const [checks, setChecks] = useState<Record<string, {qty: boolean; ok: boolean; temp: string}>>({});
  const lines = order.filter(l => l.vendor === vendor && l.delivery === cur && l.units > 0);
  const get = (k: string) => checks[k] ?? {qty: false, ok: false, temp: ''};
  const set = (k: string, p: Partial<{qty: boolean; ok: boolean; temp: string}>) => setChecks({...checks, [k]: {...get(k), ...p}});
  const done = lines.filter(l => get(l.key).qty && get(l.key).ok).length;

  if (!week.confirmedAt)
    return (
      <VStack gap={6}>
        <PageHeader eyebrow="검수" title="검수표" />
        <Banner status="info" title="식단을 확정하면 발주서에서 검수표가 자동으로 만들어져요" />
        <Button label="식단 작성으로" variant="primary" onClick={() => go('board')} />
      </VStack>
    );

  return (
    <VStack gap={6}>
      <PageHeader
        eyebrow="검수"
        title="검수표"
        desc="물건 받을 때 수량·상태를 체크하고 냉장·냉동은 품온을 적어요."
        actions={<Button label="인쇄" variant="secondary" icon={<Icon icon={PrinterIcon} />} onClick={() => window.print()} />}
      />
      <HStack gap={3} vAlign="end" wrap="wrap">
        <Selector label="업체" value={vendor} onChange={x => x && setVendor(x as VendorId)} options={VENDORS.map(v => ({value: v.id, label: v.name}))} />
        <Selector label="납품일" value={cur ?? ''} onChange={x => x && setDate(x)} options={vDates.map(d => ({value: d, label: dayLabel(fromIso(d))}))} />
      </HStack>
      <Card padding={5}>
        <VStack gap={2}>
          <HStack hAlign="between" vAlign="center">
            <Text type="large" weight="semibold">
              {VENDORS.find(v => v.id === vendor)!.name} · {cur ? dayLabel(fromIso(cur)) : ''} 납품
            </Text>
            <Text color="secondary">
              {done}/{lines.length} 확인
            </Text>
          </HStack>
          <ProgressBar label="검수 진행" isLabelHidden value={lines.length ? (done / lines.length) * 100 : 0} variant={done === lines.length && lines.length ? 'success' : 'accent'} />
        </VStack>
      </Card>
      <Card padding={2}>
        <Table<OrderLine>
          data={lines}
          idKey="key"
          density="balanced"
          columns={[
            {key: 'name', header: '품목', renderCell: l => <VStack gap={0}><Text weight="semibold">{l.ing.name}</Text><Text type="supporting" color="secondary">{l.ing.storage}</Text></VStack>},
            {key: 'units', header: '발주량', renderCell: l => unitText(l.ing, l.units)},
            {key: 'qty', header: '수량', renderCell: l => <CheckboxInput label="맞음" value={get(l.key).qty} onChange={c => set(l.key, {qty: c})} />},
            {key: 'ok', header: '상태', renderCell: l => <CheckboxInput label="양호" value={get(l.key).ok} onChange={c => set(l.key, {ok: c})} />},
            {
              key: 'temp',
              header: '품온(℃)',
              width: {type: 'pixel', value: 130},
              renderCell: l => (l.ing.storage === '실온' ? <Text color="secondary">—</Text> : <TextInput label={`${l.ing.name} 품온`} isLabelHidden value={get(l.key).temp} onChange={t => set(l.key, {temp: t})} placeholder={l.ing.storage === '냉동' ? '−18 이하' : '10 이하'} />),
            },
          ]}
        />
      </Card>
      <Text type="supporting" color="secondary">
        온도 기준은 예시(냉장 10℃ 이하 · 냉동 −18℃ 이하) — 병원 HACCP 기준으로 바꿀 수 있어요.
      </Text>
    </VStack>
  );
}

// ---------------------------------------------------------------------------
// 재고
// ---------------------------------------------------------------------------
export function StockPage() {
  const {stock, setStock} = useStore();
  const [vendor, setVendor] = useState<VendorId>('food');
  const rows = INGREDIENTS.filter(i => i.vendor === vendor);
  return (
    <VStack gap={6}>
      <PageHeader eyebrow="발주" title="재고" desc="창고에 있는 양이에요. 발주할 때 먼저 빼고 계산해요." />
      <TabList value={vendor} onChange={x => setVendor(x as VendorId)} hasDivider>
        {VENDORS.map(v => (
          <Tab key={v.id} value={v.id} label={v.name} />
        ))}
      </TabList>
      <Card padding={2}>
        <Table
          data={rows}
          idKey="id"
          density="balanced"
          columns={[
            {key: 'name', header: '품목', renderCell: i => <Text weight="semibold">{i.name}</Text>},
            {key: 'unit', header: '납품 단위', renderCell: i => i.unit},
            {
              key: 'stock',
              header: '현재 재고',
              width: {type: 'pixel', value: 170},
              renderCell: i => <NumberInput label={`${i.name} 재고`} isLabelHidden value={Math.round((stock[i.id] ?? 0) / 100) / 10} min={0} step={0.5} units="kg" onChange={x => setStock({...stock, [i.id]: x * 1000})} />,
            },
            {key: 'u', header: '단위로', renderCell: i => `약 ${Math.floor((stock[i.id] ?? 0) / i.perUnit)} × ${i.unit}`},
          ]}
        />
      </Card>
    </VStack>
  );
}

// ---------------------------------------------------------------------------
// 식수
// ---------------------------------------------------------------------------
export function ServingsPage() {
  const {servings, setServings, go} = useStore();
  const showToast = useToast();
  const rows = DIETS.map(d => ({id: d, diet: d}));
  const perDay = servingsPerDay(servings);
  return (
    <VStack gap={6}>
      <PageHeader eyebrow="급식" title="식수" desc="식종별 끼니 인원만 넣어요. 환자 이름·병실은 넣지 않아요." />
      <Card padding={2}>
        <Table
          data={rows}
          idKey="id"
          density="balanced"
          columns={[
            {key: 'diet', header: '식종', renderCell: r => <VStack gap={0}><Text type="large" weight="semibold">{r.diet}</Text><Text type="supporting" color="secondary">{DIET_NOTE[r.diet]}</Text></VStack>},
            ...MEALS.map(m => ({
              key: m,
              header: m,
              width: {type: 'pixel' as const, value: 150},
              renderCell: (r: (typeof rows)[number]) => (
                <NumberInput label={`${r.diet} ${m}`} isLabelHidden value={servings[r.diet][m]} min={0} isIntegerOnly units="명" hasNumberSteppers onChange={v => setServings({...servings, [r.diet]: {...servings[r.diet], [m]: v}})} />
              ),
            })),
          ]}
        />
      </Card>
      <Grid columns={{minWidth: 140, max: 4, repeat: 'fit'}} gap={3}>
        {MEALS.map(m => (
          <Card key={m} variant="muted" padding={4}>
            <Text color="secondary">{m}</Text>
            <Text type="display-3" weight="semibold">
              {DIETS.reduce((a, d) => a + servings[d][m], 0)}명
            </Text>
          </Card>
        ))}
        <Card variant="green" padding={4}>
          <Text color="secondary">하루 · 일주일</Text>
          <Text type="display-3" weight="semibold">
            {perDay}식
          </Text>
          <Text type="supporting" color="secondary">
            주 {perDay * 7}식
          </Text>
        </Card>
      </Grid>
      <HStack gap={2}>
        <Button label="발주 품목 보기" variant="primary" onClick={() => go('orders')} />
        <Button label="기본값으로" variant="secondary" onClick={() => (setServings(DEFAULT_SERVINGS), showToast({body: '정형외과 170병상 기준 예시로 되돌렸어요', uniqueID: 'sv'}))} />
      </HStack>
    </VStack>
  );
}

// ---------------------------------------------------------------------------
// 설정
// ---------------------------------------------------------------------------
export function SettingsPage() {
  const {targets, setTargets, reset} = useStore();
  const showToast = useToast();
  return (
    <VStack gap={6}>
      <PageHeader eyebrow="설정" title="병원 기준" desc="식단 추천·영양 표시가 이 값을 따라요." />
      <Card padding={6}>
        <VStack gap={4}>
          <Heading level={4}>일반식 하루 기준</Heading>
          <Grid columns={{minWidth: 220, max: 3, repeat: 'fit'}} gap={4}>
            <NumberInput label="열량 목표" value={targets.dayKcal} onChange={v => setTargets({...targets, dayKcal: v})} units="kcal" step={50} />
            <NumberInput label="단백질 최소" value={targets.dayPro} onChange={v => setTargets({...targets, dayPro: v})} units="g" />
            <NumberInput label="나트륨 상한" value={targets.dayNa} onChange={v => setTargets({...targets, dayNa: v})} units="mg" step={100} />
            <NumberInput label="1식 재료비 상한" value={targets.mealBudget} onChange={v => setTargets({...targets, mealBudget: v})} units="원" step={100} />
            <NumberInput label="같은 메뉴 피하는 기간" value={targets.avoidDays} onChange={v => setTargets({...targets, avoidDays: v})} units="일" min={1} max={6} isIntegerOnly />
          </Grid>
        </VStack>
      </Card>
      <Card padding={6}>
        <VStack gap={4}>
          <Heading level={4}>거래 업체 · 납품 규칙 (예시)</Heading>
          <Table data={VENDORS} idKey="id" density="balanced" columns={[{key: 'name', header: '업체'}, {key: 'items', header: '품목'}, {key: 'rule', header: '납품'}, {key: 'deadline', header: '발주 마감'}]} />
        </VStack>
      </Card>
      <Card variant="muted" padding={5}>
        <HStack hAlign="between" vAlign="center" wrap="wrap" gap={3}>
          <VStack gap={0}>
            <Text weight="semibold">이 PC에 저장된 데모 데이터 지우기</Text>
            <Text type="supporting" color="secondary">
              식단·식수·재고를 처음 예시로 되돌려요.
            </Text>
          </VStack>
          <Button label="처음으로 되돌리기" variant="destructive" onClick={() => (reset(), showToast({body: '예시 데이터로 되돌렸어요', uniqueID: 'rs'}))} />
        </HStack>
      </Card>
    </VStack>
  );
}
