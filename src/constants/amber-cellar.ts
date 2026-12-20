import { Platform, type TextStyle } from "react-native";

/**
 * WHISKYNAVI Amber Cellar Design System Tokens
 *
 * Monochrome Noir (#131313) × Caramel Amber (#D98A3C / #FFB877) × Champagne Gold (#E0C291)
 * Aligned 1:1 with Stitch design system asset `WHISKYNAVI Amber Cellar`.
 */
export const amberCellar = {
  colors: {
    // Surface tonal hierarchy (Monochrome Noir — zero blue-slate tint)
    surfaceLowest: "#0e0e0e",
    surface: "#131313",
    surfaceDim: "#131313",
    surfaceLow: "#1c1b1b",
    surfaceContainer: "#201f1f",
    surfaceHigh: "#2a2a2a",
    surfaceHighest: "#353534",
    surfaceBright: "#393939",

    // Brand accents
    primary: "#ffb877",
    primaryContainer: "#d98a3c",
    onPrimary: "#4c2700",
    onPrimaryContainer: "#1e1002",

    secondary: "#e0c291",
    secondaryBright: "#e6c896",
    secondaryContainer: "#58441d",
    onSecondary: "#3f2d08",
    onSecondaryContainer: "#ceb181",

    tertiary: "#62d5f0",
    tertiaryContainer: "#27aac4",
    onTertiary: "#003640",

    // Ink & Outlines
    onSurface: "#e5e2e1",
    onSurfaceVariant: "#d8c3b2",
    outline: "#a08d7e",
    outlineVariant: "#534438",
    hairline: "#53443855",
    subtleBorder: "#53443866",

    // Semantic
    error: "#ffb4ab",
    errorContainer: "#93000a",
    onError: "#690005",
  },
  radii: {
    sm: 8,
    md: 12,
    lg: 16,
    xl: 20,
    sheet: 28,
    pill: 9999,
  },
  spacing: {
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 24,
    xxl: 32,
  },
  fonts: {
    display:
      Platform.OS === "ios"
        ? "Georgia"
        : Platform.OS === "web"
          ? "'Playfair Display', Georgia, serif"
          : "serif",
    body: "NaviSans",
    medium: "NaviSansMedium",
    bold: "NaviSansBold",
    mono:
      Platform.OS === "ios"
        ? "Menlo"
        : Platform.OS === "web"
          ? "'Red Hat Mono', ui-monospace, monospace"
          : "monospace",
  },
} as const;

export const tabularNums: TextStyle = {
  fontVariant: ["tabular-nums"],
};
