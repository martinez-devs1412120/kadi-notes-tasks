import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { EmptyState } from '@/components/ui/EmptyState';
import { Icon } from '@/components/ui/Icon';
import { BrandHeader, PageTitle, Screen } from '@/components/ui/Screen';
import { SearchBar } from '@/components/ui/SearchBar';
import { AppText } from '@/components/ui/Text';
import { useTheme } from '@/hooks/useTheme';
import { fmtDateShort, todayStr } from '@/lib/datetime';
import { RADIUS } from '@/lib/theme';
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
  const [query, setQuery] = useState('');

  const live = notes.filter((note) => !note.deletedAt);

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
      <PageTitle
        title="Notes"
        right={
          live.length > 0 ? (
            <AppText variant="micro" color={t.ink2} uppercase style={{ marginBottom: 6 }}>
              {live.length} {live.length === 1 ? 'note' : 'notes'}
            </AppText>
          ) : undefined
        }
      />

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="New note"
        onPress={() => router.push('/note/new')}
        style={({ pressed }) => [
          styles.addCard,
          { backgroundColor: t.accent, opacity: pressed ? 0.85 : 1 },
        ]}>
        <View style={[styles.addIcon, { backgroundColor: t.panel }]}>
          <Icon name="edit-3" size={20} color={t.accent} />
        </View>
        <View style={styles.addCopy}>
          <AppText variant="bodyStrong" color={t.onAccent} style={styles.addTitle}>
            New note
          </AppText>
          <AppText variant="tiny" color={t.onAccent} style={{ opacity: 0.66 }}>
            Capture a thought instantly
          </AppText>
        </View>
        <Icon name="arrow-up-right" size={20} color={t.onAccent} />
      </Pressable>

      <SearchBar value={query} onChangeText={setQuery} placeholder="Search notes" />
      <View style={{ height: 18 }} />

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
        shown.map((note) => (
          <Pressable
            key={note.id}
            accessibilityRole="button"
            onPress={() => openNote(note)}
            style={({ pressed }) => [
              styles.card,
              {
                backgroundColor: t.surface,
                borderColor: t.line,
                opacity: pressed ? 0.78 : 1,
              },
            ]}>
            <View style={styles.cardTop}>
              <AppText variant="micro" color={t.ink3} uppercase>
                edited {timeAgo(note.updatedAt)}
              </AppText>
              <Icon name="arrow-up-right" size={15} color={t.ink3} />
            </View>
            <AppText variant="subtitle" numberOfLines={1} style={styles.title}>
              {note.title}
            </AppText>
            <AppText
              variant="small"
              color={t.ink2}
              numberOfLines={3}
              style={styles.excerpt}>
              {note.content || '(empty)'}
            </AppText>
          </Pressable>
        ))
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  addCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    borderRadius: 24,
    padding: 18,
    minHeight: 84,
  },
  addIcon: {
    width: 46,
    height: 46,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addCopy: { flex: 1, gap: 1 },
  addTitle: { fontSize: 17, letterSpacing: -0.3 },
  card: {
    borderRadius: 22,
    borderWidth: 1,
    marginBottom: 10,
    padding: 17,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  title: { fontSize: 18, lineHeight: 23, marginTop: 6 },
  excerpt: { marginTop: 6, lineHeight: 20 },
});
