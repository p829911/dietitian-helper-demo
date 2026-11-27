import {useMemo, useState} from 'react';
import {Badge} from '@astryxdesign/core/Badge';
import {Card} from '@astryxdesign/core/Card';
import {ClickableCard} from '@astryxdesign/core/ClickableCard';
import {Grid} from '@astryxdesign/core/Grid';
import {NumberInput} from '@astryxdesign/core/NumberInput';
import {HStack, VStack, StackItem} from '@astryxdesign/core/Stack';
import {Table} from '@astryxdesign/core/Table';
import {TabList, Tab} from '@astryxdesign/core/TabList';
import {Heading, Text} from '@astryxdesign/core/Text';
import {TextInput} from '@astryxdesign/core/TextInput';
import {useMediaQuery} from '@astryxdesign/core/hooks';
import {MagnifyingGlassIcon} from '@heroicons/react/24/outline';
import {ALLERGENS, ING, POOL, SLOTS, allergensOf, recipeCost, vendorOf, type Slot} from '../data/catalog';
import {DB, DB_SIZE, dishInfo, norm} from '../data/dishdb';
import {r0, weight, won} from '../data/plan';
import {PageHeader, SLOT_BADGE} from '../ui';

// ---------------------------------------------------------------------------
// 레시피
// ---------------------------------------------------------------------------
export function RecipesPage() {
  const [slot, setSlot] = useState<Slot>('주찬');
  const [dish, setDish] = useState('제육볶음');
  const [n, setN] = useState(150);
  const isNarrow = useMediaQuery('(max-width: 900px)', false);
  const list = POOL.filter(p => p.slot === slot);
  const p = POOL.find(x => x.name === dish) ?? list[0];
  const info = dishInfo(p.name);
  const rows = Object.entries(p.recipe).map(([id, g]) => ({id, ing: ING[id], g}));
  return (
    <VStack gap={6}>
      <PageHeader eyebrow="급식" title="레시피" desc={`1인 정미량(손질 후 들어가는 양) 기준 ${POOL.length}개 메뉴. 가식부율로 나눠 구매량을 계산해요.`} />
      <TabList value={slot} onChange={v => setSlot(v as Slot)} hasDivider>
        {SLOTS.map(s => (
          <Tab key={s} value={s} label={s} endContent={<Badge variant="neutral" label={String(POOL.filter(p => p.slot === s).length)} />} />
        ))}
      </TabList>
      <HStack gap={6} vAlign="start" wrap={isNarrow ? 'wrap' : 'nowrap'}>
        <VStack gap={2} width={isNarrow ? '100%' : 260}>
          <Grid columns={isNarrow ? 2 : 1} gap={1}>
            {list.map(x => (
              <ClickableCard key={x.name} label={x.name} padding={3} variant={x.name === p.name ? 'green' : 'default'} onClick={() => setDish(x.name)}>
                <HStack hAlign="between" vAlign="center">
                  <Text weight={x.name === p.name ? 'semibold' : undefined}>{x.name}</Text>
                  <Text type="supporting" color="secondary">
                    {x.method}
                  </Text>
                </HStack>
              </ClickableCard>
            ))}
          </Grid>
        </VStack>
        <StackItem size="fill">
          <VStack gap={4}>
            <Card padding={5}>
              <VStack gap={3}>
                <HStack gap={2} vAlign="center" wrap="wrap">
                  <Heading level={2}>{p.name}</Heading>
                  <Badge variant={SLOT_BADGE[p.slot]} label={p.slot} />
                  <Badge variant="neutral" label={`${p.main} · ${p.method}`} />
                  {p.soft && <Badge variant="blue" label="죽식 가능" />}
                </HStack>
                <Text color="secondary">
                  1인 {info.portion}g · {r0(info.n.kcal)}kcal · 단백질 {r0(info.n.pro)}g · 나트륨 {r0(info.n.na)}mg · 재료비 {won(recipeCost(p.name))}
                  {allergensOf(p.name).length ? ` · 알레르기 ${allergensOf(p.name).map(a => ALLERGENS[a]).join(', ')}` : ''}
                </Text>
              </VStack>
            </Card>
            <NumberInput label="몇 명분" value={n} min={1} isIntegerOnly units="명" onChange={setN} width={180} />
            <Card padding={2}>
              <Table
                data={rows}
                idKey="id"
                density="balanced"
                columns={[
                  {key: 'name', header: '재료', renderCell: x => <Text weight="semibold">{x.ing.name}</Text>},
                  {key: 'g', header: '1인 정미량', renderCell: x => `${x.g}g`},
                  {key: 'y', header: '가식부율', renderCell: x => `${Math.round(x.ing.yieldRate * 100)}%`},
                  {key: 'buy', header: `${n}명분 구매량`, renderCell: x => <Text weight="bold">{weight((x.g * n) / x.ing.yieldRate)}</Text>},
                  {key: 'v', header: '업체', renderCell: x => vendorOf(x.ing.vendor).name},
                ]}
              />
            </Card>
          </VStack>
        </StackItem>
      </HStack>
    </VStack>
  );
}

// ---------------------------------------------------------------------------
// 음식 영양 사전 (식약처 DB)
// ---------------------------------------------------------------------------
export function FoodDbPage() {
  const [q, setQ] = useState('미역국');
  const hits = useMemo(() => {
    const k = norm(q);
    if (!k) return [];
    return DB.filter(d => norm(d.name).includes(k)).slice(0, 60);
  }, [q]);
  return (
    <VStack gap={6}>
      <PageHeader eyebrow="음식 영양 사전" title="음식 영양 검색" desc={`식약처 음식 영양성분DB ${r0(DB_SIZE)}개 — 가정식·산업체급식·학교급식 기준값. 100g당과 1인분(기본 제공량)으로 보여줘요.`} />
      <TextInput label="음식 이름" value={q} onChange={setQ} startIcon={MagnifyingGlassIcon} placeholder="예: 된장국, 제육, 나물" hasClear />
      <Text color="secondary">{hits.length >= 60 ? '60개 이상 — 더 자세히 쳐 보세요' : `${hits.length}개`}</Text>
      <Card padding={2}>
        <Table
          data={hits}
          idKey="name"
          density="balanced"
          columns={[
            {key: 'name', header: '음식', renderCell: d => <VStack gap={0}><Text weight="semibold">{d.name}</Text><Text type="supporting" color="secondary">{d.cat} · {d.origin}</Text></VStack>},
            {key: 'kcal', header: '100g 열량', renderCell: d => `${r0(d.per100.kcal)}kcal`},
            {key: 'serv', header: '1인분', renderCell: d => {
              const i = dishInfo(d.name);
              return `${i.portion}g · ${r0(i.n.kcal)}kcal`;
            }},
            {key: 'pro', header: '단백질', renderCell: d => `${d.per100.pro}g`},
            {key: 'na', header: '나트륨', renderCell: d => `${r0(d.per100.na)}mg`},
            {key: 'k', header: '칼륨', renderCell: d => `${r0(d.per100.k)}mg`},
            {key: 'p', header: '인', renderCell: d => `${r0(d.per100.p)}mg`},
          ]}
        />
      </Card>
      <Text type="supporting" color="secondary">
        출처: 식품의약품안전처 「전국통합식품영양성분정보(음식) 표준데이터」(공공데이터포털 15100070). 100g당 값, 1인분은 앱의 기본 제공량(밥 230g·국 200g·주찬 100g·부찬 60g·김치 40g).
      </Text>
    </VStack>
  );
}
