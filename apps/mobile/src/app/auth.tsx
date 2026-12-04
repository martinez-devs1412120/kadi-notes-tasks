import { router } from 'expo-router';
import { useState } from 'react';
import {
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
import {
  isCloudConfigured,
  signInWithPassword,
  signOut,
  signUpWithPassword,
} from '@/lib/supabase';
import { FONTS, RADIUS } from '@/lib/theme';
import { useCloud } from '@/store/useCloud';

type Mode = 'signin' | 'signup';

export default function AuthScreen() {
  const t = useTheme();
  const session = useCloud((s) => s.session);
  const [mode, setMode] = useState<Mode>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  const submit = async () => {
    setError('');
    setInfo('');
    const cleanEmail = email.trim();
    if (!cleanEmail.includes('@')) {
      setError('Enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Use at least 6 characters for the password.');
      return;
    }
    setBusy(true);
    try {
      if (mode === 'signin') {
        const { error: authError } = await signInWithPassword(cleanEmail, password);
        if (authError) {
          setError(authError.message);
          return;
        }
        router.back();
      } else {
        const { data, error: authError } = await signUpWithPassword(cleanEmail, password);
        if (authError) {
          setError(authError.message);
          return;
        }
        if (data.session) {
          router.back();
        } else {
          setInfo('Account created. Check your email if confirmation is required, then sign in.');
          setMode('signin');
          setPassword('');
        }
      }
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : 'Could not reach the cloud. Check your connection and try again.',
      );
    } finally {
      setBusy(false);
    }
  };

  const doSignOut = async () => {
    setBusy(true);
    try {
      await signOut();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not sign out.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: t.bg }]} edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        style={styles.fill}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.topBar}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close"
            hitSlop={10}
            onPress={() => router.back()}
            style={styles.close}>
            <Icon name="x" size={20} color={t.ink2} />
          </Pressable>
          <AppText variant="tiny" color={t.ink3}>
            CLOUD SYNC
          </AppText>
          <View style={{ width: 36 }} />
        </View>

        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <View style={[styles.hero, { backgroundColor: t.panel }]}>
            <View style={[styles.mark, { backgroundColor: t.accent }]}>
              <View style={[styles.markCheck, { borderColor: t.onAccent }]} />
            </View>
            <AppText variant="title" color={t.panelInk} style={{ marginTop: 14 }}>
              {session ? 'You are signed in.' : 'Sync your Kadi.'}
            </AppText>
            <AppText variant="small" color={t.panelMuted} style={{ marginTop: 6 }}>
              {session
                ? 'Tasks and notes stay in step across your phone and tablet.'
                : 'Optional. Kadi works fully offline — an account only adds cross-device sync and push between devices.'}
            </AppText>
          </View>

          {!isCloudConfigured ? (
            <View style={[styles.card, { backgroundColor: t.surface, borderColor: t.line }]}>
              <AppText variant="bodyStrong">Cloud is not configured</AppText>
              <AppText variant="small" color={t.ink2} style={{ marginTop: 6 }}>
                Create a Supabase project, add EXPO_PUBLIC_SUPABASE_URL and
                EXPO_PUBLIC_SUPABASE_ANON_KEY to apps/mobile/.env, then rebuild the app.
                Everything else already works locally.
              </AppText>
              <Button
                label="Continue without cloud"
                onPress={() => router.back()}
                style={{ marginTop: 14 }}
              />
            </View>
          ) : session ? (
            <View style={[styles.card, { backgroundColor: t.surface, borderColor: t.line }]}>
              <AppText variant="label" color={t.ink3} uppercase>
                Signed in as
              </AppText>
              <AppText variant="subtitle" style={{ marginTop: 4 }}>
                {session.user.email}
              </AppText>
              <Button
                label={busy ? 'Signing out…' : 'Sign out'}
                variant="danger"
                disabled={busy}
                onPress={() => void doSignOut()}
                style={{ marginTop: 18 }}
              />
              {error ? (
                <AppText variant="small" color={t.danger} style={{ marginTop: 12 }}>
                  {error}
                </AppText>
              ) : null}
            </View>
          ) : (
            <View style={[styles.card, { backgroundColor: t.surface, borderColor: t.line }]}>
              <View style={[styles.segment, { backgroundColor: t.surface2 }]}>
                {(['signin', 'signup'] as Mode[]).map((item) => (
                  <Pressable
                    key={item}
                    accessibilityRole="button"
                    accessibilityState={{ selected: mode === item }}
                    onPress={() => {
                      setMode(item);
                      setError('');
                      setInfo('');
                    }}
                    style={[
                      styles.segmentItem,
                      mode === item && { backgroundColor: t.ink },
                    ]}>
                    <AppText
                      variant="tiny"
                      color={mode === item ? t.bg : t.ink2}
                      style={{ fontFamily: FONTS.semi }}>
                      {item === 'signin' ? 'Sign in' : 'Create account'}
                    </AppText>
                  </Pressable>
                ))}
              </View>

              <View style={{ height: 18 }} />
              <Field
                label="Email"
                value={email}
                onChangeText={setEmail}
                placeholder="you@example.com"
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                textContentType="emailAddress"
              />
              <Field
                label="Password"
                value={password}
                onChangeText={setPassword}
                placeholder="At least 6 characters"
                secureTextEntry
                autoCapitalize="none"
                textContentType="password"
                onSubmitEditing={() => void submit()}
              />

              {error ? (
                <AppText variant="small" color={t.danger} style={{ marginBottom: 10 }}>
                  {error}
                </AppText>
              ) : null}
              {info ? (
                <AppText variant="small" color={t.warn} style={{ marginBottom: 10 }}>
                  {info}
                </AppText>
              ) : null}

              <Button
                label={
                  busy
                    ? 'Please wait…'
                    : mode === 'signin'
                      ? 'Sign in'
                      : 'Create account'
                }
                variant="primary"
                disabled={busy}
                onPress={() => void submit()}
              />

              <AppText variant="tiny" color={t.ink3} style={styles.fine}>
                Your account is only used for sync. Tasks stay on this device and work
                without signing in.
              </AppText>
            </View>
          )}

          <Pressable
            accessibilityRole="button"
            onPress={() => router.back()}
            style={styles.later}>
            <AppText variant="small" color={t.ink3}>
              Continue in local-only mode
            </AppText>
          </Pressable>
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
    paddingHorizontal: 18,
    paddingVertical: 8,
  },
  close: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  content: { paddingHorizontal: 22, paddingTop: 4, paddingBottom: 40 },
  hero: { borderRadius: 22, padding: 22, marginBottom: 14 },
  mark: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  markCheck: {
    width: 15,
    height: 9,
    borderLeftWidth: 3,
    borderBottomWidth: 3,
    transform: [{ rotate: '-45deg' }],
    marginTop: -3,
    marginLeft: 1,
  },
  card: { borderWidth: 1, borderRadius: RADIUS.lg, padding: 18 },
  segment: { flexDirection: 'row', borderRadius: RADIUS.pill, padding: 4, gap: 4 },
  segmentItem: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
    borderRadius: RADIUS.pill,
  },
  fine: { marginTop: 12, lineHeight: 16 },
  later: { alignItems: 'center', marginTop: 22, paddingVertical: 8 },
});
