import { parseDocument, DomUtils } from "htmlparser2";
import { useMemo, type ReactNode } from "react";
import {
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { amberCellar, tabularNums } from "@/constants/amber-cellar";
import { isLargeFontScale, MAX_CONTENT_WIDTH } from "@/lib/responsive";

type Node = ReturnType<typeof parseDocument>["children"][number];
type RenderContext = {
  width: number;
  fontScale: number;
  cellWidth?: number;
};

function countTableColumns(tableNode: Node): number {
  let maxCols = 0;
  const walk = (node: Node) => {
    if (!("name" in node) || !("children" in node)) return;
    if (node.name === "tr") {
      const cols = node.children.filter(
        (c) => "name" in c && (c.name === "th" || c.name === "td"),
      ).length;
      if (cols > maxCols) maxCols = cols;
      return;
    }
    if (
      node.name === "table" ||
      node.name === "thead" ||
      node.name === "tbody" ||
      node.name === "tfoot"
    ) {
      for (const child of node.children) walk(child);
    }
  };
  walk(tableNode);
  return maxCols;
}

function getTableCellWidth(
  cols: number,
  width: number,
  fontScale: number,
): number {
  if (cols <= 2 && !isLargeFontScale(fontScale)) {
    return Math.max(
      120,
      Math.floor((Math.min(width, MAX_CONTENT_WIDTH) - 42) / 2),
    );
  }
  return Math.max(140, Math.min(180, Math.floor((width - 42) / 2)));
}

function inline(n: Node, i: number): ReactNode {
  if (n.type === "text") return n.data.replace(/[\t\r\n ]+/g, " ");
  if (!("name" in n) || !("children" in n)) return null;
  if (n.name === "br") return "\n";
  if (n.name === "a") {
    const href = n.attribs.href ?? "";
    return (
      <Text
        key={i}
        accessibilityRole="link"
        style={css.link}
        onPress={() => {
          if (/^https?:\/\//.test(href))
            void Linking.openURL(href).catch(() => undefined);
        }}
      >
        {n.children.map(inline)}
      </Text>
    );
  }
  return (
    <Text
      key={i}
      style={[
        ["b", "strong"].includes(n.name) ? css.bold : null,
        ["i", "em"].includes(n.name) ? css.italic : null,
      ]}
    >
      {n.children.map(inline)}
    </Text>
  );
}

function renderQuoteChild(n: Node, i: number): ReactNode {
  if (n.type === "text")
    return n.data.trim() ? (
      <Text key={i} selectable style={css.quoteText}>
        {n.data}
      </Text>
    ) : null;
  if (
    !("name" in n) ||
    !("children" in n) ||
    ["script", "iframe", "style", "img"].includes(n.name)
  )
    return null;
  return (
    <Text key={i} selectable style={css.quoteText}>
      {n.children.map(inline)}
    </Text>
  );
}

function render(n: Node, i: number, ctx: RenderContext): ReactNode {
  if (n.type === "text")
    return n.data.trim() ? (
      <Text key={i} selectable style={css.text}>
        {n.data}
      </Text>
    ) : null;
  if (
    !("name" in n) ||
    !("children" in n) ||
    ["script", "iframe", "style", "img"].includes(n.name)
  )
    return null;
  if (n.name === "table") {
    const cols = countTableColumns(n);
    const cellWidth = getTableCellWidth(cols, ctx.width, ctx.fontScale);
    const tableCtx = { ...ctx, cellWidth };
    return (
      <ScrollView
        key={i}
        horizontal
        showsHorizontalScrollIndicator
        accessibilityLabel="표, 가로로 스크롤할 수 있습니다"
        style={css.tableScroll}
      >
        <View style={css.table}>
          {n.children.map((child, idx) => render(child, idx, tableCtx))}
        </View>
      </ScrollView>
    );
  }
  if (n.name === "thead" || n.name === "tbody" || n.name === "tfoot")
    return (
      <View key={i}>
        {n.children.map((child, idx) => render(child, idx, ctx))}
      </View>
    );
  if (n.name === "tr")
    return (
      <View key={i} style={css.tableRow}>
        {n.children
          .filter((c) => "name" in c && ["th", "td"].includes(c.name))
          .map((c, j) => {
            const isHeader = "name" in c && c.name === "th";
            return (
              <View
                key={j}
                style={[
                  css.cell,
                  ctx.cellWidth != null && { width: ctx.cellWidth },
                  isHeader && css.headerCell,
                ]}
              >
                <Text
                  selectable
                  style={[css.cellText, isHeader && css.headerCellText]}
                >
                  {"children" in c
                    ? c.children.map(inline)
                    : DomUtils.textContent(c)}
                </Text>
              </View>
            );
          })}
      </View>
    );
  if (n.name === "ol" || n.name === "ul")
    return (
      <View key={i} style={css.list}>
        {n.children
          .filter((c) => "name" in c && c.name === "li")
          .map((c, j) => (
            <View key={j} style={css.listRow}>
              <Text style={css.listMarker}>
                {n.name === "ol" ? `${j + 1}.` : "•"}
              </Text>
              <View style={css.flex}>
                {"children" in c
                  ? c.children.map((child, idx) => render(child, idx, ctx))
                  : null}
              </View>
            </View>
          ))}
      </View>
    );
  if (n.name === "blockquote")
    return (
      <View key={i} style={css.quote}>
        {n.children.map(renderQuoteChild)}
      </View>
    );
  if (n.name === "hr") return <View key={i} style={css.rule} />;
  if (/^h[1-6]$/.test(n.name))
    return (
      <Text
        key={i}
        selectable
        accessibilityRole="header"
        style={css.subheading}
      >
        {n.children.map(inline)}
      </Text>
    );
  return (
    <Text key={i} selectable style={css.text}>
      {n.children.map(inline)}
    </Text>
  );
}

export function StoryMarkup({ html }: { html: string }) {
  const { width, fontScale } = useWindowDimensions();
  const nodes = useMemo(() => parseDocument(html).children, [html]);
  const ctx = useMemo(() => ({ width, fontScale }), [width, fontScale]);
  return <View>{nodes.map((node, idx) => render(node, idx, ctx))}</View>;
}

const css = StyleSheet.create({
  text: {
    fontFamily: amberCellar.fonts.body,
    fontSize: 16,
    lineHeight: 29,
    color: "#e5e2e1eb",
    marginVertical: 7,
  },
  subheading: {
    fontFamily: amberCellar.fonts.bold,
    fontSize: 19,
    lineHeight: 28,
    color: amberCellar.colors.secondary,
    marginTop: 22,
    marginBottom: 8,
  },
  bold: {
    fontFamily: amberCellar.fonts.bold,
    fontWeight: "700",
    color: amberCellar.colors.onSurface,
  },
  italic: {
    fontStyle: "italic",
    color: amberCellar.colors.onSurfaceVariant,
  },
  link: {
    color: amberCellar.colors.primary,
    textDecorationLine: "underline",
  },
  tableScroll: {
    marginVertical: 14,
  },
  table: {
    backgroundColor: amberCellar.colors.surfaceLow,
    borderRadius: amberCellar.radii.md,
    borderCurve: "continuous",
    borderWidth: 1,
    borderColor: amberCellar.colors.hairline,
    overflow: "hidden",
  },
  tableRow: {
    flexDirection: "row",
  },
  cell: {
    width: 180,
    padding: 12,
    borderRightWidth: 1,
    borderBottomWidth: 1,
    borderColor: "#53443840",
  },
  headerCell: {
    backgroundColor: amberCellar.colors.surfaceContainer,
  },
  cellText: {
    fontFamily: amberCellar.fonts.body,
    fontSize: 14,
    lineHeight: 22,
    color: amberCellar.colors.onSurface,
  },
  headerCellText: {
    fontFamily: amberCellar.fonts.bold,
    color: amberCellar.colors.secondary,
  },
  flex: { flex: 1, minWidth: 0 },
  list: {
    gap: 8,
    paddingLeft: 6,
    marginVertical: 8,
  },
  listRow: {
    flexDirection: "row",
    gap: 10,
  },
  listMarker: {
    fontFamily: amberCellar.fonts.mono,
    fontSize: 14,
    lineHeight: 29,
    color: amberCellar.colors.primaryContainer,
    marginTop: 7,
    ...tabularNums,
  },
  quote: {
    paddingVertical: 14,
    paddingHorizontal: 16,
    marginVertical: 12,
    backgroundColor: amberCellar.colors.surfaceLow,
    borderLeftWidth: 3,
    borderLeftColor: amberCellar.colors.primaryContainer,
    borderTopRightRadius: amberCellar.radii.md,
    borderBottomRightRadius: amberCellar.radii.md,
    borderCurve: "continuous",
    gap: 6,
  },
  quoteText: {
    fontFamily: amberCellar.fonts.display,
    fontStyle: "italic",
    fontSize: 16.5,
    lineHeight: 27,
    color: amberCellar.colors.onSurface,
  },
  rule: {
    height: 1,
    backgroundColor: amberCellar.colors.hairline,
    marginVertical: 22,
  },
});
