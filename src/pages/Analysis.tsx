import {useState} from 'react';
import {Badge} from '@astryxdesign/core/Badge';
import {Button} from '@astryxdesign/core/Button';
import {Card} from '@astryxdesign/core/Card';
import {Grid} from '@astryxdesign/core/Grid';
import {Icon} from '@astryxdesign/core/Icon';
import {SegmentedControl, SegmentedControlItem} from '@astryxdesign/core/SegmentedControl';
import {HStack, VStack} from '@astryxdesign/core/Stack';
import {Table} from '@astryxdesign/core/Table';
import {Heading, Text} from '@astryxdesign/core/Text';
import {PrinterIcon} from '@heroicons/react/24/outline';
import {Bar, BarChart, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis} from 'recharts';
import {ALLERGENS, allergensOf} from '../data/catalog';
import {DIETS, MEALS, addDays, dayLabel, dayNutri, dietMeal, dishesOf, fromIso, mealNutri, r0, type Diet} from '../data/plan';
import {useStore} from '../store';
import {PageHeader, Stat} from '../ui';

const C = {
  a: 'var(--color-data-categorical-teal)',
  b: 'var(--color-data-categorical-orange)',
  grid: 'var(--color-border)',
  tick: 'var(--color-text-secondary)',
  ref: 'var(--color-text-secondary)',
};
const tick = {fontSize: 'var(--font-size-sm)', fill: C.tick};

function DietPicker({diet, setDiet}: {diet: Diet; setDiet: (d: Diet) => void}) {
  return (
    <SegmentedControl label="식종" value={diet} onChange={v => setDiet(v as Diet)}>
      {DIETS.map(d => (
        <SegmentedControlItem key={d} value={d} label={d} />
      ))}
    </SegmentedControl>
  );
}

export function NutritionPage() {
  const {week, targets} = useStore();
  const [diet, setDiet] = useState<Diet>('일반식');
  const start = fromIso(week.start);
  const rows = week.days.map((d, i) => {
    const n = dayNutri(d, diet, i);
    const k = n.carb * 4 + n.pro * 4 + n.fat * 9 || 1;
    return {id: String(i), day: dayLabel(addDays(start, i)).replace(/ /, '\n'), short: dayLabel(addDays(start, i)), ...n, cP: (n.carb * 4 * 100) / k, pP: (n.pro * 4 * 100) / k, fP: (n.fat * 9 * 100) / k};
  });
  const avg = (f: (r: (typeof rows)[number]) => number) => rows.reduce((a, r) => a + f(r), 0) / rows.length;
  return (
    <VStack gap={6}>
      <PageHeader eyebrow="영양 분석" title="영양가 산출표" desc="식약처 음식 영양DB × 1인 제공량으로 계산한 하루 영양이에요." actions={<DietPicker diet={diet} setDiet={setDiet} />} />
      <Grid columns={{minWidth: 160, max: 4, repeat: 'fit'}} gap={4}>
        <Stat tone="yellow" label="평균 열량" value={`${r0(avg(r => r.kcal))}kcal`} hint={`목표 ${r0(targets.dayKcal)}kcal`} />
        <Stat tone="green" label="평균 단백질" value={`${r0(avg(r => r.pro))}g`} hint={`최소 ${targets.dayPro}g`} />
        <Stat tone="orange" label="평균 나트륨" value={`${r0(avg(r => r.na))}mg`} hint={`상한 ${r0(targets.dayNa)}mg`} />
        <Stat tone="blue" label="탄·단·지 비율" value={`${r0(avg(r => r.cP))}:${r0(avg(r => r.pP))}:${r0(avg(r => r.fP))}`} hint="권장 55~65 : 7~20 : 15~30" />
      </Grid>
      <Grid columns={{minWidth: 320, max: 2, repeat: 'fit'}} gap={4}>
        <Card padding={5}>
          <VStack gap={3}>
            <Heading level={4}>하루 열량 (kcal)</Heading>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={rows} margin={{top: 20, right: 8, left: -8, bottom: 0}}>
                <CartesianGrid stroke={C.grid} vertical={false} />
                <XAxis dataKey="short" tick={tick} axisLine={false} tickLine={false} tickFormatter={(s: string) => s.split(' ')[0]} />
                <YAxis tick={tick} axisLine={false} tickLine={false} />
                <Tooltip formatter={v => `${r0(Number(v))}kcal`} />
                <ReferenceLine y={targets.dayKcal} stroke={C.ref} strokeDasharray="4 4" label={{value: '목표', position: 'top', fill: C.tick, fontSize: 12}} />
                <Bar dataKey="kcal" name="열량" fill={C.a} radius={[4, 4, 0, 0]} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </VStack>
        </Card>
        <Card padding={5}>
          <VStack gap={3}>
            <Heading level={4}>하루 나트륨 (mg)</Heading>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={rows} margin={{top: 20, right: 8, left: -8, bottom: 0}}>
                <CartesianGrid stroke={C.grid} vertical={false} />
                <XAxis dataKey="short" tick={tick} axisLine={false} tickLine={false} tickFormatter={(s: string) => s.split(' ')[0]} />
                <YAxis tick={tick} axisLine={false} tickLine={false} />
                <Tooltip formatter={v => `${r0(Number(v))}mg`} />
                <ReferenceLine y={targets.dayNa} stroke={C.ref} strokeDasharray="4 4" label={{value: '상한', position: 'top', fill: C.tick, fontSize: 12}} />
                <Bar dataKey="na" name="나트륨" fill={C.b} radius={[4, 4, 0, 0]} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </VStack>
        </Card>
      </Grid>
      <Card padding={2}>
        <Table
          data={rows}
          idKey="id"
          density="balanced"
          columns={[
            {key: 'short', header: '날짜'},
            {key: 'kcal', header: '열량', renderCell: r => <Text weight="semibold">{r0(r.kcal)}kcal</Text>},
            {key: 'carb', header: '탄수화물', renderCell: r => `${r0(r.carb)}g (${r0(r.cP)}%)`},
            {key: 'pro', header: '단백질', renderCell: r => (r.pro < targets.dayPro ? <Badge variant="warning" label={`${r0(r.pro)}g`} /> : `${r0(r.pro)}g`)},
            {key: 'fat', header: '지방', renderCell: r => `${r0(r.fat)}g (${r0(r.fP)}%)`},
            {key: 'na', header: '나트륨', renderCell: r => (r.na > targets.dayNa ? <Badge variant="error" label={`${r0(r.na)}mg`} /> : `${r0(r.na)}mg`)},
            {key: 'k', header: '칼륨', renderCell: r => `${r0(r.k)}mg`},
            {key: 'p', header: '인', renderCell: r => `${r0(r.p)}mg`},
          ]}
        />
      </Card>
      <Text type="supporting" color="secondary">
        영양성분: 식품의약품안전처 「전국통합식품영양성분정보(음식) 표준데이터」(공공데이터포털). 기준: 2025 한국인 영양소 섭취기준 성인 범위 — 목표·상한은 설정에서 병원 기준으로 바꿀 수 있어요. 저염식은 국 1/2 제공으로 계산.
      </Text>
    </VStack>
  );
}

