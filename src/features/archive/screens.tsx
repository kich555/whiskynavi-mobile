import {
  AnimatedDisclosure,
  DisclosureIndicator,
} from "@/components/native/disclosure";
import { SeriesPickerButton } from "@/components/native/series-picker-button";
import { ArchiveImageCarousel } from "@/components/native/archive-image-carousel";
import { ImageLightbox } from "@/components/native/image-lightbox";
import { HomeVideo } from "@/components/native/home-video";
import { BrandProductCarousel } from "@/components/native/brand-product-carousel";
import { HomeBanner } from "@/components/native/home-banner";
import type { ComponentRef } from "react";
import { useInfiniteFeed } from "@/lib/infinite-feed";
import { findCachedBottle } from "@/lib/detail-cache";
import { useAfterTransition } from "@/lib/use-after-transition";
import { LinearGradient } from "expo-linear-gradient";
import {
  ArrowDownUp,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  ChevronRight,
  Search,
  Share2,
  SlidersHorizontal,
} from "lucide-react-native";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createURL } from "expo-linking";
import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { Image } from "expo-image";
import { BottleCard, ChevronDown } from "@/components/native/brand";
import {
  FLOATING_HEADER_BAR_HEIGHT,
  FloatingGlassHeader,
  GlassHeaderButton,
} from "@/components/native/detail-header";
import {
  Platform,
  Share,
  TextInput,
  View,
  Text,
  ScrollView,
  Pressable,
  StyleSheet,
  useWindowDimensions,
} from "react-native";
import { useSharedValue } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  getApiV2Banners,
  getApiKvStore,
  getApiV2BottlesBrandSeries,
  getApiV2BottlesId,
  getApiV2Bottles,
  getApiV2BottlesParameters,
  type BottleResponse,
  type GetApiV2BottlesParams,
} from "@/apis/generated/api";
import { amberCellar, tabularNums } from "@/constants/amber-cellar";
import {
  Action,
  ActionRow,
  ChoiceRow,
  EditorialEyebrow,
  FilterChip,
  Field,
  Label,
  Loading,
  Message,
  NavLink,
  InfiniteList,
  Screen,
  SurfaceLink,
  Sheet,
  SheetOptionRow,
  SheetSectionLabel,
  SheetSegmentControl,
  SurfaceCard,
  TonalPillButton,
  go,
  money,
  styles,
} from "@/components/native/ui";
import { RichContent } from "@/components/native/rich-content";
import { isLargeFontScale, shouldStackCompactRow } from "@/lib/responsive";

