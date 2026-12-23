/* eslint-disable react-hooks/refs -- PanResponder is created once; its callbacks only read refs inside gesture events. */
import { useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import {
  FlatList,
  Modal,
  PanResponder,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
  type FlatListInstance,
  type ListRenderItem,
  type ViewInstance,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/hooks/useTheme';
import { addDays, fmtDate, fmtTime12, todayStr } from '@/lib/datetime';
import { tapHaptic } from '@/lib/haptics';
import { FONTS } from '@/lib/theme';
import type { VibrationMode } from '@/lib/types';
import {
  buildDateRoll,
  dialAngle,
  dialDragDirection,
  DIAL_RADIUS,
  DIAL_STEP_RADIANS,
  HOUR_ITEMS,
  joinTime,
  MINUTE_ITEMS,
  normalizeAngleDelta,
  PERIOD_ITEMS,
  shortDateLabel,
  splitTime,
  wrapIndex,
  type RollItem,
} from '@/lib/when';
import { useStore } from '@/store/useStore';

import { Icon } from './ui/Icon';
import { AppText } from './ui/Text';

const DATE_CHIP_W = 94;
const DATE_GAP = 8;
const DATE_STEP = DATE_CHIP_W + DATE_GAP;

interface DialProps {
  items: RollItem[];
  value: string;
  onChange: (value: string) => void;
  label: string;
  side: 'left' | 'right';
  diameter: number;
}

interface DialDragState {
  active: boolean;
  centerX: number;
  centerY: number;
  lastAngle: number;
  accumulated: number;
  startIndex: number;
  lastStep: number;
}

interface DialLiveState {
  items: RollItem[];
  selectedIndex: number;
  onChange: (value: string) => void;
  diameter: number;
  side: 'left' | 'right';
  vibration: VibrationMode;
}

/** Build the one-time pan responder; event callbacks read the latest props from refs. */
function createDialResponder(
  dialRef: RefObject<ViewInstance | null>,
  drag: RefObject<DialDragState>,
  stateRef: RefObject<DialLiveState>,
) {
  return PanResponder.create({
    onStartShouldSetPanResponder: () => false,
    onMoveShouldSetPanResponder: (_event, gesture) =>
      Math.abs(gesture.dx) + Math.abs(gesture.dy) > 6,
    onPanResponderGrant: (event) => {
      const { pageX, pageY } = event.nativeEvent;
      const radius = stateRef.current.diameter / 2;
      const begin = (centerX: number, centerY: number) => {
        const index = stateRef.current.selectedIndex;
        drag.current = {
          active: true,
          centerX,
          centerY,
          lastAngle: Math.atan2(pageY - centerY, pageX - centerX),
          accumulated: 0,
          startIndex: index,
          lastStep: 0,
        };
      };
      const node = dialRef.current;
      if (node?.measure) {
        node.measure((_x, _y, _w, _h, px, py) => begin(px + radius, py + radius));
      }
    },
    onPanResponderMove: (event) => {
      const dragState = drag.current;
      if (!dragState.active) return;
      const { pageX, pageY } = event.nativeEvent;
      const angle = Math.atan2(pageY - dragState.centerY, pageX - dragState.centerX);
      dragState.accumulated += normalizeAngleDelta(angle - dragState.lastAngle);
      dragState.lastAngle = angle;
      const current = stateRef.current;
      const direction = dialDragDirection(current.side);
      const steps = Math.round((dragState.accumulated / DIAL_STEP_RADIANS) * direction);
      if (steps === dragState.lastStep) return;
      dragState.lastStep = steps;
      const nextIndex = wrapIndex(dragState.startIndex + steps, current.items.length);
      tapHaptic(current.vibration);
      current.onChange(current.items[nextIndex].value);
    },
    onPanResponderRelease: () => {
      drag.current.active = false;
    },
    onPanResponderTerminate: () => {
      drag.current.active = false;
    },
    onPanResponderTerminationRequest: () => true,
  });
}

/**
 * One circular rotatable dial. Seven values ring the disc around the selected
 * centre value; the two dials mirror each other so the chosen hour and minute
 * sit next to the centre of the sheet. Drag around the disc or tap a value.
 */
function DialWheel({ items, value, onChange, label, side, diameter }: DialProps) {
  const t = useTheme();
  const vibration = useStore((s) => s.settings.vibration);
  const dialRef = useRef<ViewInstance | null>(null);
  const selectedIndex = Math.max(
    0,
    items.findIndex((item) => item.value === value),
  );

  // PanResponder is created once; effects keep it reading fresh props.
  const stateRef = useRef<DialLiveState>({ items, selectedIndex, onChange, diameter, side, vibration });
  useEffect(() => {
    stateRef.current = { items, selectedIndex, onChange, diameter, side, vibration };
  });
  const drag = useRef<DialDragState>({
    active: false,
    centerX: 0,
    centerY: 0,
    lastAngle: 0,
    accumulated: 0,
    startIndex: 0,
    lastStep: 0,
  });

  const responder = useMemo(
    () => createDialResponder(dialRef, drag, stateRef),
    [dialRef, drag, stateRef],
  );

  const radiusPx = diameter * 0.345;
  const center = diameter / 2;
  const itemWidth = diameter * 0.34;
  const activeFont = Math.max(26, Math.round(diameter * 0.19));
  const restFont = Math.max(13, Math.round(diameter * 0.09));

  const slots = [];
  for (let offset = -DIAL_RADIUS; offset <= DIAL_RADIUS; offset++) {
    const index = wrapIndex(selectedIndex + offset, items.length);
    const item = items[index];
    const active = offset === 0;
    const angle = dialAngle(side, offset);
    const x = center + Math.cos(angle) * radiusPx;
    const y = center + Math.sin(angle) * radiusPx;
    const height = active ? Math.round(diameter * 0.24) : Math.round(diameter * 0.17);
    const opacity = active ? 1 : Math.abs(offset) === 1 ? 0.68 : Math.abs(offset) === 2 ? 0.46 : 0.34;
    slots.push({
      key: `${item.value}-${offset}`,
      item,
      active,
      left: x - itemWidth / 2,
      top: y - height / 2,
      height,
      opacity,
      zIndex: active ? 7 : 1,
    });
  }
  // Paint the selected value last so it always sits on top.
  slots.sort((a, b) => a.zIndex - b.zIndex);

  return (
    <View style={styles.dialColumn}>
      <View
        ref={dialRef}
        {...responder.panHandlers}
        accessibilityLabel={`${label} dial`}
        style={[
          styles.dial,
          {
            width: diameter,
            height: diameter,
            borderRadius: diameter / 2,
            backgroundColor: t.panelInk,
          },
        ]}>
        {slots.map((slot) => (
          <Pressable
            key={slot.key}
            accessibilityRole="button"
            accessibilityLabel={`${label} ${slot.item.label}`}
            accessibilityState={{ selected: slot.active }}
            onPress={() => {
              if (slot.active) return;
              tapHaptic(vibration);
              onChange(slot.item.value);
            }}
            style={{
              position: 'absolute',
              left: slot.left,
              top: slot.top,
              width: itemWidth,
              height: slot.height,
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: slot.zIndex,
            }}>
            <AppText
              numberOfLines={1}
              style={{
                color: t.panel,
                opacity: slot.opacity,
                fontFamily: slot.active ? FONTS.monoBold : FONTS.mono,
                fontWeight: slot.active ? '700' : '400',
                fontSize: slot.active ? activeFont : restFont,
                lineHeight: slot.active ? Math.round(activeFont * 1.05) : Math.round(restFont * 1.1),
                letterSpacing: slot.active ? -1 : -0.2,
                textAlign: 'center',
                fontVariant: ['tabular-nums'],
                includeFontPadding: false,
              }}>
              {slot.item.label}
            </AppText>
          </Pressable>
        ))}
      </View>
      <AppText variant="micro" color={t.panelMuted} style={styles.dialLabel}>
        {label}
      </AppText>
    </View>
  );
}

/**
 * The single date + time setter for an alarm. Time is chosen on two circular
 * dials that mirror each other (hour left, minute right) with an AM/PM toggle;
 * dates stay on quick chips plus a horizontal date ribbon in the dark sheet.
 */
export function WhenSheet({
  visible,
  date,
  time,
  onChange,
  onClose,
}: {
  visible: boolean;
  date: string;
  time: string;
  onChange: (next: { date: string; time: string }) => void;
  onClose: () => void;
}) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const vibration = useStore((s) => s.settings.vibration);
  const today = todayStr();
  // Build the roll once from the date the editor opened on so scrolling never
  // rebuilds hundreds of rows.
  const [dateItems] = useState(() => buildDateRoll(date, today));
  const ribbonRef = useRef<FlatListInstance | null>(null);

  const { hour, minute, period } = splitTime(time);
  const quickDates = [
    { label: 'Today', value: today },
    { label: 'Tomorrow', value: addDays(today, 1) },
    { label: 'In a week', value: addDays(today, 7) },
  ];

  const diameter = Math.max(
    112,
    Math.floor(Math.min(176, (width - 32 - 14) / 2, height * 0.205)),
  );

  const pickDate = (next: string) => {
    tapHaptic(vibration);
    onChange({ date: next, time });
  };

  const setTime = (nextHour: string, nextMinute: string, nextPeriod: string) => {
    onChange({ date, time: joinTime(nextHour, nextMinute, nextPeriod) });
  };

  const renderDate: ListRenderItem<RollItem> = ({ item }) => {
    const active = item.value === date;
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Choose date ${item.label}`}
        accessibilityState={{ selected: active }}
        onPress={() => pickDate(item.value)}
        style={({ pressed }) => [
          styles.dateChip,
          {
            borderColor: active ? t.alert : t.panelMuted,
            backgroundColor: active ? t.alert : 'transparent',
            opacity: pressed ? 0.75 : 1,
          },
        ]}>
        <AppText
          variant="micro"
          color={active ? t.alertInk : t.panelInk}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.75}
          style={styles.dateChipText}>
          {shortDateLabel(item.value, today)}
        </AppText>
      </Pressable>
    );
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}>
      <View style={styles.modal}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close date and time picker"
          onPress={onClose}
          style={[styles.backdrop, { backgroundColor: t.overlay }]}
        />
        <View
          style={[
            styles.sheet,
            {
              backgroundColor: t.panel,
              paddingBottom: Math.max(insets.bottom, 16) + 8,
            },
          ]}>
          <View style={[styles.grabber, { backgroundColor: t.panelMuted }]} />

          <View style={styles.head}>
            <AppText variant="label" color={t.panelMuted} style={styles.headTitle}>
              When
            </AppText>
            <View style={[styles.headRule, { backgroundColor: t.panelMuted }]} />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close date and time picker"
              hitSlop={10}
              onPress={onClose}
              style={[styles.close, { borderColor: t.panelMuted }]}>
              <Icon name="x" size={16} color={t.panelInk} />
            </Pressable>
          </View>

          <View style={styles.summary}>
            <AppText color={t.panelInk} style={styles.summaryTime}>
              {fmtTime12(time)}
            </AppText>
            <AppText
              variant="micro"
              color={t.panelMuted}
              numberOfLines={1}
              style={styles.summaryDate}>
              {fmtDate(date)}
            </AppText>
          </View>

          <View style={styles.quickRow}>
            {quickDates.map((item) => {
              const active = item.value === date;
              return (
                <Pressable
                  key={item.label}
                  accessibilityRole="button"
                  accessibilityLabel={`Set date to ${item.label}`}
                  accessibilityState={{ selected: active }}
                  aria-selected={active}
                  onPress={() => pickDate(item.value)}
                  style={({ pressed }) => [
                    styles.quick,
                    {
                      borderColor: active ? t.alert : t.panelMuted,
                      backgroundColor: active ? t.alert : 'transparent',
                      opacity: pressed ? 0.75 : 1,
                    },
                  ]}>
                  <AppText
                    variant="micro"
                    color={active ? t.alertInk : t.panelInk}
                    numberOfLines={1}>
                    {item.label}
                  </AppText>
                </Pressable>
              );
            })}
          </View>

          <View style={styles.dateStripWrap}>
            <FlatList
              ref={ribbonRef}
              horizontal
              data={dateItems}
              extraData={date}
              keyExtractor={(item) => item.value}
              renderItem={renderDate}
              showsHorizontalScrollIndicator={false}
              snapToInterval={DATE_STEP}
              snapToAlignment="start"
              decelerationRate="fast"
              getItemLayout={(_, index) => ({
                length: DATE_STEP,
                offset: DATE_STEP * index,
                index,
              })}
              initialNumToRender={10}
              removeClippedSubviews={false}
              accessibilityLabel="Date ribbon"
            />
          </View>

          <View style={styles.dialRow}>
            <DialWheel
              items={HOUR_ITEMS}
              value={hour}
              onChange={(next) => setTime(next, minute, period)}
              label="Hour"
              side="left"
              diameter={diameter}
            />
            <DialWheel
              items={MINUTE_ITEMS}
              value={minute}
              onChange={(next) => setTime(hour, next, period)}
              label="Minute"
              side="right"
              diameter={diameter}
            />
          </View>

          <View style={styles.periodRow}>
            {PERIOD_ITEMS.map((item) => {
              const active = item.value === period;
              return (
                <Pressable
                  key={item.value}
                  accessibilityRole="button"
                  accessibilityLabel={item.value}
                  accessibilityState={{ selected: active }}
                  aria-selected={active}
                  onPress={() => {
                    tapHaptic(vibration);
                    setTime(hour, minute, item.value);
                  }}
                  style={({ pressed }) => [
                    styles.period,
                    {
                      borderColor: active ? t.alert : t.panelMuted,
                      backgroundColor: active ? t.alert : 'transparent',
                      opacity: pressed ? 0.75 : 1,
                    },
                  ]}>
                  <AppText variant="label" color={active ? t.alertInk : t.panelMuted}>
                    {item.value}
                  </AppText>
                </Pressable>
              );
            })}
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Done"
            onPress={() => {
              tapHaptic(vibration);
              onClose();
            }}
            style={({ pressed }) => [
              styles.done,
              { backgroundColor: t.alert, opacity: pressed ? 0.88 : 1 },
            ]}>
            <AppText variant="label" color={t.alertInk}>
              Done
            </AppText>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modal: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  sheet: {
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
    paddingTop: 10,
  },
  grabber: {
    width: 38,
    height: 3,
    alignSelf: 'center',
    marginBottom: 8,
    opacity: 0.6,
  },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    marginBottom: 6,
  },
  headTitle: { flexShrink: 0 },
  headRule: { flex: 1, height: 1, opacity: 0.35 },
  close: {
    width: 34,
    height: 34,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  summary: {
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: 12,
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: 12,
  },
  summaryTime: {
    fontFamily: FONTS.monoBold,
    fontWeight: '700',
    fontSize: 34,
    lineHeight: 38,
    letterSpacing: -1.8,
    fontVariant: ['tabular-nums'],
  },
  summaryDate: { flexShrink: 1, textAlign: 'right' },
  quickRow: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  quick: {
    flex: 1,
    minHeight: 36,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  dateStripWrap: {
    paddingHorizontal: 16,
    marginBottom: 14,
  },
  dateChip: {
    width: DATE_CHIP_W,
    height: 34,
    marginRight: DATE_GAP,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  dateChipText: { fontSize: 9, letterSpacing: 0.5 },
  dialRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
  },
  dialColumn: { alignItems: 'center' },
  dial: {
    overflow: 'hidden',
    position: 'relative',
  },
  dialLabel: {
    marginTop: 7,
    fontSize: 8.5,
    letterSpacing: 1.2,
  },
  periodRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 12,
  },
  period: {
    minWidth: 58,
    minHeight: 36,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  done: {
    marginHorizontal: 16,
    marginTop: 16,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 2,
  },
});
