import { decorativeIconAccessibility } from "@/lib/icon-accessibility";
import type { ReactNode } from "react";
import {
  Platform,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { ChevronRight } from "lucide-react-native";
import { amberCellar, tabularNums } from "@/constants/amber-cellar";
import { shouldStackCompactRow } from "@/lib/responsive";
import { EditorialEyebrow, SurfaceLink, colors } from "./ui";

export type StatusTone = "neutral" | "positive" | "warning" | "danger";

const tones: Record<
  StatusTone,
  { text: string; fill: string; border: string }
> = {
  neutral: {
    text: amberCellar.colors.onSurfaceVariant,
    fill: amberCellar.colors.surfaceHigh,
    border: "#53443866",
  },
  positive: {
    text: amberCellar.colors.tertiary,
    fill: "#62d5f022",
    border: "#62d5f044",
  },
  warning: {
    text: amberCellar.colors.primary,
    fill: "#d98a3c28",
    border: "#d98a3c55",
  },
  danger: {
    text: amberCellar.colors.error,
    fill: "#ffb4ab22",
    border: "#ffb4ab44",
  },
};

export function StatusPill({
  label,
  tone = "neutral",
  dot = false,
}: {
  label: string;
  tone?: StatusTone;
  dot?: boolean;
}) {
  const palette = tones[tone];
  return (
    <View
      style={[
        accountUI.pill,
        {
          backgroundColor: palette.fill,
          borderColor: palette.border,
        },
      ]}
    >
      {dot ? (
        <View
          accessibilityElementsHidden
          aria-hidden
          style={[accountUI.pillDot, { backgroundColor: palette.text }]}
        />
      ) : null}
      <Text
        numberOfLines={1}
        style={[
          accountUI.pillText,
          {
            color: palette.text,
          },
        ]}
      >
        {label}
      </Text>
    </View>
  );
}

export function AccountSection({
  title,
  subtitle,
  eyebrow,
  icon,
  trailing,
  elevated = false,
  accentBorder,
  children,
}: {
  title: string;
  subtitle?: string;
  eyebrow?: string;
  icon?: ReactNode;
  trailing?: ReactNode;
  elevated?: boolean;
  accentBorder?: string;
  children: ReactNode;
}) {
  return (
    <View
      style={[
        accountUI.panel,
        elevated
          ? { backgroundColor: amberCellar.colors.surfaceContainer }
          : null,
        accentBorder ? { borderColor: accentBorder } : null,
      ]}
    >
      <View style={{ gap: 6 }}>
        {eyebrow ? <EditorialEyebrow>{eyebrow}</EditorialEyebrow> : null}
        <View
          style={{
            flexDirection: "row",
            flexWrap: "wrap",
            gap: 10,
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <View
            style={{
              flexDirection: "row",
              gap: 10,
              alignItems: "center",
              flex: 1,
              minWidth: 160,
            }}
          >
            {icon ? (
              <View
                aria-hidden
                accessibilityElementsHidden
                importantForAccessibility="no-hide-descendants"
                style={accountUI.iconBadge}
              >
                {icon}
              </View>
            ) : null}
            <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
              <Text accessibilityRole="header" style={accountUI.sectionTitle}>
                {title}
              </Text>
              {subtitle ? (
                <Text style={accountUI.caption}>{subtitle}</Text>
              ) : null}
            </View>
          </View>
          {trailing}
        </View>
      </View>
      {children}
    </View>
  );
}

export function InfoPair({
  label,
  value,
  mono = false,
}: {
  label: string;
  value: ReactNode;
  mono?: boolean;
}) {
  const { width, fontScale } = useWindowDimensions();
  const stacked = shouldStackCompactRow(width, fontScale);
  return (
    <View
      style={[
        accountUI.info,
        stacked ? { flexDirection: "column", gap: 4 } : null,
      ]}
    >
      <Text
        style={[
          accountUI.caption,
          stacked ? null : { flexShrink: 0, maxWidth: "46%" },
        ]}
      >
        {label}
      </Text>
      <Text
        style={[
          accountUI.body,
          stacked ? null : { flex: 1, minWidth: 0, textAlign: "right" },
          mono
            ? {
                fontFamily: amberCellar.fonts.mono,
                fontSize: 13,
                ...tabularNums,
              }
            : tabularNums,
        ]}
      >
        {value ?? "—"}
      </Text>
    </View>
  );
}

export function HistoryCard({
  href,
  title,
  eyebrow,
  badge,
  thumbnail,
  children,
}: {
  href: string;
  title: string;
  eyebrow?: string;
  badge: ReactNode;
  thumbnail?: ReactNode;
  children: ReactNode;
}) {
  return (
    <SurfaceLink href={href} style={accountUI.history}>
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 8,
          flexWrap: "wrap",
        }}
      >
        {eyebrow ? <Text style={accountUI.monoMeta}>{eyebrow}</Text> : <View />}
        {badge}
      </View>
      <View style={{ flexDirection: "row", gap: 12, alignItems: "center" }}>
        {thumbnail}
        <Text
          numberOfLines={2}
          style={[accountUI.sectionTitle, { flex: 1, fontSize: 15.5 }]}
        >
          {title}
        </Text>
        <ChevronRight
          size={18}
          color={amberCellar.colors.outline}
          {...decorativeIconAccessibility(Platform.OS)}
        />
      </View>
      {children}
    </SurfaceLink>
  );
}

export const accountUI = StyleSheet.create({
  panel: {
    padding: 18,
    gap: 16,
    backgroundColor: amberCellar.colors.surfaceLow,
    borderWidth: 1,
    borderColor: "#53443848",
    borderRadius: amberCellar.radii.lg,
    borderCurve: "continuous",
  },
  history: {
    padding: 16,
    gap: 12,
    backgroundColor: amberCellar.colors.surfaceLow,
    borderWidth: 1,
    borderColor: "#53443848",
    borderRadius: amberCellar.radii.lg,
    borderCurve: "continuous",
    marginBottom: 12,
  },
  iconBadge: {
    width: 34,
    height: 34,
    borderRadius: 10,
    borderCurve: "continuous",
    backgroundColor: amberCellar.colors.surfaceContainer,
    borderWidth: 1,
    borderColor: "#53443855",
    alignItems: "center",
    justifyContent: "center",
  },
  sectionTitle: {
    color: amberCellar.colors.onSurface,
    fontFamily: "NaviSansBold",
    fontSize: 16,
    lineHeight: 24,
  },
  body: {
    color: amberCellar.colors.onSurface,
    fontFamily: "NaviSansMedium",
    fontSize: 14,
    lineHeight: 22,
  },
  caption: {
    color: amberCellar.colors.outline,
    fontFamily: "NaviSans",
    fontSize: 12,
    lineHeight: 18,
  },
  monoMeta: {
    color: amberCellar.colors.outline,
    fontFamily: amberCellar.fonts.mono,
    fontSize: 11.5,
    lineHeight: 16,
    ...tabularNums,
  },
  price: {
    color: amberCellar.colors.onSurface,
    fontFamily: amberCellar.fonts.mono,
    fontWeight: "700",
    fontSize: 18,
    lineHeight: 26,
    ...tabularNums,
  },
  info: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 16,
  },
  divider: { height: 1, backgroundColor: "#53443840" },
  pill: {
    alignSelf: "flex-start",
    flexShrink: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: amberCellar.radii.pill,
    borderWidth: 1,
  },
  pillDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  pillText: {
    fontFamily: "NaviSansBold",
    fontSize: 11,
    lineHeight: 15,
    ...tabularNums,
  },
  mutedLink: {
    color: colors.muted,
    fontFamily: "NaviSansMedium",
    fontSize: 13,
    lineHeight: 20,
  },
});
