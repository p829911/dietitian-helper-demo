import type {ReactNode} from 'react';
import {Badge} from '@astryxdesign/core/Badge';
import {Card} from '@astryxdesign/core/Card';
import {HStack, VStack, StackItem} from '@astryxdesign/core/Stack';
import {Heading, Text} from '@astryxdesign/core/Text';
import {ProgressBar} from '@astryxdesign/core/ProgressBar';
import {Icon} from '@astryxdesign/core/Icon';
import type {Slot} from './data/catalog';
import {dishInfo} from './data/dishdb';
import {r0} from './data/plan';

export const SLOT_BADGE: Record<Slot, 'neutral' | 'blue' | 'orange' | 'green' | 'red' | 'purple'> = {
  밥: 'neutral',
  국: 'blue',
  주찬: 'orange',
  부찬: 'green',
  김치: 'red',
  후식: 'purple',
};

export function PageHeader({eyebrow, title, desc, actions}: {eyebrow?: string; title: string; desc?: ReactNode; actions?: ReactNode}) {
  return (
    <HStack gap={4} vAlign="end" hAlign="between" wrap="wrap">
      <StackItem size="fill">
        <VStack gap={1}>
          {eyebrow && (
            <Text type="supporting" color="accent" weight="semibold">
              {eyebrow}
            </Text>
          )}
          <Heading level={1}>{title}</Heading>
          {desc && (
            <Text type="large" color="secondary">
              {desc}
            </Text>
          )}
        </VStack>
      </StackItem>
      {actions && (
        <HStack gap={2} wrap="wrap" vAlign="center">
          {actions}
        </HStack>
      )}
    </HStack>
  );
}

export function Stat({label, value, hint, tone = 'default', icon}: {label: string; value: string; hint?: string; tone?: 'default' | 'green' | 'blue' | 'orange' | 'purple' | 'yellow' | 'red'; icon?: typeof import('@heroicons/react/24/outline').HomeIcon}) {
  return (
    <Card variant={tone} padding={5}>
      <VStack gap={2}>
        <HStack gap={2} vAlign="center">
          {icon && <Icon icon={icon} size="sm" color="secondary" />}
          <Text type="body" color="secondary">
            {label}
          </Text>
        </HStack>
        <Text type="display-3" weight="semibold">
          {value}
        </Text>
        {hint && (
          <Text type="supporting" color="secondary">
            {hint}
          </Text>
        )}
      </VStack>
    </Card>
  );
}

export function Meter({label, value, target, unit, mode}: {label: string; value: number; target: number; unit: string; mode: 'max' | 'min' | 'near'}) {
  const ratio = value / target;
  const variant = mode === 'max' ? (ratio > 1 ? 'error' : ratio > 0.9 ? 'warning' : 'success') : mode === 'min' ? (ratio >= 1 ? 'success' : ratio >= 0.85 ? 'warning' : 'error') : Math.abs(ratio - 1) <= 0.1 ? 'success' : Math.abs(ratio - 1) <= 0.2 ? 'warning' : 'error';
  return (
    <VStack gap={1}>
      <HStack hAlign="between" vAlign="center">
        <Text type="body">{label}</Text>
        <Text type="body" weight="semibold">
          {r0(value)}
          <Text as="span" type="supporting" color="secondary">
            {' '}/ {r0(target)}
            {unit}
          </Text>
        </Text>
      </HStack>
      <ProgressBar label={label} isLabelHidden value={Math.min(100, ratio * 100)} variant={variant} />
    </VStack>
  );
}

// 메뉴 한 줄: 슬롯 색 점 + 이름
export function DishText({name, changed, size = 'body'}: {name: string; changed?: boolean; size?: 'body' | 'supporting'}) {
  const info = dishInfo(name);
  return (
    <Text type={size} weight={changed ? 'semibold' : undefined} color={changed ? 'accent' : info.source === '없음' ? 'secondary' : undefined}>
      {name}
      {changed ? ' ↺' : ''}
    </Text>
  );
}

export function SlotBadge({slot}: {slot: Slot}) {
  return <Badge variant={SLOT_BADGE[slot]} label={slot} />;
}
