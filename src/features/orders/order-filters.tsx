import { useRef, useState, type ComponentRef } from "react";
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Check, ChevronDown, SlidersHorizontal } from "lucide-react-native";
import { amberCellar } from "@/constants/amber-cellar";
import { Sheet } from "@/components/native/ui";
import { decorativeIconAccessibility } from "@/lib/icon-accessibility";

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
  const statusActive = Boolean(statusGroup);
  const manualActive = !statusGroup && manual !== "all";

  return (
    <View testID="order-filters" style={filters.container}>
      {!ticketOnly ? (
        <View accessibilityRole="tablist" accessibilityLabel="주문 종류">
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={filters.tabs}
          >
            {orderTypes.map(([value, label]) => {
              const selected = orderType === value;
              return (
                <Pressable
                  key={value}
                  accessibilityRole="tab"
                  accessibilityState={{ selected }}
                  aria-selected={selected}
                  onPress={() => onTypeChange(value)}
                  style={({ pressed }) => [
                    filters.pillTab,
                    selected && filters.pillTabActive,
                    pressed && filters.pressed,
                  ]}
                >
                  <Text
                    style={[
                      filters.pillTabText,
                      selected && filters.pillTabTextActive,
                    ]}
                  >
                    {label}
                  </Text>
                </Pressable>
              );
            })}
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
              statusActive && filters.selectorActive,
              pressed && filters.pressed,
            ]}
          >
            <SlidersHorizontal
              size={14}
              color={
                statusActive
                  ? amberCellar.colors.primary
                  : amberCellar.colors.outline
              }
              {...decorativeIconAccessibility(Platform.OS)}
            />
            <Text
              numberOfLines={1}
              style={[filters.value, statusActive && filters.valueActive]}
            >
              {statusLabel}
            </Text>
            <ChevronDown
              size={15}
              color={
                statusActive
                  ? amberCellar.colors.primary
                  : amberCellar.colors.outline
              }
              {...decorativeIconAccessibility(Platform.OS)}
            />
          </Pressable>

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
              manualActive && filters.selectorActive,
              statusGroup && filters.selectorDisabled,
              pressed && filters.pressed,
            ]}
          >
            <Text
              numberOfLines={1}
              style={[
                filters.value,
                manualActive && filters.valueActive,
                statusGroup && filters.disabled,
              ]}
            >
              {statusGroup ? "과거 주문 제외" : historyLabel}
            </Text>
            <ChevronDown
              size={15}
              color={
                manualActive
                  ? amberCellar.colors.primary
                  : amberCellar.colors.outline
              }
              {...decorativeIconAccessibility(Platform.OS)}
            />
          </Pressable>
        </View>
      ) : null}

      <Sheet
        visible={open === "status"}
        title="주문 상태"
        returnFocusRef={statusRef}
        onDismiss={() => setOpen(undefined)}
      >
        <View style={filters.sheetList}>
          {statuses.map(([value, label]) => {
            const checked = statusGroup === value;
            return (
              <Pressable
                key={value ?? "all"}
                accessibilityRole="radio"
                accessibilityLabel={label}
                accessibilityState={{ checked }}
                aria-checked={checked}
                onPress={() => {
                  onStatusChange(value);
                  setOpen(undefined);
                }}
                style={({ pressed }) => [
                  filters.option,
                  checked && filters.optionActive,
                  pressed && filters.pressed,
                ]}
              >
                <Text
                  style={[
                    filters.optionText,
                    checked && filters.optionTextActive,
                  ]}
                >
                  {label}
                </Text>
                {checked ? (
                  <Check
                    size={18}
                    color={amberCellar.colors.primary}
                    {...decorativeIconAccessibility(Platform.OS)}
                  />
                ) : null}
              </Pressable>
            );
          })}
        </View>
        <View style={filters.sheetNote}>
          <Text style={filters.sheetNoteText}>
            진행 상태를 선택하면 과거에 별도로 등록된 주문은 제외됩니다.
          </Text>
        </View>
      </Sheet>

      <Sheet
        visible={open === "manual"}
        title="과거 주문"
        returnFocusRef={manualRef}
        onDismiss={() => setOpen(undefined)}
      >
        <View style={filters.sheetList}>
          {historyModes.map(([value, label]) => {
            const checked = manual === value;
            return (
              <Pressable
                key={value}
                accessibilityRole="radio"
                accessibilityLabel={label}
                accessibilityState={{ checked }}
                aria-checked={checked}
                onPress={() => {
                  onManualChange(value);
                  setOpen(undefined);
                }}
                style={({ pressed }) => [
                  filters.option,
                  checked && filters.optionActive,
                  pressed && filters.pressed,
                ]}
              >
                <Text
                  style={[
                    filters.optionText,
                    checked && filters.optionTextActive,
                  ]}
                >
                  {label}
                </Text>
                {checked ? (
                  <Check
                    size={18}
                    color={amberCellar.colors.primary}
                    {...decorativeIconAccessibility(Platform.OS)}
                  />
                ) : null}
              </Pressable>
            );
          })}
        </View>
      </Sheet>
    </View>
  );
}

const filters = StyleSheet.create({
  container: {
    gap: 10,
  },
  tabs: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 2,
  },
  pillTab: {
    minHeight: 44,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: amberCellar.radii.pill,
    borderCurve: "continuous",
    backgroundColor: amberCellar.colors.surfaceContainer,
    borderWidth: 1,
    borderColor: amberCellar.colors.hairline,
    justifyContent: "center",
    alignItems: "center",
  },
  pillTabActive: {
    backgroundColor: amberCellar.colors.primaryContainer,
    borderColor: "#ffb87744",
  },
  pillTabText: {
    fontFamily: amberCellar.fonts.medium,
    fontSize: 13,
    lineHeight: 18,
    color: amberCellar.colors.onSurfaceVariant,
  },
  pillTabTextActive: {
    fontFamily: amberCellar.fonts.bold,
    color: amberCellar.colors.onPrimaryContainer,
  },
  toolbar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  selector: {
    flex: 1,
    minWidth: 0,
    minHeight: 44,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: amberCellar.radii.pill,
    borderCurve: "continuous",
    backgroundColor: amberCellar.colors.surfaceContainer,
    borderWidth: 1,
    borderColor: amberCellar.colors.hairline,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  selectorActive: {
    backgroundColor: "#d98a3c20",
    borderColor: "#d98a3c70",
  },
  selectorDisabled: {
    opacity: 0.55,
  },
  value: {
    flexShrink: 1,
    fontFamily: amberCellar.fonts.medium,
    fontSize: 13,
    lineHeight: 18,
    color: amberCellar.colors.onSurface,
  },
  valueActive: {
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
