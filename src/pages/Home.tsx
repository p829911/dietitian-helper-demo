import {Badge} from '@astryxdesign/core/Badge';
import {Button} from '@astryxdesign/core/Button';
import {Card} from '@astryxdesign/core/Card';
import {ClickableCard} from '@astryxdesign/core/ClickableCard';
import {Grid} from '@astryxdesign/core/Grid';
import {useMediaQuery} from '@astryxdesign/core/hooks';
import {Icon} from '@astryxdesign/core/Icon';
import {HStack, VStack, StackItem} from '@astryxdesign/core/Stack';
import {Stepper, Step} from '@astryxdesign/core/Stepper';
import {Heading, Text} from '@astryxdesign/core/Text';
import {
  BeakerIcon,
  BookOpenIcon,
  CalculatorIcon,
  CalendarDaysIcon,
  ChartBarIcon,
  BanknotesIcon,
  MagnifyingGlassIcon,
  PrinterIcon,
  ShoppingCartIcon,
  SparklesIcon,
  UserGroupIcon,
} from '@heroicons/react/24/outline';
import {DB_SIZE} from '../data/dishdb';
import {iso, MEALS, TODAY, addDays, dayLabel, dayNutri, dishesOf, filledCount, fromIso, manwon, r0, servingsPerDay} from '../data/plan';
import {useStore, type Page} from '../store';
import {Stat} from '../ui';

