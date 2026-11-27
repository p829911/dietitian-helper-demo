import {useMemo, useState} from 'react';
import {Badge} from '@astryxdesign/core/Badge';
import {Button} from '@astryxdesign/core/Button';
import {Card} from '@astryxdesign/core/Card';
import {CheckboxInput} from '@astryxdesign/core/CheckboxInput';
import {DateInput} from '@astryxdesign/core/DateInput';
import {Dialog, DialogHeader} from '@astryxdesign/core/Dialog';
import {Grid} from '@astryxdesign/core/Grid';
import {Icon} from '@astryxdesign/core/Icon';
import {Layout, LayoutContent, LayoutFooter} from '@astryxdesign/core/Layout';
import {List, ListItem} from '@astryxdesign/core/List';
import {NumberInput} from '@astryxdesign/core/NumberInput';
import {ProgressBar} from '@astryxdesign/core/ProgressBar';
import {SegmentedControl, SegmentedControlItem} from '@astryxdesign/core/SegmentedControl';
import {Selector} from '@astryxdesign/core/Selector';
import {HStack, VStack, StackItem} from '@astryxdesign/core/Stack';
import {Table} from '@astryxdesign/core/Table';
import {TabList, Tab} from '@astryxdesign/core/TabList';
import {Heading, Text} from '@astryxdesign/core/Text';
import {TextInput} from '@astryxdesign/core/TextInput';
import {useToast} from '@astryxdesign/core/Toast';
import {useMediaQuery} from '@astryxdesign/core/hooks';
import {ArrowDownTrayIcon, ChevronLeftIcon, ChevronRightIcon, PencilSquareIcon, PlusIcon, TrashIcon} from '@heroicons/react/24/outline';
import {Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis} from 'recharts';
import * as XLSX from 'xlsx';
import {VENDORS} from '../data/catalog';
import {LEDGER_KINDS, daysInMonth, monthKey, monthLabel, newId, payeeName, shiftMonth, type LedgerEntry, type LedgerKind, type Payee} from '../data/ledger';
import {TODAY, dayLabel, fromIso, iso, manwon, r0, servingsPerDay, won} from '../data/plan';
import {useStore} from '../store';
import {PageHeader, Stat} from '../ui';

const C = {
  bar: 'var(--color-data-categorical-blue)',
  grid: 'var(--color-border)',
  tick: 'var(--color-text-secondary)',
};
const tick = {fontSize: 'var(--font-size-sm)', fill: C.tick};

