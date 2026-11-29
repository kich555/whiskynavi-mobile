import { CalendarDays, MessageCircle, ShoppingBag } from "lucide-react-native";
import { StyleSheet, Text, View } from "react-native";
import { colors } from "./ui";

export function EmptyState({
  title,
  description,
  kind = "product",
}: {
  title: string;
  description: string;
  kind?: "product" | "reservation" | "inquiry";
}) {
  const Icon =
    kind === "inquiry"
      ? MessageCircle
      : kind === "reservation"
        ? CalendarDays
        : ShoppingBag;
  return (
    <View testID="empty-state" style={empty.panel}>
      <View
        accessible={false}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        <Icon size={36} strokeWidth={1.5} color={colors.muted} />
      </View>
      <View style={empty.copy}>
        <Text accessibilityRole="header" style={empty.title}>
          {title}
        </Text>
        <Text style={empty.description}>{description}</Text>
      </View>
    </View>
  );
}

const empty = StyleSheet.create({
  panel: {
    width: "100%",
    minHeight: 220,
    paddingHorizontal: 24,
    paddingVertical: 32,
    marginTop: 8,
    borderWidth: 1,
    borderColor: "#ffffff26",
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    gap: 20,
  },
  copy: { width: "100%", gap: 8 },
  title: {
    fontFamily: "NaviSansBold",
    fontSize: 18,
    lineHeight: 26,
    color: colors.text,
    textAlign: "center",
  },
  description: {
    fontFamily: "NaviSans",
    fontSize: 14,
    lineHeight: 22,
    color: "#b6bdc7",
    textAlign: "center",
  },
});