export function HomeScreen() {
  const client = useQueryClient();
  const bannersQuery = useQuery({
    queryKey: ["home", "banners"],
    queryFn: () => getApiV2Banners({ page: 0, size: 10 }),
  });
  const bottlesQuery = useQuery({
    queryKey: ["home", "bottles"],
    queryFn: () =>
      getApiV2Bottles({
        page: 0,
        size: 8,
        sort: "BOTTLED_DATE",
        direction: "DESC",
      }),
  });
  const youtubeQuery = useQuery({
    queryKey: ["home", "youtube"],
    queryFn: () => getApiKvStore("youtube_embed_url"),
  });
  const { width, fontScale } = useWindowDimensions();
  const bottles = bottlesQuery.data?.data.content ?? [];
  const isSingleColumn = isLargeFontScale(fontScale);
  const stackQuickLinks =
    isSingleColumn || width < 340 || (width <= 360 && fontScale >= 1.15);
  const bottleRows = isSingleColumn
    ? bottles.map((bottle) => [bottle])
    : Array.from({ length: Math.ceil(bottles.length / 2) }, (_, idx) =>
        bottles.slice(idx * 2, idx * 2 + 2),
      );
  const quickLinks = [
    ["브랜드", "OUR BRANDS", "/brand"],
    ["아카이브", "ARCHIVE", "/archive"],
    ["예약하기", "RESERVATION", "/reservation"],
    ["커뮤니티", "COMMUNITY", "/board/community"],
  ] as const;
  const quickRows = stackQuickLinks
    ? quickLinks.map((link) => [link])
    : [quickLinks.slice(0, 2), quickLinks.slice(2, 4)];
  return (
    <Screen
      extendBehindTabBar
      refresh={() => {
        void bannersQuery.refetch();
        void bottlesQuery.refetch();
        void youtubeQuery.refetch();
      }}
      refreshing={
        bannersQuery.isFetching ||
        bottlesQuery.isFetching ||
        youtubeQuery.isFetching
      }
      contentStyle={{ padding: 0, gap: 0 }}
    >
      <HomeBanner
        banners={bannersQuery.data?.data.content ?? []}
        loading={bannersQuery.isPending}
        error={bannersQuery.isError}
        retry={() => void bannersQuery.refetch()}
      />
      <View
        style={{
          paddingHorizontal: 16,
          paddingTop: 24,
          paddingBottom: 32,
          gap: 16,
        }}
      >
        <View
          style={{
            flexDirection: "row",
            alignItems: "baseline",
            justifyContent: "space-between",
            gap: 8,
          }}
        >
          <Text
            accessibilityRole="header"
            style={{
              flexShrink: 1,
              minWidth: 0,
              fontFamily: amberCellar.fonts.display,
              fontSize: 20,
              lineHeight: 26,
              fontWeight: "700",
              letterSpacing: 0.8,
              color: amberCellar.colors.onSurface,
            }}
          >
            NEW ARRIVALS
          </Text>
          <Pressable
            accessibilityRole="link"
            accessibilityLabel="아카이브 전체 보기"
            onPress={() => go("/archive")}
            style={({ pressed }) => ({
              flexShrink: 0,
              flexDirection: "row",
              alignItems: "center",
              gap: 2,
              minHeight: 36,
              paddingLeft: 8,
              opacity: pressed ? 0.65 : 1,
            })}
          >
            <Text
              numberOfLines={1}
              style={{
                fontFamily: "NaviSansMedium",
                fontSize: 12,
                color: amberCellar.colors.onSurfaceVariant,
              }}
            >
              전체 보기
            </Text>
            <ChevronRight
              size={14}
              color={amberCellar.colors.onSurfaceVariant}
            />
          </Pressable>
        </View>
        {bottlesQuery.isPending ? (
          <Loading variant="cards" columns={isSingleColumn ? 1 : 2} />
        ) : null}
        {bottlesQuery.isError ? (
          <View style={{ gap: 12 }}>
            <Message error="새 제품을 불러오지 못했어요." />
            <Action
              secondary
              title="새 제품 다시 불러오기"
              onPress={() => void bottlesQuery.refetch()}
            />
          </View>
        ) : null}
        {bottleRows.length > 0 ? (
          <View style={{ gap: 14 }}>
            {bottleRows.map((row, rowIndex) => (
              <View
                key={row[0]?.id ?? rowIndex}
                style={{ flexDirection: "row", gap: 12 }}
              >
                {row.map((bottle) => (
                  <View key={bottle.id} style={{ flex: 1 }}>
                    <BottleCard
                      bottle={bottle}
                      windowWidth={width}
                      fontScale={fontScale}
                      onPressIn={() => {
                        if (bottle.id == null) return;
                        void client.prefetchQuery({
                          queryKey: ["bottle", bottle.id],
                          queryFn: async () =>
                            (await getApiV2BottlesId(bottle.id!)).data,
                          staleTime: 60_000,
                        });
                      }}
                    />
                  </View>
                ))}
                {!isSingleColumn && row.length === 1 ? (
                  <View style={{ flex: 1 }} />
                ) : null}
              </View>
            ))}
          </View>
        ) : null}
        <View style={{ marginTop: 4 }}>
          <TonalPillButton
            title="전체 제품 보기"
            onPress={() => go("/archive")}
            trailing={
              <ArrowRight size={15} color={amberCellar.colors.onSurface} />
            }
          />
        </View>
      </View>
      <View style={{ paddingHorizontal: 16, paddingBottom: 32, gap: 12 }}>
        {quickRows.map((row, rowIndex) => (
          <View key={rowIndex} style={{ flexDirection: "row", gap: 12 }}>
            {row.map(([koreanLabel, title, path]) => (
              <Pressable
                key={path}
                accessibilityRole="link"
                accessibilityLabel={`${koreanLabel} (${title}) 바로가기`}
                onPress={() => go(path)}
                style={({ pressed }) => ({
                  flex: 1,
                  minWidth: 0,
                  minHeight: 112,
                  borderWidth: 1,
                  borderColor: "#5344384d",
                  borderRadius: amberCellar.radii.lg,
                  borderCurve: "continuous",
                  backgroundColor: pressed
                    ? amberCellar.colors.surfaceContainer
                    : amberCellar.colors.surfaceLow,
                  padding: 14,
                  justifyContent: "space-between",
                  opacity: pressed ? 0.9 : 1,
                })}
              >
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "flex-start",
                    justifyContent: "space-between",
                    gap: 6,
                  }}
                >
                  <Text
                    style={{
                      flexShrink: 1,
                      fontFamily: "NaviSansMedium",
                      fontSize: 12,
                      color: amberCellar.colors.secondary,
                    }}
                  >
                    {koreanLabel}
                  </Text>
                  <ArrowUpRight
                    size={17}
                    color={amberCellar.colors.onSurfaceVariant}
                  />
                </View>
                <Text
                  numberOfLines={stackQuickLinks ? undefined : 1}
                  adjustsFontSizeToFit={!stackQuickLinks}
                  minimumFontScale={0.85}
                  style={{
                    fontFamily: amberCellar.fonts.display,
                    fontSize: width <= 360 ? 13 : 14,
                    fontWeight: "700",
                    letterSpacing: 0.2,
                    color: amberCellar.colors.onSurface,
                  }}
                >
                  {title}
                </Text>
              </Pressable>
            ))}
          </View>
        ))}
      </View>
      {youtubeQuery.isLoading ? (
        <View style={{ padding: 16 }}>
          <Loading variant="inline" label="영상 정보 불러오는 중" />
        </View>
      ) : null}
      {youtubeQuery.data?.data.value ? (
        <HomeVideo url={youtubeQuery.data.data.value} />
      ) : null}
      {youtubeQuery.isError ? (
        <View style={{ padding: 16, gap: 12 }}>
          <Label>영상을 불러오지 못했어요.</Label>
          <Action
            secondary
            title="영상 다시 불러오기"
            onPress={() => void youtubeQuery.refetch()}
          />
        </View>
      ) : null}
      <View
        style={{
          paddingHorizontal: 24,
          paddingTop: 28,
          paddingBottom: 32,
          alignItems: "center",
          gap: 8,
          borderTopWidth: 1,
          borderColor: "#53443838",
        }}
      >
        <Image
          source={require("../../../assets/brand/logo.png")}
          contentFit="contain"
          style={{ width: 112, height: 24 }}
        />
        <Text
          style={{
            fontFamily: "NaviSans",
            fontSize: 12,
            lineHeight: 18,
            color: amberCellar.colors.onSurfaceVariant,
          }}
        >
          대한민국 최초의 독립병입 브랜드
        </Text>
        <View
          style={{
            flexDirection: "row",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "center",
            columnGap: 10,
            rowGap: 0,
            marginTop: 4,
          }}
        >
          <NavLink href="/about">회사소개</NavLink>
          <Text style={{ color: amberCellar.colors.outline }}>·</Text>
          <NavLink href="/board/community">커뮤니티</NavLink>
          <Text style={{ color: amberCellar.colors.outline }}>·</Text>
          <NavLink href="/terms">이용약관</NavLink>
        </View>
      </View>
    </Screen>
  );
}
export function ArchiveScreen() {
  const params = useLocalSearchParams<{
    keyword?: string;
    brand?: string;
    series?: string;
  }>();
  return (
    <ArchiveContent
      key={JSON.stringify([params.keyword, params.brand, params.series])}
      params={params}
    />
  );
}
function ArchiveContent({
  params,
}: {
  params: { keyword?: string; brand?: string; series?: string };
}) {
  const [draft, setDraft] = useState(params.keyword ?? "");
  const [searchFocused, setSearchFocused] = useState(false);
  const [filters, setFilters] = useState<GetApiV2BottlesParams>({
    keyword: params.keyword,
    brand: params.brand ? [params.brand] : undefined,
    series: params.series ? [params.series] : undefined,
  });
  const [expanded, setExpanded] = useState(false);
  const filterRef = useRef<ComponentRef<typeof View>>(null);
  const sortRef = useRef<ComponentRef<typeof View>>(null);
  const { width, fontScale } = useWindowDimensions();
  const resetFilters = () => {
    setFilters({});
    setDraft("");
  };
  const [sortOpen, setSortOpen] = useState(false);
  const client = useQueryClient();
  const query = useInfiniteFeed({
    queryKey: ["bottles", filters],
    queryFn: async (page) =>
      (await getApiV2Bottles({ ...filters, page, size: 20 })).data,
  });
  const parameters = useQuery({
    queryKey: ["bottle-parameters"],
    queryFn: () => getApiV2BottlesParameters(),
  });
  const update = (next: Partial<GetApiV2BottlesParams>) => {
    setFilters({ ...filters, ...next });
  };
  const activeFilterCount =
    (filters.company?.length ?? 0) +
    (filters.brand?.length ?? 0) +
    (filters.series?.length ?? 0) +
    (filters.maltType?.length ?? 0) +
    (filters.distillery?.length ?? 0) +
    (filters.caskType?.length ?? 0) +
    (filters.abvFrom != null ? 1 : 0) +
    (filters.abvTo != null ? 1 : 0) +
    (filters.vintageFrom != null ? 1 : 0) +
    (filters.vintageTo != null ? 1 : 0);
  const renderBottle = useCallback(
    (bottle: BottleResponse) => (
      <BottleCard
        bottle={bottle}
        windowWidth={width}
        fontScale={fontScale}
        onPressIn={() => {
          if (bottle.id == null) return;
          void client.prefetchQuery({
            queryKey: ["bottle", bottle.id],
            queryFn: async () => (await getApiV2BottlesId(bottle.id!)).data,
            staleTime: 60_000,
          });
        }}
      />
    ),
    [client, fontScale, width],
  );
  return (
    <View style={{ flex: 1, minHeight: 0 }}>
      <InfiniteList
        skeleton={
          <Loading
            variant="cards"
            columns={isLargeFontScale(fontScale) ? 1 : 2}
          />
        }
        columns={isLargeFontScale(fontScale) ? 1 : 2}
        title="아카이브"
        hideTitle
        {...query.feed}
        header={
          <View style={{ gap: 10, paddingTop: 10, paddingBottom: 4 }}>
            <View
              style={{ flexDirection: "row", alignItems: "center", gap: 8 }}
            >
              <View
                style={{
                  flex: 1,
                  flexDirection: "row",
                  alignItems: "center",
                  minHeight: 44,
                  borderRadius: amberCellar.radii.pill,
                  borderCurve: "continuous",
                  borderWidth: 1,
                  borderColor: searchFocused
                    ? amberCellar.colors.primaryContainer
                    : "#53443855",
                  backgroundColor: searchFocused
                    ? amberCellar.colors.surfaceContainer
                    : amberCellar.colors.surfaceLow,
                  boxShadow: searchFocused ? "0 0 0 2px #d98a3c33" : "none",
                }}
              >
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="검색"
                  onPress={() => update({ keyword: draft.trim() })}
                  style={({ pressed }) => ({
                    width: 42,
                    height: 44,
                    alignItems: "center",
                    justifyContent: "center",
                    opacity: pressed ? 0.7 : 1,
                  })}
                >
                  <Search
                    size={17}
                    color={
                      searchFocused
                        ? amberCellar.colors.primary
                        : amberCellar.colors.onSurfaceVariant
                    }
                  />
                </Pressable>
                <TextInput
                  accessibilityLabel="위스키 검색"
                  placeholder="보틀명, 증류소 검색"
                  placeholderTextColor={amberCellar.colors.outline}
                  onFocus={() => setSearchFocused(true)}
                  onBlur={() => setSearchFocused(false)}
                  style={[
                    {
                      flex: 1,
                      minHeight: 44,
                      color: amberCellar.colors.onSurface,
                      fontFamily: "NaviSansMedium",
                      fontSize: 14,
                      paddingRight: 14,
                    },
                    Platform.OS === "web" ? { outlineWidth: 0 } : null,
                  ]}
                  value={draft}
                  onChangeText={setDraft}
                  onSubmitEditing={() => update({ keyword: draft.trim() })}
                  returnKeyType="search"
                />
              </View>
              <Pressable
                ref={filterRef}
                accessibilityRole="button"
                accessibilityLabel={
                  activeFilterCount > 0 ? `필터 (${activeFilterCount})` : "필터"
                }
                accessibilityState={{ expanded }}
                onPress={() => setExpanded(true)}
                style={({ pressed }) => ({
                  width: 44,
                  height: 44,
                  borderRadius: 22,
                  borderWidth: 1,
                  borderColor:
                    activeFilterCount > 0
                      ? "#d98a3c99"
                      : amberCellar.colors.subtleBorder,
                  backgroundColor: pressed
                    ? amberCellar.colors.surfaceHigh
                    : amberCellar.colors.surfaceContainer,
                  alignItems: "center",
                  justifyContent: "center",
                  position: "relative",
                })}
              >
                <SlidersHorizontal
                  size={18}
                  color={amberCellar.colors.primary}
                />
                {activeFilterCount > 0 ? (
                  <View
                    accessibilityElementsHidden
                    importantForAccessibility="no-hide-descendants"
                    aria-hidden
                    style={{
                      position: "absolute",
                      top: -2,
                      right: -2,
                      minWidth: 18,
                      minHeight: 18,
                      borderRadius: amberCellar.radii.pill,
                      paddingHorizontal: 4,
                      paddingVertical: 1,
                      backgroundColor: amberCellar.colors.primaryContainer,
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <Text
                      style={{
                        fontFamily: amberCellar.fonts.mono,
                        fontSize: 10,
                        fontWeight: "700",
                        color: amberCellar.colors.onPrimaryContainer,
                        ...tabularNums,
                      }}
                    >
                      {activeFilterCount}
                    </Text>
                  </View>
                ) : null}
              </Pressable>
            </View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 8, paddingVertical: 2 }}
            >
              <FilterChip
                compact
                label="전체"
                selected={!filters.series?.length}
                onPress={() => update({ series: undefined })}
              />
              {(parameters.data?.data.series ?? []).map((value) => (
                <FilterChip
                  key={value}
                  compact
                  label={value}
                  selected={filters.series?.includes(value) ?? false}
                  onPress={() =>
                    update({
                      series: filters.series?.includes(value)
                        ? filters.series.filter((v) => v !== value)
                        : [...(filters.series ?? []), value],
                    })
                  }
                />
              ))}
            </ScrollView>
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                paddingTop: 2,
              }}
            >
              <Text
                style={{
                  fontFamily: "NaviSans",
                  fontSize: 12.5,
                  color: amberCellar.colors.onSurfaceVariant,
                }}
              >
                보틀{" "}
                <Text
                  style={{
                    fontFamily: amberCellar.fonts.mono,
                    fontWeight: "600",
                    color: amberCellar.colors.onSurface,
                    ...tabularNums,
                  }}
                >
                  {(query.total || query.items.length).toLocaleString("ko-KR")}
                </Text>
                종
              </Text>
              <Pressable
                ref={sortRef}
                accessibilityRole="button"
                accessibilityLabel={
                  {
                    REGISTERED: "등록순",
                    NAME: "이름순",
                    ABV: "도수순",
                    BOTTLED_DATE: "병입순",
                    DISTILLATION_DATE: "증류일순",
                    MATURATION_AGE: "숙성년수순",
                  }[filters.sort ?? "BOTTLED_DATE"]
                }
                accessibilityState={{ expanded: sortOpen }}
                onPress={() => setSortOpen(true)}
                style={({ pressed }) => ({
                  minHeight: 34,
                  paddingHorizontal: 12,
                  paddingVertical: 6,
                  borderRadius: amberCellar.radii.pill,
                  borderWidth: 1,
                  borderColor: "#53443855",
                  backgroundColor: pressed
                    ? amberCellar.colors.surfaceHigh
                    : amberCellar.colors.surfaceContainer,
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 5,
                })}
              >
                <ArrowDownUp
                  size={13}
                  color={amberCellar.colors.onSurfaceVariant}
                />
                <Text
                  style={{
                    fontFamily: "NaviSansMedium",
                    fontSize: 12,
                    color: amberCellar.colors.onSurfaceVariant,
                  }}
                >
                  {
                    {
                      REGISTERED: "등록순",
                      NAME: "이름순",
                      ABV: "도수순",
                      BOTTLED_DATE: "병입순",
                      DISTILLATION_DATE: "증류일순",
                      MATURATION_AGE: "숙성년수순",
                    }[filters.sort ?? "BOTTLED_DATE"]
                  }{" "}
                  {filters.direction === "ASC" ? "↑" : "↓"}
                </Text>
              </Pressable>
            </View>
          </View>
        }
        renderItem={renderBottle}
      />
      <Sheet
        visible={expanded}
        fullScreen
        returnFocusRef={filterRef}
        renderHeader={(dismiss) => (
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 12,
              paddingHorizontal: 16,
              paddingVertical: 10,
              backgroundColor: amberCellar.colors.surface,
              borderBottomWidth: 1,
              borderBottomColor: "#53443844",
            }}
          >
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="필터 뒤로가기"
              onPress={dismiss}
              style={({ pressed }) => ({
                width: 44,
                height: 44,
                alignItems: "center",
                justifyContent: "center",
                borderRadius: 22,
                backgroundColor: pressed
                  ? amberCellar.colors.surfaceHigh
                  : "transparent",
              })}
            >
              <ArrowLeft size={22} color={amberCellar.colors.onSurface} />
            </Pressable>
            <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
              <Text
                numberOfLines={1}
                style={{
                  fontFamily: amberCellar.fonts.display,
                  fontSize: 11,
                  fontWeight: "600",
                  letterSpacing: 2.2,
                  textTransform: "uppercase",
                  color: amberCellar.colors.secondary,
                  flexShrink: 1,
                }}
              >
                ARCHIVE FILTER
              </Text>
              <Text
                accessibilityRole="header"
                style={[styles.heading, { fontSize: 17, lineHeight: 22 }]}
              >
                아카이브 필터
              </Text>
            </View>
            {activeFilterCount > 0 ? (
              <View
                style={{
                  flexShrink: 0,
                  paddingHorizontal: 10,
                  paddingVertical: 4,
                  borderRadius: amberCellar.radii.pill,
                  backgroundColor: "#e0c29124",
                  borderWidth: 1,
                  borderColor: "#e0c29155",
                }}
              >
                <Text
                  numberOfLines={1}
                  style={{
                    fontFamily: amberCellar.fonts.mono,
                    fontSize: 11,
                    fontWeight: "700",
                    color: amberCellar.colors.secondary,
                    ...tabularNums,
                  }}
                >
                  {activeFilterCount}개 적용
                </Text>
              </View>
            ) : null}
          </View>
        )}
        footer={
          <ActionRow maxLabelChars={5.5} containerPadding={40} gap={12}>
            <Action secondary title="필터 초기화" onPress={resetFilters} />
            <Action title="결과 보기" onPress={() => setExpanded(false)} />
          </ActionRow>
        }
        title="아카이브 필터"
        onDismiss={() => setExpanded(false)}
      >
        <View style={{ gap: 12 }}>
          <Message error={parameters.error} />
          {parameters.isLoading ? (
            <Loading variant="rows" count={3} label="필터 불러오는 중" />
          ) : null}
          {(
            [
              "company",
              "brand",
              "series",
              "maltType",
              "distillery",
              "caskType",
            ] as const
          ).map((key) => (
            <FilterOptions
              key={key}
              title={
                {
                  company: "회사",
                  brand: "브랜드",
                  series: "시리즈",
                  maltType: "몰트 타입",
                  distillery: "증류소",
                  caskType: "캐스크",
                }[key]
              }
              values={
                parameters.data?.data[
                  {
                    company: "companies",
                    brand: "brands",
                    series: "series",
                    maltType: "maltTypes",
                    distillery: "distilleries",
                    caskType: "caskTypes",
                  }[key] as keyof typeof parameters.data.data
                ] ?? []
              }
              selected={filters[key] ?? []}
              onChange={(value) =>
                update({ [key]: value.length ? value : undefined })
              }
            />
          ))}
          <SurfaceCard style={{ padding: 16, gap: 14 }}>
            <View style={{ gap: 2 }}>
              <EditorialEyebrow>RANGE</EditorialEyebrow>
              <Text
                style={{
                  fontFamily: "NaviSansBold",
                  fontSize: 15,
                  color: amberCellar.colors.onSurface,
                }}
              >
                도수 · 빈티지 범위
              </Text>
            </View>
            <View style={{ gap: 10 }}>
              <Text
                style={{
                  fontFamily: "NaviSansMedium",
                  fontSize: 12.5,
                  color: amberCellar.colors.onSurfaceVariant,
                }}
              >
                도수 (ABV %)
              </Text>
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 10,
                }}
              >
                <View style={{ flex: 1 }}>
                  <Field
                    label="최소 도수"
                    keyboardType="numeric"
                    value={filters.abvFrom?.toString() ?? ""}
                    onChangeText={(value) =>
                      update({ abvFrom: value ? Number(value) : undefined })
                    }
                  />
                </View>
                <Text
                  style={{
                    color: amberCellar.colors.outline,
                    fontSize: 14,
                    paddingTop: 18,
                  }}
                >
                  ~
                </Text>
                <View style={{ flex: 1 }}>
                  <Field
                    label="최대 도수"
                    keyboardType="numeric"
                    value={filters.abvTo?.toString() ?? ""}
                    onChangeText={(value) =>
                      update({ abvTo: value ? Number(value) : undefined })
                    }
                  />
                </View>
              </View>
            </View>
            <View style={{ gap: 10 }}>
              <Text
                style={{
                  fontFamily: "NaviSansMedium",
                  fontSize: 12.5,
                  color: amberCellar.colors.onSurfaceVariant,
                }}
              >
                빈티지 (Year)
              </Text>
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 10,
                }}
              >
                <View style={{ flex: 1 }}>
                  <Field
                    label="최소 빈티지"
                    keyboardType="numeric"
                    value={filters.vintageFrom?.toString() ?? ""}
                    onChangeText={(value) =>
                      update({
                        vintageFrom: value ? Number(value) : undefined,
                      })
                    }
                  />
                </View>
                <Text
                  style={{
                    color: amberCellar.colors.outline,
                    fontSize: 14,
                    paddingTop: 18,
                  }}
                >
                  ~
                </Text>
                <View style={{ flex: 1 }}>
                  <Field
                    label="최대 빈티지"
                    keyboardType="numeric"
                    value={filters.vintageTo?.toString() ?? ""}
                    onChangeText={(value) =>
                      update({
                        vintageTo: value ? Number(value) : undefined,
                      })
                    }
                  />
                </View>
              </View>
            </View>
          </SurfaceCard>
        </View>
      </Sheet>
      <Sheet
        visible={sortOpen}
        returnFocusRef={sortRef}
        eyebrow="SORT BY"
        title="정렬 기준"
        onDismiss={() => setSortOpen(false)}
      >
        <View style={{ gap: 8 }}>
          <SheetSectionLabel>정렬 방향</SheetSectionLabel>
          <SheetSegmentControl
            value={(filters.direction ?? "DESC") as "DESC" | "ASC"}
            options={
              [
                { value: "DESC", label: "내림차순 ↓" },
                { value: "ASC", label: "오름차순 ↑" },
              ] as const
            }
            onChange={(dir) => update({ direction: dir })}
          />
        </View>
        <View style={{ gap: 4, marginTop: 4 }}>
          <SheetSectionLabel>정렬 기준</SheetSectionLabel>
          <View>
            {(
              [
                ["등록순", "REGISTERED"],
                ["병입순", "BOTTLED_DATE"],
                ["증류일순", "DISTILLATION_DATE"],
                ["숙성년수순", "MATURATION_AGE"],
                ["이름순", "NAME"],
              ] as const
            ).map(([label, value], idx, arr) => (
              <SheetOptionRow
                key={value}
                title={label}
                selected={value === (filters.sort ?? "BOTTLED_DATE")}
                showDivider={idx < arr.length - 1}
                onPress={() => {
                  update({ sort: value });
                  setSortOpen(false);
                }}
              />
            ))}
          </View>
        </View>
      </Sheet>
    </View>
  );
}
export function BottleScreen() {
  const [expandedImage, setExpandedImage] = useState<string>();
  const { bottleId } = useLocalSearchParams<{ bottleId: string }>();
  const { width, fontScale } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const scrollY = useSharedValue(0);
  const client = useQueryClient();
  const settled = useAfterTransition();
  const id = Number(bottleId);
  const valid =
    /^\d+$/.test(bottleId ?? "") && Number.isSafeInteger(id) && id > 0;
  const query = useQuery({
    queryKey: ["bottle", id],
    queryFn: async () => (await getApiV2BottlesId(id)).data,
    placeholderData: () => findCachedBottle(client, id),
    enabled: valid,
  });
  const bottle = query.data;
  const specMetrics = bottle
    ? [
        { label: "증류소", value: bottle.distillery || "-", mono: false },
        { label: "몰트 타입", value: bottle.maltType || "-", mono: false },
        {
          label: "도수",
          value: bottle.abv == null ? "-" : `${bottle.abv}%`,
          mono: true,
        },
        {
          label: "용량",
          value: bottle.capacity == null ? "-" : `${bottle.capacity}ml`,
          mono: true,
        },
        { label: "캐스크", value: bottle.caskType || "-", mono: false },
        { label: "캐스크 No.", value: bottle.caskNumber || "-", mono: true },
        {
          label: "증류일",
          value: bottle.distillationDate || "-",
          mono: true,
        },
        { label: "병입일", value: bottle.bottledDate || "-", mono: true },
      ]
    : [];
  const isSingleColumn = isLargeFontScale(fontScale);
  const stackPricing =
    shouldStackCompactRow(width, fontScale) || fontScale >= 1.3;
  const specRows = isSingleColumn
    ? specMetrics.map((metric) => [metric])
    : Array.from({ length: Math.ceil(specMetrics.length / 2) }, (_, idx) =>
        specMetrics.slice(idx * 2, idx * 2 + 2),
      );
  const brandLine = bottle
    ? [bottle.company, bottle.brand]
        .filter((v, i, arr) => Boolean(v) && arr.indexOf(v) === i)
        .join(" · ")
    : "";
  const quickSummary = bottle
    ? [
        bottle.distillery ? bottle.distillery.toUpperCase() : null,
        bottle.abv != null ? `${bottle.abv}%` : null,
        bottle.capacity != null ? `${bottle.capacity}ml` : null,
      ]
        .filter(Boolean)
        .join(" · ")
    : "";
  const hasB2bPricing =
    bottle != null &&
    (bottle.supplyPrice != null || bottle.consumerPrice != null);
  const hasBothPrices =
    bottle?.supplyPrice != null && bottle?.consumerPrice != null;
  const handleShare = () => {
    const shareTitle = bottle?.name ?? "위스키 상세";
    const shareUrl = createURL(`/archive/${id}`);
    void Share.share({
      title: shareTitle,
      message: `${shareTitle}\n${shareUrl}`,
      url: shareUrl,
    }).catch(() => undefined);
  };
  return (
    <Screen
      scrollY={scrollY}
      contentStyle={{ padding: 0, paddingBottom: 40, gap: 18 }}
      overlay={
        <FloatingGlassHeader
          title={bottle?.name ?? "위스키 상세"}
          fallbackHref="/archive"
          backLabel="아카이브로 돌아가기"
          scrollY={scrollY}
          solid={!bottle}
          rightActions={
            bottle ? (
              <GlassHeaderButton
                accessibilityLabel="위스키 공유"
                onPress={handleShare}
                icon={<Share2 size={18} color={amberCellar.colors.onSurface} />}
              />
            ) : null
          }
        />
      }
    >
      {!bottle ? (
        <View
          style={{
            paddingHorizontal: 16,
            paddingTop: insets.top + FLOATING_HEADER_BAR_HEIGHT + 12,
            gap: 16,
          }}
        >
          <Message
            error={!valid ? "보틀 번호가 올바르지 않습니다." : query.error}
          />
          {query.isPending ? <Loading variant="detail" /> : null}
        </View>
      ) : null}
      {bottle ? (
        <View style={{ gap: 18 }}>
          <ArchiveImageCarousel
            fullBleed
            topInset={insets.top + FLOATING_HEADER_BAR_HEIGHT}
            images={[bottle.imgUrl, ...(bottle.imageUrls ?? [])]}
            label={bottle.name ?? "위스키"}
            badge={bottle.series}
            onImagePress={setExpandedImage}
          />
          <View style={{ paddingHorizontal: 16, gap: 18 }}>
            <Message
              error={!valid ? "보틀 번호가 올바르지 않습니다." : query.error}
            />
            <View style={{ gap: 6, paddingHorizontal: 2 }}>
              {brandLine ? (
                <Text
                  style={{
                    fontFamily: "NaviSansMedium",
                    fontSize: 12.5,
                    lineHeight: 18,
                    color: amberCellar.colors.secondary,
                  }}
                >
                  {brandLine}
                </Text>
              ) : null}
              <Text
                accessibilityRole="header"
                style={{
                  fontFamily: "NaviSansBold",
                  fontSize: 20,
                  lineHeight: 28,
                  color: amberCellar.colors.onSurface,
                }}
              >
                {bottle.name}
              </Text>
              {quickSummary ? (
                <Text
                  style={{
                    fontFamily: amberCellar.fonts.mono,
                    fontSize: 12,
                    lineHeight: 18,
                    letterSpacing: 0.4,
                    color: amberCellar.colors.onSurfaceVariant,
                    marginTop: 2,
                    ...tabularNums,
                  }}
                >
                  {quickSummary}
                </Text>
              ) : null}
            </View>
            {hasB2bPricing ? (
              <SurfaceCard
                style={{
                  padding: 16,
                  flexDirection: stackPricing ? "column" : "row",
                  alignItems: stackPricing ? "stretch" : "center",
                  gap: stackPricing ? 12 : 0,
                }}
              >
                {bottle.supplyPrice != null ? (
                  <View
                    style={{
                      flex: hasBothPrices && !stackPricing ? 1 : undefined,
                      minWidth: 0,
                      paddingRight: hasBothPrices && !stackPricing ? 12 : 0,
                      gap: 4,
                    }}
                  >
                    <Text
                      style={{
                        fontFamily: "NaviSansMedium",
                        fontSize: 12,
                        color: amberCellar.colors.onSurfaceVariant,
                      }}
                    >
                      공급가
                    </Text>
                    <Text
                      selectable
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      minimumFontScale={0.82}
                      style={{
                        fontFamily: amberCellar.fonts.mono,
                        fontSize: 16,
                        fontWeight: "600",
                        color: amberCellar.colors.onSurfaceVariant,
                        ...tabularNums,
                      }}
                    >
                      {money(bottle.supplyPrice)}
                    </Text>
                  </View>
                ) : null}
                {hasBothPrices && !stackPricing ? (
                  <View
                    style={{
                      width: 1,
                      alignSelf: "stretch",
                      backgroundColor: "#53443866",
                    }}
                  />
                ) : null}
                {bottle.consumerPrice != null ? (
                  <View
                    style={{
                      flex: hasBothPrices && !stackPricing ? 1 : undefined,
                      minWidth: 0,
                      paddingLeft: hasBothPrices && !stackPricing ? 12 : 0,
                      paddingTop: hasBothPrices && stackPricing ? 12 : 0,
                      borderTopWidth: hasBothPrices && stackPricing ? 1 : 0,
                      borderTopColor: "#53443844",
                      gap: 4,
                    }}
                  >
                    <Text
                      style={{
                        fontFamily: "NaviSansMedium",
                        fontSize: 12,
                        color: amberCellar.colors.onSurfaceVariant,
                      }}
                    >
                      권장소매가
                    </Text>
                    <Text
                      selectable
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      minimumFontScale={0.82}
                      style={{
                        fontFamily: amberCellar.fonts.mono,
                        fontSize: 18,
                        fontWeight: "700",
                        color: amberCellar.colors.primary,
                        ...tabularNums,
                      }}
                    >
                      {money(bottle.consumerPrice)}
                    </Text>
                  </View>
                ) : null}
              </SurfaceCard>
            ) : null}
            <View style={{ gap: 10 }}>
              {specRows.map((row, rowIndex) => (
                <View
                  key={row[0]?.label ?? rowIndex}
                  style={{ flexDirection: "row", gap: 10 }}
                >
                  {row.map((metric) => (
                    <SurfaceCard
                      key={metric.label}
                      style={{
                        flex: 1,
                        paddingHorizontal: 14,
                        paddingVertical: 13,
                        gap: 4,
                      }}
                    >
                      <Text
                        style={{
                          fontFamily: "NaviSansMedium",
                          fontSize: 11.5,
                          lineHeight: 16,
                          color: amberCellar.colors.onSurfaceVariant,
                        }}
                      >
                        {metric.label}
                      </Text>
                      <Text
                        selectable
                        numberOfLines={2}
                        style={{
                          fontFamily: metric.mono
                            ? amberCellar.fonts.mono
                            : "NaviSansBold",
                          fontSize: 13.5,
                          lineHeight: 19,
                          fontWeight: "600",
                          color: amberCellar.colors.onSurface,
                          ...tabularNums,
                        }}
                      >
                        {metric.value}
                      </Text>
                    </SurfaceCard>
                  ))}
                </View>
              ))}
            </View>
            <SurfaceCard style={{ padding: 16, gap: 10 }}>
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 8,
                }}
              >
                <Text
                  accessibilityRole="header"
                  style={{
                    fontFamily: "NaviSansBold",
                    fontSize: 14.5,
                    lineHeight: 20,
                    color: amberCellar.colors.onSurface,
                  }}
                >
                  상세 정보
                </Text>
                <Text
                  style={{
                    fontFamily: "NaviSansMedium",
                    fontSize: 11.5,
                    lineHeight: 16,
                    color: amberCellar.colors.secondary,
                  }}
                >
                  테이스팅 노트
                </Text>
              </View>
              {settled &&
              (!query.isPlaceholderData || Boolean(bottle.description)) ? (
                <RichContent html={bottle.description} />
              ) : (
                <View style={{ minHeight: 48 }}>
                  <Loading variant="inline" label="상세 정보 불러오는 중" />
                </View>
              )}
            </SurfaceCard>
            <ActionRow
              maxLabelChars={8.3}
              containerPadding={32}
              gap={10}
              style={{ paddingTop: 4 }}
            >
              <Action
                secondary
                title="아카이브 목록으로"
                onPress={() =>
                  router.canGoBack() ? router.back() : go("/archive")
                }
              />
              <Action
                title="관련 예약 확인"
                onPress={() => go("/reservation")}
              />
            </ActionRow>
          </View>
        </View>
      ) : null}
      {expandedImage ? (
        <ImageLightbox
          key={expandedImage}
          uri={expandedImage}
          label={bottle?.name ?? "위스키"}
          onClose={() => setExpandedImage(undefined)}
        />
      ) : null}
    </Screen>
  );
}
const brandAssets = [
  {
    name: "위스키내비",
    en: "WHISKYNAVI",
    match: "위스키내비",
    icon: require("../../../assets/brand/brands/icon-whisky-navi.png"),
    background: require("../../../assets/brand/brands/bg-whiskynavi.png"),
    subtitle: "대한민국 독립병입 시장의 선두주자",
    description:
      "당사의 대표 브랜드로, 가장 세분화된 제품 라인업을 자랑합니다.",
  },
  {
    name: "더 위스키테일즈",
    en: "THE WHISKY TAILS",
    match: "위스키테일즈",
    icon: require("../../../assets/brand/brands/icon-the-whisky-tails.png"),
    background: require("../../../assets/brand/brands/bg-the-whisky-tails.png"),
    subtitle: "스토리와 테마가 있는 서브컬처 라벨 위스키",
    description:
      "라벨의 자유도를 극대화하고, 서브컬처 문화의 감성과 취향이 반영된 독창적인 스토리와 테마를 담아냅니다.",
  },
  {
    name: "트레일앤테일",
    en: "TRAIL & TALE",
    match: "트레일",
    icon: require("../../../assets/brand/brands/icon-trail-and-tail.png"),
    background: require("../../../assets/brand/brands/bg-trail-and-tail.png"),
    subtitle: "자신만의 취향과 세계는 간직되어야 하기에",
    description:
      "단순한 '위스키'를 넘어, 취향의 흔적을 따라가는 여정(Trail)과 그 안에 담긴 이야기(Tale)를 함께 담아냅니다.",
  },
  {
    name: "투게더 인 스피릿",
    en: "TOGETHER IN SPIRIT",
    match: "투게더",
    icon: require("../../../assets/brand/brands/icon-together-in-spirit.png"),
    background: require("../../../assets/brand/brands/bg-together-in-spirit.png"),
    subtitle: "위스키로 함께하는 사회적 가치 창출",
    description:
      "주기적으로 사회적인 이슈를 선별하여 위스키 애호가들과 함께 기부 캠페인을 진행하고, 이를 기념하는 한정 보틀을 제작하여 의미 있는 가치를 공유합니다.",
  },
];
export function BrandScreen() {
  const query = useQuery({
    queryKey: ["brands"],
    queryFn: () => getApiV2BottlesBrandSeries(),
  });
  const { width: windowWidth, fontScale } = useWindowDimensions();
  const isSingleColumn = isLargeFontScale(fontScale);
  const [gridWidth, setGridWidth] = useState<number>();
  const [activeBrand, setActiveBrand] = useState(brandAssets[0].name);
  // Screen has 16px side padding; the 2x2 grid has a 12px gap.
  const cardSize = Math.max(1, ((gridWidth ?? windowWidth - 32) - 12) / 2);
  const ref = useRef<ComponentRef<typeof ScrollView>>(null);
  const positions = useRef<Record<string, number>>({});
  return (
    <Screen
      scrollRef={ref}
      contentStyle={{ paddingTop: 12, gap: 20 }}
      refresh={() => void query.refetch()}
      refreshing={query.isFetching}
    >
      <View
        onLayout={({ nativeEvent }) => {
          if (nativeEvent.layout.width > 0)
            setGridWidth(nativeEvent.layout.width);
        }}
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          gap: 12,
        }}
      >
        {brandAssets.map((item) => {
          const selected = activeBrand === item.name;
          return (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={item.name}
              accessibilityState={{ selected }}
              testID={`brand-shortcut-${item.match}`}
              key={item.name}
              onPress={() => {
                setActiveBrand(item.name);
                ref.current?.scrollTo({
                  y: positions.current[item.name] ?? 0,
                  animated: true,
                });
              }}
              style={({ pressed }) => ({
                width: isSingleColumn ? "100%" : cardSize,
                height: isSingleColumn ? undefined : cardSize,
                minHeight: cardSize,
                flexShrink: 0,
                padding: isSingleColumn ? 12 : 0,
                gap: isSingleColumn ? 8 : 0,
                borderRadius: amberCellar.radii.lg,
                borderCurve: "continuous",
                borderWidth: 1,
                borderColor: selected
                  ? amberCellar.colors.primaryContainer
                  : pressed
                    ? "#d98a3c80"
                    : "#5344384d",
                backgroundColor: pressed
                  ? amberCellar.colors.surfaceContainer
                  : amberCellar.colors.surfaceLow,
                alignItems: "center",
                justifyContent: "center",
                opacity: pressed ? 0.9 : 1,
              })}
            >
              <Image
                source={item.icon}
                contentFit="contain"
                contentPosition="center"
                style={{
                  width: cardSize * 0.68,
                  height: cardSize * 0.65,
                  flexShrink: 0,
                }}
              />
              <Text
                pointerEvents="none"
                numberOfLines={isSingleColumn ? 2 : 1}
                adjustsFontSizeToFit={!isSingleColumn}
                minimumFontScale={0.85}
                style={[
                  {
                    textAlign: "center",
                    fontFamily: selected ? "NaviSansBold" : "NaviSansMedium",
                    fontSize: 11.5,
                    lineHeight: 15,
                    color: selected
                      ? amberCellar.colors.primary
                      : amberCellar.colors.onSurfaceVariant,
                  },
                  isSingleColumn
                    ? { width: "100%" }
                    : { position: "absolute", bottom: 8, left: 10, right: 10 },
                ]}
              >
                {item.name}
              </Text>
            </Pressable>
          );
        })}
      </View>
      <Message error={query.error} />
      {query.isPending ? <Loading variant="rows" /> : null}
      {brandAssets.map((item, idx) => (
        <View
          key={item.name}
          onLayout={(e) => {
            positions.current[item.name] = e.nativeEvent.layout.y;
          }}
        >
          <BrandSection
            visual={item}
            showTopDivider={idx > 0}
            data={query.data?.data.find((b) =>
              b.brand?.replace(/\s/g, "").includes(item.match),
            )}
          />
        </View>
      ))}
    </Screen>
  );
}
function BrandSection({
  visual,
  showTopDivider,
  data,
}: {
  visual: (typeof brandAssets)[number];
  showTopDivider?: boolean;
  data?: import("@/apis/generated/api").BottleBrandSeriesResponse;
}) {
  const [selected, setSelected] = useState<string>();
  const [picker, setPicker] = useState(false);
  const series =
    data?.series?.find((s) => s.name === selected) ?? data?.series?.[0];
  const products = useQuery({
    queryKey: ["brand-products", data?.brand, series?.name],
    queryFn: () =>
      getApiV2Bottles({
        brand: [data!.brand!],
        series: [series!.name!],
        size: 12,
      }),
    enabled: Boolean(data?.brand && series?.name),
  });
  return (
    <View
      style={{
        marginHorizontal: -16,
        overflow: "hidden",
        paddingTop: 28,
        paddingBottom: 24,
        gap: 12,
        borderTopWidth: showTopDivider ? 1 : 0,
        borderTopColor: "#53443833",
        position: "relative",
      }}
    >
      <Image
        source={series?.imgUrl ? { uri: series.imgUrl } : visual.background}
        contentFit="cover"
        style={[StyleSheet.absoluteFill, { opacity: 0.2 }]}
      />
      <LinearGradient
        pointerEvents="none"
        colors={["#131313", "#13131399", "#131313f2", "#131313"]}
        locations={[0, 0.3, 0.78, 1]}
        style={StyleSheet.absoluteFill}
      />
      <View style={{ paddingHorizontal: 20, alignItems: "center" }}>
        <Text
          accessibilityRole="header"
          style={{
            fontFamily: "NaviSansBold",
            fontSize: 24,
            lineHeight: 32,
            color: amberCellar.colors.onSurface,
            textAlign: "center",
          }}
        >
          {visual.name}
        </Text>
        <Text
          style={{
            marginTop: 4,
            fontFamily: "NaviSansMedium",
            fontSize: 13.5,
            lineHeight: 20,
            color: amberCellar.colors.secondary,
            textAlign: "center",
          }}
        >
          {visual.subtitle}
        </Text>
        <Text
          style={{
            marginTop: 8,
            maxWidth: 300,
            fontFamily: "NaviSans",
            fontSize: 12.5,
            lineHeight: 20,
            color: amberCellar.colors.onSurfaceVariant,
            textAlign: "center",
          }}
        >
          {visual.description}
        </Text>
        {series ? (
          <SeriesPickerButton
            name={series.name ?? "시리즈"}
            expanded={picker}
            onPress={() => setPicker(true)}
          />
        ) : null}
      </View>
      <Sheet
        visible={picker}
        eyebrow="SELECT SERIES"
        title="시리즈 선택"
        badge={data?.series?.length ? String(data.series.length) : undefined}
        maxHeight="68%"
        onDismiss={() => setPicker(false)}
      >
        <View>
          {data?.series?.map((item, idx, arr) => (
            <SheetOptionRow
              key={item.name}
              title={item.name ?? "시리즈"}
              selected={item.name === series?.name}
              showDivider={idx < arr.length - 1}
              onPress={() => {
                setSelected(item.name ?? undefined);
                setPicker(false);
              }}
            />
          ))}
        </View>
      </Sheet>
      {products.isLoading ? (
        <View style={{ paddingHorizontal: 20 }}>
          <Loading
            variant="cards"
            columns={2}
            count={2}
            label="브랜드 상품 불러오는 중"
          />
        </View>
      ) : null}
      <Message error={products.error} />
      {products.isError ? (
        <View style={{ paddingHorizontal: 20 }}>
          <Action
            secondary
            title="브랜드 상품 다시 불러오기"
            onPress={() => void products.refetch()}
          />
        </View>
      ) : null}
      <BrandProductCarousel
        key={series?.name ?? ""}
        bottles={products.data?.data.content ?? []}
        label={visual.name}
      />
      {data?.brand ? (
        <View style={{ alignItems: "center", paddingHorizontal: 20 }}>
          <SurfaceLink
            href={`/archive?brand=${encodeURIComponent(data.brand)}&series=${encodeURIComponent(series?.name ?? "")}`}
            accessibilityLabel={`${series?.name ?? visual.name} 제품 보러가기`}
            style={{
              maxWidth: "100%",
              minHeight: 40,
              paddingHorizontal: 14,
              flexDirection: "row",
              alignItems: "center",
              gap: 5,
            }}
          >
            <Text
              style={{
                flexShrink: 1,
                textAlign: "center",
                fontFamily: "NaviSansMedium",
                fontSize: 13,
                lineHeight: 18,
                color: amberCellar.colors.primary,
              }}
            >
              {series?.name} 제품 보러가기
            </Text>
            <View style={{ flexShrink: 0 }}>
              <ArrowRight size={14} color={amberCellar.colors.primary} />
            </View>
          </SurfaceLink>
        </View>
      ) : null}
    </View>
  );
}

