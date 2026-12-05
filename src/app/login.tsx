import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Eye, EyeOff, Lock, Mail, X } from 'lucide-react-native';
import { ViehomeLogo } from '@/components/pt/ViehomeLogo';
import { useApp } from '@/context/AppContext';
import { useAuth } from '@/context/AuthContext';

type AuthSheetMode = 'signin' | 'signup' | 'forgot' | null;

const NAVY = '#151733';
const OCEAN = '#184A78';

export default function LoginPage() {
  const router = useRouter();
  const { completeSetup } = useApp();
  const { isConfigured, signIn, signUp, resetPassword } = useAuth();

  const [sheetMode, setSheetMode] = useState<AuthSheetMode>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const openSheet = (mode: Exclude<AuthSheetMode, null>) => {
    setErrorMsg(null);
    setInfoMsg(null);
    setSheetMode(mode);
  };

  const handleTryDemo = async () => {
    await completeSetup({ useDemo: true });
    router.replace('/(tabs)/rooms');
  };

  const handleSubmit = async () => {
    setErrorMsg(null);
    setInfoMsg(null);

    if (!isConfigured) {
      setErrorMsg('Chưa cấu hình Supabase trong .env.local.');
      return;
    }

    if (!email.trim()) {
      setErrorMsg('Vui lòng nhập địa chỉ email.');
      return;
    }

    if (sheetMode === 'forgot') {
      setSubmitting(true);
      const res = await resetPassword(email);
      setSubmitting(false);
      if (res.error) {
        setErrorMsg(res.error);
        return;
      }
      setInfoMsg('Đã gửi liên kết đặt lại mật khẩu vào email của bạn.');
      return;
    }

    if (password.length < 6) {
      setErrorMsg('Mật khẩu cần tối thiểu 6 ký tự.');
      return;
    }

    if (sheetMode === 'signup') {
      if (password !== confirmPassword) {
        setErrorMsg('Mật khẩu nhập lại chưa khớp.');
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
        setInfoMsg('Đăng ký thành công! Vui lòng kiểm tra email để xác nhận tài khoản.');
        setSheetMode('signin');
        return;
      }
      setSheetMode(null);
      router.replace('/(tabs)/rooms');
      return;
    }

    if (sheetMode === 'signin') {
      setSubmitting(true);
      const res = await signIn(email, password);
      setSubmitting(false);
      if (res.error) {
        setErrorMsg(res.error);
        return;
      }
      setSheetMode(null);
      router.replace('/(tabs)/rooms');
    }
  };

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />

      <View style={styles.container}>
        {/* Top spacer for balanced vertical rhythm */}
        <View style={styles.topSpacer} />

        {/* Center Brand Lockup: Logo + Viehome wordmark */}
        <View style={styles.brandCenter}>
          <View style={styles.lockupRow}>
            <ViehomeLogo size={54} color={OCEAN} accentCutout="#FFFFFF" />
            <Text style={styles.wordmark}>Viehome</Text>
          </View>
          <Text style={styles.tagline}>Quản lý nhà trọ gọn nhẹ, minh bạch</Text>
        </View>

        {/* Bottom Action Stack */}
        <View style={styles.bottomStack}>
          <TouchableOpacity onPress={() => void handleTryDemo()} activeOpacity={0.7}>
            <Text style={styles.demoLink}>Dùng thử chế độ Demo 20 phòng</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.primaryPill}
            activeOpacity={0.88}
            onPress={() => openSheet('signup')}
          >
            <Text style={styles.primaryPillText}>BẮT ĐẦU</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.secondaryPill}
            activeOpacity={0.85}
            onPress={() => openSheet('signin')}
          >
            <Text style={styles.secondaryPillText}>ĐĂNG NHẬP</Text>
          </TouchableOpacity>

          <Text style={styles.legalText}>
            Bằng việc tiếp tục, bạn đồng ý với{' '}
            <Text style={styles.legalLink}>Chính sách bảo mật</Text> và{' '}
            <Text style={styles.legalLink}>Điều khoản sử dụng</Text>.
          </Text>
        </View>
      </View>

      {/* Clean Bottom-Sheet Auth Modal */}
      <Modal
        visible={sheetMode !== null}
        animationType="slide"
        transparent
        onRequestClose={() => setSheetMode(null)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalOverlay}
        >
          <Pressable style={styles.modalBackdrop} onPress={() => setSheetMode(null)} />
          <View style={styles.sheetCard}>
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>
                {sheetMode === 'signup'
                  ? 'Tạo tài khoản Viehome'
                  : sheetMode === 'forgot'
                    ? 'Khôi phục mật khẩu'
                    : 'Đăng nhập Viehome'}
              </Text>
              <TouchableOpacity onPress={() => setSheetMode(null)} hitSlop={10}>
                <X size={20} color="#64748B" />
              </TouchableOpacity>
            </View>

            <View style={styles.inputBox}>
              <Mail size={17} color="#64748B" />
              <TextInput
                value={email}
                onChangeText={setEmail}
                placeholder="Email chủ trọ"
                placeholderTextColor="#94A3B8"
                autoCapitalize="none"
                keyboardType="email-address"
                style={styles.inputField}
              />
            </View>

            {sheetMode !== 'forgot' ? (
              <View style={styles.inputBox}>
                <Lock size={17} color="#64748B" />
                <TextInput
                  value={password}
                  onChangeText={setPassword}
                  placeholder="Mật khẩu (tối thiểu 6 ký tự)"
                  placeholderTextColor="#94A3B8"
                  secureTextEntry={!showPassword}
                  style={styles.inputField}
                />
                <TouchableOpacity onPress={() => setShowPassword((v) => !v)} hitSlop={8}>
                  {showPassword ? (
                    <EyeOff size={17} color="#64748B" />
                  ) : (
                    <Eye size={17} color="#64748B" />
                  )}
                </TouchableOpacity>
              </View>
            ) : null}

            {sheetMode === 'signup' ? (
              <View style={styles.inputBox}>
                <Lock size={17} color="#64748B" />
                <TextInput
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  placeholder="Nhập lại mật khẩu"
                  placeholderTextColor="#94A3B8"
                  secureTextEntry={!showPassword}
                  style={styles.inputField}
                />
              </View>
            ) : null}

            {errorMsg ? <Text style={styles.errorText}>{errorMsg}</Text> : null}
            {infoMsg ? <Text style={styles.infoText}>{infoMsg}</Text> : null}

            <TouchableOpacity
              style={[styles.primaryPill, { marginTop: 4 }]}
              disabled={submitting}
              onPress={() => void handleSubmit()}
            >
              <Text style={styles.primaryPillText}>
                {submitting
                  ? 'ĐANG XỬ LÝ...'
                  : sheetMode === 'signup'
                    ? 'TẠO TÀI KHOẢN'
                    : sheetMode === 'forgot'
                      ? 'GỬI EMAIL KHÔI PHỤC'
                      : 'ĐĂNG NHẬP'}
              </Text>
            </TouchableOpacity>

            <View style={styles.sheetSwitchRow}>
              {sheetMode === 'signin' ? (
                <>
                  <TouchableOpacity onPress={() => openSheet('forgot')}>
                    <Text style={styles.switchLink}>Quên mật khẩu?</Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => openSheet('signup')}>
                    <Text style={styles.switchLink}>Chưa có tài khoản? Đăng ký</Text>
                  </TouchableOpacity>
                </>
              ) : (
                <TouchableOpacity onPress={() => openSheet('signin')}>
                  <Text style={styles.switchLink}>Đã có tài khoản? Đăng nhập</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  container: {
    flex: 1,
    maxWidth: 440,
    width: '100%',
    alignSelf: 'center',
    paddingHorizontal: 28,
    paddingBottom: 38,
    justifyContent: 'space-between',
  },
  topSpacer: {
    height: 48,
  },
  brandCenter: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  lockupRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  wordmark: {
    fontSize: 40,
    fontWeight: '800',
    color: NAVY,
    letterSpacing: -0.6,
    fontFamily: Platform.select({
      ios: 'Georgia',
      android: 'serif',
      web: 'Georgia, Cambria, "Times New Roman", serif',
    }),
  },
  tagline: {
    fontSize: 14.5,
    color: '#64748B',
    fontWeight: '500',
  },
  bottomStack: {
    width: '100%',
    alignItems: 'center',
    gap: 14,
  },
  demoLink: {
    fontSize: 15,
    fontWeight: '600',
    color: '#64748B',
    marginBottom: 4,
  },
  primaryPill: {
    width: '100%',
    height: 54,
    borderRadius: 999,
    backgroundColor: NAVY,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryPillText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: 0.7,
  },
  secondaryPill: {
    width: '100%',
    height: 54,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryPillText: {
    color: OCEAN,
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: 0.7,
  },
  legalText: {
    fontSize: 12.5,
    color: '#94A3B8',
    textAlign: 'center',
    lineHeight: 18,
    marginTop: 6,
    paddingHorizontal: 12,
  },
  legalLink: {
    textDecorationLine: 'underline',
    color: '#64748B',
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  modalBackdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(21, 23, 51, 0.45)',
  },
  sheetCard: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: 34,
    gap: 14,
    maxWidth: 480,
    width: '100%',
    alignSelf: 'center',
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  sheetTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: NAVY,
    fontFamily: Platform.select({
      ios: 'Georgia',
      android: 'serif',
      web: 'Georgia, Cambria, "Times New Roman", serif',
    }),
  },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 50,
    gap: 10,
    backgroundColor: '#F8FAFC',
  },
  inputField: {
    flex: 1,
    fontSize: 15,
    color: NAVY,
  },
  errorText: {
    color: '#DC2626',
    fontSize: 13,
    fontWeight: '600',
  },
  infoText: {
    color: '#15803D',
    fontSize: 13,
    fontWeight: '600',
  },
  sheetSwitchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 4,
  },
  switchLink: {
    fontSize: 13.5,
    color: OCEAN,
    fontWeight: '600',
  },
});
