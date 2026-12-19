import * as ImagePicker from "expo-image-picker";
import { useState } from "react";
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Image } from "expo-image";
import { ImagePlus, Plus, X } from "lucide-react-native";
import { customFetch } from "@/apis/mutator";
import { type BoardUploadResponse } from "@/apis/generated/api";
import { amberCellar, tabularNums } from "@/constants/amber-cellar";
import { plainText, escapeHtml, textHtml } from "@/lib/content";
import { Message, useTask } from "./ui";

export function Editor({
  initial = "",
  onChange,
}: {
  initial?: string;
  onChange: (html: string) => void;
}) {
  const [text, setText] = useState(() => plainText(initial));
  const [images, setImages] = useState<string[]>(() =>
    [...initial.matchAll(/<img[^>]+src=["']([^"']+)["']/gi)].map(
      (match) => match[1],
    ),
  );
  const [focused, setFocused] = useState(false);
  const task = useTask();
  const update = (value: string, urls: string[]) =>
    onChange(
      textHtml(value) +
        urls
          .map((url) => `<img src="${escapeHtml(url)}" alt="첨부 이미지" />`)
          .join(""),
    );
  const pickImage = () =>
    void task.run(async () => {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        quality: 0.9,
      });
      if (result.canceled) return;
      const image = result.assets[0];
      if ((image.fileSize ?? 0) > 10 * 1024 * 1024)
        throw new Error("사진은 10MB 이하로 선택해 주세요.");
      const type = image.mimeType ?? "image/jpeg";
      if (!["image/jpeg", "image/png", "image/webp"].includes(type))
        throw new Error("JPEG, PNG, WebP 사진을 선택해 주세요.");
      const form = new FormData();
      const file =
        Platform.OS === "web"
          ? await (await fetch(image.uri)).blob()
          : {
              uri: image.uri,
              name: image.fileName ?? "photo.jpg",
              type,
            };
      form.append("file", file as Blob);
      const { data } = await customFetch<{ data: BoardUploadResponse }>(
        "/api/boards/uploads",
        { method: "POST", body: form },
      );
      if (!data.url) throw new Error("사진 업로드에 실패했습니다.");
      const next = [...images, data.url];
      setImages(next);
      update(text, next);
    });
  const canAttach = !task.pending && images.length < 5;
  return (
    <View style={editorStyles.root}>
      <View
        style={[
          editorStyles.editorCard,
          focused && editorStyles.editorCardFocused,
        ]}
      >
        <View style={editorStyles.toolbar}>
          <Text style={editorStyles.toolbarLabel}>내용</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="본문에 사진 추가"
            disabled={!canAttach}
            onPress={pickImage}
            style={({ pressed }) => [
              editorStyles.toolbarImageButton,
              !canAttach && editorStyles.disabled,
              pressed && editorStyles.pressed,
            ]}
          >
            <ImagePlus
              size={16}
              color={amberCellar.colors.secondary}
              strokeWidth={1.9}
            />
            <Text style={editorStyles.toolbarCount}>{images.length}/5</Text>
          </Pressable>
        </View>
        <TextInput
          testID="field-content"
          accessibilityLabel="내용"
          placeholder="위스키에 대한 테이스팅 노트나 자유로운 이야기를 들려주세요..."
          placeholderTextColor={amberCellar.colors.outline}
          multiline
          value={text}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onChangeText={(value) => {
            setText(value);
            update(value, images);
          }}
          selectionColor={amberCellar.colors.primary}
          underlineColorAndroid="transparent"
          style={[
            editorStyles.input,
            Platform.OS === "web" ? { outlineWidth: 0 } : null,
          ]}
        />
      </View>

      <View style={editorStyles.photoSection}>
        <View style={editorStyles.photoHeader}>
          <Text style={editorStyles.photoLabel}>
            사진 첨부{" "}
            <Text style={editorStyles.photoCount}>({images.length} / 5)</Text>
          </Text>
          <Text style={editorStyles.hint}>JPEG·PNG·WebP · 최대 10MB</Text>
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={editorStyles.photoStrip}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="사진 첨부"
            accessibilityState={{ disabled: !canAttach }}
            disabled={!canAttach}
            onPress={pickImage}
            style={({ pressed }) => [
              editorStyles.uploadTile,
              !canAttach && editorStyles.disabled,
              pressed && editorStyles.pressed,
            ]}
          >
            <Plus size={20} color={amberCellar.colors.secondary} />
            <Text style={editorStyles.uploadTileText}>사진 추가</Text>
          </Pressable>
          {images.map((url, index) => (
            <View key={url} style={editorStyles.thumbTile}>
              <Image
                source={{ uri: url }}
                accessibilityLabel={`첨부 이미지 ${index + 1}`}
                contentFit="cover"
                style={editorStyles.thumbImage}
              />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="이미지 삭제"
                onPress={() => {
                  const next = images.filter((v) => v !== url);
                  setImages(next);
                  update(text, next);
                }}
                style={({ pressed }) => [
                  editorStyles.removeThumb,
                  pressed && editorStyles.pressed,
                ]}
              >
                <X size={13} color={amberCellar.colors.onSurface} />
              </Pressable>
            </View>
          ))}
        </ScrollView>
      </View>
      <Message error={task.error} />
    </View>
  );
}