// ---------------------------------------------------------------------------
// 기록 입력(새로 쓰기·고치기·발주에서 기록) 공용 대화상자
// ---------------------------------------------------------------------------
export function EntryDialog({entry, onClose, title}: {entry: LedgerEntry; onClose: () => void; title?: string}) {
  const {upsertEntry} = useStore();
  const showToast = useToast();
  const [e, setE] = useState<LedgerEntry>(entry);
  const diff = e.planned !== undefined ? e.amount - e.planned : 0;
  return (
    <Dialog isOpen onOpenChange={o => !o && onClose()} width={520} purpose="form">
      <Layout
        header={<DialogHeader title={title ?? '가계부 기록'} subtitle="실제로 낸 금액(거래명세서·영수증 금액)을 적어요" onOpenChange={o => !o && onClose()} />}
        content={
          <LayoutContent>
            <VStack gap={4}>
              <SegmentedControl label="구분" value={e.kind} onChange={v => setE({...e, kind: v as LedgerKind, amount: v === '반품·조정' ? -Math.abs(e.amount) : Math.abs(e.amount)})} layout="fill">
                {LEDGER_KINDS.map(k => (
                  <SegmentedControlItem key={k} value={k} label={k} />
                ))}
              </SegmentedControl>
              <Grid columns={{minWidth: 200, max: 2, repeat: 'fit'}} gap={3}>
                <DateInput label="날짜" value={e.date as Parameters<typeof DateInput>[0]["value"]} onChange={v => v && setE({...e, date: v})} />
                <Selector
                  label="거래처"
                  value={e.payee}
                  onChange={v => v && setE({...e, payee: v as Payee})}
                  options={[...VENDORS.map(v => ({value: v.id, label: v.name})), {value: 'other', label: '기타(마트 등)'}]}
                />
              </Grid>
              {e.payee === 'other' && <TextInput label="거래처 이름" value={e.payeeName ?? ''} onChange={v => setE({...e, payeeName: v})} placeholder="예: △△마트" />}
              <NumberInput
                label="금액"
                value={e.amount}
                onChange={v => setE({...e, amount: e.kind === '반품·조정' ? -Math.abs(v) : Math.abs(v)})}
                units="원"
                step={1000}
                formatValue={v => Math.abs(v).toLocaleString('ko-KR')}
                description={e.planned !== undefined ? `계산 금액 ${won(e.planned)} · 차이 ${diff >= 0 ? '+' : ''}${won(diff)}` : e.kind === '반품·조정' ? '반품·할인은 지출에서 빠져요' : undefined}
              />
              <TextInput label="메모" value={e.memo ?? ''} onChange={v => setE({...e, memo: v})} placeholder="예: 대파 단가 올라 차이 발생" />
              <CheckboxInput label="대금 지급(정산) 완료" value={e.paid} onChange={v => setE({...e, paid: v})} />
            </VStack>
          </LayoutContent>
        }
        footer={
          <LayoutFooter>
            <HStack gap={2} hAlign="end">
              <Button label="취소" variant="secondary" onClick={onClose} />
              <Button
                label="저장"
                variant="primary"
                isDisabled={!e.amount}
                onClick={() => {
                  upsertEntry(e);
                  showToast({body: `${payeeName(e)} ${won(Math.abs(e.amount))} 기록했어요`, uniqueID: 'led'});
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
// 가계부 화면
// ---------------------------------------------------------------------------
export function LedgerPage() {
  const {ledger, removeEntry, upsertEntry, monthBudget, setMonthBudget, servings} = useStore();
  const isNarrow = useMediaQuery('(max-width: 760px)', false);
  const [month, setMonth] = useState(monthKey(iso(TODAY)));
  const [filter, setFilter] = useState<'all' | Payee>('all');
  const [editing, setEditing] = useState<LedgerEntry | null>(null);
  const [budgetOpen, setBudgetOpen] = useState(false);

  const rows = useMemo(() => ledger.filter(e => monthKey(e.date) === month).sort((a, b) => b.date.localeCompare(a.date)), [ledger, month]);
  const prevRows = ledger.filter(e => monthKey(e.date) === shiftMonth(month, -1));
  const total = rows.reduce((a, e) => a + e.amount, 0);
  const prevTotal = prevRows.reduce((a, e) => a + e.amount, 0);
  const unpaid = rows.filter(e => !e.paid).reduce((a, e) => a + e.amount, 0);
  const isCurrent = month === monthKey(iso(TODAY));
  const daysSoFar = isCurrent ? TODAY.getDate() : daysInMonth(month);
  const meals = servingsPerDay(servings) * daysSoFar;
  const perMeal = meals ? total / meals : 0;
  const projected = isCurrent ? (total / daysSoFar) * daysInMonth(month) : total;
  const ratio = total / monthBudget;

  const byVendor = [...VENDORS.map(v => ({id: v.id as Payee, name: v.name})), {id: 'other' as Payee, name: '기타'}].map(p => ({
    ...p,
    amount: rows.filter(e => e.payee === p.id).reduce((a, e) => a + e.amount, 0),
    count: rows.filter(e => e.payee === p.id).length,
  }));
  const daily = Array.from({length: daysInMonth(month)}, (_, i) => {
    const d = `${month}-${String(i + 1).padStart(2, '0')}`;
    return {day: String(i + 1), 금액: Math.round(rows.filter(e => e.date === d).reduce((a, e) => a + e.amount, 0) / 10000)};
  });
  const shown = filter === 'all' ? rows : rows.filter(e => e.payee === filter);
  const blank = (): LedgerEntry => ({id: newId(), date: isCurrent ? iso(TODAY) : `${month}-01`, payee: 'farm', kind: '발주', amount: 0, paid: false});

  const exportXlsx = () => {
    const data = [
      ['날짜', '거래처', '구분', '금액', '계산 금액', '정산', '메모'],
      ...[...rows].reverse().map(e => [e.date, payeeName(e), e.kind, e.amount, e.planned ?? '', e.paid ? '완료' : '미지급', e.memo ?? '']),
      [],
      ['합계', '', '', total],
      ...byVendor.filter(v => v.count).map(v => ['', v.name, '소계', v.amount]),
    ];
    const ws = XLSX.utils.aoa_to_sheet(data);
    ws['!cols'] = [{wch: 12}, {wch: 12}, {wch: 10}, {wch: 12}, {wch: 12}, {wch: 8}, {wch: 30}];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, monthLabel(month));
    XLSX.writeFile(wb, `식재료_가계부_${month}.xlsx`);
  };

  return (
    <VStack gap={6}>
      <PageHeader
        eyebrow="발주"
        title={`가계부 · ${monthLabel(month)}`}
        desc="발주·추가 구매·반품을 적으면 한 달 식재료비와 1식 단가를 바로 볼 수 있어요."
        actions={
          <>
            <Button label="이전 달" variant="secondary" isIconOnly icon={<Icon icon={ChevronLeftIcon} />} onClick={() => setMonth(shiftMonth(month, -1))} />
            <Button label="다음 달" variant="secondary" isIconOnly icon={<Icon icon={ChevronRightIcon} />} onClick={() => setMonth(shiftMonth(month, 1))} />
            <Button label="엑셀로 받기" variant="secondary" icon={<Icon icon={ArrowDownTrayIcon} />} onClick={exportXlsx} />
            <Button label="기록 추가" variant="primary" icon={<Icon icon={PlusIcon} />} onClick={() => setEditing(blank())} />
          </>
        }
      />

      <Card padding={5}>
        <VStack gap={3}>
          <HStack hAlign="between" vAlign="end" wrap="wrap" gap={2}>
            <VStack gap={0}>
              <Text color="secondary">{isCurrent ? '이번 달' : monthLabel(month)} 지출 / 예산</Text>
              <Text type="display-2" weight="semibold">
                {manwon(total)}
                <Text as="span" type="large" color="secondary">
                  {' '}/ {manwon(monthBudget)}
                </Text>
              </Text>
            </VStack>
            <HStack gap={2} vAlign="center">
              <Text color="secondary">
                {isCurrent ? `이 속도면 월말 ${manwon(projected)}` : `예산의 ${r0(ratio * 100)}%`}
              </Text>
              <Button label="예산 바꾸기" size="sm" variant="ghost" icon={<Icon icon={PencilSquareIcon} />} onClick={() => setBudgetOpen(true)} />
            </HStack>
          </HStack>
          <ProgressBar label="예산 사용" isLabelHidden value={Math.min(100, ratio * 100)} variant={projected > monthBudget ? 'warning' : 'accent'} />
        </VStack>
      </Card>

      <Grid columns={{minWidth: 160, max: 4, repeat: 'fit'}} gap={4}>
        <Stat label="1식 재료비" value={won(perMeal)} hint={`${daysSoFar}일 × 하루 ${servingsPerDay(servings)}식`} />
        <Stat label="지난달" value={manwon(prevTotal)} hint={prevTotal ? `같은 기간 대비 ${total >= prevTotal * (daysSoFar / daysInMonth(shiftMonth(month, -1))) ? '↑' : '↓'}` : '기록 없음'} />
        <Stat label="미지급" value={manwon(unpaid)} hint={`${rows.filter(e => !e.paid).length}건 정산 전`} />
        <Stat label="기록" value={`${rows.length}건`} hint={`추가 구매 ${rows.filter(e => e.kind === '추가 구매').length} · 반품 ${rows.filter(e => e.kind === '반품·조정').length}`} />
      </Grid>

      <Grid columns={{minWidth: 320, max: 2, repeat: 'fit'}} gap={4}>
        <Card padding={5}>
          <VStack gap={3}>
            <Heading level={4}>날짜별 지출 (만 원)</Heading>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={daily} margin={{top: 8, right: 8, left: -12, bottom: 0}}>
                <CartesianGrid stroke={C.grid} vertical={false} />
                <XAxis dataKey="day" tick={tick} axisLine={false} tickLine={false} interval={isNarrow ? 6 : 2} />
                <YAxis tick={tick} axisLine={false} tickLine={false} />
                <Tooltip formatter={v => `${v}만 원`} labelFormatter={l => `${Number(month.slice(5))}/${l}`} />
                <Bar dataKey="금액" fill={C.bar} radius={[3, 3, 0, 0]} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </VStack>
        </Card>
        <Card padding={5}>
          <VStack gap={3}>
            <Heading level={4}>거래처별</Heading>
            {!rows.length && <Text color="secondary">기록이 없어요</Text>}
            <List>
              {byVendor
                .filter(v => v.count)
                .sort((a, b) => b.amount - a.amount)
                .map(v => (
                  <ListItem
                    key={v.id}
                    label={v.name}
                    description={`${v.count}건 · ${total ? r0((v.amount / total) * 100) : 0}%`}
                    endContent={
                      <Text weight="semibold">
                        {won(v.amount)}
                      </Text>
                    }
                  />
                ))}
            </List>
          </VStack>
        </Card>
      </Grid>

      <TabList value={filter} onChange={v => setFilter(v as 'all' | Payee)} hasDivider>
        <Tab value="all" label="전체" endContent={<Badge variant="neutral" label={String(rows.length)} />} />
        {byVendor
          .filter(v => v.count)
          .map(v => (
            <Tab key={v.id} value={v.id} label={v.name} endContent={<Badge variant="neutral" label={String(v.count)} />} />
          ))}
      </TabList>

      <Card padding={2}>
        {isNarrow ? (
          <List>
            {shown.map(e => (
              <ListItem
                key={e.id}
                label={`${payeeName(e)} · ${e.kind}`}
                description={`${dayLabel(fromIso(e.date))}${e.memo ? ` · ${e.memo}` : ''}${e.paid ? '' : ' · 미지급'}`}
                endContent={<Text weight="bold">{won(e.amount)}</Text>}
                onClick={() => setEditing(e)}
              />
            ))}
          </List>
        ) : (
          <Table<LedgerEntry>
            data={shown}
            idKey="id"
            density="compact"
            hasHover
            emptyState={<Text color="secondary">이 달 기록이 없어요. [기록 추가]나 발주 품목 화면에서 적어 주세요.</Text>}
            columns={[
              {key: 'date', header: '날짜', width: {type: 'pixel', value: 110}, renderCell: e => dayLabel(fromIso(e.date))},
              {key: 'payee', header: '거래처', renderCell: e => <Text weight="semibold">{payeeName(e)}</Text>},
              {key: 'kind', header: '구분', width: {type: 'pixel', value: 100}, renderCell: e => <Badge variant={e.kind === '발주' ? 'neutral' : e.kind === '추가 구매' ? 'blue' : 'warning'} label={e.kind} />},
              {
                key: 'amount',
                header: '금액',
                align: 'end',
                width: {type: 'pixel', value: 140},
                renderCell: e => (
                  <VStack gap={0} hAlign="end">
                    <Text weight="bold">{won(e.amount)}</Text>
                    {e.planned !== undefined && e.planned !== e.amount && (
                      <Text type="supporting" color="secondary">
                        계산 {won(e.planned)}
                      </Text>
                    )}
                  </VStack>
                ),
              },
              {key: 'memo', header: '메모', renderCell: e => <Text type="supporting" color="secondary">{e.memo ?? ''}</Text>},
              {
                key: 'paid',
                header: '정산',
                width: {type: 'pixel', value: 90},
                renderCell: e => <CheckboxInput label={e.paid ? '완료' : '미지급'} value={e.paid} onChange={v => upsertEntry({...e, paid: v})} />,
              },
              {
                key: 'act',
                header: '',
                width: {type: 'pixel', value: 96},
                renderCell: e => (
                  <HStack gap={1}>
                    <Button label="고치기" size="sm" variant="ghost" isIconOnly icon={<Icon icon={PencilSquareIcon} />} onClick={() => setEditing(e)} />
                    <Button label="지우기" size="sm" variant="ghost" isIconOnly icon={<Icon icon={TrashIcon} />} onClick={() => removeEntry(e.id)} />
                  </HStack>
                ),
              },
            ]}
          />
        )}
      </Card>
      <Text type="supporting" color="secondary">
        10~11월 기록은 예시예요. 발주 품목 화면에서 [발주 완료 · 금액 기록]을 누르면 여기로 들어와요. 1식 재료비 = 이번 달 지출 ÷ (지난 날수 × 하루 식수).
      </Text>

      {editing && <EntryDialog entry={editing} onClose={() => setEditing(null)} title={ledger.some(x => x.id === editing.id) ? '기록 고치기' : '기록 추가'} />}
      {budgetOpen && <BudgetDialog value={monthBudget} onSave={setMonthBudget} onClose={() => setBudgetOpen(false)} />}
    </VStack>
  );
}

function BudgetDialog({value, onSave, onClose}: {value: number; onSave: (n: number) => void; onClose: () => void}) {
  const {servings} = useStore();
  const [v, setV] = useState(value);
  const perDay = servingsPerDay(servings);
  return (
    <Dialog isOpen onOpenChange={o => !o && onClose()} width={440} purpose="form">
      <Layout
        header={<DialogHeader title="월 식재료 예산" onOpenChange={o => !o && onClose()} />}
        content={
          <LayoutContent>
            <VStack gap={3}>
              <NumberInput label="한 달 예산" value={v} onChange={setV} units="원" step={100000} formatValue={x => x.toLocaleString('ko-KR')} />
              <Text color="secondary">
                하루 {perDay}식 × 30일 기준 1식 {won(v / (perDay * 30))}
              </Text>
              <HStack gap={2} wrap="wrap">
                {[1800, 2000, 2200, 2500].map(p => (
                  <Button key={p} label={`1식 ${p.toLocaleString()}원`} size="sm" variant="secondary" onClick={() => setV(Math.round((p * perDay * 30) / 100000) * 100000)} />
                ))}
              </HStack>
            </VStack>
          </LayoutContent>
        }
        footer={
          <LayoutFooter>
            <HStack gap={2} hAlign="end">
              <StackItem size="fill" />
              <Button label="취소" variant="secondary" onClick={onClose} />
              <Button label="저장" variant="primary" onClick={() => (onSave(v), onClose())} />
            </HStack>
          </LayoutFooter>
        }
      />
    </Dialog>
  );
}
