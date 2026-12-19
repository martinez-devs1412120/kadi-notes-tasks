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
import { Icon } from '@/components/ui/Icon';
import { AppText } from '@/components/ui/Text';
import { useTheme } from '@/hooks/useTheme';
import { FONTS, MAX_CONTENT_WIDTH, RADIUS } from '@/lib/theme';
import { uid } from '@/lib/uid';
import { useStore } from '@/store/useStore';

export default function NoteEditorScreen() {
  const t = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const isNew = id === 'new';
  const note = useStore((s) => s.notes.find((item) => item.id === id && !item.deletedAt));
  const saveNote = useStore((s) => s.saveNote);
  const deleteNote = useStore((s) => s.deleteNote);

  const [newId] = useState(() => uid());
  const [title, setTitle] = useState(note?.title || '');
  const [content, setContent] = useState(note?.content || '');
  const contentRef = useRef<TextInputInstance | null>(null);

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

  return (
    // KeyboardAvoidingView is the outermost view so its measured frame matches
    // the window. Expo apps are edge-to-edge on Android, so the window no
    // longer resizes for the keyboard: without `behavior="padding"` here the
    // keyboard covers the bottom of the note and its text cannot scroll above it.
    <KeyboardAvoidingView
      style={[styles.safe, { backgroundColor: t.bg }]}
      behavior="padding">
      <SafeAreaView style={styles.fill} edges={['top', 'bottom']}>
        <View style={styles.topBar}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close"
            hitSlop={10}
            onPress={() => router.back()}
            style={({ pressed }) => [
              styles.close,
              { backgroundColor: pressed ? t.surface2 : t.bgSoft },
            ]}>
            <Icon name="chevron-down" size={21} color={t.ink2} />
          </Pressable>
          <AppText variant="label" color={t.ink2} uppercase>
            {isNew ? 'New note' : 'Note'}
          </AppText>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Save note"
            onPress={save}
            style={({ pressed }) => [
              styles.save,
              { backgroundColor: t.btnBg, opacity: pressed ? 0.8 : 1 },
            ]}>
            <AppText variant="tiny" color={t.btnFg} style={styles.saveText}>
              Save
            </AppText>
          </Pressable>
        </View>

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
          <View style={[styles.rule, { backgroundColor: t.line }]} />
          {/* The note body scrolls inside its own full-height input. Nesting it
              in a page ScrollView is what used to trap long notes. */}
          <TextInput
            ref={contentRef}
            value={content}
            onChangeText={setContent}
            placeholder="Start writing…"
            placeholderTextColor={t.ink3}
            multiline
            scrollEnabled
            autoFocus={isNew}
            maxLength={20000}
            textAlignVertical="top"
            style={[styles.contentInput, { color: t.ink }]}
          />
          <View style={styles.footer}>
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
        </View>
      </SafeAreaView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  fill: { flex: 1 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 12,
  },
  close: {
    width: 38,
    height: 38,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  save: {
    minWidth: 66,
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: RADIUS.pill,
  },
  saveText: { fontSize: 13, letterSpacing: 0 },
  body: {
    flex: 1,
    width: '100%',
    alignSelf: 'center',
    maxWidth: MAX_CONTENT_WIDTH,
    paddingHorizontal: 20,
    paddingTop: 6,
  },
  titleInput: {
    fontFamily: FONTS.bold,
    fontSize: 25,
    lineHeight: 32,
    letterSpacing: -0.6,
    paddingVertical: 8,
    paddingHorizontal: 0,
  },
  rule: { height: 1, marginTop: 6, opacity: 0.9 },
  contentInput: {
    flex: 1,
    fontFamily: FONTS.regular,
    fontSize: 16,
    lineHeight: 25,
    paddingTop: 14,
    paddingBottom: 10,
    paddingHorizontal: 0,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 10,
  },
  missing: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
  },
});
