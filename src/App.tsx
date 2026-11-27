import {AppShell} from '@astryxdesign/core/AppShell';
import {Badge} from '@astryxdesign/core/Badge';
import {Icon} from '@astryxdesign/core/Icon';
import {SideNav, SideNavHeading, SideNavItem, SideNavSection} from '@astryxdesign/core/SideNav';
import {HStack, VStack} from '@astryxdesign/core/Stack';
import {StatusDot} from '@astryxdesign/core/StatusDot';
import {Text} from '@astryxdesign/core/Text';
import {TopNav} from '@astryxdesign/core/TopNav';
import {useMediaQuery} from '@astryxdesign/core/hooks';
import {useState} from 'react';
import {Theme} from '@astryxdesign/core/theme';
import {InternationalizationProvider} from '@astryxdesign/core/i18n';
import {Button} from '@astryxdesign/core/Button';
import {themes, defaultThemeSlug} from './astryx-themes';
import {
  BeakerIcon,
  BookOpenIcon,
  CalculatorIcon,
  CalendarDaysIcon,
  ChartBarIcon,
  ClipboardDocumentListIcon,
  Cog6ToothIcon,
  HomeIcon,
  MagnifyingGlassIcon,
  PrinterIcon,
  ShoppingCartIcon,
  ArchiveBoxIcon,
  UserGroupIcon,
  BanknotesIcon,
  SunIcon,
  MoonIcon,
  ComputerDesktopIcon,
} from '@heroicons/react/24/outline';

type Mode = 'light' | 'dark' | 'system';
const MODE_KEY = 'dietitian-helper-mode';
const NEXT: Record<Mode, Mode> = {system: 'light', light: 'dark', dark: 'system'};
const MODE_LABEL: Record<Mode, string> = {system: '화면 모드: 기기 설정 따름', light: '화면 모드: 라이트', dark: '화면 모드: 다크'};
const MODE_ICON = {system: ComputerDesktopIcon, light: SunIcon, dark: MoonIcon};
import {filledCount, servingsPerDay} from './data/plan';
import {StoreProvider, useStore, type Page} from './store';
import {HomePage} from './pages/Home';
import {BoardPage} from './pages/Board';
import {OrdersPage} from './pages/Orders';
import {NutritionPage, PrintPage} from './pages/Analysis';
import {InspectPage, ServingsPage, SettingsPage, StockPage} from './pages/Ops';
import {FoodDbPage, RecipesPage} from './pages/Library';
import {ToolsPage} from './pages/Tools';
import {LedgerPage} from './pages/Ledger';

const NAV: {title: string; items: {key: Page; label: string; icon: typeof HomeIcon}[]}[] = [
  {title: '', items: [{key: 'home', label: '홈', icon: HomeIcon}]},
  {
    title: '식단',
    items: [
      {key: 'board', label: '식단 작성', icon: CalendarDaysIcon},
      {key: 'nutrition', label: '영양 분석', icon: ChartBarIcon},
      {key: 'print', label: '게시용 식단표', icon: PrinterIcon},
      {key: 'recipes', label: '레시피', icon: BookOpenIcon},
      {key: 'fooddb', label: '음식 영양 사전', icon: MagnifyingGlassIcon},
    ],
  },
  {
    title: '발주',
    items: [
      {key: 'orders', label: '발주 품목', icon: ShoppingCartIcon},
      {key: 'inspect', label: '검수표', icon: ClipboardDocumentListIcon},
      {key: 'ledger', label: '가계부', icon: BanknotesIcon},
      {key: 'stock', label: '재고', icon: ArchiveBoxIcon},
      {key: 'servings', label: '식수', icon: UserGroupIcon},
    ],
  },
  {title: '도구', items: [{key: 'tools', label: '계산기', icon: CalculatorIcon}]},
];

function Shell({mode, setMode}: {mode: Mode; setMode: (m: Mode) => void}) {
  const {page, go, week, order, servings} = useStore();
  const isNarrow = useMediaQuery('(max-width: 760px)', false);
  const filled = filledCount(week);
  const items = new Set(order.filter(l => l.units > 0).map(l => l.ing.id)).size;
  const badge = (k: Page) => {
    if (k === 'board') return week.confirmedAt ? <Badge variant="success" label="확정" /> : <Badge variant="warning" label={`${filled}/21`} />;
    if (k === 'orders' && week.confirmedAt) return <Badge variant="blue" label={String(items)} />;
    return undefined;
  };
  return (
    <AppShell
      height="auto"
      variant="wash"
      contentPadding={isNarrow ? 4 : 8}
      topNav={
        <TopNav
          heading={
            <HStack gap={2} vAlign="center">
              <Icon icon={BeakerIcon} size="md" color="accent" />
              <Text type="large" weight="bold">
                영양사 도우미
              </Text>
              {!isNarrow && <Badge variant="neutral" label="데모 · 예시 데이터" />}
            </HStack>
          }
          endContent={
            <HStack gap={3} vAlign="center">
              {!isNarrow && (
                <HStack gap={2} vAlign="center">
                  <StatusDot variant="success" label="저장됨" />
                  <Text type="supporting" color="secondary">
                    이 PC에만 저장
                  </Text>
                </HStack>
              )}
              <Button label={MODE_LABEL[mode]} variant="ghost" isIconOnly icon={<Icon icon={MODE_ICON[mode]} />} onClick={() => setMode(NEXT[mode])} />
            </HStack>
          }
        />
      }
      sideNav={
        <SideNav
          header={<SideNavHeading heading="○○병원 영양실" subheading={`정형외과 170병상 · 하루 ${servingsPerDay(servings)}식`} />}
          footer={<SideNavItem label="설정" icon={<Icon icon={Cog6ToothIcon} />} isSelected={page === 'settings'} onClick={() => go('settings')} />}
        >
          {NAV.map(g => (
            <SideNavSection key={g.title || 'top'} title={g.title}>
              {g.items.map(i => (
                <SideNavItem key={i.key} label={i.label} icon={<Icon icon={i.icon} />} isSelected={page === i.key} onClick={() => go(i.key)} endContent={badge(i.key)} />
              ))}
            </SideNavSection>
          ))}
        </SideNav>
      }
    >
      <VStack gap={6} maxWidth={1240}>
        {page === 'home' && <HomePage />}
        {page === 'board' && <BoardPage />}
        {page === 'orders' && <OrdersPage />}
        {page === 'nutrition' && <NutritionPage />}
        {page === 'print' && <PrintPage />}
        {page === 'recipes' && <RecipesPage />}
        {page === 'fooddb' && <FoodDbPage />}
        {page === 'inspect' && <InspectPage />}
        {page === 'stock' && <StockPage />}
        {page === 'servings' && <ServingsPage />}
        {page === 'tools' && <ToolsPage />}
        {page === 'ledger' && <LedgerPage />}
        {page === 'settings' && <SettingsPage />}
      </VStack>
    </AppShell>
  );
}

export default function App() {
  const [mode, setModeState] = useState<Mode>(() => (localStorage.getItem(MODE_KEY) as Mode) || 'system');
  const setMode = (m: Mode) => {
    localStorage.setItem(MODE_KEY, m);
    setModeState(m);
  };
  return (
    <InternationalizationProvider locale="ko">
      <Theme theme={themes[defaultThemeSlug]} mode={mode}>
        <StoreProvider>
          <Shell mode={mode} setMode={setMode} />
        </StoreProvider>
      </Theme>
    </InternationalizationProvider>
  );
}
