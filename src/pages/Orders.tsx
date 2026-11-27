import {useState} from 'react';
import {Badge} from '@astryxdesign/core/Badge';
import {Banner} from '@astryxdesign/core/Banner';
import {Button} from '@astryxdesign/core/Button';
import {Card} from '@astryxdesign/core/Card';
import {Divider} from '@astryxdesign/core/Divider';
import {EmptyState} from '@astryxdesign/core/EmptyState';
import {Grid} from '@astryxdesign/core/Grid';
import {Icon} from '@astryxdesign/core/Icon';
import {List, ListItem} from '@astryxdesign/core/List';
import {HStack, VStack, StackItem} from '@astryxdesign/core/Stack';
import {Stepper, Step} from '@astryxdesign/core/Stepper';
import {TabList, Tab} from '@astryxdesign/core/TabList';
import {Heading, Text} from '@astryxdesign/core/Text';
import {useToast} from '@astryxdesign/core/Toast';
import {Table} from '@astryxdesign/core/Table';
import {useMediaQuery} from '@astryxdesign/core/hooks';
import {
  ArrowDownTrayIcon,
  ChatBubbleLeftEllipsisIcon,
  CheckBadgeIcon,
  ClipboardDocumentCheckIcon,
  PrinterIcon,
  ShoppingCartIcon,
} from '@heroicons/react/24/outline';
import {VENDORS, type Vendor} from '../data/catalog';
import {addDays, dayLabel, fromIso, manwon, missingRecipes, servingsPerDay, unitText, vendorTotals, weight, won, type OrderLine} from '../data/plan';
import {exportOrder} from '../excel';
import {useStore} from '../store';
import {EntryDialog} from './Ledger';
import {newId, payeeName, type LedgerEntry} from '../data/ledger';
import {BanknotesIcon} from '@heroicons/react/24/outline';
import {PageHeader, Stat} from '../ui';

const dLabel = (s: string) => dayLabel(fromIso(s));

