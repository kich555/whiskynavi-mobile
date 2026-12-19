import { parseDocument, DomUtils } from "htmlparser2";
import { useMemo, type ReactNode } from "react";
import { Linking, StyleSheet, Text, View } from "react-native";
import { amberCellar, tabularNums } from "@/constants/amber-cellar";
import {
  containsRichBlock,
  editorEmptyLines,
  type RichNode,
} from "@/lib/rich-content";
import { go, Photo, styles } from "./ui";

const hidden = new Set([
  "script",
  "style",
  "iframe",
  "object",
  "embed",
  "form",
  "input",
]);

function openLink(href: string) {
  if (/^\/(?!\/)/.test(href)) go(href);
  else if (/^https?:\/\//.test(href)) void Linking.openURL(href);
}

function inline(node: RichNode, key: number): ReactNode {
  if (node.type === "text") return node.data.replace(/[\t\r\n ]+/g, " ");
  if (!("name" in node) || !("children" in node) || hidden.has(node.name))
    return null;
  if (node.name === "br") return "\n";
  if (node.name === "a")
    return (
      <Text
        key={key}
        accessibilityRole="link"
        style={richStyles.link}
        onPress={() => openLink(node.attribs.href ?? "")}
      >
        {node.children.map(inline)}
      </Text>
    );
  return (
    <Text
      key={key}
      style={[
        ["strong", "b"].includes(node.name) ? richStyles.bold : null,
        ["em", "i"].includes(node.name) ? richStyles.italic : null,
        node.name === "u" ? richStyles.underline : null,
        ["s", "del"].includes(node.name) ? richStyles.strike : null,
        node.name === "code" ? richStyles.inlineCode : null,
      ]}
    >
      {node.children.map(inline)}
    </Text>
  );
}

function renderNode(node: RichNode, key: number): ReactNode {
  if (node.type === "text")
    return node.data.trim() ? (
      <Text key={key} selectable style={styles.text}>
        {node.data}
      </Text>
    ) : null;
  if (!("name" in node) || !("children" in node) || hidden.has(node.name))
    return null;
  if (node.name === "img")
    return /^https:\/\//.test(node.attribs.src ?? "") ? (
      <View key={key} style={richStyles.imageFrame}>
        <Photo
          uri={node.attribs.src}
          label={node.attribs.alt || "본문 이미지"}
          backgroundColor={amberCellar.colors.surfaceContainer}
        />
      </View>
    ) : null;
  const blank = editorEmptyLines(node);
  if (blank != null || node.name === "br")
    return (
      <Text
        key={key}
        testID="rich-empty-line"
        accessible={false}
        style={styles.text}
      >
        {"\n".repeat(Math.max(0, (blank ?? 1) - 1)) + "\u00a0"}
      </Text>
    );
  if (node.name === "pre")
    return (
      <Text key={key} selectable style={richStyles.codeBlock}>
        {DomUtils.textContent(node)}
      </Text>
    );
  if (node.name === "hr") return <View key={key} style={richStyles.hr} />;
  if (node.name === "ul" || node.name === "ol") {
    let index = 0;
    return (
      <View key={key} style={richStyles.list}>
        {node.children.map((child, i) =>
          "name" in child && child.name === "li" ? (
            <View key={i} style={richStyles.listItem}>
              <Text style={richStyles.listMarker}>
                {node.name === "ol" ? `${++index}.` : "•"}
              </Text>
              <View style={richStyles.listBody}>{renderNode(child, i)}</View>
            </View>
          ) : (
            renderNode(child, i)
          ),
        )}
      </View>
    );
  }
  if (
    containsRichBlock(node.children) ||
    ["ul", "ol", "blockquote"].includes(node.name)
  )
    return (
      <View
        key={key}
        style={
          node.name === "blockquote"
            ? richStyles.blockquote
            : node.name === "ul" || node.name === "ol"
              ? richStyles.nestedList
              : undefined
        }
      >
        {node.children.map(renderNode)}
      </View>
    );
  return (
    <Text
      key={key}
      selectable
      accessibilityRole={/^h[1-6]$/.test(node.name) ? "header" : undefined}
      style={[
        styles.text,
        /^h[1-6]$/.test(node.name)
          ? {
              fontFamily: amberCellar.fonts.bold,
              color:
                node.name === "h1" || node.name === "h2"
                  ? amberCellar.colors.onSurface
                  : amberCellar.colors.secondary,
              fontSize: node.name === "h1" ? 22 : node.name === "h2" ? 19 : 17,
              lineHeight: node.name === "h1" ? 30 : 26,
              marginTop: 14,
              marginBottom: 6,
            }
          : null,
      ]}
    >
      {node.children.map(inline)}
    </Text>
  );
}

export function RichContent({ html }: { html?: string }) {
  const nodes = useMemo(
    () => parseDocument(html ?? "", { decodeEntities: true }).children,
    [html],
  );
  return <View testID="rich-content">{nodes.map(renderNode)}</View>;
}

const richStyles = StyleSheet.create({
  link: {
    color: amberCellar.colors.primary,
    textDecorationLine: "underline",
  },
  bold: {
    fontFamily: amberCellar.fonts.bold,
    fontWeight: "700",
    color: amberCellar.colors.onSurface,
  },
  italic: { fontStyle: "italic" },
  underline: { textDecorationLine: "underline" },
  strike: { textDecorationLine: "line-through" },
  inlineCode: {
    fontFamily: amberCellar.fonts.mono,
    fontSize: 13,
    color: amberCellar.colors.secondary,
    backgroundColor: amberCellar.colors.surfaceContainer,
  },
  imageFrame: {
    borderRadius: amberCellar.radii.md,
    borderCurve: "continuous",
    overflow: "hidden",
    marginVertical: 8,
    borderWidth: 1,
    borderColor: "#53443840",
  },
  codeBlock: {
    fontFamily: amberCellar.fonts.mono,
    fontSize: 13,
    lineHeight: 20,
    color: amberCellar.colors.secondary,
    padding: 14,
    marginVertical: 8,
    backgroundColor: amberCellar.colors.surfaceLowest,
    borderRadius: amberCellar.radii.md,
    borderCurve: "continuous",
    borderWidth: 1,
    borderColor: amberCellar.colors.hairline,
    overflow: "hidden",
  },
  hr: {
    height: 1,
    backgroundColor: amberCellar.colors.hairline,
    marginVertical: 14,
  },
  list: {
    marginVertical: 4,
    gap: 4,
  },
  nestedList: {
    paddingLeft: 16,
  },
  listItem: {
    flexDirection: "row",
    gap: 8,
    paddingLeft: 6,
  },
  listMarker: {
    fontFamily: amberCellar.fonts.mono,
    fontSize: 13,
    lineHeight: 22,
    color: amberCellar.colors.primaryContainer,
    ...tabularNums,
  },
  listBody: { flex: 1 },
  blockquote: {
    borderLeftWidth: 3,
    borderLeftColor: amberCellar.colors.primaryContainer,
    backgroundColor: amberCellar.colors.surfaceContainer,
    borderTopRightRadius: amberCellar.radii.md,
    borderBottomRightRadius: amberCellar.radii.md,
    borderCurve: "continuous",
    paddingVertical: 10,
    paddingHorizontal: 14,
    marginVertical: 8,
  },
});
