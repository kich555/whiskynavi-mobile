import type { ComponentRef } from "react";
import { Image } from "expo-image";
import { randomUUID } from "expo-crypto";
import { Link, router, useLocalSearchParams, type Href } from "expo-router";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from "react-native";
import {
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  Info,
  KeyRound,
  Lock,
  MailCheck,
  PackageSearch,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react-native";
import {
  postApiAuthLogin,
  postApiAuthCheckEmail,
  postApiAuthCheckUsername,
  postApiAuthEmailVerificationSend,
  postApiAuthEmailVerificationVerify,
  postApiAuthEmailVerificationResetSend,
  postApiAuthEmailVerificationResetVerify,
  postApiAuthResetPassword,
  postApiAuthSignup,
  postApiUserNiceidSession,
} from "@/apis/generated/api";
import { amberCellar, tabularNums } from "@/constants/amber-cellar";
import {
  Action,
  Badge,
  ChoiceRow,
  EditorialEyebrow,
  Field,
  Label,
  Message,
  Screen,
  Sheet,
  SurfaceCard,
  SurfaceLink,
  colors,
  styles,
  useTask,
} from "@/components/native/ui";
import { decorativeIconAccessibility } from "@/lib/icon-accessibility";
import { safeReturnPath } from "@/lib/callback-policy";
import { NARROW_WIDTH, isLargeFontScale } from "@/lib/responsive";
import { session } from "@/lib/session";
import { PRIVACY_TEXT } from "@/lib/privacy";
import { providerFlow } from "@/lib/provider-flow";

export function SignInScreen() {
  const { callbackUrl, registered } = useLocalSearchParams<{
    callbackUrl?: string;
    registered?: string;
  }>();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [emailTouched, setEmailTouched] = useState(false);
  const emailInput = useRef<ComponentRef<typeof TextInput>>(null);
  const passwordInput = useRef<ComponentRef<typeof TextInput>>(null);
  const emailError =
    emailTouched && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
      ? "올바른 이메일 주소를 입력해주세요."
      : undefined;
  const task = useTask();
  useEffect(() => {
    if (task.error) emailInput.current?.focus();
  }, [task.error]);
  const submit = () => {
    setEmailTouched(true);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      emailInput.current?.focus();
      return;
    }
    if (!password) {
      passwordInput.current?.focus();
      return;
    }
    void task.run(async () => {
      const { data } = await postApiAuthLogin({
        email: email.trim(),
        password,
      });
      if (!data.accessToken || !data.refreshToken)
        throw new Error("로그인 응답에 인증 정보가 없습니다.");
      await session.set({
        accessToken: data.accessToken,
        refreshToken: data.refreshToken,
      });
      router.dismissTo(safeReturnPath(callbackUrl) as never);
    });
  };
  const encodedCallback = encodeURIComponent(safeReturnPath(callbackUrl));
  return (
    <Screen
      contentStyle={{
        flexGrow: 1,
        justifyContent: "center",
        gap: 20,
        paddingVertical: 28,
        paddingBottom: 64,
      }}
    >
      <View style={authStyles.hero}>
        <Image
          source={require("../../../assets/brand/logo.png")}
          contentFit="contain"
          accessibilityLabel="WHISKYNAVI"
          style={authStyles.logo}
        />
        <EditorialEyebrow>INDEPENDENT BOTTLER & CELLAR</EditorialEyebrow>
        <Text accessibilityRole="header" style={authStyles.heroTitle}>
          위스키내비 셀러 로그인
        </Text>
        <Text style={authStyles.heroSubtitle}>
          싱글 캐스크 예약과 멤버십 서비스를 이용하려면 로그인해 주세요.
        </Text>
      </View>

      {registered ? (
        <View style={authStyles.tealBanner}>
          <CheckCircle2
            size={18}
            color={amberCellar.colors.tertiary}
            {...decorativeIconAccessibility(Platform.OS)}
          />
          <Text style={authStyles.tealBannerText}>
            회원가입이 완료되었습니다. 로그인해 주세요.
          </Text>
        </View>
      ) : null}

      <SurfaceCard style={authStyles.formCard}>
        <Field
          label="이메일 주소"
          nativeID="sign-in-email"
          inputRef={emailInput}
          error={emailError}
          onBlur={() => setEmailTouched(true)}
          returnKeyType="next"
          onSubmitEditing={() => {
            setEmailTouched(true);
            passwordInput.current?.focus();
          }}
          placeholder="ex) whiskynavi@whiskynavi.com"
          keyboardType="email-address"
          autoComplete="email"
          value={email}
          onChangeText={(value) => {
            setEmail(value);
            task.clearError();
          }}
        />
        <Field
          label="비밀번호"
          nativeID="sign-in-password"
          inputRef={passwordInput}
          returnKeyType="go"
          onSubmitEditing={submit}
          trailing={
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={
                showPassword ? "비밀번호 숨기기" : "비밀번호 표시"
              }
              accessibilityState={{ checked: showPassword }}
              onPress={() => setShowPassword((value) => !value)}
              style={({ pressed }) => ({
                minWidth: 48,
                minHeight: 48,
                paddingHorizontal: 8,
                alignItems: "center",
                justifyContent: "center",
                opacity: pressed ? 0.6 : 1,
              })}
            >
              <Text
                style={[
                  styles.text,
                  {
                    color: showPassword
                      ? amberCellar.colors.primary
                      : amberCellar.colors.outline,
                    fontFamily: "NaviSansMedium",
                    fontSize: 13,
                  },
                ]}
              >
                {showPassword ? "숨김" : "표시"}
              </Text>
            </Pressable>
          }
          secureTextEntry={!showPassword}
          autoComplete="current-password"
          value={password}
          onChangeText={(value) => {
            setPassword(value);
            task.clearError();
          }}
        />
        <Message error={task.error} />
        <Action
          title={task.pending ? "로그인 중…" : "로그인"}
          disabled={
            task.pending || !email.trim() || !password || Boolean(emailError)
          }
          onPress={submit}
        />
        <View style={authStyles.inlineLinks}>
          <Link
            href={`/find-password?callbackUrl=${encodedCallback}` as Href}
            style={authStyles.inlineLinkMuted}
          >
            비밀번호 초기화
          </Link>
          <View style={authStyles.linkDivider} />
          <Link
            href={`/sign-up?callbackUrl=${encodedCallback}` as Href}
            style={authStyles.inlineLinkAccent}
          >
            회원가입
          </Link>
        </View>
      </SurfaceCard>

      <SurfaceLink
        href="/orders/guest"
        accessibilityLabel="비회원 주문 조회"
        style={authStyles.guestHelperCard}
      >
        <View style={authStyles.guestLeftRow}>
          <PackageSearch
            size={16}
            color={amberCellar.colors.outline}
            strokeWidth={1.75}
            {...decorativeIconAccessibility(Platform.OS)}
          />
          <Text style={authStyles.guestPrompt}>비회원으로 주문하셨나요?</Text>
        </View>
        <Text style={authStyles.guestAction}>비회원 주문 조회 →</Text>
      </SurfaceLink>
    </Screen>
  );
}

