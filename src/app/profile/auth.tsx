import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Cloud, CloudOff, KeyRound, LogOut, Mail, ShieldCheck } from 'lucide-react-native';
import { useApp } from '@/context/AppContext';
import { useAuth } from '@/context/AuthContext';

type AuthMode = 'signin' | 'signup' | 'forgot';

export default function AuthScreen() {
  const { colors, cloudSyncing, cloudSyncError, resyncFromCloud, state } = useApp();
  const { isConfigured, user, signIn, signUp, resetPassword, changePassword, signOut } = useAuth();
  const router = useRouter();

  const [mode, setMode] = useState<AuthMode>('signin');
  const [email, setEmail] = useState(state.account.email || '');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSignIn = async () => {
    setErrorMsg(null);
    setFeedbackMsg(null);
    if (!email.trim() || !password) {
      setErrorMsg('Vui lòng nhập đầy đủ email và mật khẩu.');
      return;
    }
    setSubmitting(true);
    const res = await signIn(email, password);
    setSubmitting(false);
    if (res.error) {
      setErrorMsg(res.error);
      return;
    }
    router.back();
  };

  const handleSignUp = async () => {
    setErrorMsg(null);
    setFeedbackMsg(null);
    if (!email.trim() || password.length < 6) {
      setErrorMsg('Email không hợp lệ hoặc mật khẩu dưới 6 ký tự.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg('Mật khẩu nhập lại không khớp.');
      return;
    }
    setSubmitting(true);
    const res = await signUp(email, password);
    setSubmitting(false);
    if (res.error) {
      setErrorMsg(res.error);
      return;
    }
    if (res.needsEmailConfirmation) {
      setFeedbackMsg('Đăng ký thành công! Vui lòng kiểm tra hộp thư để xác nhận email trước khi đăng nhập.');
      setMode('signin');
    } else {
      router.back();
    }
  };

  const handleForgotPassword = async () => {
    setErrorMsg(null);
    setFeedbackMsg(null);
    if (!email.trim()) {
      setErrorMsg('Vui lòng nhập email đã đăng ký.');
      return;
    }
    setSubmitting(true);
    const res = await resetPassword(email);
    setSubmitting(false);
    if (res.error) {
      setErrorMsg(res.error);
      return;
    }
    setFeedbackMsg('Đã gửi email hướng dẫn đặt lại mật khẩu.');
  };

  const handleChangePassword = async () => {
    setErrorMsg(null);
    setFeedbackMsg(null);
    if (newPassword.length < 6) {
      setErrorMsg('Mật khẩu mới cần tối thiểu 6 ký tự.');
      return;
    }
    setSubmitting(true);
    const res = await changePassword(newPassword);
    setSubmitting(false);
    if (res.error) {
      setErrorMsg(res.error);
      return;
    }
    setNewPassword('');
    setFeedbackMsg('Đã cập nhật mật khẩu thành công.');
  };

  const handleSignOut = () => {
    Alert.alert('Đăng xuất Cloud?', 'Dữ liệu cục bộ vẫn được giữ nguyên trên thiết bị.', [
      { text: 'Huỷ', style: 'cancel' },
      {
        text: 'Đăng xuất',
        style: 'destructive',
        onPress: () => {
          void signOut();
        },
      },
    ]);
  };

  if (!isConfigured) {
    return (
      <View style={[styles.centerBox, { backgroundColor: colors.bg }]}>
        <CloudOff size={42} color={colors.textMuted} />
        <Text style={[styles.title, { color: colors.text, marginTop: 12 }]}>
          Chưa cấu hình Supabase
        </Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary, textAlign: 'center' }]}>
          Điền EXPO_PUBLIC_SUPABASE_URL và EXPO_PUBLIC_SUPABASE_ANON_KEY trong .env.local để bật đồng bộ Cloud.
        </Text>
      </View>
    );
  }

  if (user) {
    return (
      <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={styles.container}>
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.rowHeader}>
            <View style={[styles.iconBadge, { backgroundColor: '#DCFCE7' }]}>
              <Cloud size={20} color="#15803D" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.cardTitle, { color: colors.text }]}>Đã kết nối Phiếu Trọ Cloud</Text>
              <Text style={[styles.subtitle, { color: colors.textSecondary }]}>{user.email}</Text>
            </View>
          </View>

          {cloudSyncing ? (
            <View style={styles.syncRow}>
              <ActivityIndicator size="small" color={colors.primary} />
              <Text style={[styles.subtitle, { color: colors.primary }]}>Đang đồng bộ dữ liệu...</Text>
            </View>
          ) : null}

          {cloudSyncError ? (
            <View style={[styles.alertBox, { backgroundColor: '#FEF2F2', borderColor: '#FCA5A5' }]}>
              <Text style={{ color: '#B91C1C', fontSize: 13 }}>{cloudSyncError}</Text>
            </View>
          ) : null}

          <TouchableOpacity
            style={[styles.secondaryBtn, { borderColor: colors.border }]}
            onPress={() => void resyncFromCloud()}
            disabled={cloudSyncing}
          >
            <Text style={{ color: colors.primary, fontWeight: '600' }}>Đồng bộ lại từ Cloud</Text>
          </TouchableOpacity>
        </View>

        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.rowHeader}>
            <KeyRound size={18} color={colors.primary} />
            <Text style={[styles.cardTitle, { color: colors.text }]}>Đổi mật khẩu</Text>
          </View>

          <TextInput
            value={newPassword}
            onChangeText={setNewPassword}
            placeholder="Mật khẩu mới (tối thiểu 6 ký tự)"
            placeholderTextColor={colors.textMuted}
            secureTextEntry
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.bg }]}
          />

          {errorMsg ? <Text style={styles.errorText}>{errorMsg}</Text> : null}
          {feedbackMsg ? <Text style={styles.successText}>{feedbackMsg}</Text> : null}

          <TouchableOpacity
            style={[styles.primaryBtn, { backgroundColor: colors.primary }]}
            onPress={() => void handleChangePassword()}
            disabled={submitting}
          >
            <Text style={styles.primaryBtnText}>
              {submitting ? 'Đang cập nhật...' : 'Cập nhật mật khẩu'}
            </Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          style={[styles.dangerBtn, { borderColor: '#FCA5A5', backgroundColor: '#FEF2F2' }]}
          onPress={handleSignOut}
        >
          <LogOut size={18} color="#DC2626" />
          <Text style={{ color: '#DC2626', fontWeight: '700' }}>Đăng xuất tài khoản</Text>
        </TouchableOpacity>
      </ScrollView>
    );
  }

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={styles.container}>
      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <View style={styles.rowHeader}>
          <View style={[styles.iconBadge, { backgroundColor: '#DBEAFE' }]}>
            <ShieldCheck size={20} color={colors.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.cardTitle, { color: colors.text }]}>Đồng bộ Cloud (1 Chủ trọ)</Text>
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
              {state.account.skipDemoSeed
                ? 'Dữ liệu thật của bạn sẽ tự động đồng bộ lên Cloud khi đăng nhập.'
                : 'Dữ liệu Demo sẽ tự động làm sạch để sẵn sàng nhập nhà trọ thật.'}
            </Text>
          </View>
        </View>

        <View style={[styles.tabRow, { backgroundColor: colors.bg }]}>
          {(['signin', 'signup', 'forgot'] as const).map((tab) => {
            const active = mode === tab;
            const label =
              tab === 'signin' ? 'Đăng nhập' : tab === 'signup' ? 'Đăng ký' : 'Quên MK';
            return (
              <TouchableOpacity
                key={tab}
                onPress={() => {
                  setMode(tab);
                  setErrorMsg(null);
                  setFeedbackMsg(null);
                }}
                style={[
                  styles.tabBtn,
                  active && { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1 },
                ]}
              >
                <Text style={{ color: active ? colors.primary : colors.textSecondary, fontWeight: '600', fontSize: 13 }}>
                  {label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={styles.fieldGroup}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>Email</Text>
          <View style={[styles.inputRow, { borderColor: colors.border, backgroundColor: colors.bg }]}>
            <Mail size={16} color={colors.textMuted} />
            <TextInput
              value={email}
              onChangeText={setEmail}
              placeholder="chutro@example.com"
              placeholderTextColor={colors.textMuted}
              autoCapitalize="none"
              keyboardType="email-address"
              style={[styles.inputInner, { color: colors.text }]}
            />
          </View>
        </View>

        {mode !== 'forgot' ? (
          <View style={styles.fieldGroup}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>Mật khẩu</Text>
            <TextInput
              value={password}
              onChangeText={setPassword}
              placeholder="Tối thiểu 6 ký tự"
              placeholderTextColor={colors.textMuted}
              secureTextEntry
              style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.bg }]}
            />
          </View>
        ) : null}

        {mode === 'signup' ? (
          <View style={styles.fieldGroup}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>Nhập lại mật khẩu</Text>
            <TextInput
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              placeholder="Nhập lại mật khẩu"
              placeholderTextColor={colors.textMuted}
              secureTextEntry
              style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.bg }]}
            />
          </View>
        ) : null}

        {errorMsg ? <Text style={styles.errorText}>{errorMsg}</Text> : null}
        {feedbackMsg ? <Text style={styles.successText}>{feedbackMsg}</Text> : null}

        <TouchableOpacity
          style={[styles.primaryBtn, { backgroundColor: colors.primary }]}
          disabled={submitting}
          onPress={() => {
            if (mode === 'signin') void handleSignIn();
            else if (mode === 'signup') void handleSignUp();
            else void handleForgotPassword();
          }}
        >
          <Text style={styles.primaryBtnText}>
            {submitting
              ? 'Đang xử lý...'
              : mode === 'signin'
                ? 'Đăng nhập'
                : mode === 'signup'
                  ? 'Tạo tài khoản'
                  : 'Gửi email khôi phục'}
          </Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity style={styles.offlineLink} onPress={() => router.back()}>
        <Text style={{ color: colors.textSecondary, fontSize: 13 }}>
          Tiếp tục dùng chế độ Offline / Demo 20 phòng
        </Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, gap: 14, paddingBottom: 40 },
  centerBox: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 8 },
  card: { borderRadius: 14, borderWidth: 1, padding: 16, gap: 12 },
  rowHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  iconBadge: { width: 38, height: 38, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 18, fontWeight: '700' },
  cardTitle: { fontSize: 16, fontWeight: '700' },
  subtitle: { fontSize: 13, lineHeight: 18 },
  syncRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  alertBox: { borderRadius: 8, borderWidth: 1, padding: 10 },
  tabRow: { flexDirection: 'row', borderRadius: 10, padding: 4, gap: 4 },
  tabBtn: { flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: 8 },
  fieldGroup: { gap: 6 },
  label: { fontSize: 12, fontWeight: '600' },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    gap: 8,
  },
  inputInner: { flex: 1, paddingVertical: 10, fontSize: 15 },
  input: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 15 },
  primaryBtn: { borderRadius: 10, paddingVertical: 12, alignItems: 'center' },
  primaryBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 15 },
  secondaryBtn: { borderRadius: 10, borderWidth: 1, paddingVertical: 10, alignItems: 'center' },
  dangerBtn: {
    borderRadius: 12,
    borderWidth: 1,
    paddingVertical: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  errorText: { color: '#DC2626', fontSize: 13 },
  successText: { color: '#15803D', fontSize: 13 },
  offlineLink: { alignItems: 'center', paddingVertical: 10 },
});
