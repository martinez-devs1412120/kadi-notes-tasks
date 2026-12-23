import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Pressable,
  StyleSheet,
  TextInput,
  View,
  type TextInputInstance,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/Button';
import { Rule } from '@/components/ui/Editorial';
import { CloseButton, ListIconButton } from '@/components/ui/IconButton';
import { Icon } from '@/components/ui/Icon';
import { TopBar } from '@/components/ui/Screen';
import { AppText } from '@/components/ui/Text';
import { useTheme } from '@/hooks/useTheme';
import { smartTab } from '@/lib/note-numbering';
import { FONTS, MAX_CONTENT_WIDTH } from '@/lib/theme';
import { uid } from '@/lib/uid';
import { useStore } from '@/store/useStore';

export default function NoteEditorScreen() {
  const t = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const isNew = id === 'new';
  const notes = useStore((s) => s.notes);
  const note = notes.find((item) => item.id === id && !item.deletedAt);
  const liveNoteCount = notes.filter((item) => !item.deletedAt).length;
  const saveNote = useStore((s) => s.saveNote);
  const deleteNote = useStore((s) => s.deleteNote);

  const [newId] = useState(() => uid());
  const [title, setTitle] = useState(note?.title || '');
  const [content, setContent] = useState(note?.content || '');
  const contentRef = useRef<TextInputInstance | null>(null);
  const selectionRef = useRef({
    start: note?.content?.length || 0,
    end: note?.content?.length || 0,
  });

  if (!isNew && !note) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: t.bg }]}>
        <View style={styles.missing}>
          <AppText variant="subtitle">Note not found</AppText>
          <Button label="Go back" onPress={() => router.back()} />
        </View>
      </SafeAreaView>
    );
  }

  const save = () => {
    const clean = content.trim();
    const fallback = clean.split('\n')[0]?.slice(0, 60) || 'Untitled note';
    saveNote({
      ...(note || {
        id: newId,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        deletedAt: null,
      }),
      title: title.trim() || fallback,
      content: clean,
    });
    router.back();
  };

  const confirmDelete = () => {
    if (!note) return;
    Alert.alert('Delete note?', `“${note.title}” will be removed from this device.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          deleteNote(note.id);
          router.back();
        },
      },
    ]);
  };

  const applyTab = (nextValue: string, cursor: number) => {
    selectionRef.current = { start: cursor, end: cursor };
    setContent(nextValue);
    requestAnimationFrame(() => {
      const node = contentRef.current as unknown as {
        setSelection?: (start: number, end: number) => void;
        setSelectionRange?: (start: number, end: number) => void;
      } | null;
      if (!node) return;
      if (typeof node.setSelection === 'function') node.setSelection(cursor, cursor);
      else node.setSelectionRange?.(cursor, cursor);
    });
  };

  return (
    // KeyboardAvoidingView is the outermost view so its measured frame matches
    // the window. Expo apps are edge-to-edge on Android, so the window no
    // longer resizes for the keyboard: without `behavior="padding"` here the
    // keyboard covers the bottom of the note and its text cannot scroll above it.
    <KeyboardAvoidingView
      style={[styles.safe, { backgroundColor: t.bg }]}
      behavior="padding">
      <SafeAreaView style={styles.fill} edges={['top', 'bottom']}>
        <TopBar
          left={<CloseButton onPress={() => router.back()} />}
          title={isNew ? 'New note' : 'Note'}
          right={
            <ListIconButton
              label="Open note list"
              count={liveNoteCount}
              onPress={() => router.push('/notes')}
            />
          }
        />

        <View style={styles.body}>
          <TextInput
            value={title}
            onChangeText={setTitle}
            placeholder="Title"
            placeholderTextColor={t.ink3}
            maxLength={120}
            returnKeyType="next"
            blurOnSubmit={false}
            onSubmitEditing={() => contentRef.current?.focus()}
            style={[styles.titleInput, { color: t.ink }]}
          />
          <Rule style={styles.titleRule} />
          {/* The note body scrolls inside its own full-height input. Nesting it
              in a page ScrollView is what used to trap long notes. */}
          <TextInput
            ref={contentRef}
            value={content}
            onChangeText={setContent}
            onSelectionChange={(event) => {
              selectionRef.current = event.nativeEvent.selection;
            }}
            onKeyPress={(event) => {
              const key =
                (event.nativeEvent as { key?: string }).key ??
                (event as unknown as { key?: string }).key;
              if (key !== 'Tab') return;
              event.preventDefault();
              const { start, end } = selectionRef.current;
              const next = smartTab(content, start, end);
              applyTab(next.value, next.cursor);
            }}
            placeholder="Start writing…"
            placeholderTextColor={t.ink3}
            multiline
            scrollEnabled
            autoFocus={isNew}
            maxLength={20000}
            textAlignVertical="top"
            style={[styles.contentInput, { color: t.ink }]}
          />
          <View style={[styles.footer, { borderTopColor: t.line }]}>
            <AppText variant="tiny" color={t.ink3}>
              {content.trim().length} characters
            </AppText>
            {note ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Delete note"
                hitSlop={10}
                onPress={confirmDelete}>
                <AppText variant="tiny" color={t.danger} style={{ fontFamily: FONTS.semi }}>
                  Delete note
                </AppText>
              </Pressable>
            ) : (
              <AppText variant="tiny" color={t.ink3}>
                Saved on this device
              </AppText>
            )}
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Save note"
            onPress={save}
            style={({ pressed }) => [
              styles.save,
              { backgroundColor: t.alert, opacity: pressed ? 0.82 : 1 },
            ]}>
            <AppText
              variant="label"
              color={t.alertInk}
              style={{ fontFamily: FONTS.monoBold, fontSize: 12, letterSpacing: 1.4 }}>
              Save note
            </AppText>
            <Icon name="arrow-right" size={17} color={t.alertInk} />
          </Pressable>
        </View>
      </SafeAreaView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  fill: { flex: 1 },
  body: {
    flex: 1,
    minHeight: 0,
    width: '100%',
    alignSelf: 'center',
    maxWidth: MAX_CONTENT_WIDTH,
    paddingTop: 6,
  },
  titleInput: {
    fontFamily: FONTS.bold,
    fontSize: 28,
    lineHeight: 35,
    letterSpacing: -0.8,
    paddingVertical: 6,
    paddingHorizontal: 16,
    outlineStyle: 'solid',
    outlineWidth: 0,
  },
  titleRule: { marginTop: 4 },
  contentInput: {
    flex: 1,
    minHeight: 0,
    fontFamily: FONTS.regular,
    fontSize: 16,
    lineHeight: 26,
    paddingTop: 14,
    paddingBottom: 10,
    paddingHorizontal: 16,
    outlineStyle: 'solid',
    outlineWidth: 0,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 11,
    paddingHorizontal: 16,
    borderTopWidth: 1,
  },
  save: {
    minHeight: 54,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  missing: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
  },
});