export function FindPasswordScreen() {
  const { fontScale } = useWindowDimensions();
  const { callbackUrl } = useLocalSearchParams<{ callbackUrl?: string }>();
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [sentEmail, setSentEmail] = useState("");
  const [done, setDone] = useState(false);
  const task = useTask();
  const encodedCallback = encodeURIComponent(safeReturnPath(callbackUrl));

  return (
    <Screen title="비밀번호 초기화" contentStyle={{ gap: 20 }}>
      <View style={{ gap: 6 }}>
        <EditorialEyebrow>ACCOUNT RECOVERY</EditorialEyebrow>
        <Text style={authStyles.leadCopy}>
          가입하신 이메일로 인증코드를 발송한 뒤 임시 비밀번호를 발급해
          드립니다.
        </Text>
      </View>

      {done ? (
        <SurfaceCard style={authStyles.centeredCard}>
          <View
            style={authStyles.tealShieldRing}
            accessibilityElementsHidden
            aria-hidden
          >
            <ShieldCheck
              size={30}
              color={amberCellar.colors.tertiary}
              strokeWidth={1.75}
            />
          </View>
          <Badge label="발송 완료" tone="tertiary" />
          <Text style={authStyles.doneHeading}>
            임시 비밀번호를 이메일로 발송했습니다.
          </Text>
          <Text style={authStyles.centeredMuted}>
            메일함에서 임시 비밀번호를 확인하신 뒤 로그인해 주세요. 로그인 후
            마이페이지에서 새 비밀번호로 변경하실 수 있습니다.
          </Text>
          <SurfaceLink
            href={`/sign-in?callbackUrl=${encodedCallback}`}
            accessibilityLabel="로그인으로 돌아가기"
            style={authStyles.primaryLinkButton}
          >
            <Text style={authStyles.primaryLinkButtonText}>
              로그인으로 돌아가기
            </Text>
          </SurfaceLink>
        </SurfaceCard>
      ) : (
        <>
          <SurfaceCard style={authStyles.formCard}>
            <View style={authStyles.cardHeaderRow}>
              <View
                style={authStyles.stepIconBox}
                accessibilityElementsHidden
                aria-hidden
              >
                <KeyRound size={17} color={amberCellar.colors.primary} />
              </View>
              <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                <Text style={authStyles.stepLabel}>STEP 01 · EMAIL VERIFY</Text>
                <Text style={authStyles.cardTitle}>이메일 인증 및 초기화</Text>
              </View>
              {sentEmail && sentEmail === email ? (
                <Badge label="코드 발송됨" tone="tertiary" />
              ) : null}
            </View>

            <Field
              label="이메일 주소"
              keyboardType="email-address"
              placeholder="가입하신 이메일을 입력하세요"
              value={email}
              onChangeText={(v) => {
                setEmail(v);
                setSentEmail("");
                setCode("");
              }}
            />
            <Action
              secondary={Boolean(sentEmail && sentEmail === email)}
              title="인증코드 발송"
              disabled={task.pending || !email || sentEmail === email}
              onPress={() =>
                void task.run(async () => {
                  const target = email.trim();
                  await postApiAuthEmailVerificationResetSend({
                    email: target,
                  });
                  setSentEmail(target);
                })
              }
            />

            {sentEmail && sentEmail === email ? (
              <View style={authStyles.verifyInset}>
                <View style={authStyles.tealBannerCompact}>
                  <MailCheck
                    size={16}
                    color={amberCellar.colors.tertiary}
                    {...decorativeIconAccessibility(Platform.OS)}
                  />
                  <Text style={authStyles.tealBannerText}>
                    인증코드를 발송했습니다. 메일함을 확인해 주세요.
                  </Text>
                </View>
                <Field
                  label="인증코드"
                  value={code}
                  onChangeText={setCode}
                  keyboardType="number-pad"
                  placeholder="인증코드 입력"
                />
                <Action
                  title="확인 및 비밀번호 초기화"
                  singleLine={!isLargeFontScale(fontScale)}
                  style={{ paddingHorizontal: 12 }}
                  disabled={task.pending || !code}
                  onPress={() =>
                    void task.run(async () => {
                      await postApiAuthEmailVerificationResetVerify({
                        email: sentEmail,
                        code,
                      });
                      await postApiAuthResetPassword({ email: sentEmail });
                      setDone(true);
                    })
                  }
                />
              </View>
            ) : null}

            <Message error={task.error} />
          </SurfaceCard>

          <SurfaceCard style={authStyles.noticeCard}>
            <View
              style={{ flexDirection: "row", alignItems: "center", gap: 8 }}
            >
              <Info
                size={16}
                color={amberCellar.colors.secondary}
                {...decorativeIconAccessibility(Platform.OS)}
              />
              <Text style={authStyles.noticeTitle}>비밀번호 초기화 안내</Text>
            </View>
            <Text style={authStyles.noticeText}>
              • 인증 메일이 보이지 않으면 스팸 메일함을 함께 확인해 주세요.
            </Text>
            <Text style={authStyles.noticeText}>
              • 임시 비밀번호로 로그인한 뒤 내 정보 관리에서 새 비밀번호로
              변경하는 것을 권장합니다.
            </Text>
          </SurfaceCard>
        </>
      )}
    </Screen>
  );
}