function FilterOptions({
  title,
  values,
  selected,
  onChange,
}: {
  title: string;
  values: string[];
  selected: string[];
  onChange: (values: string[]) => void;
}) {
  const [open, setOpen] = useState(title === "브랜드");
  const [search, setSearch] = useState("");
  return (
    <SurfaceCard style={{ paddingHorizontal: 16, paddingVertical: 6 }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${title}${selected.length ? ` (${selected.length})` : ""}`}
        accessibilityState={{ expanded: open }}
        aria-expanded={open}
        onPress={() => setOpen(!open)}
        style={({ pressed }) => ({
          minHeight: 48,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          opacity: pressed ? 0.72 : 1,
        })}
      >
        <Text
          style={{
            fontFamily: "NaviSansBold",
            fontSize: 15,
            lineHeight: 22,
            color: amberCellar.colors.onSurface,
          }}
        >
          {title}
        </Text>
        <View style={{ flexDirection: "row", gap: 10, alignItems: "center" }}>
          {selected.length > 0 ? (
            <View
              style={{
                paddingHorizontal: 10,
                paddingVertical: 3,
                borderRadius: amberCellar.radii.pill,
                backgroundColor: "#e0c29124",
                borderWidth: 1,
                borderColor: "#e0c29155",
              }}
            >
              <Text
                style={{
                  fontFamily: amberCellar.fonts.mono,
                  fontSize: 11,
                  lineHeight: 15,
                  fontWeight: "700",
                  color: amberCellar.colors.secondary,
                  ...tabularNums,
                }}
              >
                {selected.length}개 선택
              </Text>
            </View>
          ) : (
            <Text style={[styles.muted, { fontSize: 13 }]}>전체</Text>
          )}
          <DisclosureIndicator expanded={open}>
            <ChevronDown color={amberCellar.colors.outline} size={18} />
          </DisclosureIndicator>
        </View>
      </Pressable>
      <AnimatedDisclosure
        expanded={open}
        contentStyle={{ gap: 12, paddingTop: 10, paddingBottom: 10 }}
      >
        <Field
          label={`${title} 검색`}
          value={search}
          onChangeText={setSearch}
        />
        {values
          .filter((value) => value.toLowerCase().includes(search.toLowerCase()))
          .slice(0, 100)
          .map((value) => (
            <ChoiceRow
              key={value}
              label={value}
              checked={selected.includes(value)}
              onChange={(checked) =>
                onChange(
                  checked
                    ? [...selected, value]
                    : selected.filter((item) => item !== value),
                )
              }
            />
          ))}
      </AnimatedDisclosure>
    </SurfaceCard>
  );
}
