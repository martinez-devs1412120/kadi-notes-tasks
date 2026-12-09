import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { Icon } from '@/components/ui/Icon';
import { AppText } from '@/components/ui/Text';
import { useTheme } from '@/hooks/useTheme';
import { FONTS, MAX_CONTENT_WIDTH } from '@/lib/theme';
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
    <SafeAreaView style={[styles.safe, { backgroundColor: t.bg }]} edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        style={styles.fill}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View
          style={[
            styles.topBar,
            { backgroundColor: t.surface, borderBottomColor: t.ink },
          ]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close"
            hitSlop={10}
            onPress={() => router.back()}
            style={[styles.close, { borderColor: t.line }]}>
            <Icon name="chevron-down" size={22} color={t.ink2} />
          </Pressable>
          <AppText variant="bodyStrong">{isNew ? 'New note' : 'Edit note'}</AppText>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Save note"
            onPress={save}
            style={({ pressed }) => [
              styles.save,
              { backgroundColor: t.accent, borderColor: t.ink, opacity: pressed ? 0.8 : 1 },
            ]}>
            <AppText
              variant="micro"
              color={t.onAccent}
              uppercase
              style={{ fontFamily: FONTS.mono, fontSize: 11.5 }}>
              Save
            </AppText>
          </Pressable>
        </View>

        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <Field
            label="Title"
            value={title}
            onChangeText={setTitle}
            placeholder="Note title"
            maxLength={120}
            autoFocus={isNew}
          />
          <Field
            label="Note"
            value={content}
            onChangeText={setContent}
            placeholder="Write anything… ideas, lists, thoughts."
            multiline
            maxLength={20000}
            style={styles.body}
          />
          <AppText variant="tiny" color={t.ink2} style={styles.hint}>
            {content.trim().length} characters
          </AppText>
          {note ? (
            <Button
              label="Delete note"
              variant="danger"
              style={{ marginTop: 22 }}
              onPress={confirmDelete}
            />
          ) : null}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  fill: { flex: 1 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
    gap: 12,
  },
  close: {
    width: 34,
    height: 34,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  save: {
    minWidth: 64,
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 0,
    borderWidth: 1,
  },
  content: {
    width: '100%',
    alignSelf: 'center',
    maxWidth: MAX_CONTENT_WIDTH,
    paddingHorizontal: 18,
    paddingTop: 14,
    paddingBottom: 40,
  },
  body: { minHeight: 260, textAlignVertical: 'top' },
  hint: { textAlign: 'right' },
  missing: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
  },
});