export function SignUpScreen() {
  const { width, fontScale } = useWindowDimensions();
  const stackInlineActions =
    isLargeFontScale(fontScale) || width < NARROW_WIDTH;
  const { callbackUrl } = useLocalSearchParams<{ callbackUrl?: string }>();
  const profile = useSyncExternalStore(
    providerFlow.subscribe,
    providerFlow.niceResult,
    () => null,
  );
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [code, setCode] = useState("");
  const [availableEmail, setAvailableEmail] = useState("");
  const [verifiedEmail, setVerifiedEmail] = useState("");
  const [verifiedUsername, setVerifiedUsername] = useState("");
  const [privacy, setPrivacy] = useState(false);
  const [terms, setTerms] = useState(false);
  const [marketing, setMarketing] = useState(false);
  const [emailAgree, setEmailAgree] = useState(false);
  const [smsAgree, setSmsAgree] = useState(false);
  const [snsAgree, setSnsAgree] = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const current = useRef({ email: "", username: "" });
  const task = useTask();

  const start = () =>
    void task.run(async () => {
      providerFlow.completeNice(null);
      const sessionId = randomUUID();
      const origin =
        process.env.EXPO_PUBLIC_WEB_BASE_URL ?? "https://whiskynavi.com";
      const returnUrl = new URL(
        `/nice/callback?niceSessionId=${sessionId}`,
        origin,
      ).href;
      const { data } = await postApiUserNiceidSession({ returnUrl });
      if (
        !data.authUrl ||
        !data.requestNo ||
        new URL(data.authUrl).protocol !== "https:"
      )
        throw new Error("본인인증 세션을 시작하지 못했습니다.");
      providerFlow.set({
        kind: "nice",
        url: data.authUrl,
        returnUrl,
        sessionId,
        requestNo: data.requestNo,
      });
      router.push("/provider");
    });

  const emailVerified = Boolean(verifiedEmail && verifiedEmail === email);
  const usernameVerified = Boolean(
    verifiedUsername && verifiedUsername === username,
  );
  const allAgreed =
    terms && privacy && marketing && emailAgree && smsAgree && snsAgree;
  const toggleAllAgreements = (next: boolean) => {
    setTerms(next);
    setPrivacy(next);
    setMarketing(next);
    setEmailAgree(next);
    setSmsAgree(next);
    setSnsAgree(next);
  };

  return (
    <Screen title="회원가입" contentStyle={{ gap: 16 }}>
      <View style={{ gap: 4 }}>
        <EditorialEyebrow>CELLAR MEMBERSHIP SIGN UP</EditorialEyebrow>
        <Label muted>본인인증 후 이메일과 닉네임을 등록해 주세요.</Label>
      </View>

      {/* STEP 01: NICE 본인인증 */}
      <SurfaceCard
        style={[
          authStyles.formCard,
          profile ? { borderColor: "#62d5f044" } : null,
        ]}
      >
        <View style={authStyles.cardHeaderRow}>
          <View
            style={[
              authStyles.stepIconBox,
              profile
                ? { backgroundColor: "#62d5f01a", borderColor: "#62d5f044" }
                : null,
            ]}
            accessibilityElementsHidden
            aria-hidden
          >
            <ShieldCheck
              size={18}
              color={
                profile
                  ? amberCellar.colors.tertiary
                  : amberCellar.colors.primary
              }
            />
          </View>
          <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
            <Text style={authStyles.stepLabel}>STEP 01</Text>
            <Text style={authStyles.cardTitle}>NICE 본인인증</Text>
          </View>
          <Badge
            label={profile ? "인증 완료" : "필수 인증"}
            tone={profile ? "tertiary" : "primary"}
          />
        </View>

        {profile ? (
          <View style={authStyles.verifiedIdentityBox}>
            <Text style={authStyles.verifiedIdentityLabel}>
              만 19세 이상 성인 본인인증 완료
            </Text>
            <Text style={authStyles.verifiedIdentityValue}>
              {profile.name} · {profile.phone} · {profile.birthDate}
            </Text>
          </View>
        ) : (
          <Text style={authStyles.stepDescription}>
            주류 예약 및 회원 서비스 이용을 위해 성인 본인인증이 필요합니다.
          </Text>
        )}

        {profile ? (
          <View style={{ alignSelf: "flex-start" }}>
            <Action
              secondary
              size="compact"
              title="본인인증 다시 하기"
              onPress={start}
              disabled={task.pending}
            />
          </View>
        ) : (
          <Action
            title="본인인증 시작"
            onPress={start}
            disabled={task.pending}
          />
        )}
      </SurfaceCard>

      <Message error={task.error} />

      {profile ? (
        <View style={{ gap: 16 }}>
          {/* STEP 02: 계정 정보 */}
          <SurfaceCard style={authStyles.formCard}>
            <View style={authStyles.cardHeaderRow}>
              <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                <Text style={authStyles.stepLabel}>STEP 02</Text>
                <Text style={authStyles.cardTitle}>계정 정보</Text>
              </View>
              {emailVerified && usernameVerified ? (
                <Badge label="확인 완료" tone="tertiary" />
              ) : null}
            </View>

            <View style={{ gap: 10 }}>
              <Field
                label="이메일 주소"
                value={email}
                keyboardType="email-address"
                placeholder="ex) whiskynavi@whiskynavi.com"
                onChangeText={(v) => {
                  current.current.email = v;
                  setEmail(v);
                  setAvailableEmail("");
                  setVerifiedEmail("");
                }}
              />
              <Action
                secondary
                size="compact"
                title="이메일 중복 확인 및 인증코드 발송"
                disabled={task.pending || !email}
                onPress={() =>
                  void task.run(async () => {
                    const target = email;
                    const { data } = await postApiAuthCheckEmail({
                      email: target,
                    });
                    if (!data.available)
                      throw new Error("이미 사용 중인 이메일입니다.");
                    await postApiAuthEmailVerificationSend({ email: target });
                    if (current.current.email === target)
                      setAvailableEmail(target);
                  })
                }
              />
              {availableEmail === email && email ? (
                <View
                  style={[
                    authStyles.inlineActionRow,
                    stackInlineActions
                      ? { flexDirection: "column", alignItems: "stretch" }
                      : null,
                  ]}
                >
                  <View
                    style={
                      stackInlineActions ? undefined : { flex: 1, minWidth: 0 }
                    }
                  >
                    <Field
                      label="이메일 인증코드"
                      value={code}
                      onChangeText={setCode}
                      keyboardType="number-pad"
                      placeholder="인증코드 입력"
                    />
                  </View>
                  <View
                    style={
                      stackInlineActions
                        ? undefined
                        : authStyles.inlineActionButton
                    }
                  >
                    <Action
                      secondary
                      size="compact"
                      title={emailVerified ? "인증 완료" : "확인"}
                      accessibilityLabel={
                        emailVerified ? "이메일 인증 완료" : "인증코드 확인"
                      }
                      style={{ minHeight: 54 }}
                      disabled={task.pending || !code || emailVerified}
                      onPress={() =>
                        void task.run(async () => {
                          const target = email;
                          await postApiAuthEmailVerificationVerify({
                            email: target,
                            code,
                          });
                          if (current.current.email === target)
                            setVerifiedEmail(target);
                        })
                      }
                    />
                  </View>
                </View>
              ) : null}
            </View>

            <View
              style={[
                authStyles.inlineActionRow,
                stackInlineActions
                  ? { flexDirection: "column", alignItems: "stretch" }
                  : null,
              ]}
            >
              <View
                style={
                  stackInlineActions ? undefined : { flex: 1, minWidth: 0 }
                }
              >
                <Field
                  label="닉네임 (한글·영문·숫자 2~16자)"
                  value={username}
                  placeholder="닉네임을 입력해 주세요"
                  onChangeText={(v) => {
                    current.current.username = v;
                    setUsername(v);
                    setVerifiedUsername("");
                  }}
                />
              </View>
              <View
                style={
                  stackInlineActions ? undefined : authStyles.inlineActionButton
                }
              >
                <Action
                  secondary
                  size="compact"
                  title={usernameVerified ? "확인 완료" : "중복 확인"}
                  accessibilityLabel={
                    usernameVerified ? "닉네임 확인 완료" : "닉네임 중복 확인"
                  }
                  style={{ minHeight: 54 }}
                  disabled={
                    task.pending || !/^[가-힣A-Za-z0-9]{2,16}$/.test(username)
                  }
                  onPress={() =>
                    void task.run(async () => {
                      const target = username;
                      const { data } = await postApiAuthCheckUsername({
                        username: target,
                      });
                      if (!data.available)
                        throw new Error("이미 사용 중인 닉네임입니다.");
                      if (current.current.username === target)
                        setVerifiedUsername(target);
                    })
                  }
                />
              </View>
            </View>

            <View style={{ gap: 12 }}>
              <Field
                label="비밀번호 (6~100자)"
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
                placeholder="6자 이상의 비밀번호를 입력해 주세요"
                trailing={
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={
                      showPassword ? "비밀번호 숨기기" : "비밀번호 표시"
                    }
                    accessibilityState={{ checked: showPassword }}
                    onPress={() => setShowPassword((value) => !value)}
                    style={({ pressed }) => ({
                      minWidth: 44,
                      minHeight: 44,
                      alignItems: "center",
                      justifyContent: "center",
                      opacity: pressed ? 0.6 : 1,
                    })}
                  >
                    {showPassword ? (
                      <Eye
                        size={18}
                        color={amberCellar.colors.primary}
                        {...decorativeIconAccessibility(Platform.OS)}
                      />
                    ) : (
                      <EyeOff
                        size={18}
                        color={amberCellar.colors.outline}
                        {...decorativeIconAccessibility(Platform.OS)}
                      />
                    )}
                  </Pressable>
                }
              />
              <Field
                label="비밀번호 확인"
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                secureTextEntry={!showPassword}
                placeholder="비밀번호를 다시 입력해 주세요"
              />
            </View>
          </SurfaceCard>

          {/* STEP 03: 약관 동의 */}
          <SurfaceCard style={authStyles.formCard}>
            <View style={authStyles.cardHeaderRow}>
              <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                <Text style={authStyles.stepLabel}>STEP 03</Text>
                <Text style={authStyles.cardTitle}>약관 동의</Text>
              </View>
              {terms && privacy ? (
                <Badge label="필수 동의 완료" tone="tertiary" />
              ) : null}
            </View>

            <ChoiceRow
              label="전체 동의하기"
              checked={allAgreed}
              onChange={toggleAllAgreements}
            />

            <View style={authStyles.consentList}>
              <View style={authStyles.consentItemRow}>
                <CompactCheck
                  label="[필수] 이용약관 동의"
                  checked={terms}
                  onChange={setTerms}
                />
                <Link
                  href="/terms"
                  accessibilityLabel="이용약관 보기"
                  style={authStyles.consentViewLink}
                >
                  보기
                </Link>
              </View>

              <View style={authStyles.consentItemRow}>
                <CompactCheck
                  label="[필수] 개인정보 수집 및 이용 동의"
                  checked={privacy}
                  onChange={setPrivacy}
                />
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="개인정보 수집·이용 내용 보기"
                  onPress={() => setPrivacyOpen(true)}
                  style={({ pressed }) => ({
                    paddingHorizontal: 6,
                    paddingVertical: 8,
                    opacity: pressed ? 0.6 : 1,
                  })}
                >
                  <Text style={authStyles.consentViewLinkText}>보기</Text>
                </Pressable>
              </View>

              <Sheet
                visible={privacyOpen}
                eyebrow="PRIVACY POLICY"
                title="개인정보 수집·이용"
                footer={
                  <Action title="확인" onPress={() => setPrivacyOpen(false)} />
                }
                onDismiss={() => setPrivacyOpen(false)}
              >
                <SurfaceCard
                  style={{
                    padding: 16,
                    backgroundColor: amberCellar.colors.surfaceContainer,
                    borderColor: "#53443838",
                  }}
                >
                  <Label>{PRIVACY_TEXT}</Label>
                </SurfaceCard>
              </Sheet>

              <View style={authStyles.hairline} />

              <CompactCheck
                label="[선택] 이메일·SMS·SNS 광고성 정보 수신 동의"
                muted
                checked={marketing}
                onChange={(value) => {
                  setMarketing(value);
                  setEmailAgree(value);
                  setSmsAgree(value);
                  setSnsAgree(value);
                }}
              />
              <View style={authStyles.channelRow}>
                <ChannelChip
                  label="이메일"
                  accessibilityLabel="이메일 수신 동의"
                  checked={emailAgree}
                  onChange={(value) => {
                    setEmailAgree(value);
                    setMarketing(value && smsAgree && snsAgree);
                  }}
                />
                <ChannelChip
                  label="SMS"
                  accessibilityLabel="SMS 수신 동의"
                  checked={smsAgree}
                  onChange={(value) => {
                    setSmsAgree(value);
                    setMarketing(value && emailAgree && snsAgree);
                  }}
                />
                <ChannelChip
                  label="SNS"
                  accessibilityLabel="SNS 수신 동의"
                  checked={snsAgree}
                  onChange={(value) => {
                    setSnsAgree(value);
                    setMarketing(value && emailAgree && smsAgree);
                  }}
                />
              </View>
            </View>
          </SurfaceCard>

          <Action
            title="가입하기"
            disabled={
              task.pending ||
              !terms ||
              !privacy ||
              verifiedEmail !== email ||
              !email ||
              verifiedUsername !== username ||
              !username ||
              password.length < 6 ||
              password.length > 100 ||
              password !== confirmPassword
            }
            onPress={() =>
              void task.run(async () => {
                if (
                  !profile.niceRequestNo ||
                  !profile.niceWebTransactionId ||
                  !profile.name ||
                  !profile.phone
                )
                  throw new Error("본인인증을 다시 진행해 주세요.");
                await postApiAuthSignup({
                  ...profile,
                  name: profile.name,
                  phone: profile.phone,
                  niceRequestNo: profile.niceRequestNo,
                  niceWebTransactionId: profile.niceWebTransactionId,
                  email,
                  username,
                  password,
                  privacyAgree: privacy,
                  marketingAgree: marketing,
                  emailAgree,
                  smsAgree,
                  snsAgree,
                });
                providerFlow.completeNice(null);
                router.replace(
                  `/sign-in?registered=true&callbackUrl=${encodeURIComponent(safeReturnPath(callbackUrl))}` as never,
                );
              })
            }
          />
        </View>
      ) : (
        <View style={{ gap: 12 }}>
          <SurfaceCard style={authStyles.lockedStepCard}>
            <Lock
              size={16}
              color={amberCellar.colors.outline}
              {...decorativeIconAccessibility(Platform.OS)}
            />
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={authStyles.stepLabel}>STEP 02 · 계정 정보</Text>
              <Text style={authStyles.lockedStepText}>
                본인인증 완료 후 이메일·닉네임·비밀번호를 설정합니다.
              </Text>
            </View>
          </SurfaceCard>
          <SurfaceCard style={authStyles.lockedStepCard}>
            <Lock
              size={16}
              color={amberCellar.colors.outline}
              {...decorativeIconAccessibility(Platform.OS)}
            />
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={authStyles.stepLabel}>STEP 03 · 약관 동의</Text>
              <Text style={authStyles.lockedStepText}>
                서비스 이용약관과 수신 동의 설정 후 가입을 완료합니다.
              </Text>
            </View>
          </SurfaceCard>
        </View>
      )}
    </Screen>
  );
}

