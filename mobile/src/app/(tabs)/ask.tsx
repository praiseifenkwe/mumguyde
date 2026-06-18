import React, { useMemo, useState, useRef } from 'react';
import {
  View, Text, FlatList, TextInput, TouchableOpacity, StyleSheet, KeyboardAvoidingView, Platform,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { Ionicons } from '@expo/vector-icons';
import { SafeArea } from '../../components/ui/SafeArea';
import { MenuButton } from '../../components/navigation/MenuButton';
import { useTheme } from '../../hooks/useTheme';
import type { ThemeColors } from '../../hooks/useTheme';
import { useChatStore } from '../../store/chatStore';
import { useUserStore } from '../../store/userStore';
import { api } from '../../services/api';
import type { ChatMessage } from '../../types/app';
import type { Language } from '../../types/app';
import { nanoid } from '../../utils/nanoid';

export default function AskScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const profile = useUserStore((s) => s.profile);
  const { messages, isLoading, addMessage, setLoading } = useChatStore();
  const [input, setInput] = useState('');
  const [topic, setTopic] = useState<'pregnancy' | 'vaccine'>(profile?.status === 'delivered' ? 'vaccine' : 'pregnancy');
  const listRef = useRef<FlatList>(null);

  const language = (profile?.language ?? 'en') as Language;

  async function handleSend() {
    const text = input.trim();
    if (!text || isLoading) return;

    setInput('');
    const userMsg: ChatMessage = { id: nanoid(), role: 'user', content: text, timestamp: new Date() };
    addMessage(userMsg);
    setLoading(true);

    try {
      const { answer } = await api.ask({ question: text, language, topic });
      const botMsg: ChatMessage = { id: nanoid(), role: 'assistant', content: answer, timestamp: new Date() };
      addMessage(botMsg);
    } catch (err: any) {
      const isWarmup = err.status === 503;
      const errorMsg: ChatMessage = {
        id: nanoid(),
        role: 'assistant',
        content: isWarmup ? t('ask.warmingUp') : t('ask.errorMessage'),
        timestamp: new Date(),
      };
      addMessage(errorMsg);
    } finally {
      setLoading(false);
      setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 100);
    }
  }

  return (
    <SafeArea edges={['top', 'bottom']}>
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <MenuButton />
          <Text style={styles.title}>{t('ask.title')}</Text>
        </View>
        <View style={styles.topicToggle}>
          {(['pregnancy', 'vaccine'] as const).map((tp) => (
            <TouchableOpacity
              key={tp}
              style={[styles.topicBtn, topic === tp && styles.topicBtnActive]}
              onPress={() => setTopic(tp)}
              accessibilityRole="radio"
              accessibilityState={{ checked: topic === tp }}
            >
              <Text style={[styles.topicText, topic === tp && styles.topicTextActive]}>
                {tp === 'pregnancy' ? t('ask.topicToggle.pregnancy') : t('ask.topicToggle.vaccine')}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <View style={styles.disclaimer}>
        <Text style={styles.disclaimerText}><Ionicons name="information-circle-outline" size={12} color={colors.textSecondary} /> {t('ask.disclaimer')}</Text>
      </View>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <FlatList
          ref={listRef}
          data={messages.length === 0 ? [{ id: '__welcome__', role: 'assistant' as const, content: t('ask.welcome'), timestamp: new Date() }] : messages}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.messageList}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => (
            <View style={[styles.bubble, item.role === 'user' ? styles.userBubble : styles.botBubble]}>
              <Text style={[styles.bubbleText, item.role === 'user' ? styles.userBubbleText : styles.botBubbleText]}>
                {item.content}
              </Text>
            </View>
          )}
          ListFooterComponent={isLoading ? (
            <View style={styles.typingContainer}>
              <Text style={styles.typingText}>MamaBot is thinking...</Text>
            </View>
          ) : null}
        />

        <View style={styles.inputRow}>
          <TextInput
            style={styles.textInput}
            value={input}
            onChangeText={setInput}
            placeholder={t('ask.placeholder')}
            placeholderTextColor={colors.textLight}
            multiline
            maxLength={1000}
            accessibilityLabel={t('ask.placeholder')}
            returnKeyType="send"
            onSubmitEditing={handleSend}
          />
          <TouchableOpacity
            style={[styles.sendBtn, (!input.trim() || isLoading) && styles.sendBtnDisabled]}
            onPress={handleSend}
            disabled={!input.trim() || isLoading}
            accessibilityRole="button"
            accessibilityLabel={t('ask.send')}
          >
            <Text style={styles.sendBtnText}>↑</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeArea>
  );
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    header: { paddingHorizontal: 12, paddingTop: 8, paddingBottom: 8 },
    titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
    title: { fontSize: 22, fontWeight: '700', color: colors.text },
    topicToggle: { flexDirection: 'row', backgroundColor: colors.borderLight, borderRadius: 10, padding: 3 },
    topicBtn: { flex: 1, paddingVertical: 8, borderRadius: 8, alignItems: 'center' },
    topicBtnActive: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
    topicText: { fontSize: 13, fontWeight: '600', color: colors.textSecondary },
    topicTextActive: { color: colors.primary },
    disclaimer: { backgroundColor: colors.borderLight, paddingHorizontal: 16, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: colors.border },
    disclaimerText: { fontSize: 11, color: colors.textSecondary, lineHeight: 16 },
    messageList: { padding: 16, gap: 8 },
    bubble: { maxWidth: '80%', borderRadius: 16, padding: 12 },
    userBubble: { alignSelf: 'flex-end', backgroundColor: colors.primary, borderBottomRightRadius: 4 },
    botBubble: { alignSelf: 'flex-start', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderBottomLeftRadius: 4 },
    bubbleText: { fontSize: 15, lineHeight: 22 },
    userBubbleText: { color: colors.white },
    botBubbleText: { color: colors.text },
    typingContainer: { padding: 12, alignSelf: 'flex-start' },
    typingText: { fontSize: 13, color: colors.textSecondary, fontStyle: 'italic' },
    inputRow: { flexDirection: 'row', paddingHorizontal: 12, paddingVertical: 8, alignItems: 'flex-end', borderTopWidth: 1, borderTopColor: colors.border, gap: 8, backgroundColor: colors.surface },
    textInput: {
      flex: 1,
      minHeight: 44,
      maxHeight: 120,
      borderWidth: 1.5,
      borderColor: colors.border,
      borderRadius: 22,
      paddingHorizontal: 16,
      paddingVertical: 10,
      fontSize: 15,
      color: colors.text,
      backgroundColor: colors.background,
    },
    sendBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
    sendBtnDisabled: { opacity: 0.4 },
    sendBtnText: { fontSize: 20, color: colors.white, fontWeight: '700' },
  });
}
