import { useRef, useState, type ComponentRef } from "react";
import { Image } from "expo-image";
import {
  Platform,
  Pressable,
  Text,
  TextInput,
  View,
  StyleSheet,
} from "react-native";
import {
  Action,
  Field,
  Heading,
  Label,
  Sheet,
  colors,
  styles,
} from "@/components/native/ui";
import { RichContent } from "@/components/native/rich-content";
import { textHtml } from "@/lib/content";
import {
  FLAVORS,
  NOTE_LABELS,
  type Draft,
  type Flavor,
  type Note,
  type NoteKey,
} from "./model";
import { flavorImages } from "./assets";
import {
  mentionAtCursor,
  replaceFlavorMentions,
  searchFlavors,
} from "./flavor-mentions";
import { canEditNoteText, noteKeys } from "./policy";

export function FlavorChip({
  id,
  onRemove,
}: {
  id: string;
  onRemove?: () => void;
}) {
  const flavor = FLAVORS.find((f) => f.id === id);
  if (!flavor) return null;
  return (
    <Pressable
      accessibilityRole={onRemove ? "button" : undefined}
      accessibilityLabel={`${flavor.label}${onRemove ? " 선택 해제" : ""}`}
      onPress={onRemove}
      disabled={!onRemove}
      style={ui.chip}
    >
      <Image
        source={flavorImages[id]}
        style={{ width: 28, height: 28 }}
        contentFit="contain"
      />
      <Text style={styles.text}>
        {flavor.label}
        {onRemove ? " ×" : ""}
      </Text>
    </Pressable>
  );
}
export function NoteEditor({
  name,
  note,
  onChange,
  disabled,
}: {
  name: NoteKey;
  note: Note;
  onChange: (n: Note) => void;
  disabled: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [cursor, setCursor] = useState(note.text.length);
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);
  const [selection, setSelection] = useState<{ start: number; end: number }>();
  const textEditable = canEditNoteText(note);
  const mention = mentionAtCursor(note.text.slice(0, cursor), cursor);
  const suggestions = mention ? searchFlavors(mention.query) : [];
  function complete(f: Flavor) {
    if (!mention || disabled || !textEditable) return;
    const text =
      note.text.slice(0, mention.from) +
      `@${f.label} ` +
      note.text.slice(mention.to);
    onChange({
      ...note,
      text,
      html: textHtml(text),
      flavors: [...new Set([...note.flavors, f.id])],
    });
    const nextCursor = mention.from + f.label.length + 2;
    setCursor(nextCursor);
    setSelection({ start: nextCursor, end: nextCursor });
    inputRef.current?.focus();
  }
  return (
    <View style={ui.panel}>
      <Heading>
        {NOTE_LABELS[name]}
        {name === "overall" ? "" : " · 선택"}
      </Heading>
      <Field
        label={`${NOTE_LABELS[name]} 점수 (0–100)`}
        keyboardType="decimal-pad"
        value={note.score}
        editable={!disabled}
        maxLength={5}
        onChangeText={(score) => onChange({ ...note, score })}
      />
      {textEditable ? (
        <Field
          label={`${NOTE_LABELS[name]} 내용`}
          inputRef={inputRef}
          selection={selection}
          value={note.text}
          multiline
          editable={!disabled}
          maxLength={200000}
          placeholder="느낀 향과 맛을 기록하세요. @로 플레이버를 찾아보세요."
          onSelectionChange={(e) => setCursor(e.nativeEvent.selection.end)}
          onKeyPress={(event) => {
            if (Platform.OS !== "web") return;
            const native = event.nativeEvent as typeof event.nativeEvent & {
              isComposing?: boolean;
              keyCode?: number;
            };
            if (
              native.key === "Enter" &&
              !native.isComposing &&
              native.keyCode !== 229 &&
              suggestions[0]
            ) {
              event.preventDefault();
              complete(suggestions[0]);
            }
          }}
          onChangeText={(text) => {
            if (disabled || !textEditable) return;
            setSelection(undefined);
            // Native multiline keyboards insert a newline; use it to accept an active mention.
            if (
              Platform.OS !== "web" &&
              text ===
                note.text.slice(0, cursor) + "\n" + note.text.slice(cursor) &&
              suggestions[0]
            ) {
              complete(suggestions[0]);
              return;
            }
            const delta = text.length - note.text.length;
            setCursor(Math.max(0, Math.min(text.length, cursor + delta)));
            onChange({ ...note, text, html: textHtml(text) });
          }}
        />
      ) : (
        <>
          <Label muted>
            이미지와 서식이 있는 본문은 원문을 보존합니다. 본문은 웹에서
            수정하고, 점수와 플레이버는 여기서 변경할 수 있어요.
          </Label>
          <RichContent html={note.html} />
        </>
      )}
      {suggestions.length && !disabled && textEditable ? (
        <View accessibilityLabel="추천 플레이버" style={{ gap: 4 }}>
          {suggestions.map((f) => (
            <Action
              key={f.id}
              secondary
              title={`@${f.label} 추가`}
              onPress={() => complete(f)}
            />
          ))}
        </View>
      ) : null}
      <View style={ui.wrap}>
        {note.flavors.map((id) => (
          <FlavorChip
            key={id}
            id={id}
            onRemove={
              disabled
                ? undefined
                : () =>
                    onChange({
                      ...note,
                      flavors: note.flavors.filter((v) => v !== id),
                    })
            }
          />
        ))}
      </View>
      <Action
        secondary
        title={`${NOTE_LABELS[name]} 플레이버 선택`}
        disabled={disabled}
        onPress={() => setOpen(true)}
      />
      <Sheet
        visible={open}
        title={`${NOTE_LABELS[name]} 플레이버`}
        onDismiss={() => setOpen(false)}
      >
        <Field label="플레이버 검색" value={search} onChangeText={setSearch} />
        <View style={ui.wrap}>
          {searchFlavors(search, FLAVORS.length).map((f) => (
            <Pressable
              key={f.id}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: note.flavors.includes(f.id) }}
              aria-checked={note.flavors.includes(f.id)}
              accessibilityLabel={f.label}
              disabled={disabled}
              style={[
                ui.flavor,
                note.flavors.includes(f.id) && { borderColor: colors.text },
              ]}
              onPress={() =>
                onChange({
                  ...note,
                  flavors: note.flavors.includes(f.id)
                    ? note.flavors.filter((id) => id !== f.id)
                    : [...note.flavors, f.id],
                })
              }
            >
              <Image
                source={flavorImages[f.id]}
                contentFit="contain"
                style={{ width: 52, height: 52 }}
              />
              <Text
                style={[styles.text, { textAlign: "center", fontSize: 14 }]}
              >
                {f.label}
              </Text>
            </Pressable>
          ))}
        </View>
        <Action title="선택 완료" onPress={() => setOpen(false)} />
      </Sheet>
    </View>
  );
}
export function ReviewDisplay({ draft }: { draft: Draft }) {
  return (
    <View style={{ gap: 16 }}>
      {noteKeys.map((key) => {
        const n = draft[key];
        if (!n.score && !n.text && !n.html && !n.flavors.length) return null;
        const mentioned: string[] = [];
        const text = replaceFlavorMentions(n.text, (f) => {
          mentioned.push(f.id);
          return f.label;
        });
        return (
          <View key={key} style={ui.panel}>
            <Heading>
              {NOTE_LABELS[key]}
              {n.score ? ` · ${n.score}점` : ""}
            </Heading>
            {mentioned.length && canEditNoteText(n) ? (
              <Label>{text}</Label>
            ) : (
              <RichContent html={n.html || textHtml(n.text)} />
            )}
            <View style={ui.wrap}>
              {[...new Set([...n.flavors, ...mentioned])].map((id) => (
                <FlavorChip key={id} id={id} />
              ))}
            </View>
          </View>
        );
      })}
    </View>
  );
}
export const ui = StyleSheet.create({
  panel: {
    padding: 16,
    gap: 14,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 16,
    backgroundColor: colors.surface,
  },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    minHeight: 44,
    flexDirection: "row",
    gap: 6,
    alignItems: "center",
    padding: 6,
    borderRadius: 12,
    backgroundColor: colors.surface,
  },
  flavor: {
    width: 88,
    minHeight: 96,
    padding: 8,
    alignItems: "center",
    gap: 6,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 12,
  },
});