export function OrdersPage() {
  const {week, order, servings, go, setWeek, ledger} = useStore();
  const [recording, setRecording] = useState<LedgerEntry | null>(null);
  const showToast = useToast();
  const [day, setDay] = useState('all');
  const isNarrow = useMediaQuery('(max-width: 760px)', false);
  if (!week.confirmedAt) {
    return (
      <VStack gap={6}>
        <PageHeader eyebrow="발주" title="발주 품목" />
        <Card padding={10}>
          <EmptyState
            icon={<Icon icon={ShoppingCartIcon} size="lg" />}
            title="식단을 확정하면 발주할 품목이 여기 나와요"
            description="식단 × 식수 × 레시피로 업체별·납품일별 품목과 수량을 계산해요."
            actions={<Button label="식단 작성으로 가기" variant="primary" onClick={() => go('board')} />}
          />
        </Card>
      </VStack>
    );
  }
  const start = fromIso(week.start);
  const dates = [...new Set(order.map(l => l.delivery))].sort();
  const shown = order.filter(l => day === 'all' || l.delivery === day);
  const toOrder = shown.filter(l => l.units > 0);
  const total = shown.reduce((a, l) => a + l.amount, 0);
  const perMeal = order.reduce((a, l) => a + l.amount, 0) / (servingsPerDay(servings) * 7);
  const missing = missingRecipes(week);

  const sheetRows = (lines: OrderLine[]) => [
    ['납품일', '품목', '규격', '수량', '금액'],
    ...lines.filter(l => l.units > 0).map(l => [dLabel(l.delivery), l.ing.name, l.ing.unit, l.units, l.amount]),
    ['', '', '', '합계', lines.reduce((a, l) => a + l.amount, 0)],
  ];
  const sms = (v: Vendor, lines: OrderLine[]) => {
    const by = new Map<string, OrderLine[]>();
    lines.filter(l => l.units > 0).forEach(l => by.set(l.delivery, [...(by.get(l.delivery) ?? []), l]));
    return `[○○병원 영양실 발주] ${v.name}\n` + [...by.entries()].map(([d, ls]) => `■ ${dLabel(d)} 납품\n` + ls.map(l => `- ${l.ing.name} ${unitText(l.ing, l.units)}`).join('\n')).join('\n') + '\n감사합니다.';
  };

  return (
    <VStack gap={6}>
      <PageHeader
        eyebrow="발주"
        title="발주할 품목"
        desc={`${dayLabel(start)} – ${dayLabel(addDays(start, 6))} 식단 · ${week.confirmedAt} 확정`}
        actions={
          <>
            <Button label="식단 다시 고치기" variant="secondary" onClick={() => (setWeek({...week, confirmedAt: undefined}), go('board'))} />
            <Button label="검수표" variant="secondary" icon={<Icon icon={ClipboardDocumentCheckIcon} />} onClick={() => go('inspect')} />
            <Button label="인쇄" variant="secondary" icon={<Icon icon={PrinterIcon} />} isIconOnly onClick={() => window.print()} />
          </>
        }
      />

      <Card padding={5}>
        <Stepper activeStep={2} label="진행 단계">
          <Step step={0} label="식단 작성" status="success" />
          <Step step={1} label="식단 확정" status="success" />
          <Step step={2} label="발주" description="업체별로 보내기" />
          <Step step={3} label="검수" />
        </Stepper>
      </Card>

      <Grid columns={{minWidth: 160, max: 4, repeat: 'fit'}} gap={4}>
        <Stat tone="green" label="발주 품목" value={`${new Set(order.filter(l => l.units > 0).map(l => l.ing.id)).size}가지`} hint={`${VENDORS.length}개 업체 · ${dates.length}번 납품`} />
        <Stat tone="blue" label="이번 주 재료비" value={manwon(order.reduce((a, l) => a + l.amount, 0))} hint="예시 단가" />
        <Stat tone="yellow" label="1식 재료비" value={won(perMeal)} hint={`하루 ${servingsPerDay(servings)}식 기준`} />
        <Stat tone="purple" label="재고로 대신한 양" value={`${order.filter(l => l.stockUsedG > 0).length}건`} hint="재고 먼저 빼고 계산" />
      </Grid>

      {missing.length > 0 && (
        <Banner status="warning" title={`레시피 없는 메뉴 ${missing.length}개는 계산에서 빠졌어요`} description={`${missing.join(', ')} — 레시피를 넣으면 다음 확정 때 포함돼요.`} />
      )}

      <TabList value={day} onChange={setDay} hasDivider>
        <Tab value="all" label="전체" endContent={<Badge variant="neutral" label={String(new Set(order.filter(l => l.units > 0).map(l => l.ing.id)).size)} />} />
        {dates.map(d => (
          <Tab key={d} value={d} label={`${dLabel(d)} 납품`} endContent={<Badge variant="neutral" label={String(order.filter(l => l.delivery === d && l.units > 0).length)} />} />
        ))}
      </TabList>

      <Text type="large" weight="semibold">
        {day === 'all' ? '이번 주 전체' : `${dLabel(day)} 납품분`} · {toOrder.length}건 · {won(total)}
      </Text>

      <VStack gap={4}>
        {vendorTotals(shown).filter(x => x.lines.length).map(({v, lines, amount}) => {
          const byDate = new Map<string, OrderLine[]>();
          lines.forEach(l => byDate.set(l.delivery, [...(byDate.get(l.delivery) ?? []), l]));
          return (
            <Card key={v.id} padding={5} elevation="low">
              <VStack gap={4}>
                <HStack gap={3} vAlign="center" wrap="wrap">
                  <StackItem size="fill">
                    <VStack gap={0.5}>
                      <HStack gap={2} vAlign="center">
                        <Heading level={3}>{v.name}</Heading>
                        <Badge variant={v.tone} label={v.items} />
                      </HStack>
                      <Text type="supporting" color="secondary">
                        {v.rule} · 마감 {v.deadline} · {lines.filter(l => l.units > 0).length}건 · {won(amount)}
                      </Text>
                    </VStack>
                  </StackItem>
                  <HStack gap={2}>
                    <Button label="발주서 엑셀" size="sm" variant="secondary" icon={<Icon icon={ArrowDownTrayIcon} />} onClick={() => exportOrder(`${v.name} 발주서 (${day === 'all' ? '주간' : dLabel(day)})`, sheetRows(lines), `발주서_${v.name}_${day === 'all' ? week.start : day}.xlsx`)} />
                    <Button
                      label="문자로 복사"
                      size="sm"
                      variant="secondary"
                      icon={<Icon icon={ChatBubbleLeftEllipsisIcon} />}
                      onClick={() => {
                        navigator.clipboard?.writeText(sms(v, lines));
                        showToast({body: `${v.name} 발주 문자를 복사했어요.`, uniqueID: 'sms'});
                      }}
                    />
                  </HStack>
                </HStack>
                {[...byDate.entries()].map(([d, ls], i) => (
                  <VStack key={d} gap={2}>
                    {i > 0 && <Divider />}
                    <HStack gap={2} vAlign="center" wrap="wrap">
                      <Badge variant="neutral" label={`${dLabel(d)} 납품`} />
                      <Text type="supporting" color="secondary">
                        {ls.filter(l => l.units > 0).length}건 · 계산 {won(ls.reduce((a, l) => a + l.amount, 0))}
                      </Text>
                      <StackItem size="fill" />
                      {(() => {
                        const ref = `${week.start}|${v.id}|${d}`;
                        const done = ledger.find(x => x.orderRef === ref);
                        const planned = ls.reduce((a, l) => a + l.amount, 0);
                        return done ? (
                          <Button label={`가계부 기록됨 · ${won(done.amount)}`} size="sm" variant="ghost" icon={<Icon icon={BanknotesIcon} />} onClick={() => setRecording(done)} />
                        ) : (
                          <Button
                            label="발주 완료 · 금액 기록"
                            size="sm"
                            variant="primary"
                            icon={<Icon icon={BanknotesIcon} />}
                            onClick={() => setRecording({id: newId(), date: d, payee: v.id, kind: '발주', amount: planned, planned, paid: false, orderRef: ref})}
                          />
                        );
                      })()}
                    </HStack>
                    {isNarrow ? (
                      <List>
                        {ls.map(l => (
                          <ListItem
                            key={l.key}
                            label={l.ing.name}
                            description={`필요 ${weight(l.grossG)}${l.stockUsedG > 0 ? ` · 재고 −${weight(l.stockUsedG)}` : ''}${l.amount ? ` · ${won(l.amount)}` : ''}`}
                            endContent={l.units > 0 ? <Text type="large" weight="bold">{unitText(l.ing, l.units)}</Text> : <Badge variant="success" label="재고 충분" />}
                          />
                        ))}
                      </List>
                    ) : (
                      <Table<OrderLine>
                        data={ls}
                        idKey="key"
                        density="compact"
                        hasHover
                        columns={[
                          {
                            key: 'name',
                            header: '품목',
                            renderCell: l => (
                              <VStack gap={0}>
                                <Text weight="semibold">{l.ing.name}</Text>
                                <Text type="supporting" color="secondary">
                                  {l.dishes.slice(0, 3).join(', ')}
                                  {l.dishes.length > 3 ? ` 외 ${l.dishes.length - 3}` : ''}
                                </Text>
                              </VStack>
                            ),
                          },
                          {key: 'storage', header: '보관', width: {type: 'pixel', value: 64}, renderCell: l => l.ing.storage},
                          {key: 'gross', header: '필요량', width: {type: 'pixel', value: 96}, renderCell: l => weight(l.grossG)},
                          {key: 'stock', header: '재고 사용', width: {type: 'pixel', value: 96}, renderCell: l => (l.stockUsedG > 0 ? `−${weight(l.stockUsedG)}` : '—')},
                          {
                            key: 'units',
                            header: '발주',
                            width: {type: 'pixel', value: 150},
                            renderCell: l => (l.units > 0 ? <Text type="large" weight="bold">{unitText(l.ing, l.units)}</Text> : <Badge variant="success" label="재고로 충분" />),
                          },
                          {key: 'amount', header: '금액', align: 'end', width: {type: 'pixel', value: 130}, renderCell: l => (l.amount ? won(l.amount) : '—')},
                        ]}
                      />
                    )}
                  </VStack>
                ))}
              </VStack>
            </Card>
          );
        })}
      </VStack>

      {recording && <EntryDialog entry={recording} title={`${payeeName(recording)} 발주 금액 기록`} onClose={() => setRecording(null)} />}

      <Card variant="muted" padding={4}>
        <List>
          <ListItem label="계산식" description="발주량 = 1인 정미량 × 식수(식종별) ÷ 가식부율 − 재고 → 납품 단위로 올림" startContent={<Icon icon={CheckBadgeIcon} size="sm" />} />
          <ListItem label="치료식 반영" description="당뇨식·죽식은 바뀐 메뉴의 재료로, 저염식 국은 1/2로 계산" startContent={<Icon icon={CheckBadgeIcon} size="sm" />} />
        </List>
      </Card>
    </VStack>
  );
}