// ---------------------------------------------------------------------------
// 게시용 식단표
// ---------------------------------------------------------------------------

export function PrintPage() {
  const {week} = useStore();
  const [diet, setDiet] = useState<Diet>('일반식');
  const start = fromIso(week.start);
  const rows = MEALS.map(m => ({id: m, meal: m}));
  return (
    <VStack gap={6}>
      <PageHeader
        eyebrow="게시용 식단표"
        title="주간 식단표"
        desc="병동·식당 게시용. 메뉴 옆 숫자는 알레르기 유발물질 번호예요(레시피 재료로 자동 표시)."
        actions={
          <>
            <DietPicker diet={diet} setDiet={setDiet} />
            <Button label="인쇄" variant="primary" icon={<Icon icon={PrinterIcon} />} onClick={() => window.print()} />
          </>
        }
      />
      <Card padding={6}>
        <VStack gap={4}>
          <HStack hAlign="between" vAlign="end" wrap="wrap">
            <Heading level={2}>
              ○○병원 {diet} 식단표
            </Heading>
            <Text color="secondary">
              {dayLabel(start)} – {dayLabel(addDays(start, 6))}
            </Text>
          </HStack>
          <Table
            data={rows}
            idKey="id"
            density="compact"
            dividers="grid"
            verticalAlign="top"
            columns={[
              {key: 'meal', header: '', width: {type: 'pixel', value: 76}, renderCell: r => <Text weight="bold">{r.meal}</Text>},
              ...week.days.map((d, i) => ({
                key: String(i),
                header: dayLabel(addDays(start, i)),
                renderCell: (r: (typeof rows)[number]) => {
                  const mp = dietMeal(d[r.meal], diet, i);
                  const names = dishesOf(mp);
                  return (
                    <VStack gap={0.5}>
                      {names.map(x => (
                        <Text key={x} type="supporting">
                          {x}
                          <Text as="span" type="supporting" color="secondary">
                            {allergensOf(x).length ? ` ${allergensOf(x).join('.')}` : ''}
                          </Text>
                        </Text>
                      ))}
                      {names.length > 0 && (
                        <Text type="supporting" color="accent" weight="semibold">
                          {r0(mealNutri(mp, diet).kcal)}kcal
                        </Text>
                      )}
                    </VStack>
                  );
                },
              })),
            ]}
          />
          <Text type="supporting" color="secondary">
            알레르기: {Object.entries(ALLERGENS).map(([k, v]) => `${k}.${v}`).join(' ')}
          </Text>
        </VStack>
      </Card>
    </VStack>
  );
}
