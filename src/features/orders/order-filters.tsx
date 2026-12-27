import { useRef, useState, type ComponentRef } from "react";
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { ChevronDown } from "lucide-react-native";
import { amberCellar } from "@/constants/amber-cellar";
import { DisclosureIndicator } from "@/components/native/disclosure";
import {
  SlidingPillContainer,
  useSlidingSegments,
} from "@/components/native/segmented-pill";
import { FilterChip, Sheet, SheetOptionRow } from "@/components/native/ui";
import { decorativeIconAccessibility } from "@/lib/icon-accessibility";
import { isLargeFontScale } from "@/lib/responsive";

const orderTypes = [
  ["bottle", "보틀내역"],
  ["general", "일반상품내역"],
  ["ticket", "이용권 내역"],
] as const;
const statuses = [
  [undefined, "전체"],
  ["WAITING", "결제 대기"],
  ["PREPARING", "준비 중"],
  ["IN_PROGRESS", "배송·수령 중"],
  ["COMPLETED", "완료"],
  ["CANCELED", "취소"],
] as const;
const historyModes = [
  ["all", "과거 주문 포함"],
  ["exclude", "과거 주문 제외"],
  ["only", "과거 주문만"],
] as const;

const compactHistoryLabels: Record<OrderHistoryMode, string> = {
  all: "과거 포함",
  exclude: "과거 제외",
  only: "과거 주문만",
};

export type OrderType = (typeof orderTypes)[number][0];
export type OrderStatusGroup = (typeof statuses)[number][0];
export type OrderHistoryMode = (typeof historyModes)[number][0];

export function OrderFilters({
  ticketOnly,
  orderType,
  statusGroup,
  manual,
  onTypeChange,
  onStatusChange,
  onManualChange,
}: {
  ticketOnly: boolean;
  orderType: OrderType;
  statusGroup: OrderStatusGroup;
  manual: OrderHistoryMode;
  onTypeChange: (value: OrderType) => void;
  onStatusChange: (value: OrderStatusGroup) => void;
  onManualChange: (value: OrderHistoryMode) => void;
}) {
  const { width, fontScale } = useWindowDimensions();
  const scrollTabs = width < 350 || fontScale >= 1.15;
  const largeFont = isLargeFontScale(fontScale);
  const [open, setOpen] = useState<"manual">();
  const manualRef = useRef<ComponentRef<typeof View>>(null);
  const typeSeg = useSlidingSegments(orderType);
  const statusSeg = useSlidingSegments(statusGroup ?? "all");
  const isTicket = ticketOnly || orderType === "ticket";
  const historyLabel = historyModes.find(([value]) => value === manual)![1];
  const compactHistoryLabel = statusGroup
    ? "과거 제외"
    : compactHistoryLabels[manual];
  const manualActive = !statusGroup && manual !== "all";
  const segmentedTabs = (
    <SlidingPillContainer
      accessibilityRole="tablist"
      accessibilityLabel="주문 종류"
      activeRect={typeSeg.activeRect}
      thumbRadius={amberCellar.radii.sm}
      testID="order-type-sliding-thumb"
      style={scrollTabs ? filters.segmentedRowScroll : filters.segmentedRow}
    >
      {orderTypes.map(([value, label]) => {
        const selected = orderType === value;
        return (
          <Pressable
            key={value}
            onLayout={typeSeg.onSegmentLayout(value)}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            aria-selected={selected}
            onPress={() => onTypeChange(value)}
            style={({ pressed }) => [
              filters.segmentedTab,
              scrollTabs
                ? filters.segmentedTabScroll
                : filters.segmentedTabEqual,
              selected && !typeSeg.hasThumb && filters.segmentedTabActive,
              pressed && filters.pressed,
            ]}
          >
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.85}
              style={[
                filters.segmentedTabText,
                selected && filters.segmentedTabTextActive,
              ]}
            >
              {label}
            </Text>
          </Pressable>
        );
      })}
    </SlidingPillContainer>
  );

  return (
    <View testID="order-filters" style={filters.container}>
      {!ticketOnly ? (
        <View style={filters.segmentedTrack}>
          {scrollTabs ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={filters.segmentedScroll}
              contentContainerStyle={filters.segmentedScrollContent}
            >
              {segmentedTabs}
            </ScrollView>
          ) : (
            segmentedTabs
          )}
        </View>
      ) : null}

      {!isTicket ? (
        <View
          style={[filters.filterStrip, largeFont && filters.filterStripStacked]}
        >
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={
              largeFont ? filters.statusScrollStacked : filters.statusScroll
            }
            contentContainerStyle={filters.statusChips}
          >
            <SlidingPillContainer
              activeRect={statusSeg.activeRect}
              testID="order-status-sliding-thumb"
              style={{ gap: 6 }}
            >
              {statuses.map(([value, label]) => (
                <FilterChip
                  key={value ?? "all"}
                  compact
                  label={label}
                  selected={statusGroup === value}
                  hasSlidingThumb={statusSeg.hasThumb}
                  onLayout={statusSeg.onSegmentLayout(value ?? "all")}
                  onPress={() => onStatusChange(value)}
                />
              ))}
            </SlidingPillContainer>
          </ScrollView>

          <Pressable
            ref={manualRef}
            accessibilityRole="button"
            accessibilityLabel={`과거 주문: ${statusGroup ? "과거 주문 제외" : historyLabel}`}
            accessibilityHint={
              statusGroup
                ? "전체 상태를 선택하면 과거 주문 조건을 바꿀 수 있어요."
                : undefined
            }
            accessibilityState={{
              disabled: Boolean(statusGroup),
              expanded: open === "manual",
            }}
            disabled={Boolean(statusGroup)}
            onPress={() => setOpen("manual")}
            style={({ pressed }) => [
              filters.historyPill,
              manualActive && filters.historyPillActive,
              statusGroup && filters.historyPillDisabled,
              pressed && filters.pressed,
            ]}
          >
            <Text
              numberOfLines={1}
              style={[
                filters.historyText,
                manualActive && filters.historyTextActive,
                statusGroup && filters.disabled,
              ]}
            >
              {compactHistoryLabel}
            </Text>
            <DisclosureIndicator expanded={open === "manual"}>
              <ChevronDown
                size={14}
                color={
                  manualActive
                    ? amberCellar.colors.primary
                    : amberCellar.colors.outline
                }
                {...decorativeIconAccessibility(Platform.OS)}
              />
            </DisclosureIndicator>
          </Pressable>
        </View>
      ) : null}

      <Sheet
        visible={open === "manual"}
        eyebrow="ORDER HISTORY"
        title="과거 주문"
        returnFocusRef={manualRef}
        onDismiss={() => setOpen(undefined)}
      >
        <View>
          {historyModes.map(([value, label], idx, arr) => (
            <SheetOptionRow
              key={value}
              title={label}
              selected={manual === value}
              showDivider={idx < arr.length - 1}
              onPress={() => {
                onManualChange(value);
                setOpen(undefined);
              }}
            />
          ))}
        </View>
        <View style={filters.sheetNote}>
          <Text style={filters.sheetNoteText}>
            진행 상태를 선택하면 과거에 별도로 등록된 주문은 자동으로
            제외됩니다.
          </Text>
        </View>
      </Sheet>
    </View>
  );
}

