import { Link } from "expo-router";
import { Pressable, Text, View } from "react-native";
import { amberCellar, tabularNums } from "@/constants/amber-cellar";
import {
  EditorialEyebrow,
  Screen,
  SurfaceCard,
  styles,
} from "@/components/native/ui";

export default function NotFound() {
  return (
    <Screen
      contentStyle={{
        flexGrow: 1,
        justifyContent: "center",
        paddingVertical: 48,
      }}
    >
      <SurfaceCard
        style={{
          width: "100%",
          maxWidth: 440,
          alignSelf: "center",
          paddingHorizontal: 24,
          paddingVertical: 36,
          alignItems: "center",
          gap: 16,
        }}
      >
        <EditorialEyebrow>CELLAR NOT FOUND</EditorialEyebrow>
        <Text
          style={{
            fontFamily: amberCellar.fonts.display,
            fontSize: 64,
            lineHeight: 72,
            fontWeight: "700",
            letterSpacing: 2,
            color: amberCellar.colors.secondary,
            ...tabularNums,
          }}
        >
          404
        </Text>
        <View style={{ alignItems: "center", gap: 8 }}>
          <Text
            accessibilityRole="header"
            style={{
              fontFamily: "NaviSansBold",
              fontSize: 20,
              lineHeight: 28,
              color: amberCellar.colors.onSurface,
              textAlign: "center",
            }}
          >
            화면을 찾을 수 없습니다
          </Text>
          <Text
            style={{
              fontFamily: "NaviSans",
              fontSize: 14,
              lineHeight: 22,
              color: amberCellar.colors.onSurfaceVariant,
              textAlign: "center",
            }}
          >
            페이지를 찾을 수 없습니다. 주소가 변경되었거나 사용할 수 없는
            화면입니다.
          </Text>
        </View>
        <Link href="/" asChild>
          <Pressable
            accessibilityRole="link"
            accessibilityLabel="홈으로 돌아가기"
            style={({ pressed }) => [
              styles.button,
              {
                width: "100%",
                marginTop: 8,
                opacity: pressed ? 0.84 : 1,
              },
            ]}
          >
            <Text style={styles.buttonText}>홈으로 돌아가기</Text>
          </Pressable>
        </Link>
      </SurfaceCard>
    </Screen>
  );
}
