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
import { CONTROL, FONT_DISPLAY, RADIUS, SPACE, TRACKING, TYPE, WEIGHT } from '@/constants/theme';
import { useApp } from '@/context/AppContext';
import { useAuth } from '@/context/AuthContext';

type AuthSheetMode = 'signin' | 'signup' | 'forgot' | null;

export default function LoginPage() {
  const router = useRouter();
  const { completeSetup, colors } = useApp();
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
    router.replace('/(tabs)/home');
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
      router.replace('/(tabs)/home');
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
      router.replace('/(tabs)/home');
    }
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.surface }]}>
      <StatusBar style={colors.isDark ? 'light' : 'dark'} />

      <View style={styles.container}>
        <View style={styles.topSpacer} />

        {/* Center Brand Lockup: Logo + Viehome wordmark */}
        <View style={styles.brandCenter}>
          <View style={styles.lockupRow}>
            <ViehomeLogo size={54} color={colors.brandAccent} accentCutout={colors.surface} />
            <Text style={[styles.wordmark, { color: colors.brand }]}>Viehome</Text>
          </View>
          <Text style={[styles.tagline, { color: colors.textSecondary }]}>
            Quản lý nhà trọ gọn nhẹ, minh bạch
          </Text>
        </View>

        {/* Bottom Action Stack */}
        <View style={styles.bottomStack}>
          <TouchableOpacity
            onPress={() => void handleTryDemo()}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel="Dùng thử chế độ Demo 20 phòng"
            style={styles.demoLinkTouch}
          >
            <Text style={[styles.demoLink, { color: colors.textSecondary }]}>
              Dùng thử chế độ Demo 20 phòng
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.primaryPill, { backgroundColor: colors.brand }]}
            activeOpacity={0.88}
            accessibilityRole="button"
            accessibilityLabel="Bắt đầu tạo tài khoản"
            onPress={() => openSheet('signup')}
          >
            <Text style={[styles.primaryPillText, { color: colors.onBrand }]}>BẮT ĐẦU</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.secondaryPill,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel="Đăng nhập tài khoản"
            onPress={() => openSheet('signin')}
          >
            <Text style={[styles.secondaryPillText, { color: colors.brandAccent }]}>
              ĐĂNG NHẬP
            </Text>
          </TouchableOpacity>

          <Text style={[styles.legalText, { color: colors.textMuted }]}>
            Bằng việc tiếp tục, bạn đồng ý với{' '}
            <Text style={[styles.legalLink, { color: colors.textSecondary }]}>
              Chính sách bảo mật
            </Text>{' '}
            và{' '}
            <Text style={[styles.legalLink, { color: colors.textSecondary }]}>
              Điều khoản sử dụng
            </Text>
            .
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
          <Pressable
            style={[styles.modalBackdrop, { backgroundColor: colors.overlay }]}
            onPress={() => setSheetMode(null)}
            accessibilityRole="button"
            accessibilityLabel="Đóng hộp thoại đăng nhập"
          />
          <View style={[styles.sheetCard, { backgroundColor: colors.surface }]}>
            <View style={styles.sheetHeader}>
              <Text style={[styles.sheetTitle, { color: colors.brand }]}>
                {sheetMode === 'signup'
                  ? 'Tạo tài khoản Viehome'
                  : sheetMode === 'forgot'
                    ? 'Khôi phục mật khẩu'
                    : 'Đăng nhập Viehome'}
              </Text>
              <TouchableOpacity
                onPress={() => setSheetMode(null)}
                accessibilityRole="button"
                accessibilityLabel="Đóng"
                style={styles.iconTouch}
              >
                <X size={20} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <View
              style={[
                styles.inputBox,
                { borderColor: colors.border, backgroundColor: colors.inputBg },
              ]}
            >
              <Mail size={17} color={colors.textSecondary} />
              <TextInput
                value={email}
                onChangeText={setEmail}
                placeholder="Email chủ trọ"
                placeholderTextColor={colors.textPlaceholder}
                autoCapitalize="none"
                keyboardType="email-address"
                accessibilityLabel="Email chủ trọ"
                style={[styles.inputField, { color: colors.text }]}
              />
            </View>

            {sheetMode !== 'forgot' ? (
              <View
                style={[
                  styles.inputBox,
                  { borderColor: colors.border, backgroundColor: colors.inputBg },
                ]}
              >
                <Lock size={17} color={colors.textSecondary} />
                <TextInput
                  value={password}
                  onChangeText={setPassword}
                  placeholder="Mật khẩu (tối thiểu 6 ký tự)"
                  placeholderTextColor={colors.textPlaceholder}
                  secureTextEntry={!showPassword}
                  accessibilityLabel="Mật khẩu"
                  style={[styles.inputField, { color: colors.text }]}
                />
                <TouchableOpacity
                  onPress={() => setShowPassword((v) => !v)}
                  accessibilityRole="button"
                  accessibilityLabel={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                  style={styles.iconTouch}
                >
                  {showPassword ? (
                    <EyeOff size={17} color={colors.textSecondary} />
                  ) : (
                    <Eye size={17} color={colors.textSecondary} />
                  )}
                </TouchableOpacity>
              </View>
            ) : null}

            {sheetMode === 'signup' ? (
              <View
                style={[
                  styles.inputBox,
                  { borderColor: colors.border, backgroundColor: colors.inputBg },
                ]}
              >
                <Lock size={17} color={colors.textSecondary} />
                <TextInput
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  placeholder="Nhập lại mật khẩu"
                  placeholderTextColor={colors.textPlaceholder}
                  secureTextEntry={!showPassword}
                  accessibilityLabel="Nhập lại mật khẩu"
                  style={[styles.inputField, { color: colors.text }]}
                />
              </View>
            ) : null}

            {errorMsg ? (
              <Text style={[styles.errorText, { color: colors.danger }]}>{errorMsg}</Text>
            ) : null}
            {infoMsg ? (
              <Text style={[styles.infoText, { color: colors.success }]}>{infoMsg}</Text>
            ) : null}

            <TouchableOpacity
              style={[
                styles.primaryPill,
                { backgroundColor: colors.brand, opacity: submitting ? 0.65 : 1, marginTop: SPACE.xxs },
              ]}
              disabled={submitting}
              accessibilityRole="button"
              accessibilityState={{ disabled: submitting }}
              onPress={() => void handleSubmit()}
            >
              <Text style={[styles.primaryPillText, { color: colors.onBrand }]}>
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
                  <TouchableOpacity
                    onPress={() => openSheet('forgot')}
                    accessibilityRole="button"
                    style={styles.linkTouch}
                  >
                    <Text style={[styles.switchLink, { color: colors.brandAccent }]}>
                      Quên mật khẩu?
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => openSheet('signup')}
                    accessibilityRole="button"
                    style={styles.linkTouch}
                  >
                    <Text style={[styles.switchLink, { color: colors.brandAccent }]}>
                      Chưa có tài khoản? Đăng ký
                    </Text>
                  </TouchableOpacity>
                </>
              ) : (
                <TouchableOpacity
                  onPress={() => openSheet('signin')}
                  accessibilityRole="button"
                  style={styles.linkTouch}
                >
                  <Text style={[styles.switchLink, { color: colors.brandAccent }]}>
                    Đã có tài khoản? Đăng nhập
                  </Text>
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
  root: { flex: 1 },
  container: {
    flex: 1,
    maxWidth: CONTROL.formMaxWidth,
    width: '100%',
    alignSelf: 'center',
    paddingHorizontal: SPACE.xxl,
    paddingBottom: SPACE.huge,
    justifyContent: 'space-between',
  },
  topSpacer: { height: SPACE.giant },
  brandCenter: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACE.sm,
  },
  lockupRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.md,
  },
  wordmark: {
    fontSize: TYPE.wordmark,
    fontWeight: WEIGHT.heavy,
    letterSpacing: TRACKING.tight,
    fontFamily: FONT_DISPLAY,
  },
  tagline: {
    fontSize: TYPE.body,
    fontWeight: WEIGHT.medium,
  },
  bottomStack: {
    width: '100%',
    alignItems: 'center',
    gap: SPACE.sm,
  },
  demoLinkTouch: {
    minHeight: CONTROL.minTouch,
    justifyContent: 'center',
    paddingHorizontal: SPACE.sm,
  },
  demoLink: {
    fontSize: TYPE.body,
    fontWeight: WEIGHT.semibold,
  },
  primaryPill: {
    width: '100%',
    height: CONTROL.button,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryPillText: {
    fontSize: TYPE.body,
    fontWeight: WEIGHT.heavy,
    letterSpacing: TRACKING.button,
  },
  secondaryPill: {
    width: '100%',
    height: CONTROL.button,
    borderRadius: RADIUS.pill,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryPillText: {
    fontSize: TYPE.body,
    fontWeight: WEIGHT.heavy,
    letterSpacing: TRACKING.button,
  },
  legalText: {
    fontSize: TYPE.caption,
    textAlign: 'center',
    lineHeight: 18,
    marginTop: SPACE.xs,
    paddingHorizontal: SPACE.sm,
  },
  legalLink: {
    textDecorationLine: 'underline',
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
  },
  sheetCard: {
    borderTopLeftRadius: RADIUS.xl,
    borderTopRightRadius: RADIUS.xl,
    padding: SPACE.xl,
    paddingBottom: SPACE.xxxl,
    gap: SPACE.sm,
    maxWidth: CONTROL.sheetMaxWidth,
    width: '100%',
    alignSelf: 'center',
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACE.xxs,
  },
  sheetTitle: {
    fontSize: TYPE.title,
    fontWeight: WEIGHT.heavy,
    fontFamily: FONT_DISPLAY,
  },
  iconTouch: {
    minWidth: CONTROL.minTouch,
    minHeight: CONTROL.minTouch,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACE.md,
    height: CONTROL.input,
    gap: SPACE.xs,
  },
  inputField: {
    flex: 1,
    fontSize: TYPE.body,
  },
  errorText: {
    fontSize: TYPE.footnote,
    fontWeight: WEIGHT.semibold,
  },
  infoText: {
    fontSize: TYPE.footnote,
    fontWeight: WEIGHT.semibold,
  },
  sheetSwitchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: SPACE.xxs,
  },
  linkTouch: {
    minHeight: CONTROL.minTouch,
    justifyContent: 'center',
  },
  switchLink: {
    fontSize: TYPE.footnote,
    fontWeight: WEIGHT.semibold,
  },
});
