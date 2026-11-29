import { useRef, useState, type ComponentRef } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Check, ChevronDown } from "lucide-react-native";
import { colors, Label, Sheet } from "@/components/native/ui";

const orderTypes = [
  ["bottle", "보틀내역"],
  ["general", "일반상품내역"],
  ["ticket", "이용권 내역"],
] as const;
const statuses = [
  [undefined, "전체 상태"],
  ["WAITING", "주문·결제 대기"],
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
  const [open, setOpen] = useState<"status" | "manual">();
  const statusRef = useRef<ComponentRef<typeof View>>(null);
  const manualRef = useRef<ComponentRef<typeof View>>(null);
  const isTicket = ticketOnly || orderType === "ticket";
  const statusLabel = statuses.find(([value]) => value === statusGroup)![1];
  const historyLabel = historyModes.find(([value]) => value === manual)![1];
  return (
    <View testID="order-filters" style={filters.container}>
      {!ticketOnly ? (
        <View accessibilityRole="tablist" accessibilityLabel="주문 종류">
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={filters.tabs}
          >
            {orderTypes.map(([value, label]) => (
              <Pressable
                key={value}
                accessibilityRole="tab"
                accessibilityState={{ selected: orderType === value }}
                aria-selected={orderType === value}
                onPress={() => onTypeChange(value)}
                style={({ pressed }) => [
                  filters.tab,
                  pressed && filters.pressed,
                ]}
              >
                <Text
                  style={[
                    filters.tabText,
                    orderType === value && filters.selected,
                  ]}
                >
                  {label}
                </Text>
                {orderType === value ? (
                  <View style={filters.indicator} />
                ) : null}
              </Pressable>
            ))}
          </ScrollView>
        </View>
      ) : null}
      {!isTicket ? (
        <View style={filters.toolbar}>
          <Pressable
            ref={statusRef}
            accessibilityRole="button"
            accessibilityLabel={`주문 상태: ${statusLabel}`}
            accessibilityState={{ expanded: open === "status" }}
            onPress={() => setOpen("status")}
            style={({ pressed }) => [
              filters.selector,
              pressed && filters.pressed,
            ]}
          >
            <Text style={filters.value}>{statusLabel}</Text>
            <ChevronDown size={16} color={colors.muted} />
          </Pressable>
          <View style={filters.divider} />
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
              filters.selector,
              pressed && filters.pressed,
            ]}
          >
            <Text style={[filters.value, statusGroup && filters.disabled]}>
              {statusGroup ? "과거 주문 제외" : historyLabel}
            </Text>
            <ChevronDown size={16} color={colors.muted} />
          </Pressable>
        </View>
      ) : null}
      <Sheet
        visible={open === "status"}
        title="주문 상태"
        returnFocusRef={statusRef}
        onDismiss={() => setOpen(undefined)}
      >
        {statuses.map(([value, label]) => (
          <Pressable
            key={value ?? "all"}
            accessibilityRole="radio"
            accessibilityLabel={label}
            accessibilityState={{ checked: statusGroup === value }}
            aria-checked={statusGroup === value}
            onPress={() => {
              onStatusChange(value);
              setOpen(undefined);
            }}
            style={({ pressed }) => [
              filters.option,
              pressed && filters.pressed,
            ]}
          >
            <Text style={filters.optionText}>{label}</Text>
            {statusGroup === value ? (
              <Check size={20} color={colors.text} />
            ) : null}
          </Pressable>
        ))}
        <Label muted>
          진행 상태를 선택하면 과거에 별도로 등록된 주문은 제외됩니다.
        </Label>
      </Sheet>
      <Sheet
        visible={open === "manual"}
        title="과거 주문"
        returnFocusRef={manualRef}
        onDismiss={() => setOpen(undefined)}
      >
        {historyModes.map(([value, label]) => (
          <Pressable
            key={value}
            accessibilityRole="radio"
            accessibilityLabel={label}
            accessibilityState={{ checked: manual === value }}
            aria-checked={manual === value}
            onPress={() => {
              onManualChange(value);
              setOpen(undefined);
            }}
            style={({ pressed }) => [
              filters.option,
              pressed && filters.pressed,
            ]}
          >
            <Text style={filters.optionText}>{label}</Text>
            {manual === value ? <Check size={20} color={colors.text} /> : null}
          </Pressable>
        ))}
      </Sheet>
    </View>
  );
}

const filters = StyleSheet.create({
  container: { gap: 0 },
  tabs: { flexGrow: 1, borderBottomWidth: 1, borderBottomColor: colors.line },
  tab: {
    flexGrow: 1,
    minWidth: 48,
    minHeight: 48,
    paddingHorizontal: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  tabText: {
    fontFamily: "NaviSansMedium",
    fontSize: 14,
    lineHeight: 20,
    color: colors.muted,
  },
  selected: { fontFamily: "NaviSansBold", color: colors.text },
  indicator: {
    position: "absolute",
    bottom: 0,
    left: 8,
    right: 8,
    height: 2,
    backgroundColor: colors.text,
    borderRadius: 1,
  },
  toolbar: { flexDirection: "row", alignItems: "center" },
  selector: {
    flex: 1,
    minWidth: 0,
    minHeight: 48,
    paddingVertical: 8,
    paddingHorizontal: 8,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  value: {
    flexShrink: 1,
    fontFamily: "NaviSansMedium",
    fontSize: 14,
    lineHeight: 20,
    color: colors.text,
  },
  disabled: { color: colors.muted },
  divider: { width: 1, height: 16, backgroundColor: colors.line },
  option: {
    minHeight: 48,
    paddingVertical: 12,
    paddingHorizontal: 8,
    flexDirection: "row",
    gap: 12,
    alignItems: "center",
    justifyContent: "space-between",
  },
  optionText: {
    flexShrink: 1,
    fontFamily: "NaviSansMedium",
    fontSize: 16,
    lineHeight: 24,
    color: colors.text,
  },
  pressed: { opacity: 0.65 },
});
