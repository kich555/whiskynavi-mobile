import { Image, useImage } from "expo-image";
import { X } from "lucide-react-native";
import { useRef, useState, type ComponentRef } from "react";
import {
  AccessibilityInfo,
  ActivityIndicator,
  Modal,
  PixelRatio,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { amberCellar } from "@/constants/amber-cellar";

export function ImageLightbox({
  uri,
  label,
  onClose,
}: {
  uri: string;
  label: string;
  onClose: () => void;
}) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const closeRef = useRef<ComponentRef<typeof View>>(null);
  const [failed, setFailed] = useState(false);
  const availableWidth = Math.max(1, width - 32);
  const availableHeight = Math.max(
    1,
    height - insets.top - insets.bottom - 120,
  );
  const image = useImage(uri, {
    maxWidth: Math.ceil(availableWidth * PixelRatio.get()),
    maxHeight: Math.ceil(availableHeight * PixelRatio.get()),
    onError: () => setFailed(true),
  });
  const ratio = image ? image.width / image.height : 1;
  const imageWidth = Math.min(availableWidth, availableHeight * ratio);
  const imageHeight = imageWidth / ratio;
  return (
    <Modal
      visible
      transparent
      animationType="fade"
      onRequestClose={onClose}
      onShow={() => {
        if (Platform.OS === "web") closeRef.current?.focus();
        else if (closeRef.current)
          AccessibilityInfo.sendAccessibilityEvent(closeRef.current, "focus");
      }}
    >
      <View
        accessibilityViewIsModal
        style={{
          flex: 1,
          alignItems: "center",
          justifyContent: "center",
          paddingTop: insets.top + 56,
          paddingBottom: insets.bottom + 24,
        }}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="확대 이미지 배경 닫기"
          onPress={onClose}
          style={[StyleSheet.absoluteFill, { backgroundColor: "#0e0e0ef5" }]}
        />
        {image ? (
          <View
            pointerEvents="box-only"
            style={{ width: imageWidth, height: imageHeight }}
          >
            <Image
              source={image}
              contentFit="contain"
              accessibilityLabel={`${label} 확대 이미지`}
              style={{ width: "100%", height: "100%" }}
            />
          </View>
        ) : failed ? (
          <Text
            accessibilityRole="alert"
            style={{
              fontFamily: "NaviSans",
              fontSize: 14,
              color: amberCellar.colors.onSurfaceVariant,
            }}
          >
            이미지를 불러오지 못했어요.
          </Text>
        ) : (
          <ActivityIndicator
            color={amberCellar.colors.primaryContainer}
            accessibilityLabel="확대 이미지 불러오는 중"
          />
        )}
        <View
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            paddingTop: insets.top + 8,
            paddingBottom: 10,
            paddingHorizontal: 16,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
            backgroundColor: "#0e0e0ecc",
            borderBottomWidth: 1,
            borderBottomColor: "#53443833",
          }}
        >
          <Text
            numberOfLines={1}
            style={{
              flex: 1,
              fontFamily: "NaviSansMedium",
              fontSize: 14,
              lineHeight: 20,
              color: amberCellar.colors.onSurface,
            }}
          >
            {label}
          </Text>
          <Pressable
            ref={closeRef}
            accessibilityRole="button"
            accessibilityLabel="확대 이미지 닫기"
            onPress={onClose}
            style={({ pressed }) => ({
              width: 38,
              height: 38,
              borderRadius: 12,
              borderCurve: "continuous",
              backgroundColor: pressed
                ? amberCellar.colors.surfaceHigh
                : amberCellar.colors.surfaceContainer,
              borderWidth: 1,
              borderColor: "#53443855",
              alignItems: "center",
              justifyContent: "center",
            })}
          >
            <X size={19} color={amberCellar.colors.onSurface} />
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}
