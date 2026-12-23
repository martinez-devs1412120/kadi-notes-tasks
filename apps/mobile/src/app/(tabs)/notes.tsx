import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { EmptyState } from '@/components/ui/EmptyState';
import { CloseButton } from '@/components/ui/IconButton';
import { Icon } from '@/components/ui/Icon';
import { TopBar, Screen } from '@/components/ui/Screen';
import { SearchBar } from '@/components/ui/SearchBar';
import { AppText } from '@/components/ui/Text';
import { useTheme } from '@/hooks/useTheme';
import { fmtDateShort, todayStr } from '@/lib/datetime';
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

/**
 * Note list view: a top bar, the search field directly above the list, and
 * ruled rows. Reached from the list button in the note editor.
 */
export default function NotesScreen() {
  const t = useTheme();
  const notes = useStore((s) => s.notes);
  const [query, setQuery] = useState('');

  const liveCount = notes.filter((note) => !note.deletedAt).length;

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

  const close = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  };

  const openNote = (note: Note) => router.push(`/note/${note.id}`);

  return (
    <Screen>
      <TopBar
        left={<CloseButton label="Close notes" onPress={close} />}
        title="Notes"
        right={
          <AppText variant="monoSmall" color={t.ink3}>
            {String(shown.length).padStart(2, '0')}
          </AppText>
        }
      />

      <SearchBar value={query} onChangeText={setQuery} placeholder="Search notes" />

      {shown.length === 0 ? (
        <EmptyState
          icon="file-text"
          message={
            liveCount === 0
              ? 'No notes yet. Tap + to add one.'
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
