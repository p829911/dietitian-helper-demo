import {useState} from 'react';
import {Button} from '@astryxdesign/core/Button';
import {Card} from '@astryxdesign/core/Card';
import {Grid} from '@astryxdesign/core/Grid';
import {MetadataList, MetadataListItem} from '@astryxdesign/core/MetadataList';
import {NumberInput} from '@astryxdesign/core/NumberInput';
import {SegmentedControl, SegmentedControlItem} from '@astryxdesign/core/SegmentedControl';
import {Selector} from '@astryxdesign/core/Selector';
import {VStack} from '@astryxdesign/core/Stack';
import {TabList, Tab} from '@astryxdesign/core/TabList';
import {Text} from '@astryxdesign/core/Text';
import {PageHeader} from '../ui';
import {r0} from '../data/plan';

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

export function ToolsPage() {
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
      <PageHeader eyebrow="도구" title="계산기" desc="숫자만 넣고 계산해요. 이름·등록번호 칸이 없고 아무것도 저장하지 않아요." />
      <TabList value={tab} onChange={setTab} hasDivider>
        <Tab value="energy" label="열량·단백질·수분" />
        <Tab value="tube" label="경관영양" />
        <Tab value="chlorine" label="소독액 희석" />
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

      {tab === "chlorine" && <ChlorineCalc />}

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


// 차아염소산나트륨 희석: 원액(mL) = 목표 ppm × 물(L) ÷ (유효염소 % × 10)
function ChlorineCalc() {
  const [pct, setPct] = useState(4);
  const [ppm, setPpm] = useState(200);
  const [liter, setLiter] = useState(10);
  const ml = (ppm * liter) / (pct * 10);
  const times = (pct * 10000) / ppm;
  return (
    <Grid columns={{minWidth: 300, max: 2, repeat: 'fit'}} gap={4}>
      <Card padding={5}>
        <VStack gap={4}>
          <NumberInput label="원액 유효염소 농도" value={pct} onChange={setPct} units="%" step={0.5} min={0.1} />
          <NumberInput label="만들 농도" value={ppm} onChange={setPpm} units="ppm" step={50} min={1} description="예: 채소·과일 100ppm, 조리기구·도마 200ppm (병원 기준 확인)" />
          <NumberInput label="물의 양" value={liter} onChange={setLiter} units="L" min={0.5} step={0.5} />
        </VStack>
      </Card>
      <Card padding={5}>
        <MetadataList label={{position: 'start', width: 120}}>
          <Result label="넣을 원액" value={`${r0(ml)} mL`} hint={`${ppm}ppm × ${liter}L ÷ (${pct}% × 10)`} />
          <Result label="희석 배수" value={`${r0(times)}배`} hint="원액 1 : 물 (배수−1)" />
          <Result label="종이컵으로" value={`약 ${(ml / 180).toFixed(1)}컵`} hint="종이컵 1컵 ≈ 180mL" />
        </MetadataList>
      </Card>
    </Grid>
  );
}
