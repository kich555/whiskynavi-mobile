import { decorativeIconAccessibility } from "@/lib/icon-accessibility";
import { getApiBoardsAnnouncementsGlobal } from "@/apis/generated/api";
import {
  Badge,
  EditorialEyebrow,
  InfiniteList,
  SurfaceLink,
} from "@/components/native/ui";
import { amberCellar, tabularNums } from "@/constants/amber-cellar";
import { useInfiniteFeed } from "@/lib/infinite-feed";
import { Image } from "expo-image";
import { Platform, StyleSheet, Text, View } from "react-native";
import { ChevronRight } from "lucide-react-native";

export function NoticesScreen() {
  const query = useInfiniteFeed({
    queryKey: ["global-notices"],
    queryFn: async (page) =>
      (await getApiBoardsAnnouncementsGlobal({ page, size: 20 })).data,
  });
  return (
    <InfiniteList
      compact
      rowGap={10}
      title="공지"
      {...query.feed}
      emptyText="등록된 공지가 없습니다."
      endText={
        query.total > 0
          ? `총 ${query.total.toLocaleString("ko-KR")}건의 공지사항`
          : "모두 확인했어요"
      }
      intro={
        <View style={noticeStyles.intro}>
          <EditorialEyebrow>OFFICIAL NOTICES</EditorialEyebrow>
          <Text accessibilityRole="header" style={noticeStyles.introTitle}>
            공지
          </Text>
          <Text style={noticeStyles.introSubtitle}>
            서비스 이용에 필요한 안내를 확인하세요.
          </Text>
        </View>
      }
      renderItem={(item) => {
        const dateText = (item.publishedAt ?? item.createdAt)
          ?.slice(0, 10)
          .replaceAll("-", ".");
        if (item.pinned) {
          return (
            <SurfaceLink
              href={`/notices/${item.id}`}
              testID={`notice-row-${item.id}`}
              style={noticeStyles.pinnedCard}
            >
              <View style={noticeStyles.pinnedTopRow}>
                <View style={noticeStyles.pinnedBrandRow}>
                  <View style={noticeStyles.pinnedPill}>
                    <Text style={noticeStyles.pinnedPillText}>필독</Text>
                  </View>
                  <View style={noticeStyles.brandCircle} accessible={false}>
                    <Image
                      source={require("../../../assets/images/brand-icon.png")}
                      style={noticeStyles.brandIcon}
                      tintColor={amberCellar.colors.secondary}
                      contentFit="contain"
                      accessibilityElementsHidden
                    />
                  </View>
                  <Text style={noticeStyles.brandName}>위스키내비</Text>
                </View>
                <Text style={noticeStyles.date}>{dateText || "상시 안내"}</Text>
              </View>
              <View style={noticeStyles.pinnedTitleRow}>
                <Text
                  accessibilityRole="header"
                  style={noticeStyles.pinnedTitle}
                >
                  {item.title}
                </Text>
                <ChevronRight
                  size={18}
                  color={amberCellar.colors.primary}
                  {...decorativeIconAccessibility(Platform.OS)}
                />
              </View>
            </SurfaceLink>
          );
        }
        return (
          <SurfaceLink
            href={`/notices/${item.id}`}
            testID={`notice-row-${item.id}`}
            style={noticeStyles.card}
          >
            <View style={noticeStyles.cardMain}>
              <View style={noticeStyles.metaRow}>
                <Badge label={item.postType?.name || "안내"} tone="neutral" />
                {dateText ? (
                  <Text style={noticeStyles.date}>{dateText}</Text>
                ) : null}
              </View>
              <Text accessibilityRole="header" style={noticeStyles.cardTitle}>
                {item.title}
              </Text>
            </View>
            <ChevronRight
              size={18}
              color={amberCellar.colors.outline}
              {...decorativeIconAccessibility(Platform.OS)}
            />
          </SurfaceLink>
        );
      }}
    />
  );
}

const noticeStyles = StyleSheet.create({
  intro: {
    paddingTop: 12,
    paddingBottom: 8,
    gap: 5,
  },
  introTitle: {
    fontFamily: amberCellar.fonts.bold,
    fontSize: 22,
    lineHeight: 30,
    color: amberCellar.colors.onSurface,
  },
  introSubtitle: {
    fontFamily: amberCellar.fonts.body,
    fontSize: 13.5,
    lineHeight: 20,
    color: amberCellar.colors.onSurfaceVariant,
  },
  pinnedCard: {
    backgroundColor: amberCellar.colors.surfaceContainer,
    borderRadius: 14,
    borderCurve: "continuous",
    borderWidth: 1,
    borderColor: "#d98a3c59",
    padding: 16,
    gap: 8,
  },
  pinnedTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: 8,
    rowGap: 4,
    marginBottom: 2,
  },
  pinnedBrandRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    flexShrink: 1,
    minWidth: 0,
  },
  pinnedPill: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: amberCellar.radii.pill,
    backgroundColor: amberCellar.colors.primaryContainer,
  },
  pinnedPillText: {
    fontFamily: amberCellar.fonts.bold,
    fontSize: 11,
    lineHeight: 14,
    color: amberCellar.colors.onPrimaryContainer,
  },
  brandCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: amberCellar.colors.surfaceHigh,
    borderWidth: 1,
    borderColor: "#e0c2914d",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  brandIcon: {
    width: 13,
    height: 13,
  },
  brandName: {
    fontFamily: amberCellar.fonts.medium,
    fontSize: 12,
    lineHeight: 16,
    color: amberCellar.colors.onSurfaceVariant,
    flexShrink: 1,
    minWidth: 0,
  },
  pinnedTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  pinnedTitle: {
    flex: 1,
    fontFamily: amberCellar.fonts.bold,
    fontSize: 16,
    lineHeight: 23,
    color: amberCellar.colors.onSurface,
  },
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: amberCellar.colors.surfaceLow,
    borderRadius: amberCellar.radii.md,
    borderCurve: "continuous",
    borderWidth: 1,
    borderColor: "#53443840",
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  cardMain: {
    flex: 1,
    minWidth: 0,
    gap: 7,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 8,
    rowGap: 4,
  },
  cardTitle: {
    fontFamily: amberCellar.fonts.bold,
    fontSize: 15,
    lineHeight: 21,
    color: amberCellar.colors.onSurface,
  },
  date: {
    fontFamily: amberCellar.fonts.mono,
    fontSize: 11.5,
    lineHeight: 16,
    color: amberCellar.colors.outline,
    ...tabularNums,
  },
});
