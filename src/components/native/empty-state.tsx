import { CalendarDays, MessageCircle, ShoppingBag } from "lucide-react-native";
import { StyleSheet, Text, View } from "react-native";
import { amberCellar } from "@/constants/amber-cellar";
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
        style={empty.iconRing}
      >
        <Icon
          size={28}
          strokeWidth={1.6}
          color={amberCellar.colors.secondary}
        />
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
    backgroundColor: amberCellar.colors.surfaceLow,
    borderWidth: 1,
    borderColor: "#53443844",
    borderRadius: amberCellar.radii.xl,
    borderCurve: "continuous",
    alignItems: "center",
    justifyContent: "center",
    gap: 18,
  },
  iconRing: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: amberCellar.colors.surfaceContainer,
    borderWidth: 1,
    borderColor: "#e0c29138",
    alignItems: "center",
    justifyContent: "center",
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
    color: amberCellar.colors.onSurfaceVariant,
    textAlign: "center",
  },
});
