import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { DisplayNumber, Hatch, Rule } from '@/components/ui/Editorial';
import { EmptyState } from '@/components/ui/EmptyState';
import { Icon } from '@/components/ui/Icon';
import { SectionLabel } from '@/components/ui/Panel';
import { BrandHeader, Screen } from '@/components/ui/Screen';
import { SearchBar } from '@/components/ui/SearchBar';
import { AppText } from '@/components/ui/Text';
import { useNow } from '@/hooks/useNow';
import { useTheme } from '@/hooks/useTheme';
import { fmtDateShort, todayStr } from '@/lib/datetime';
import { FONTS } from '@/lib/theme';
import type { Note } from '@/lib/types';
import { useStore } from '@/store/useStore';

function timeAgo(iso: string): string {
  const s = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  if (s < 7 * 86400) return `${Math.floor(s / 86400)}d ago`;
  return fmtDateShort(todayStr(new Date(iso)));
}

export default function NotesScreen() {
  const t = useTheme();
  const notes = useStore((s) => s.notes);
  const now = useNow();
  const [query, setQuery] = useState('');

  const live = notes.filter((note) => !note.deletedAt);
  const weekCount = live.filter(
    (note) => now.getTime() - new Date(note.updatedAt).getTime() < 7 * 86400000,
  ).length;
  const latest = live.reduce<string | null>(
    (acc, note) => (!acc || note.updatedAt > acc ? note.updatedAt : acc),
    null,
  );

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return notes
      .filter(
        (note) =>
          !note.deletedAt &&
          (!q ||
            note.title.toLowerCase().includes(q) ||
            note.content.toLowerCase().includes(q)),
      )
      .sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
  }, [notes, query]);

  const openNote = (note: Note) => router.push(`/note/${note.id}`);

  return (
    <Screen>
      <BrandHeader />

      <View style={styles.masthead}>
        <View style={styles.metaRow}>
          <AppText variant="micro" color={t.ink2}>
            Notes / Archive
          </AppText>
          <AppText variant="micro" color={t.ink2}>
            {live.length} {live.length === 1 ? 'entry' : 'entries'}
          </AppText>
        </View>

        <AppText variant="label" color={t.ink2} style={styles.eyebrow}>
          Notes on this device
        </AppText>
        <DisplayNumber
          value={`${live.length}.`}
          tail="0"
          size={78}
          style={styles.bigNumber}
        />

        <Rule style={{ marginTop: 8 }} />

        <View style={styles.statRow}>
          <View style={styles.statCol}>
            <View style={styles.statLine}>
              <AppText variant="label" color={t.ink2}>
                This week
              </AppText>
              <View style={styles.spacer} />
              <DisplayNumber value={`${weekCount}.`} tail="0" size={21} />
            </View>
            <Rule style={styles.statRule} />
            <View style={styles.statLine}>
              <AppText variant="label" color={t.ink2}>
                Latest
              </AppText>
              <View style={styles.spacer} />
              <AppText variant="mono" color={t.ink}>
                {latest ? timeAgo(latest) : '—'}
              </AppText>
            </View>
          </View>
          <Hatch height={84} lines={19} style={styles.statHatch} />
        </View>
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="New note"
        onPress={() => router.push('/note/new')}
        style={({ pressed }) => [
          styles.capture,
          { backgroundColor: t.alert, opacity: pressed ? 0.88 : 1 },
        ]}>
        <View style={styles.captureTop}>
          <View style={styles.captureLabelRow}>
            <View style={[styles.captureMark, { borderColor: t.alertInk }]}>
              <Icon name="edit-3" size={10} color={t.alertInk} />
            </View>
            <AppText variant="label" color={t.alertInk}>
              Quick capture
            </AppText>
          </View>
          <View style={[styles.captureArrow, { backgroundColor: t.alertSoft }]}>
            <Icon name="arrow-up-right" size={18} color={t.alertInk} />
          </View>
        </View>
        <View style={styles.captureMain}>
          <AppText
            color={t.alertInk}
            style={{
              fontFamily: FONTS.monoBold,
              fontWeight: '700',
              fontSize: 38,
              lineHeight: 42,
              letterSpacing: -2,
            }}>
            New note
          </AppText>
          <Hatch height={40} lines={18} color={t.alertMuted} />
        </View>
        <AppText variant="micro" color={t.alertMuted}>
          Capture a thought instantly · saved on this device
        </AppText>
      </Pressable>

      <SearchBar value={query} onChangeText={setQuery} placeholder="Search notes" />

      <SectionLabel
        right={
          <AppText variant="micro" color={t.ink2}>
            {shown.length} shown
          </AppText>
        }>
        All notes
      </SectionLabel>

      {shown.length === 0 ? (
        <EmptyState
          icon="file-text"
          message={
            live.length === 0
              ? 'Nothing here yet. Tap New note to start.'
              : query.trim()
                ? `No notes matching “${query.trim()}”.`
                : 'No notes yet.'
          }
        />
      ) : (
        shown.map((note, index) => (
          <Pressable
            key={note.id}
            accessibilityRole="button"
            onPress={() => openNote(note)}
            style={({ pressed }) => [
              styles.card,
              { borderTopColor: t.line, opacity: pressed ? 0.62 : 1 },
            ]}>
            <View style={styles.cardTop}>
              <AppText variant="micro" color={t.ink3}>
                Edited {timeAgo(note.updatedAt)}
              </AppText>
              <AppText variant="monoSmall" color={t.ink3}>
                {String(index + 1).padStart(2, '0')}
              </AppText>
            </View>
            <AppText variant="subtitle" numberOfLines={1} style={styles.title}>
              {note.title}
            </AppText>
            <View style={styles.excerptRow}>
              <AppText
                variant="small"
                color={t.ink2}
                numberOfLines={2}
                style={styles.excerpt}>
                {note.content || '(empty)'}
              </AppText>
              <Icon name="arrow-up-right" size={16} color={t.ink3} />
            </View>
          </Pressable>
        ))
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  masthead: { marginTop: 14, paddingHorizontal: 16 },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  eyebrow: { marginTop: 26 },
  bigNumber: { marginTop: 2 },
  statRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 14,
    marginTop: 12,
  },
  statCol: { flex: 1, minWidth: 0 },
  statLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 28,
  },
  spacer: { flex: 1 },
  statRule: { marginVertical: 7 },
  statHatch: { marginBottom: 2 },
  capture: {
    marginTop: 18,
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 16,
  },
  captureTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  captureLabelRow: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  captureMark: {
    width: 18,
    height: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  captureArrow: {
    width: 42,
    height: 42,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  captureMain: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 12,
    marginTop: 24,
  },
  card: {
    borderTopWidth: 1,
    paddingVertical: 15,
    paddingHorizontal: 16,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  title: { fontSize: 18, lineHeight: 23, marginTop: 6 },
  excerptRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 10,
    marginTop: 5,
  },
  excerpt: { flex: 1, lineHeight: 20 },
});
