import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Keyboard, KeyboardAvoidingView, Platform, Pressable, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { brand } from '../../brands';
import { Icon } from '../../components/Icon';
import { T } from '../../components/ui';
import { ChatError, chatApi, savedChat, type ChatMsg, type ChatSettings, type Saved } from '../../shopify/chat';
import { useTheme } from '../../theme/theme';

const FALLBACK: ChatSettings = { title: `${brand.name} Coach`, greeting: 'Hi! Ask us anything about our products, delivery or your order.', accent: '', ask_email: true };
const POLL_MS = 3000;
const WAIT_MS = 90_000; // stop showing "typing" if no answer comes in this long
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/**
 * Chat with the shop's coach, the same conversation service as the website's Coach button.
 * The chat is kept on the phone (id + token), so it is still there after the app is closed.
 */
export default function Chat() {
  const { c, f } = useTheme();
  const insets = useSafeAreaInsets();
  const [cfg, setCfg] = useState<ChatSettings>(FALLBACK);
  const [saved, setSaved] = useState<Saved | null>(null);
  const [msgs, setMsgs] = useState<ChatMsg[]>([]);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [waitingSince, setWaitingSince] = useState(0);
  const [err, setErr] = useState('');
  const [email, setEmail] = useState('');
  const [emailOpen, setEmailOpen] = useState(true);
  const [kb, setKb] = useState(false);
  const list = useRef<FlatList<ChatMsg>>(null);
  const last = useRef(0);
  const savedRef = useRef<Saved | null>(null);
  savedRef.current = saved;

  useEffect(() => { chatApi.settings().then((s) => setCfg({ ...FALLBACK, ...s })).catch(() => {}); }, []);
  useEffect(() => { savedChat.read().then((s) => { if (s) setSaved(s); }); }, []);
  useEffect(() => {
    const show = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow', () => setKb(true));
    const hide = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide', () => setKb(false));
    return () => { show.remove(); hide.remove(); };
  }, []);

  const merge = useCallback((more: ChatMsg[]) => {
    if (!more.length) return;
    setMsgs((old) => {
      const seen = new Set(old.map((m) => m.id));
      const next = [...old, ...more.filter((m) => !seen.has(m.id))].sort((a, b) => a.id - b.id);
      last.current = next.length ? next[next.length - 1].id : 0;
      return next;
    });
    if (more.some((m) => m.who === 'us')) setWaitingSince(0);
  }, []);

  const poll = useCallback(async () => {
    const s = savedRef.current;
    if (!s) return;
    try {
      const r = await chatApi.poll(s, last.current);
      merge(r.messages);
    } catch (e) {
      if (e instanceof ChatError && e.status === 404) { await savedChat.write(null); setSaved(null); setMsgs([]); last.current = 0; }
    }
  }, [merge]);

  // Read new answers every few seconds while this tab is open.
  useFocusEffect(useCallback(() => {
    if (!saved) return undefined;
    poll();
    const t = setInterval(poll, POLL_MS);
    return () => clearInterval(t);
  }, [saved, poll]));

  useEffect(() => {
    if (!waitingSince) return undefined;
    const t = setTimeout(() => setWaitingSince(0), WAIT_MS);
    return () => clearTimeout(t);
  }, [waitingSince]);

  const send = async () => {
    const body = text.trim();
    if (!body || sending) return;
    setSending(true); setErr('');
    try {
      let s = savedRef.current;
      if (!s) {
        const r = await chatApi.start();
        s = { chat: r.chat, token: r.token };
        await savedChat.write(s);
        setSaved(s); savedRef.current = s;
      }
      try {
        const r = await chatApi.send(s, body);
        merge([r.message]);
      } catch (e) {
        if (!(e instanceof ChatError && e.status === 404)) throw e;
        // the old chat is gone (closed or full): start a fresh one and send again
        const r = await chatApi.start(s.email);
        s = { chat: r.chat, token: r.token, email: s.email };
        await savedChat.write(s); setSaved(s); savedRef.current = s; setMsgs([]); last.current = 0;
        merge([(await chatApi.send(s, body)).message]);
      }
      setText('');
      setWaitingSince(Date.now());
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Could not send. Please try again.');
    } finally {
      setSending(false);
    }
  };

  const saveEmail = async () => {
    const s = savedRef.current;
    const v = email.trim().toLowerCase();
    if (!s || !EMAIL_RE.test(v)) { setErr('That email address does not look right.'); return; }
    try {
      await chatApi.email(s, v);
      const n = { ...s, email: v };
      await savedChat.write(n); setSaved(n); setErr('');
    } catch (e) { setErr(e instanceof Error ? e.message : 'Could not save your email.'); }
  };

  const restart = async () => {
    await savedChat.write(null);
    setSaved(null); setMsgs([]); last.current = 0; setWaitingSince(0); setErr('');
  };

  const accent = /^#[0-9a-f]{6}$/i.test(cfg.accent) ? cfg.accent : c.accent;
  const coachName = [...msgs].reverse().find((m) => m.who === 'us' && m.author)?.author ?? cfg.title;
  const askEmail = cfg.ask_email && !!saved && !saved.email && msgs.some((m) => m.who === 'you') && emailOpen;
  const barSpace = Math.max(insets.bottom, 12) + 6 + 68 + 10; // keeps the box above the floating tab bar
  const greeting: ChatMsg = { id: 0, who: 'us', author: cfg.title, text: cfg.greeting, at: '' };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: c.page }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={{ paddingTop: insets.top + 10, paddingHorizontal: 18, paddingBottom: 12, flexDirection: 'row', alignItems: 'center', gap: 12, borderBottomWidth: 1, borderColor: c.line, backgroundColor: c.cream }}>
        <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: accent, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="chat" size={24} color="#2B2118" stroke={2.2} />
        </View>
        <View style={{ flex: 1 }}>
          <T display size={20} numberOfLines={1}>{cfg.title}</T>
          <T bold soft size={13} numberOfLines={1}>Products, delivery and orders</T>
        </View>
        {saved && (
          <Pressable accessibilityRole="button" accessibilityLabel="Start a new chat" onPress={restart} hitSlop={6}
            style={{ height: 36, paddingHorizontal: 14, borderRadius: 99, borderWidth: 1.5, borderColor: c.line, backgroundColor: c.card, justifyContent: 'center' }}>
            <T heavy size={13}>New chat</T>
          </Pressable>
        )}
      </View>

      <FlatList
        ref={list}
        data={[greeting, ...msgs]}
        keyExtractor={(m) => String(m.id)}
        contentContainerStyle={{ padding: 16, gap: 10 }}
        onContentSizeChange={() => list.current?.scrollToEnd({ animated: true })}
        keyboardShouldPersistTaps="handled"
        renderItem={({ item: m }) => {
          const mine = m.who === 'you';
          return (
            <View style={{ alignItems: mine ? 'flex-end' : 'flex-start' }}>
              {!mine && !!m.author && <T heavy soft size={12} style={{ marginBottom: 3, marginLeft: 6 }}>{m.author}</T>}
              <View style={{ maxWidth: '84%', paddingHorizontal: 14, paddingVertical: 10, borderRadius: 20, borderBottomRightRadius: mine ? 6 : 20, borderBottomLeftRadius: mine ? 20 : 6,
                backgroundColor: mine ? c.ink : c.card, borderWidth: mine ? 0 : 1, borderColor: c.line }}>
                <T size={15.5} color={mine ? c.page : c.ink} style={{ lineHeight: 21 }}>{m.text}</T>
              </View>
            </View>
          );
        }}
        ListFooterComponent={<>
          {!!waitingSince && (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 10, marginLeft: 6 }}>
              <ActivityIndicator size="small" color={c.soft} />
              <T bold soft size={13}>{coachName} is writing…</T>
            </View>
          )}
          {askEmail && (
            <View style={{ marginTop: 14, backgroundColor: c.tint, borderRadius: 20, padding: 14, gap: 10 }}>
              <T heavy size={14.5}>Leave your email so the answer reaches you if you close the app.</T>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <TextInput value={email} onChangeText={setEmail} placeholder="you@example.com" placeholderTextColor={c.soft} keyboardType="email-address" autoCapitalize="none" autoCorrect={false}
                  accessibilityLabel="Your email" style={{ flex: 1, height: 44, borderRadius: 99, borderWidth: 1.5, borderColor: c.line, backgroundColor: c.card, paddingHorizontal: 14, color: c.ink, fontFamily: f.body, fontSize: 15 }} />
                <Pressable accessibilityRole="button" onPress={saveEmail} style={{ height: 44, paddingHorizontal: 16, borderRadius: 99, backgroundColor: c.ink, justifyContent: 'center' }}>
                  <T heavy color={c.page}>Save</T>
                </Pressable>
              </View>
              <Pressable onPress={() => setEmailOpen(false)} hitSlop={6}><T heavy soft size={13} style={{ textDecorationLine: 'underline' }}>Not now</T></Pressable>
            </View>
          )}
        </>}
      />

      {!!err && <T heavy size={13} color={c.sale} style={{ paddingHorizontal: 18, paddingBottom: 6 }}>{err}</T>}
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8, paddingHorizontal: 14, paddingTop: 8, paddingBottom: kb ? 8 : barSpace, borderTopWidth: 1, borderColor: c.line, backgroundColor: c.cream }}>
        <TextInput value={text} onChangeText={setText} placeholder="Write a message" placeholderTextColor={c.soft} multiline maxLength={2000} accessibilityLabel="Message"
          style={{ flex: 1, minHeight: 46, maxHeight: 130, borderRadius: 23, borderWidth: 2, borderColor: c.ink, backgroundColor: c.card, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 12, color: c.ink, fontFamily: f.body, fontSize: 16 }} />
        <Pressable accessibilityRole="button" accessibilityLabel="Send" onPress={send} disabled={!text.trim() || sending}
          style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: accent, alignItems: 'center', justifyContent: 'center', opacity: !text.trim() ? 0.5 : 1 }}>
          {sending ? <ActivityIndicator color="#2B2118" /> : <Icon name="send" size={20} color="#2B2118" stroke={2.2} />}
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}
