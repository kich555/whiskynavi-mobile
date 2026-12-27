export const LARGE_FONT_SCALE = 1.3;
export const COMPACT_WIDTH = 360;
export const NARROW_WIDTH = 340;
export const MAX_CONTENT_WIDTH = 760;

export function isLargeFontScale(fontScale: number): boolean {
  return fontScale > LARGE_FONT_SCALE;
}

export function shouldStackCompactRow(
  width: number,
  fontScale: number,
): boolean {
  return (
    isLargeFontScale(fontScale) || (width < NARROW_WIDTH && fontScale >= 1.15)
  );
}

/**
 * Estimates whether a 2-column horizontal button row can keep its longest label
 * on a single readable line across Android (where adjustsFontSizeToFit is a no-op)
 * and iOS without wrapping or truncating.
 */
export function shouldStackActionRow({
  width,
  fontScale,
  maxLabelChars = 6,
  gap = 10,
  containerPadding = 32,
  hasIcon = false,
  compact = false,
}: {
  width: number;
  fontScale: number;
  maxLabelChars?: number;
  gap?: number;
  containerPadding?: number;
  hasIcon?: boolean;
  compact?: boolean;
}): boolean {
  if (isLargeFontScale(fontScale)) return true;

  const effectiveWidth = Math.min(width, MAX_CONTENT_WIDTH);
  const buttonWidth = (effectiveWidth - containerPadding - gap) / 2;
  const horizontalChrome = (compact ? 22 : 26) + (hasIcon ? 26 : 0);
  const availableTextWidth = buttonWidth - horizontalChrome;

  // Measured NaviSansBold Korean glyph width (~13.2dp at 15sp, ~12.3dp at 14sp)
  // plus a small buffer so Android never truncates mid-word.
  const perCharDp = compact ? 12.6 : 13.5;
  const estimatedTextWidth = maxLabelChars * perCharDp * fontScale;
  return estimatedTextWidth > availableTextWidth;
}
