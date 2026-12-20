import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { Link, useLocalSearchParams, type Href } from "expo-router";
import {
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { amberCellar, tabularNums } from "@/constants/amber-cellar";
import {
  SlidingPillContainer,
  useSlidingSegments,
} from "@/components/native/segmented-pill";
import {
  EditorialEyebrow,
  Heading,
  Label,
  Message,
  NavLink,
  Screen,
  SurfaceCard,
  styles,
} from "@/components/native/ui";
import {
  TERMS_SECTIONS,
  TERMS_EFFECTIVE_DATE,
  TERMS_NOTICE_DATE,
  TERMS_CHANGE_REASON,
  TERMS_CONTACT_EMAIL,
  TERMS_CONTACT_PHONE,
  TERMS_REPRESENTATIVE,
  TERMS_APPLICATION_NOTICE,
} from "@/lib/terms";
import { TERMS_HISTORY } from "@/lib/terms-history";
import about from "./about.json";

const houseBrands = [
  {
    name: "위스키내비",
    en: "WHISKYNAVI",
    subtitle: "대한민국 독립병입 시장의 선두주자",
    description:
      "당사의 대표 브랜드로, 가장 세분화된 제품 라인업을 자랑합니다.",
    icon: require("../../../assets/brand/brands/icon-whisky-navi.png"),
  },
  {
    name: "더 위스키테일즈",
    en: "THE WHISKY TAILS",
    subtitle: "스토리와 테마가 있는 서브컬처 라벨 위스키",
    description:
      "라벨의 자유도를 극대화하고, 서브컬처 문화의 감성과 취향이 반영된 독창적인 스토리와 테마를 담아냅니다.",
    icon: require("../../../assets/brand/brands/icon-the-whisky-tails.png"),
  },
  {
    name: "트레일앤테일",
    en: "TRAIL & TALE",
    subtitle: "자신만의 취향과 세계는 간직되어야 하기에",
    description:
      "단순한 '위스키'를 넘어, 취향의 흔적을 따라가는 여정(Trail)과 그 안에 담긴 이야기(Tale)를 함께 담아냅니다.",
    icon: require("../../../assets/brand/brands/icon-trail-and-tail.png"),
  },
  {
    name: "투게더 인 스피릿",
    en: "TOGETHER IN SPIRIT",
    subtitle: "위스키로 함께하는 사회적 가치 창출",
    description:
      "사회적 이슈를 선별해 위스키 애호가들과 기부 캠페인을 진행하고, 한정 보틀로 의미 있는 가치를 공유합니다.",
    icon: require("../../../assets/brand/brands/icon-together-in-spirit.png"),
  },
];

export function AboutScreen() {
  const { fontScale } = useWindowDimensions();
  const isSingleColumn = fontScale > 1.3;
  const philosophy = [
    {
      index: "01",
      title: "DISCOVER",
      body: about[4],
    },
    {
      index: "02",
      title: "TASTE",
      body: about[6],
    },
    {
      index: "03",
      title: "NAVIGATE",
      body: about[8],
    },
  ];
  const services = [
    {
      title: "SPIRIT\nSOURCING",
      summary: "원액 선별 및 소싱",
      body: about[11],
    },
    {
      title: "CASK\nCURATION",
      summary: "최적 캐스크 엄선 및 숙성 관리",
      body: about[13],
    },
    {
      title: "IMPORT",
      summary: "해외 브랜드 공식 수입 및 유통",
      body: about[15],
    },
    {
      title: "OEM",
      summary: "맞춤형 위스키 제조 솔루션",
      body: about[17],
    },
  ];
  const serviceRows = isSingleColumn
    ? services.map((service) => [service])
    : [services.slice(0, 2), services.slice(2, 4)];
  return (
    <Screen contentStyle={{ padding: 0, gap: 0 }}>
      <View style={{ overflow: "hidden" }}>
        <View style={{ height: 268, width: "100%", position: "relative" }}>
          <Image
            source={require("../../../assets/brand/about/bg-barrel.png")}
            contentFit="cover"
            style={[StyleSheet.absoluteFill, { opacity: 0.7 }]}
          />
          <LinearGradient
            pointerEvents="none"
            colors={["#13131340", "#131313a6", "#131313"]}
            locations={[0, 0.58, 1]}
            style={StyleSheet.absoluteFill}
          />
          <View
            pointerEvents="none"
            style={{
              position: "absolute",
              top: 24,
              right: 20,
              opacity: 0.85,
            }}
          >
            <Image
              source={require("../../../assets/brand/about/mobile-logo.png")}
              contentFit="contain"
              style={{ width: 84, height: 106 }}
            />
          </View>
        </View>
        <View
          style={{
            marginTop: -116,
            paddingHorizontal: 16,
            paddingBottom: 24,
            gap: 10,
          }}
        >
          <EditorialEyebrow>EST. 2020 · INDEPENDENT BOTTLER</EditorialEyebrow>
          <Text
            accessibilityRole="header"
            style={{
              fontFamily: "NaviSansBold",
              fontSize: 23,
              lineHeight: 32,
              color: amberCellar.colors.onSurface,
            }}
          >
            {about[0]}
          </Text>
          <View style={{ gap: 8 }}>
            {about.slice(1, 3).map((text) => (
              <Text
                key={text}
                style={{
                  fontFamily: "NaviSans",
                  fontSize: 14,
                  lineHeight: 22,
                  color: amberCellar.colors.onSurfaceVariant,
                }}
              >
                {text}
              </Text>
            ))}
          </View>
        </View>
      </View>

      <View style={{ paddingHorizontal: 16, paddingBottom: 32, gap: 28 }}>
        <View style={{ gap: 12 }}>
          {philosophy.map((item) => (
            <SurfaceCard
              key={item.title}
              style={{
                padding: 18,
                gap: 8,
                borderColor: "#5344384d",
              }}
            >
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 12,
                }}
              >
                <Text
                  style={{
                    fontFamily: amberCellar.fonts.display,
                    fontSize: 18,
                    lineHeight: 24,
                    fontWeight: "700",
                    letterSpacing: 1.4,
                    color: amberCellar.colors.secondary,
                  }}
                >
                  {item.title}
                </Text>
                <Text
                  style={{
                    fontFamily: amberCellar.fonts.mono,
                    fontSize: 12,
                    color: amberCellar.colors.outline,
                    ...tabularNums,
                  }}
                >
                  {item.index}
                </Text>
              </View>
              <Text
                style={{
                  fontFamily: "NaviSans",
                  fontSize: 13.5,
                  lineHeight: 22,
                  color: amberCellar.colors.onSurfaceVariant,
                }}
              >
                {item.body}
              </Text>
            </SurfaceCard>
          ))}
        </View>

        <View style={{ gap: 14 }}>
          <Text
            accessibilityRole="header"
            style={{
              fontFamily: amberCellar.fonts.display,
              fontSize: 17,
              lineHeight: 24,
              fontWeight: "700",
              letterSpacing: 2.2,
              color: amberCellar.colors.secondary,
              paddingHorizontal: 2,
            }}
          >
            WHAT WE DO
          </Text>
          <View style={{ gap: 12 }}>
            {serviceRows.map((row, rowIndex) => (
              <View
                key={row[0]?.title ?? rowIndex}
                style={{ flexDirection: "row", gap: 12 }}
              >
                {row.map((item) => (
                  <SurfaceCard
                    key={item.title}
                    style={{
                      flex: 1,
                      padding: 16,
                      minHeight: 148,
                      justifyContent: "space-between",
                      gap: 12,
                      borderColor: "#5344384d",
                    }}
                  >
                    <Text
                      style={{
                        fontFamily: amberCellar.fonts.display,
                        fontSize: 14,
                        lineHeight: 19,
                        fontWeight: "700",
                        letterSpacing: 1.1,
                        color: amberCellar.colors.secondary,
                      }}
                    >
                      {item.title}
                    </Text>
                    <View style={{ gap: 4 }}>
                      <Text
                        style={{
                          fontFamily: "NaviSansMedium",
                          fontSize: 12.5,
                          lineHeight: 18,
                          color: amberCellar.colors.onSurface,
                        }}
                      >
                        {item.summary}
                      </Text>
                      <Text
                        numberOfLines={3}
                        style={{
                          fontFamily: "NaviSans",
                          fontSize: 11.5,
                          lineHeight: 17,
                          color: amberCellar.colors.outline,
                        }}
                      >
                        {item.body}
                      </Text>
                    </View>
                  </SurfaceCard>
                ))}
              </View>
            ))}
          </View>
        </View>

        <View style={{ gap: 12 }}>
          <View style={{ gap: 4, paddingHorizontal: 2 }}>
            <EditorialEyebrow>HOUSE BRANDS</EditorialEyebrow>
            <Heading>하우스 브랜드</Heading>
          </View>
          <View style={{ gap: 10 }}>
            {houseBrands.map((brand) => (
              <SurfaceCard
                key={brand.name}
                style={{
                  padding: 14,
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 14,
                  borderColor: "#5344384d",
                }}
              >
                <View
                  style={{
                    width: 54,
                    height: 54,
                    borderRadius: 14,
                    borderCurve: "continuous",
                    backgroundColor: amberCellar.colors.surfaceContainer,
                    borderWidth: 1,
                    borderColor: "#53443844",
                    padding: 7,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Image
                    source={brand.icon}
                    contentFit="contain"
                    style={{ width: "100%", height: "100%" }}
                  />
                </View>
                <View style={{ flex: 1, gap: 3 }}>
                  <EditorialEyebrow color={amberCellar.colors.secondary}>
                    {brand.en}
                  </EditorialEyebrow>
                  <Text
                    style={{
                      fontFamily: "NaviSansBold",
                      fontSize: 14.5,
                      lineHeight: 20,
                      color: amberCellar.colors.onSurface,
                    }}
                  >
                    {brand.name}
                  </Text>
                  <Text
                    style={{
                      fontFamily: "NaviSans",
                      fontSize: 12.5,
                      lineHeight: 18,
                      color: amberCellar.colors.onSurfaceVariant,
                    }}
                  >
                    {brand.description}
                  </Text>
                </View>
              </SurfaceCard>
            ))}
          </View>
        </View>

        <SurfaceCard style={{ padding: 18, gap: 12, borderColor: "#5344384d" }}>
          <View style={{ gap: 4 }}>
            <EditorialEyebrow>CONTACT & BUSINESS</EditorialEyebrow>
            <Heading>회사 및 문의 정보</Heading>
          </View>
          <View style={{ gap: 10 }}>
            {[
              { label: "상호", value: "주식회사 캐스크야드", mono: false },
              { label: "대표자", value: TERMS_REPRESENTATIVE, mono: false },
              { label: "연락처", value: TERMS_CONTACT_PHONE, mono: true },
              { label: "이메일", value: TERMS_CONTACT_EMAIL, mono: true },
            ].map((row, idx) => (
              <View
                key={row.label}
                style={{
                  flexDirection: "row",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: 12,
                  paddingTop: idx > 0 ? 10 : 0,
                  borderTopWidth: idx > 0 ? 1 : 0,
                  borderTopColor: "#53443838",
                }}
              >
                <Text
                  style={{
                    fontFamily: "NaviSansMedium",
                    fontSize: 13,
                    color: amberCellar.colors.outline,
                  }}
                >
                  {row.label}
                </Text>
                <Text
                  selectable
                  style={{
                    fontFamily: row.mono
                      ? amberCellar.fonts.mono
                      : "NaviSansMedium",
                    fontSize: 13.5,
                    color: amberCellar.colors.onSurface,
                    ...tabularNums,
                  }}
                >
                  {row.value}
                </Text>
              </View>
            ))}
          </View>
        </SurfaceCard>

        <View style={{ gap: 10, paddingTop: 4 }}>
          <Link href={"/archive" as Href} asChild>
            <Pressable
              accessibilityRole="link"
              accessibilityLabel="발매 위스키 둘러보기"
              style={({ pressed }) => ({
                minHeight: 52,
                paddingHorizontal: 24,
                paddingVertical: 14,
                borderRadius: amberCellar.radii.pill,
                backgroundColor: amberCellar.colors.primaryContainer,
                alignItems: "center",
                justifyContent: "center",
                opacity: pressed ? 0.86 : 1,
              })}
            >
              <Text
                style={{
                  fontFamily: "NaviSansBold",
                  fontSize: 14.5,
                  color: amberCellar.colors.onPrimaryContainer,
                }}
              >
                발매 위스키 둘러보기
              </Text>
            </Pressable>
          </Link>
          <Link href={"/brand" as Href} asChild>
            <Pressable
              accessibilityRole="link"
              accessibilityLabel="브랜드 알아보기"
              style={({ pressed }) => ({
                minHeight: 52,
                paddingHorizontal: 24,
                paddingVertical: 14,
                borderRadius: amberCellar.radii.pill,
                backgroundColor: pressed
                  ? amberCellar.colors.surfaceHigh
                  : amberCellar.colors.surfaceContainer,
                borderWidth: 1,
                borderColor: "#5344384d",
                alignItems: "center",
                justifyContent: "center",
                opacity: pressed ? 0.86 : 1,
              })}
            >
              <Text
                style={{
                  fontFamily: "NaviSansBold",
                  fontSize: 14.5,
                  color: amberCellar.colors.onSurface,
                }}
              >
                브랜드 알아보기
              </Text>
            </Pressable>
          </Link>
        </View>
      </View>
    </Screen>
  );
}

export function TermsScreen() {
  const { version } = useLocalSearchParams<{ version?: string }>();
  const archived = TERMS_HISTORY.find((item) => item.version === version);
  const terms = archived ?? {
    sections: TERMS_SECTIONS,
    effectiveDate: TERMS_EFFECTIVE_DATE,
    noticeDate: TERMS_NOTICE_DATE,
    changeReason: TERMS_CHANGE_REASON,
    representative: TERMS_REPRESENTATIVE,
    contactPhone: TERMS_CONTACT_PHONE,
    contactEmail: TERMS_CONTACT_EMAIL,
  };
  const revisions = [
    { href: "/terms", label: "최신 약관", active: !archived },
    ...TERMS_HISTORY.map((item) => ({
      href: `/terms?version=${item.version}`,
      label: `${item.effectiveDate} 시행 약관`,
      active: archived?.version === item.version,
    })),
  ];
  const activeRevisionKey =
    revisions.find((rev) => rev.active)?.href ?? "/terms";
  const revSeg = useSlidingSegments(activeRevisionKey);
  if (version && !archived)
    return (
      <Screen>
        <View style={{ gap: 4 }}>
          <EditorialEyebrow>TERMS OF SERVICE</EditorialEyebrow>
          <Text accessibilityRole="header" style={styles.title}>
            이용약관
          </Text>
        </View>
        <SurfaceCard style={{ padding: 20, gap: 14 }}>
          <Message error="해당 약관 이력을 찾을 수 없습니다." />
          <NavLink href="/terms">최신 약관 보기</NavLink>
        </SurfaceCard>
      </Screen>
    );
  return (
    <Screen>
      <View style={{ gap: 6 }}>
        <EditorialEyebrow>TERMS OF SERVICE</EditorialEyebrow>
        <Text accessibilityRole="header" style={styles.title}>
          이용약관
        </Text>
      </View>

      <SlidingPillContainer
        activeRect={revSeg.activeRect}
        testID="terms-revision-sliding-thumb"
        style={{
          flexWrap: "wrap",
          gap: 8,
        }}
      >
        {revisions.map((rev) => (
          <Link key={rev.href} href={rev.href as Href} asChild>
            <Pressable
              onLayout={revSeg.onSegmentLayout(rev.href)}
              accessibilityRole="link"
              accessibilityLabel={rev.label}
              accessibilityState={{ selected: rev.active }}
              style={({ pressed }) => ({
                minHeight: 40,
                paddingHorizontal: 16,
                paddingVertical: 9,
                borderRadius: amberCellar.radii.pill,
                borderCurve: "continuous",
                borderWidth: 1,
                borderColor: rev.active
                  ? revSeg.hasThumb
                    ? "transparent"
                    : amberCellar.colors.primaryContainer
                  : amberCellar.colors.subtleBorder,
                backgroundColor: rev.active
                  ? revSeg.hasThumb
                    ? "transparent"
                    : amberCellar.colors.primaryContainer
                  : pressed
                    ? amberCellar.colors.surfaceHigh
                    : amberCellar.colors.surfaceContainer,
                justifyContent: "center",
                opacity: pressed ? 0.85 : 1,
              })}
            >
              <Text
                style={{
                  fontFamily: rev.active ? "NaviSansBold" : "NaviSansMedium",
                  fontSize: 13,
                  lineHeight: 18,
                  color: rev.active
                    ? amberCellar.colors.onPrimaryContainer
                    : amberCellar.colors.onSurfaceVariant,
                  ...tabularNums,
                }}
              >
                {rev.label}
              </Text>
            </Pressable>
          </Link>
        ))}
      </SlidingPillContainer>

      <SurfaceCard style={{ padding: 18, gap: 10 }}>
        <Text
          selectable
          style={{
            fontFamily: amberCellar.fonts.mono,
            fontSize: 12,
            lineHeight: 18,
            color: amberCellar.colors.secondary,
            ...tabularNums,
          }}
        >
          개정 공지 {terms.noticeDate} · 시행 {terms.effectiveDate}
        </Text>
        <Label>{terms.changeReason}</Label>
        {!archived ? (
          <Text
            selectable
            style={{
              fontFamily: "NaviSans",
              fontSize: 13,
              lineHeight: 21,
              color: amberCellar.colors.onSurfaceVariant,
              paddingTop: 8,
              borderTopWidth: 1,
              borderTopColor: "#53443838",
            }}
          >
            {TERMS_APPLICATION_NOTICE}
          </Text>
        ) : null}
      </SurfaceCard>

      <SurfaceCard style={{ padding: 20, gap: 22 }}>
        {terms.sections.map((section, idx) => (
          <View
            key={section.title}
            style={{
              gap: 10,
              paddingTop: idx > 0 ? 20 : 0,
              borderTopWidth: idx > 0 ? 1 : 0,
              borderTopColor: "#53443838",
            }}
          >
            <Text
              accessibilityRole="header"
              style={{
                fontFamily: "NaviSansBold",
                fontSize: 16,
                lineHeight: 24,
                color: amberCellar.colors.onSurface,
              }}
            >
              {section.title}
            </Text>
            <View style={{ gap: 8 }}>
              {section.paragraphs.map((paragraph) => (
                <Text
                  key={paragraph}
                  selectable
                  style={{
                    fontFamily: "NaviSans",
                    fontSize: 14,
                    lineHeight: 24,
                    color: amberCellar.colors.onSurfaceVariant,
                  }}
                >
                  {paragraph}
                </Text>
              ))}
            </View>
          </View>
        ))}
      </SurfaceCard>

      <SurfaceCard style={{ padding: 18, gap: 8 }}>
        <EditorialEyebrow>INQUIRIES</EditorialEyebrow>
        <Heading>약관 및 주문 관련 문의</Heading>
        <Text
          selectable
          style={{
            fontFamily: "NaviSansMedium",
            fontSize: 14,
            lineHeight: 22,
            color: amberCellar.colors.onSurface,
          }}
        >
          주식회사 캐스크야드 · 대표 {terms.representative}
        </Text>
        <Text
          selectable
          style={{
            fontFamily: amberCellar.fonts.mono,
            fontSize: 13,
            lineHeight: 20,
            color: amberCellar.colors.onSurfaceVariant,
            ...tabularNums,
          }}
        >
          {terms.contactPhone} · {terms.contactEmail}
        </Text>
      </SurfaceCard>
    </Screen>
  );
}