const filters = StyleSheet.create({
  container: {
    gap: 10,
  },
  segmentedTrack: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: amberCellar.colors.surfaceLow,
    borderRadius: amberCellar.radii.md,
    borderCurve: "continuous",
    borderWidth: 1,
    borderColor: "#53443840",
    padding: 4,
    overflow: "hidden",
  },
  segmentedScroll: {
    flex: 1,
    minWidth: 0,
  },
  segmentedScrollContent: {
    flexGrow: 1,
  },
  segmentedRow: {
    flex: 1,
    gap: 4,
  },
  segmentedRowScroll: {
    flexGrow: 1,
    gap: 4,
  },
  segmentedTab: {
    minHeight: 38,
    paddingHorizontal: 4,
    paddingVertical: 8,
    borderRadius: amberCellar.radii.sm,
    borderCurve: "continuous",
    justifyContent: "center",
    alignItems: "center",
  },
  segmentedTabEqual: {
    flex: 1,
  },
  segmentedTabScroll: {
    flexGrow: 1,
    flexShrink: 0,
    paddingHorizontal: 12,
  },
  segmentedTabActive: {
    backgroundColor: amberCellar.colors.primaryContainer,
  },
  segmentedTabText: {
    fontFamily: amberCellar.fonts.medium,
    fontSize: 13,
    lineHeight: 18,
    color: amberCellar.colors.onSurfaceVariant,
  },
  segmentedTabTextActive: {
    fontFamily: amberCellar.fonts.bold,
    color: amberCellar.colors.onPrimaryContainer,
  },
  filterStrip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  filterStripStacked: {
    flexDirection: "column",
    alignItems: "flex-start",
  },
  statusScroll: {
    flex: 1,
    minWidth: 0,
  },
  statusScrollStacked: {
    alignSelf: "stretch",
  },
  statusChips: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingVertical: 2,
  },
  historyPill: {
    flexShrink: 0,
    minHeight: 36,
    paddingVertical: 7,
    paddingLeft: 11,
    paddingRight: 9,
    borderRadius: amberCellar.radii.pill,
    borderCurve: "continuous",
    backgroundColor: amberCellar.colors.surfaceContainer,
    borderWidth: 1,
    borderColor: amberCellar.colors.hairline,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
  },
  historyPillActive: {
    backgroundColor: "#d98a3c20",
    borderColor: "#d98a3c70",
  },
  historyPillDisabled: {
    opacity: 0.5,
  },
  historyText: {
    fontFamily: amberCellar.fonts.medium,
    fontSize: 12,
    lineHeight: 16,
    color: amberCellar.colors.onSurfaceVariant,
  },
  historyTextActive: {
    fontFamily: amberCellar.fonts.bold,
    color: amberCellar.colors.primary,
  },
  disabled: {
    color: amberCellar.colors.outline,
  },
  sheetList: {
    gap: 6,
  },
  option: {
    minHeight: 48,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: amberCellar.radii.md,
    borderCurve: "continuous",
    borderWidth: 1,
    borderColor: "transparent",
    backgroundColor: amberCellar.colors.surfaceContainer,
    flexDirection: "row",
    gap: 12,
    alignItems: "center",
    justifyContent: "space-between",
  },
  optionActive: {
    backgroundColor: "#d98a3c1f",
    borderColor: "#d98a3c66",
  },
  optionText: {
    flexShrink: 1,
    fontFamily: amberCellar.fonts.medium,
    fontSize: 15,
    lineHeight: 22,
    color: amberCellar.colors.onSurface,
  },
  optionTextActive: {
    fontFamily: amberCellar.fonts.bold,
    color: amberCellar.colors.primary,
  },
  sheetNote: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: amberCellar.radii.md,
    borderCurve: "continuous",
    backgroundColor: amberCellar.colors.surfaceContainer,
    borderWidth: 1,
    borderColor: "#53443840",
  },
  sheetNoteText: {
    fontFamily: amberCellar.fonts.body,
    fontSize: 12,
    lineHeight: 18,
    color: amberCellar.colors.outline,
  },
  pressed: { opacity: 0.72 },
});
