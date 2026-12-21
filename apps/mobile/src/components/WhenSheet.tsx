import { useEffect, useRef, useState } from 'react';
import {
  FlatList,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  View,
  type FlatListInstance,
  type ListRenderItem,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/hooks/useTheme';
import { addDays, fmtDate, fmtTime12, todayStr } from '@/lib/datetime';
import { tapHaptic } from '@/lib/haptics';
import { FONTS } from '@/lib/theme';
import {
  buildDateRoll,
  HOUR_ITEMS,
  joinTime,
  MINUTE_ITEMS,
  PERIOD_ITEMS,
  splitTime,
  type RollItem,
} from '@/lib/when';
import { useStore } from '@/store/useStore';

import { Icon } from './ui/Icon';
import { AppText } from './ui/Text';

const ITEM_H = 46;
const VISIBLE = 5;
const WHEEL_H = ITEM_H * VISIBLE;
const WHEEL_PAD = ITEM_H * Math.floor(VISIBLE / 2);

// Column flex ratios shared by the headers and the rollers so they stay lined up.
const DATE_FLEX = 1.6;
const HOUR_FLEX = 0.7;
const MINUTE_FLEX = 0.7;
const PERIOD_FLEX = 0.7;

interface WheelProps {
  items: RollItem[];
  value: string;
  onChange: (value: string) => void;
  label: string;
  flex: number;
  variant: 'date' | 'number';
}

function WheelColumn({ items, value, onChange, label, flex, variant }: WheelProps) {
  const t = useTheme();
  const listRef = useRef<FlatListInstance | null>(null);
  const indexRef = useRef(0);
  const dragging = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const selectedIndex = Math.max(
    0,
    items.findIndex((item) => item.value === value),
  );

  useEffect(() => {
    if (indexRef.current === selectedIndex) return;
    indexRef.current = selectedIndex;
    listRef.current?.scrollToOffset({ offset: selectedIndex * ITEM_H, animated: true });
  }, [selectedIndex]);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const clearTimer = () => {
    if (timer.current) {
      clearTimeout(timer.current);
      timer.current = null;
    }
  };

  const commitOffset = (rawOffset: number, snap: boolean) => {
    const index = Math.max(0, Math.min(items.length - 1, Math.round(rawOffset / ITEM_H)));
    if (snap && Math.abs(rawOffset - index * ITEM_H) > 0.5) {
      listRef.current?.scrollToOffset({ offset: index * ITEM_H, animated: true });
    }
    if (index !== indexRef.current) {
      indexRef.current = index;
      onChange(items[index].value);
    }
  };

  const scheduleCommit = (offset: number, delay = 140) => {
    clearTimer();
    timer.current = setTimeout(() => commitOffset(offset, true), delay);
  };

  const onScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const offset = event.nativeEvent.contentOffset.y;
    // Web has no reliable drag lifecycle, so debounce every scroll event.
    if (Platform.OS === 'web' || !dragging.current) scheduleCommit(offset);
  };

  const onScrollBeginDrag = () => {
    dragging.current = true;
    clearTimer();
  };

  const onScrollEndDrag = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    dragging.current = false;
    // If momentum or snapping continues it resets this timer; if the wheel
    // simply rests under the finger, settle on the nearest row.
    scheduleCommit(event.nativeEvent.contentOffset.y, 160);
  };

  const jumpTo = (index: number) => {
    clearTimer();
    indexRef.current = index;
    listRef.current?.scrollToOffset({ offset: index * ITEM_H, animated: true });
    if (items[index].value !== value) onChange(items[index].value);
  };

  const renderItem: ListRenderItem<RollItem> = ({ item, index }) => {
    const active = item.value === value;
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label} ${item.label}`}
        onPress={() => jumpTo(index)}
        style={styles.wheelItem}>
        <AppText
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.72}
          style={[
            variant === 'number' ? styles.wheelNumber : styles.wheelDate,
            {
              color: active ? t.alertInk : t.panelMuted,
              fontFamily:
                variant === 'number'
                  ? active
                    ? FONTS.monoBold
                    : FONTS.mono
                  : active
                    ? FONTS.bold
                    : FONTS.medium,
              fontWeight: active ? '700' : '500',
              fontSize: variant === 'number' ? (active ? 24 : 19) : active ? 14.5 : 13,
              opacity: active ? 1 : 0.82,
            },
          ]}>
          {item.label}
        </AppText>
      </Pressable>
    );
  };

  return (
    <View style={{ flex, height: WHEEL_H, overflow: 'hidden' }}>
      <FlatList
        ref={listRef}
        data={items}
        extraData={value}
        keyExtractor={(item) => item.value}
        renderItem={renderItem}
        contentContainerStyle={styles.wheelContent}
        getItemLayout={(_, index) => ({ length: ITEM_H, offset: ITEM_H * index, index })}
        initialScrollIndex={selectedIndex}
        showsVerticalScrollIndicator={false}
        snapToInterval={ITEM_H}
        snapToAlignment="start"
        decelerationRate="fast"
        onScrollBeginDrag={onScrollBeginDrag}
        onScrollEndDrag={onScrollEndDrag}
        onScroll={onScroll}
        scrollEventThrottle={16}
        keyboardShouldPersistTaps="handled"
        removeClippedSubviews={false}
        accessibilityLabel={`${label} wheel`}
      />
    </View>
  );
}

/**
 * The single date + time setter for an alarm: three rolling columns and a
 * period wheel in the app's dark olive sheet, with quick date chips on top.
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
  const vibration = useStore((s) => s.settings.vibration);
  const today = todayStr();
  // Build the roll once from the date the editor opened on so scrolling never
  // rebuilds hundreds of rows.
  const [dateItems] = useState(() => buildDateRoll(date, today));

  const { hour, minute, period } = splitTime(time);
  const quickDates = [
    { label: 'Today', value: today },
    { label: 'Tomorrow', value: addDays(today, 1) },
    { label: 'In a week', value: addDays(today, 7) },
  ];

  const pickDate = (next: string) => {
    tapHaptic(vibration);
    onChange({ date: next, time });
  };

  const setTime = (nextHour: string, nextMinute: string, nextPeriod: string) => {
    onChange({ date, time: joinTime(nextHour, nextMinute, nextPeriod) });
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

          <View style={styles.wheelHeads}>
            <AppText
              variant="micro"
              color={t.panelMuted}
              style={[styles.wheelHead, { flex: DATE_FLEX }]}>
              Date
            </AppText>
            <AppText
              variant="micro"
              color={t.panelMuted}
              style={[styles.wheelHead, { flex: HOUR_FLEX }]}>
              Hour
            </AppText>
            <AppText
              variant="micro"
              color={t.panelMuted}
              style={[styles.wheelHead, { flex: MINUTE_FLEX }]}>
              Min
            </AppText>
            <AppText
              variant="micro"
              color={t.panelMuted}
              style={[styles.wheelHead, { flex: PERIOD_FLEX }]}>
              AM/PM
            </AppText>
          </View>

          <View style={styles.wheelStage}>
            <View
              pointerEvents="none"
              style={[styles.band, { backgroundColor: t.alert }]}
            />
            <WheelColumn
              items={dateItems}
              value={date}
              onChange={(next) => onChange({ date: next, time })}
              label="Date"
              flex={DATE_FLEX}
              variant="date"
            />
            <WheelColumn
              items={HOUR_ITEMS}
              value={hour}
              onChange={(next) => setTime(next, minute, period)}
              label="Hour"
              flex={HOUR_FLEX}
              variant="number"
            />
            <WheelColumn
              items={MINUTE_ITEMS}
              value={minute}
              onChange={(next) => setTime(hour, next, period)}
              label="Minute"
              flex={MINUTE_FLEX}
              variant="number"
            />
            <WheelColumn
              items={PERIOD_ITEMS}
              value={period}
              onChange={(next) => setTime(hour, minute, next)}
              label="Period"
              flex={PERIOD_FLEX}
              variant="number"
            />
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
  wheelHeads: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 0,
    paddingBottom: 6,
  },
  wheelHead: { textAlign: 'center', fontSize: 9 },
  wheelStage: { height: WHEEL_H, position: 'relative', flexDirection: 'row' },
  band: {
    position: 'absolute',
    top: ITEM_H * Math.floor(VISIBLE / 2),
    left: 0,
    right: 0,
    height: ITEM_H,
    zIndex: 0,
  },
  wheelItem: {
    height: ITEM_H,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 2,
  },
  wheelContent: { paddingVertical: WHEEL_PAD },
  wheelNumber: { textAlign: 'center', letterSpacing: -0.4, fontVariant: ['tabular-nums'] },
  wheelDate: { textAlign: 'center' },
  done: {
    marginHorizontal: 16,
    marginTop: 16,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 2,
  },
});