export function HomePage() {
  const isNarrow = useMediaQuery('(max-width: 760px)', false);
  const {week, servings, order, targets, go, ledger, monthBudget} = useStore();
  const monthSpend = ledger.filter(e => e.date.startsWith(iso(TODAY).slice(0, 7))).reduce((a, e) => a + e.amount, 0);
  const filled = filledCount(week);
  const start = fromIso(week.start);
  const step = !filled ? 0 : !week.confirmedAt ? (filled < 21 ? 0 : 1) : 2;
  const perDay = servingsPerDay(servings);
  const treat = perDay - MEALS.reduce((a, m) => a + servings.일반식[m], 0);
  const avgKcal = filled ? week.days.reduce((a, d) => a + dayNutri(d).kcal, 0) / 7 : 0;
  const total = order.reduce((a, l) => a + l.amount, 0);
  const firstDay = week.days[0];

  const next: {title: string; desc: string; badge: string; tone: 'error' | 'warning' | 'info' | 'success'; page: Page; button: string} = !filled
    ? {title: '다음 주 식단을 만들어요', desc: '엑셀로 가져오거나, 자동 작성으로 한 번에 채운 뒤 고치면 돼요.', badge: '할 일', tone: 'warning', page: 'board', button: '식단 작성'}
    : !week.confirmedAt
      ? {title: `다음 주 식단 ${filled}/21끼 작성됨 — 확정하면 발주 품목이 나와요`, desc: '영양 확인 후 [식단 확정하기]를 누르세요. 확정 전엔 발주량을 계산하지 않아요.', badge: '오늘 할 일', tone: 'warning', page: 'board', button: '식단 보러 가기'}
      : {title: `발주할 품목 ${new Set(order.filter(l => l.units > 0).map(l => l.ing.id)).size}가지 — 업체별로 보내세요`, desc: `◇◇식품은 ${dayLabel(addDays(start, -2))} 납품, 나머지는 사용 전날 납품이에요.`, badge: '발주', tone: 'info', page: 'orders', button: '발주 품목 보기'};

  const tools: {page: Page; icon: HomeIconT; title: string; desc: string}[] = [
    {page: 'nutrition', icon: ChartBarIcon, title: '영양 분석', desc: '하루·끼니별 열량·나트륨'},
    {page: 'print', icon: PrinterIcon, title: '게시용 식단표', desc: '알레르기 번호까지 인쇄'},
    {page: 'fooddb', icon: MagnifyingGlassIcon, title: '음식 영양 사전', desc: `식약처 DB ${r0(DB_SIZE)}개`},
    {page: 'recipes', icon: BookOpenIcon, title: '레시피', desc: '1인량·N명분 구매량'},
    {page: 'tools', icon: CalculatorIcon, title: '계산기', desc: '요구량·경관영양·소독액'},
    {page: 'ledger', icon: BanknotesIcon, title: '가계부', desc: '발주 금액·월 예산'},
  ];

  return (
    <VStack gap={8}>
      <Card padding={isNarrow ? 5 : 8} elevation="low">
        <HStack gap={6} vAlign="center" wrap="wrap">
          <StackItem size="fill">
            <VStack gap={2}>
              <Text type="body" color="secondary">
                {dayLabel(TODAY)} · ○○병원 영양실
              </Text>
              <Heading level={1}>영양사님, 좋은 아침이에요</Heading>
              <Text type="large" color="secondary">
                식단 작성 → 확정 → 발주 → 검수를 한 곳에서. 영양가는 식약처 음식 영양DB로 바로 계산돼요.
              </Text>
            </VStack>
          </StackItem>
          <HStack gap={2} wrap="wrap">
            <Button label="자동으로 식단 만들기" variant="secondary" size="lg" icon={<Icon icon={SparklesIcon} />} onClick={() => go('board')} />
            <Button label="식단 작성" variant="primary" size="lg" icon={<Icon icon={CalendarDaysIcon} />} onClick={() => go('board')} />
          </HStack>
        </HStack>
      </Card>

      <Card padding={6} elevation="low">
        <VStack gap={5}>
          <HStack hAlign="between" vAlign="center" wrap="wrap" gap={2}>
            <Heading level={3}>
              다음 주 식단 · {dayLabel(start)} – {dayLabel(addDays(start, 6))}
            </Heading>
            <Badge variant={next.tone} label={next.badge} />
          </HStack>
          <Stepper activeStep={step} label="이번 주 진행">
            <Step step={0} label="식단 작성" description={`${filled}/21끼`} status={filled === 21 ? 'success' : undefined} />
            <Step step={1} label="확정" description={week.confirmedAt ?? '아직'} status={week.confirmedAt ? 'success' : undefined} />
            <Step step={2} label="발주" description={week.confirmedAt ? manwon(total) : '확정 후 계산'} />
            <Step step={3} label="검수" description="납품일마다" />
          </Stepper>
          <HStack gap={4} vAlign="center" wrap="wrap">
            <StackItem size="fill">
              <VStack gap={1}>
                <Text type="large" weight="semibold">
                  {next.title}
                </Text>
                <Text color="secondary">{next.desc}</Text>
              </VStack>
            </StackItem>
            <Button label={next.button} variant="primary" onClick={() => go(next.page)} />
          </HStack>
        </VStack>
      </Card>

      <Grid columns={{minWidth: 160, max: 4, repeat: 'fit'}} gap={4}>
        <Stat tone="blue" icon={UserGroupIcon} label="하루 식수" value={`${perDay}식`} hint={`환자식 · 치료식 ${treat}식 포함`} />
        <Stat tone="yellow" icon={BeakerIcon} label="하루 평균 열량" value={filled ? `${r0(avgKcal)}kcal` : '—'} hint={`목표 ${r0(targets.dayKcal)}kcal`} />
        <Stat tone="orange" icon={ShoppingCartIcon} label="다음 주 재료비" value={week.confirmedAt ? manwon(total) : '확정 후'} hint="예시 단가" />
        <Stat icon={BanknotesIcon} label="이번 달 식재료비" value={manwon(monthSpend)} hint={`예산 ${manwon(monthBudget)}의 ${r0((monthSpend / monthBudget) * 100)}%`} />
      </Grid>

      <HStack gap={6} vAlign="start" wrap="wrap">
        <StackItem size="fill">
          <VStack gap={3}>
            <Heading level={3}>{dayLabel(start)} 첫날 식단</Heading>
            <Grid columns={{minWidth: 200, max: 3, repeat: 'fit'}} gap={3}>
              {MEALS.map(m => (
                <Card key={m} padding={4}>
                  <VStack gap={2}>
                    <Badge variant={m === '조식' ? 'yellow' : m === '중식' ? 'green' : 'blue'} label={m} />
                    {dishesOf(firstDay[m]).length ? (
                      dishesOf(firstDay[m]).map(x => (
                        <Text key={x} type="body">
                          {x}
                        </Text>
                      ))
                    ) : (
                      <Text color="secondary">비어 있음</Text>
                    )}
                  </VStack>
                </Card>
              ))}
            </Grid>
          </VStack>
        </StackItem>
        <VStack gap={3} width={360}>
          <Heading level={3}>자주 쓰는 도구</Heading>
          <Grid columns={2} gap={2}>
            {tools.map(t => (
              <ClickableCard key={t.page} label={t.title} padding={3} onClick={() => go(t.page)}>
                <VStack gap={1}>
                  <Icon icon={t.icon} size="md" color="accent" />
                  <Text weight="semibold">{t.title}</Text>
                  <Text type="supporting" color="secondary">
                    {t.desc}
                  </Text>
                </VStack>
              </ClickableCard>
            ))}
          </Grid>
        </VStack>
      </HStack>
    </VStack>
  );
}
type HomeIconT = typeof BeakerIcon;
