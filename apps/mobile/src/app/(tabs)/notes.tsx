import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Fab } from '@/components/ui/Fab';
import { Icon } from '@/components/ui/Icon';
import { BrandHeader, Screen } from '@/components/ui/Screen';
import { SearchBar } from '@/components/ui/SearchBar';
import { AppText } from '@/components/ui/Text';
import { useTheme } from '@/hooks/useTheme';
import { fmtDateShort, todayStr } from '@/lib/datetime';
import { FONTS, RADIUS, shadow } from '@/lib/theme';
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
    <View style={styles.root}>
      <Screen>
        <BrandHeader />

        <View style={styles.head}>
          <AppText variant="title" style={{ fontFamily: FONTS.extra }}>
            Notes
          </AppText>
          <Button
            label="New note"
            variant="primary"
            compact
            icon={<Icon name="plus" size={13} color={t.btnFg} />}
            onPress={() => router.push('/note/new')}
          />
        </View>

        <SearchBar value={query} onChangeText={setQuery} placeholder="Search notes" />
        <View style={{ height: 16 }} />

        {shown.length === 0 ? (
          <EmptyState
            icon="file-text"
            message={
              notes.filter((note) => !note.deletedAt).length === 0
                ? 'No notes yet.'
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
                shadow,
              ]}>
              <View style={styles.cardTop}>
                <AppText variant="subtitle" numberOfLines={1} style={styles.title}>
                  {note.title}
                </AppText>
                <Icon name="arrow-up-right" size={14} color={t.ink3} />
              </View>
              <AppText
                variant="small"
                color={t.ink2}
                numberOfLines={4}
                style={styles.excerpt}>
                {note.content || '(empty)'}
              </AppText>
              <AppText variant="tiny" color={t.ink3} style={styles.time}>
                edited {timeAgo(note.updatedAt)}
              </AppText>
            </Pressable>
          ))
        )}
      </Screen>

      <Fab onPress={() => router.push('/note/new')} label="New note" />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
    marginBottom: 4,
  },
  card: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    padding: 16,
    marginBottom: 12,
  },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { flex: 1, fontSize: 16.5, lineHeight: 21 },
  excerpt: { marginTop: 6, lineHeight: 20 },
  time: { marginTop: 10 },
});
