import * as DocumentPicker from "expo-document-picker";
import * as ImagePicker from "expo-image-picker";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ActionSheetIOS,
  Alert,
  Keyboard,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Image } from "expo-image";
import {
  Camera,
  FolderOpen,
  Image as ImageIcon,
  ImagePlus,
  X,
} from "lucide-react-native";
import { customFetch } from "@/apis/mutator";
import { type BoardUploadResponse } from "@/apis/generated/api";
import { amberCellar, tabularNums } from "@/constants/amber-cellar";
import { plainText, escapeHtml, textHtml } from "@/lib/content";
import {
  capAssetsToRemainingSlots,
  MAX_ATTACHED_IMAGES,
  normalizeDocumentPickerAsset,
  normalizeImagePickerAsset,
  SUPPORTED_IMAGE_MIME_TYPES,
  validateImageAsset,
  type PickedImageAsset,
} from "@/lib/image-attachment";
import { Message, Sheet, SheetOptionRow, useTask } from "./ui";

type AttachmentSource = "camera" | "library" | "file";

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
  const [sourceSheetOpen, setSourceSheetOpen] = useState(false);
  const pendingSourceRef = useRef<AttachmentSource | null>(null);
  const textRef = useRef(text);
  const imagesRef = useRef(images);
  const onChangeRef = useRef(onChange);
  useEffect(() => {
    textRef.current = text;
  }, [text]);
  useEffect(() => {
    imagesRef.current = images;
  }, [images]);
  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  const task = useTask();

  const emitHtml = useCallback((value: string, urls: string[]) => {
    onChangeRef.current(
      textHtml(value) +
        urls
          .map((url) => `<img src="${escapeHtml(url)}" alt="첨부 이미지" />`)
          .join(""),
    );
  }, []);

  const uploadAssets = useCallback(
    async (rawAssets: PickedImageAsset[]) => {
      const candidates = capAssetsToRemainingSlots(
        rawAssets,
        imagesRef.current.length,
        MAX_ATTACHED_IMAGES,
      );
      if (candidates.length === 0) {
        if (rawAssets.length > 0) {
          throw new Error(
            `사진은 최대 ${MAX_ATTACHED_IMAGES}장까지 첨부할 수 있습니다.`,
          );
        }
        return;
      }

      let nextImages = [...imagesRef.current];
      for (const asset of candidates) {
        const remaining = MAX_ATTACHED_IMAGES - nextImages.length;
        const validation = validateImageAsset(asset, remaining);
        if (!validation.ok) {
          throw new Error(validation.error);
        }

        const form = new FormData();
        const file =
          Platform.OS === "web"
            ? await (await fetch(asset.uri)).blob()
            : {
                uri: asset.uri,
                name: validation.fileName,
                type: validation.mimeType,
              };
        form.append("file", file as Blob);

        const { data } = await customFetch<{ data: BoardUploadResponse }>(
          "/api/boards/uploads",
          { method: "POST", body: form },
        );
        if (!data.url) throw new Error("사진 업로드에 실패했습니다.");
        nextImages = [...nextImages, data.url];
        imagesRef.current = nextImages;
        setImages(nextImages);
        emitHtml(textRef.current, nextImages);
      }
    },
    [emitHtml],
  );

  const launchSource = useCallback(
    (source: AttachmentSource) =>
      void task.run(async () => {
        const remainingSlots = Math.max(
          0,
          MAX_ATTACHED_IMAGES - imagesRef.current.length,
        );
        if (remainingSlots <= 0) {
          throw new Error(
            `사진은 최대 ${MAX_ATTACHED_IMAGES}장까지 첨부할 수 있습니다.`,
          );
        }

        if (source === "camera") {
          const permission = await ImagePicker.requestCameraPermissionsAsync();
          if (!permission.granted) {
            if (permission.canAskAgain === false && Platform.OS !== "web") {
              Alert.alert(
                "카메라 권한 필요",
                "사진을 촬영하려면 기기 설정에서 카메라 접근 권한을 허용해 주세요.",
                [
                  { text: "닫기", style: "cancel" },
                  {
                    text: "설정 열기",
                    onPress: () => void Linking.openSettings(),
                  },
                ],
              );
              throw new Error(
                "카메라 접근 권한이 거부되었습니다. 기기 설정에서 카메라 권한을 허용해 주세요.",
              );
            }
            throw new Error("카메라 접근 권한이 필요합니다.");
          }

          let result: ImagePicker.ImagePickerResult;
          try {
            result = await ImagePicker.launchCameraAsync({
              mediaTypes: ["images"],
              quality: 0.9,
            });
          } catch {
            throw new Error("이 기기에서는 카메라를 사용할 수 없습니다.");
          }
          if (result.canceled || !result.assets?.length) return;
          await uploadAssets(result.assets.map(normalizeImagePickerAsset));
          return;
        }

        if (source === "library") {
          const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ["images"],
            quality: 0.9,
            allowsMultipleSelection: true,
            selectionLimit: remainingSlots,
            preferredAssetRepresentationMode:
              ImagePicker.UIImagePickerPreferredAssetRepresentationMode
                .Compatible,
          });
          if (result.canceled || !result.assets?.length) return;
          await uploadAssets(result.assets.map(normalizeImagePickerAsset));
          return;
        }

        const result = await DocumentPicker.getDocumentAsync({
          type: [...SUPPORTED_IMAGE_MIME_TYPES],
          copyToCacheDirectory: true,
          multiple: remainingSlots > 1,
        });
        if (result.canceled || !result.assets?.length) return;
        await uploadAssets(result.assets.map(normalizeDocumentPickerAsset));
      }),
    [task, uploadAssets],
  );

  // Recover Android camera/library result if MainActivity was recreated.
  useEffect(() => {
    if (Platform.OS !== "android") return;
    let cancelled = false;
    void ImagePicker.getPendingResultAsync()
      .then((pending) => {
        if (cancelled || !pending || !("assets" in pending)) return;
        if (pending.canceled || !pending.assets?.length) return;
        void task.run(() =>
          uploadAssets(pending.assets.map(normalizeImagePickerAsset)),
        );
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
    // Run only once on mount to recover any interrupted Android picker intent.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // On native Sheet, wait until Modal has completely unmounted before opening
  // the OS picker to prevent modal-over-modal presentation deadlocks.
  useEffect(() => {
    if (sourceSheetOpen || !pendingSourceRef.current) return;
    const source = pendingSourceRef.current;
    pendingSourceRef.current = null;
    const timer = setTimeout(() => {
      launchSource(source);
    }, 120);
    return () => clearTimeout(timer);
  }, [launchSource, sourceSheetOpen]);

  const openSourcePicker = useCallback(() => {
    if (Platform.OS !== "web") Keyboard.dismiss();
    if (Platform.OS === "ios") {
      ActionSheetIOS.showActionSheetWithOptions(
        {
          title: "사진 첨부",
          options: ["취소", "카메라로 촬영", "사진 보관함", "파일에서 선택"],
          cancelButtonIndex: 0,
        },
        (buttonIndex) => {
          if (buttonIndex === 1) launchSource("camera");
          else if (buttonIndex === 2) launchSource("library");
          else if (buttonIndex === 3) launchSource("file");
        },
      );
      return;
    }
    setSourceSheetOpen(true);
  }, [launchSource]);

  const selectSheetSource = useCallback(
    (source: AttachmentSource) => {
      if (Platform.OS === "web") {
        // Browsers require file picker activation synchronously inside the click handler.
        setSourceSheetOpen(false);
        launchSource(source);
        return;
      }
      pendingSourceRef.current = source;
      setSourceSheetOpen(false);
    },
    [launchSource],
  );

  const canAttach = !task.pending && images.length < MAX_ATTACHED_IMAGES;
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
            onPress={openSourcePicker}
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
            <Text style={editorStyles.toolbarCount}>
              {images.length}/{MAX_ATTACHED_IMAGES}
            </Text>
          </Pressable>
        </View>
        <TextInput
          testID="field-content"
          accessibilityLabel="내용"
          placeholder="위스키에 대한 테이스팅 노트나 자유로운 이야기를 들려주세요..."
          placeholderTextColor={amberCellar.colors.outline}
          multiline
          scrollEnabled={Platform.OS === "web"}
          value={text}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onChangeText={(value) => {
            setText(value);
            emitHtml(value, images);
          }}
          selectionColor={amberCellar.colors.primary}
          underlineColorAndroid="transparent"
          style={[
            editorStyles.input,
            Platform.OS === "web" ? { outlineWidth: 0 } : null,
          ]}
        />
      </View>

      {images.length > 0 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={editorStyles.photoStrip}
        >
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
                  emitHtml(text, next);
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
      ) : null}
      <Message error={task.error} />
      <Sheet
        visible={sourceSheetOpen}
        eyebrow="ATTACH PHOTO"
        title="사진 첨부"
        onDismiss={() => setSourceSheetOpen(false)}
      >
        <View style={{ gap: 10 }}>
          {Platform.OS !== "web" ? (
            <SheetOptionRow
              variant="card"
              title="카메라로 촬영"
              subtitle="지금 바로 사진을 촬영해 첨부합니다"
              icon={
                <Camera
                  size={18}
                  color={amberCellar.colors.secondary}
                  strokeWidth={1.9}
                />
              }
              onPress={() => selectSheetSource("camera")}
            />
          ) : null}
          <SheetOptionRow
            variant="card"
            title="사진 보관함"
            subtitle="앨범에서 사진을 선택합니다 (최대 5장)"
            icon={
              <ImageIcon
                size={18}
                color={amberCellar.colors.secondary}
                strokeWidth={1.9}
              />
            }
            onPress={() => selectSheetSource("library")}
          />
          <SheetOptionRow
            variant="card"
            title="파일에서 선택"
            subtitle="JPEG, PNG, WebP 이미지 파일을 선택합니다"
            icon={
              <FolderOpen
                size={18}
                color={amberCellar.colors.secondary}
                strokeWidth={1.9}
              />
            }
            onPress={() => selectSheetSource("file")}
          />
        </View>
      </Sheet>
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
  photoStrip: {
    gap: 10,
    paddingBottom: 2,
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