export function NiceCallbackScreen() {
  return (
    <Screen
      title="본인인증 결과"
      contentStyle={{ flexGrow: 1, justifyContent: "center", gap: 20 }}
    >
      <SurfaceCard style={authStyles.centeredCard}>
        <View
          style={authStyles.errorShieldRing}
          accessibilityElementsHidden
          aria-hidden
        >
          <ShieldAlert
            size={30}
            color={amberCellar.colors.error}
            strokeWidth={1.75}
          />
        </View>
        <EditorialEyebrow color={amberCellar.colors.error}>
          VERIFICATION NOTICE
        </EditorialEyebrow>
        <Text accessibilityRole="header" style={authStyles.doneHeading}>
          본인인증을 이어서 진행해 주세요
        </Text>
        <Text style={authStyles.centeredMuted}>
          진행 중인 인증 화면으로 돌아가 주세요. 외부 링크만으로 본인인증을
          완료할 수 없습니다.
        </Text>
        <View style={{ width: "100%", gap: 10, marginTop: 4 }}>
          <SurfaceLink
            href="/sign-up"
            accessibilityLabel="회원가입으로 돌아가기"
            style={authStyles.primaryLinkButton}
          >
            <Text style={authStyles.primaryLinkButtonText}>
              회원가입으로 돌아가기
            </Text>
          </SurfaceLink>
          <SurfaceLink
            href="/sign-in"
            accessibilityLabel="로그인으로 이동"
            style={authStyles.secondaryLinkButton}
          >
            <Text style={authStyles.secondaryLinkButtonText}>
              로그인으로 이동
            </Text>
          </SurfaceLink>
        </View>
      </SurfaceCard>
    </Screen>
  );
}

