import { decorativeIconAccessibility } from "@/lib/icon-accessibility";
import { getApiBoardsAnnouncementsGlobal } from "@/apis/generated/api";
import {
  Badge,
  EditorialEyebrow,
  InfiniteList,
  Label,
  SurfaceLink,
  styles,
} from "@/components/native/ui";
import { amberCellar, tabularNums } from "@/constants/amber-cellar";
import { useInfiniteFeed } from "@/lib/infinite-feed";
import { Platform, StyleSheet, Text, View } from "react-native";
import { Pin, ChevronRight } from "lucide-react-native";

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
      intro={
        <View style={noticeStyles.intro}>
          <EditorialEyebrow>OFFICIAL NOTICES</EditorialEyebrow>
          <Text accessibilityRole="header" style={styles.title}>
            공지
          </Text>
          <Label muted>서비스 이용에 필요한 안내를 확인하세요.</Label>
        </View>
      }
      renderItem={(item) => {
        const dateText = (item.publishedAt ?? item.createdAt)
          ?.slice(0, 10)
          .replaceAll("-", ".");
        return (
          <SurfaceLink
            href={`/notices/${item.id}`}
            testID={`notice-row-${item.id}`}
            style={[
              noticeStyles.card,
              item.pinned ? noticeStyles.pinnedCard : null,
            ]}
          >
            {item.pinned ? (
              <View style={noticeStyles.accentBar} pointerEvents="none" />
            ) : null}
            <View style={noticeStyles.cardBody}>
              <View style={noticeStyles.topRow}>
                {item.pinned ? (
                  <View style={noticeStyles.pinnedBadgeRow}>
                    <Badge label="필독" tone="primary" />
                    <Pin
                      size={13}
                      color={amberCellar.colors.primary}
                      {...decorativeIconAccessibility(Platform.OS)}
                    />
                  </View>
                ) : (
                  <Badge label="안내" tone="neutral" />
                )}
                {dateText ? (
                  <Text style={noticeStyles.date}>{dateText}</Text>
                ) : null}
              </View>
              <View style={noticeStyles.titleRow}>
                <Text
                  accessibilityRole="header"
                  style={[
                    noticeStyles.cardTitle,
                    item.pinned ? noticeStyles.pinnedTitle : null,
                  ]}
                >
                  {item.title}
                </Text>
                <ChevronRight
                  size={18}
                  color={
                    item.pinned
                      ? amberCellar.colors.primary
                      : amberCellar.colors.outline
                  }
                  {...decorativeIconAccessibility(Platform.OS)}
                />
              </View>
            </View>
          </SurfaceLink>
        );
      }}
    />
  );
}

const noticeStyles = StyleSheet.create({
  intro: {
    paddingTop: 12,
    paddingBottom: 6,
    gap: 6,
  },
  card: {
    flexDirection: "row",
    backgroundColor: amberCellar.colors.surfaceLow,
    borderRadius: amberCellar.radii.lg,
    borderCurve: "continuous",
    borderWidth: 1,
    borderColor: "#53443840",
    overflow: "hidden",
  },
  pinnedCard: {
    backgroundColor: amberCellar.colors.surfaceContainer,
    borderColor: "#d98a3c55",
  },
  accentBar: {
    width: 3,
    backgroundColor: amberCellar.colors.primaryContainer,
  },
  cardBody: {
    flex: 1,
    paddingHorizontal: 16,
    paddingVertical: 15,
    gap: 8,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  pinnedBadgeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  cardTitle: {
    flex: 1,
    fontFamily: amberCellar.fonts.bold,
    fontSize: 16,
    lineHeight: 23,
    color: amberCellar.colors.onSurface,
  },
  pinnedTitle: {
    color: amberCellar.colors.onSurface,
  },
  date: {
    fontFamily: amberCellar.fonts.mono,
    fontSize: 11,
    lineHeight: 16,
    color: amberCellar.colors.outline,
    ...tabularNums,
  },
});