const editorStyles = StyleSheet.create({
  root: {
    gap: 18,
  },
  editorCard: {
    backgroundColor: amberCellar.colors.surfaceLow,
    borderRadius: 14,
    borderCurve: "continuous",
    borderWidth: 1,
    borderColor: amberCellar.colors.subtleBorder,
    overflow: "hidden",
  },
  editorCardFocused: {
    borderColor: "#d98a3cb3",
  },
  toolbar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: amberCellar.colors.surfaceContainer,
    borderBottomWidth: 1,
    borderBottomColor: amberCellar.colors.hairline,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  toolbarLabel: {
    fontFamily: amberCellar.fonts.medium,
    fontSize: 12.5,
    lineHeight: 18,
    color: amberCellar.colors.onSurfaceVariant,
  },
  toolbarImageButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    minHeight: 32,
    paddingHorizontal: 10,
    borderRadius: amberCellar.radii.sm,
    backgroundColor: amberCellar.colors.surfaceHigh,
  },
  toolbarCount: {
    fontFamily: amberCellar.fonts.mono,
    fontSize: 11,
    color: amberCellar.colors.secondary,
    ...tabularNums,
  },
  input: {
    minHeight: 210,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontFamily: amberCellar.fonts.body,
    fontSize: 15,
    lineHeight: 24,
    color: amberCellar.colors.onSurface,
    textAlignVertical: "top",
  },
  photoSection: {
    gap: 10,
  },
  photoHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  photoLabel: {
    fontFamily: amberCellar.fonts.medium,
    fontSize: 13,
    lineHeight: 18,
    color: amberCellar.colors.onSurfaceVariant,
  },
  photoCount: {
    fontFamily: amberCellar.fonts.mono,
    color: amberCellar.colors.secondary,
    ...tabularNums,
  },
  hint: {
    fontFamily: amberCellar.fonts.mono,
    fontSize: 11,
    lineHeight: 16,
    color: amberCellar.colors.outline,
    ...tabularNums,
  },
  photoStrip: {
    gap: 10,
    paddingBottom: 2,
  },
  uploadTile: {
    width: 76,
    height: 76,
    borderRadius: amberCellar.radii.md,
    borderCurve: "continuous",
    backgroundColor: amberCellar.colors.surfaceContainer,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: "#e0c29159",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
  },
  uploadTileText: {
    fontFamily: amberCellar.fonts.medium,
    fontSize: 11,
    lineHeight: 15,
    color: amberCellar.colors.secondary,
  },
  thumbTile: {
    width: 76,
    height: 76,
    borderRadius: amberCellar.radii.md,
    borderCurve: "continuous",
    overflow: "hidden",
    backgroundColor: amberCellar.colors.surfaceContainer,
    borderWidth: 1,
    borderColor: amberCellar.colors.subtleBorder,
  },
  thumbImage: {
    width: "100%",
    height: "100%",
  },
  removeThumb: {
    position: "absolute",
    top: 4,
    right: 4,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: "#0e0e0ed9",
    alignItems: "center",
    justifyContent: "center",
  },
  disabled: {
    opacity: 0.42,
  },
  pressed: {
    opacity: 0.72,
  },
});