function CompactCheck({
  label,
  checked,
  muted = false,
  onChange,
}: {
  label: string;
  checked: boolean;
  muted?: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityLabel={label}
      aria-checked={checked}
      accessibilityState={{ checked }}
      onPress={() => onChange(!checked)}
      style={({ pressed }) => ({
        flex: 1,
        minHeight: 40,
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
        paddingVertical: 4,
        opacity: pressed ? 0.72 : 1,
      })}
    >
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={[
          authStyles.smallCheckBox,
          checked ? authStyles.smallCheckBoxChecked : null,
        ]}
      >
        {checked ? (
          <Check
            size={13}
            strokeWidth={2.75}
            color={amberCellar.colors.onPrimaryContainer}
          />
        ) : null}
      </View>
      <Text
        style={[
          authStyles.consentLabel,
          muted ? { color: amberCellar.colors.onSurfaceVariant } : null,
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

function ChannelChip({
  label,
  accessibilityLabel,
  checked,
  onChange,
}: {
  label: string;
  accessibilityLabel: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityLabel={accessibilityLabel}
      aria-checked={checked}
      accessibilityState={{ checked }}
      onPress={() => onChange(!checked)}
      style={({ pressed }) => [
        authStyles.channelChip,
        checked ? authStyles.channelChipChecked : null,
        { opacity: pressed ? 0.78 : 1 },
      ]}
    >
      <Check
        size={12}
        strokeWidth={2.5}
        color={
          checked ? amberCellar.colors.primary : amberCellar.colors.outline
        }
        {...decorativeIconAccessibility(Platform.OS)}
      />
      <Text
        style={[
          authStyles.channelChipText,
          checked ? { color: amberCellar.colors.primary } : null,
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const authStyles = StyleSheet.create({
  hero: {
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 8,
    marginBottom: 4,
  },
  logo: {
    width: 152,
    height: 36,
    marginBottom: 4,
  },
  heroTitle: {
    fontFamily: "NaviSansBold",
    fontSize: 22,
    lineHeight: 30,
    color: amberCellar.colors.onSurface,
    textAlign: "center",
    marginTop: 4,
  },
  heroSubtitle: {
    fontFamily: "NaviSans",
    fontSize: 13.5,
    lineHeight: 20,
    color: amberCellar.colors.onSurfaceVariant,
    textAlign: "center",
  },
  leadCopy: {
    fontFamily: "NaviSans",
    fontSize: 14,
    lineHeight: 21,
    color: amberCellar.colors.onSurfaceVariant,
  },
  formCard: {
    paddingVertical: 20,
    paddingHorizontal: 16,
    gap: 16,
  },
  inlineLinks: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "center",
    gap: 14,
    rowGap: 4,
    paddingTop: 4,
  },
  inlineLinkMuted: {
    fontFamily: "NaviSans",
    fontSize: 13,
    lineHeight: 20,
    color: amberCellar.colors.onSurfaceVariant,
    paddingVertical: 8,
    paddingHorizontal: 4,
  },
  inlineLinkAccent: {
    fontFamily: "NaviSansMedium",
    fontSize: 13,
    lineHeight: 20,
    color: amberCellar.colors.secondary,
    paddingVertical: 8,
    paddingHorizontal: 4,
  },
  linkDivider: {
    width: 1,
    height: 12,
    backgroundColor: "#53443866",
  },
  guestHelperCard: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    rowGap: 6,
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: amberCellar.colors.surfaceContainer,
    borderWidth: 1,
    borderColor: "#53443844",
    borderRadius: amberCellar.radii.md,
    borderCurve: "continuous",
  },
  guestLeftRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flexShrink: 1,
    minWidth: 0,
  },
  guestPrompt: {
    fontFamily: "NaviSans",
    fontSize: 12.5,
    lineHeight: 18,
    color: amberCellar.colors.onSurfaceVariant,
    flexShrink: 1,
    minWidth: 0,
  },
  guestAction: {
    fontFamily: "NaviSansMedium",
    fontSize: 12.5,
    lineHeight: 18,
    color: amberCellar.colors.secondary,
    marginLeft: "auto",
    flexShrink: 0,
  },
  inlineActionRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 8,
  },
  inlineActionButton: {
    minWidth: 92,
  },
  consentList: {
    gap: 6,
    paddingHorizontal: 2,
  },
  consentItemRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  smallCheckBox: {
    width: 20,
    height: 20,
    borderRadius: 6,
    borderCurve: "continuous",
    borderWidth: 1,
    borderColor: amberCellar.colors.outlineVariant,
    backgroundColor: amberCellar.colors.surfaceContainer,
    alignItems: "center",
    justifyContent: "center",
  },
  smallCheckBoxChecked: {
    backgroundColor: amberCellar.colors.primaryContainer,
    borderColor: amberCellar.colors.primaryContainer,
  },
  consentLabel: {
    flex: 1,
    fontFamily: "NaviSans",
    fontSize: 13.5,
    lineHeight: 20,
    color: amberCellar.colors.onSurface,
  },
  consentViewLink: {
    fontFamily: "NaviSans",
    fontSize: 12,
    lineHeight: 18,
    color: amberCellar.colors.outline,
    textDecorationLine: "underline",
    paddingHorizontal: 6,
    paddingVertical: 8,
  },
  consentViewLinkText: {
    fontFamily: "NaviSans",
    fontSize: 12,
    lineHeight: 18,
    color: amberCellar.colors.outline,
    textDecorationLine: "underline",
  },
  channelRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    paddingLeft: 30,
    paddingTop: 2,
  },
  channelChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    minHeight: 34,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: amberCellar.radii.pill,
    borderWidth: 1,
    borderColor: "#53443855",
    backgroundColor: amberCellar.colors.surfaceContainer,
  },
  channelChipChecked: {
    borderColor: "#d98a3c66",
    backgroundColor: "#d98a3c1a",
  },
  channelChipText: {
    fontFamily: "NaviSansMedium",
    fontSize: 12,
    lineHeight: 16,
    color: amberCellar.colors.onSurfaceVariant,
  },
  tealBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 14,
    borderRadius: amberCellar.radii.md,
    borderCurve: "continuous",
    backgroundColor: amberCellar.colors.surfaceContainer,
    borderWidth: 1,
    borderColor: "#62d5f044",
  },
  tealBannerCompact: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: amberCellar.radii.sm,
    backgroundColor: "#62d5f014",
    borderWidth: 1,
    borderColor: "#62d5f033",
  },
  tealBannerText: {
    flex: 1,
    fontFamily: "NaviSansMedium",
    fontSize: 13.5,
    lineHeight: 20,
    color: amberCellar.colors.tertiary,
  },
  cardHeaderRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 10,
    rowGap: 6,
  },
  stepIconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    borderCurve: "continuous",
    backgroundColor: amberCellar.colors.surfaceContainer,
    borderWidth: 1,
    borderColor: "#53443855",
    alignItems: "center",
    justifyContent: "center",
  },
  stepLabel: {
    fontFamily: amberCellar.fonts.mono,
    fontSize: 11,
    lineHeight: 15,
    fontWeight: "600",
    letterSpacing: 1.2,
    color: amberCellar.colors.secondary,
    ...tabularNums,
  },
  cardTitle: {
    fontFamily: "NaviSansBold",
    fontSize: 16,
    lineHeight: 23,
    color: amberCellar.colors.onSurface,
  },
  stepDescription: {
    fontFamily: "NaviSans",
    fontSize: 13.5,
    lineHeight: 20,
    color: amberCellar.colors.onSurfaceVariant,
  },
  verifiedIdentityBox: {
    padding: 14,
    gap: 4,
    borderRadius: amberCellar.radii.md,
    borderCurve: "continuous",
    backgroundColor: amberCellar.colors.surfaceContainer,
    borderWidth: 1,
    borderColor: "#62d5f038",
  },
  verifiedIdentityLabel: {
    fontFamily: "NaviSansMedium",
    fontSize: 11.5,
    lineHeight: 16,
    color: amberCellar.colors.tertiary,
  },
  verifiedIdentityValue: {
    fontFamily: amberCellar.fonts.mono,
    fontSize: 13.5,
    lineHeight: 20,
    color: amberCellar.colors.onSurface,
    ...tabularNums,
  },
  verifyInset: {
    paddingVertical: 14,
    paddingHorizontal: 12,
    gap: 12,
    borderRadius: amberCellar.radii.md,
    borderCurve: "continuous",
    backgroundColor: amberCellar.colors.surfaceContainer,
    borderWidth: 1,
    borderColor: "#53443844",
  },
  hairline: {
    height: 1,
    backgroundColor: "#53443840",
  },
  lockedStepCard: {
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    opacity: 0.72,
  },
  lockedStepText: {
    fontFamily: "NaviSans",
    fontSize: 13,
    lineHeight: 19,
    color: amberCellar.colors.outline,
  },
  centeredCard: {
    padding: 24,
    gap: 14,
    alignItems: "center",
  },
  tealShieldRing: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: "#62d5f01c",
    borderWidth: 1,
    borderColor: "#62d5f055",
    alignItems: "center",
    justifyContent: "center",
  },
  errorShieldRing: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: "#ffb4ab1a",
    borderWidth: 1,
    borderColor: "#ffb4ab55",
    alignItems: "center",
    justifyContent: "center",
  },
  doneHeading: {
    fontFamily: "NaviSansBold",
    fontSize: 18,
    lineHeight: 26,
    color: amberCellar.colors.onSurface,
    textAlign: "center",
  },
  centeredMuted: {
    fontFamily: "NaviSans",
    fontSize: 14,
    lineHeight: 22,
    color: amberCellar.colors.onSurfaceVariant,
    textAlign: "center",
  },
  primaryLinkButton: {
    width: "100%",
    minHeight: 52,
    borderRadius: amberCellar.radii.pill,
    backgroundColor: amberCellar.colors.primaryContainer,
    borderWidth: 1,
    borderColor: "#ffb87740",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  primaryLinkButtonText: {
    fontFamily: "NaviSansBold",
    fontSize: 15,
    lineHeight: 22,
    color: amberCellar.colors.onPrimaryContainer,
    textAlign: "center",
    flexShrink: 1,
  },
  secondaryLinkButton: {
    width: "100%",
    minHeight: 48,
    borderRadius: amberCellar.radii.pill,
    backgroundColor: amberCellar.colors.surfaceContainer,
    borderWidth: 1,
    borderColor: amberCellar.colors.subtleBorder,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  secondaryLinkButtonText: {
    fontFamily: "NaviSansMedium",
    fontSize: 14,
    lineHeight: 20,
    color: colors.text,
    textAlign: "center",
    flexShrink: 1,
  },
  noticeCard: {
    padding: 16,
    gap: 8,
  },
  noticeTitle: {
    fontFamily: "NaviSansBold",
    fontSize: 13.5,
    lineHeight: 20,
    color: amberCellar.colors.onSurface,
  },
  noticeText: {
    fontFamily: "NaviSans",
    fontSize: 12.5,
    lineHeight: 19,
    color: amberCellar.colors.outline,
  },
});
