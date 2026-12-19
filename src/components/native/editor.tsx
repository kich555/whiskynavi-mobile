import * as ImagePicker from "expo-image-picker";
import { useState } from "react";
import { Platform, StyleSheet, Text, View } from "react-native";
import { ImagePlus } from "lucide-react-native";
import { customFetch } from "@/apis/mutator";
import { type BoardUploadResponse } from "@/apis/generated/api";
import { amberCellar, tabularNums } from "@/constants/amber-cellar";
import { plainText, escapeHtml, textHtml } from "@/lib/content";
import { Action, Field, Message, Photo, useTask } from "./ui";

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
  const task = useTask();
  const update = (value: string, urls: string[]) =>
    onChange(
      textHtml(value) +
        urls
          .map((url) => `<img src="${escapeHtml(url)}" alt="첨부 이미지" />`)
          .join(""),
    );
  return (
    <View style={editorStyles.root}>
      <View style={editorStyles.surface}>
        <Field
          label="내용"
          placeholder="위스키 테이스팅 노트나 이야기를 자유롭게 작성해 주세요"
          multiline
          value={text}
          style={editorStyles.input}
          onChangeText={(value) => {
            setText(value);
            update(value, images);
          }}
        />
      </View>
      {images.length > 0 ? (
        <View style={editorStyles.attachments}>
          {images.map((url, index) => (
            <View key={url} style={editorStyles.attachmentCard}>
              <View style={editorStyles.photoFrame}>
                <Photo
                  uri={url}
                  label="첨부 이미지"
                  backgroundColor={amberCellar.colors.surface}
                />
              </View>
              <View style={editorStyles.attachmentBar}>
                <Text style={editorStyles.attachmentIndex}>
                  IMAGE {index + 1} / {images.length}
                </Text>
                <Action
                  secondary
                  size="compact"
                  title="이미지 삭제"
                  onPress={() => {
                    const next = images.filter((v) => v !== url);
                    setImages(next);
                    update(text, next);
                  }}
                />
              </View>
            </View>
          ))}
        </View>
      ) : null}
      <View style={editorStyles.uploadFooter}>
        <Action
          secondary
          title="사진 첨부"
          leading={
            <ImagePlus
              size={18}
              color={amberCellar.colors.secondary}
              strokeWidth={1.9}
            />
          }
          disabled={task.pending || images.length >= 5}
          onPress={() =>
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
            })
          }
        />
        <Text style={editorStyles.hint}>
          최대 5장 ({images.length}/5) · JPEG, PNG, WebP · 각 10MB 이하
        </Text>
      </View>
      <Message error={task.error} />
    </View>
  );
}

const editorStyles = StyleSheet.create({
  root: {
    gap: 16,
  },
  surface: {
    backgroundColor: amberCellar.colors.surface,
    borderRadius: amberCellar.radii.lg,
    borderCurve: "continuous",
    borderWidth: 1,
    borderColor: amberCellar.colors.subtleBorder,
    padding: 14,
  },
  input: {
    minHeight: 180,
    lineHeight: 24,
  },
  attachments: {
    gap: 12,
  },
  attachmentCard: {
    backgroundColor: amberCellar.colors.surface,
    borderRadius: amberCellar.radii.md,
    borderCurve: "continuous",
    borderWidth: 1,
    borderColor: amberCellar.colors.subtleBorder,
    overflow: "hidden",
    padding: 12,
    gap: 10,
  },
  photoFrame: {
    borderRadius: amberCellar.radii.sm,
    borderCurve: "continuous",
    overflow: "hidden",
  },
  attachmentBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  attachmentIndex: {
    fontFamily: amberCellar.fonts.mono,
    fontSize: 11,
    letterSpacing: 0.8,
    color: amberCellar.colors.outline,
    ...tabularNums,
  },
  uploadFooter: {
    gap: 8,
  },
  hint: {
    fontFamily: amberCellar.fonts.mono,
    fontSize: 11,
    lineHeight: 16,
    color: amberCellar.colors.outline,
    textAlign: "center",
    ...tabularNums,
  },
});
