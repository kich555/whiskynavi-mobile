import type { BottleResponse } from "@/apis/generated/api";
import { brandCardPosition } from "@/lib/brand-carousel";
import { Link } from "expo-router";
import { Image } from "expo-image";
import { useCallback, useEffect, useState } from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import {
  GestureDetector,
  GestureHandlerRootView,
  usePanGesture,
} from "react-native-gesture-handler";
import Animated, {
  Easing,
  interpolateColor,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { amberCellar } from "@/constants/amber-cellar";
import { ImageLightbox } from "./image-lightbox";

export function BrandProductCarousel({
  bottles,
  label,
}: {
  bottles: BottleResponse[];
  label: string;
}) {
  return bottles.length ? (
    <Carousel
      key={JSON.stringify(bottles.map((item) => item.id))}
      bottles={bottles}
      label={label}
    />
  ) : null;
}
function Carousel({
  bottles,
  label,
}: {
  bottles: BottleResponse[];
  label: string;
}) {
  const { width: windowWidth, fontScale } = useWindowDimensions();
  const [measuredWidth, setWidth] = useState(0);
  const [index, setIndex] = useState(0);
  const [expanded, setExpanded] = useState<string>();
  const viewportWidth = measuredWidth || windowWidth;
  const baseWidth = Math.min(240, viewportWidth * 0.62);
  const stageWidth = Math.max(1, viewportWidth - 32);
  const extraHeight = Math.max(0, fontScale - 1) * 100;
  const stageHeight = Math.ceil(baseWidth * 1.25) + 20 + extraHeight;
  const choose = useCallback(
    (next: number) => {
      setIndex(((next % bottles.length) + bottles.length) % bottles.length);
    },
    [bottles.length],
  );
  const step = useCallback(
    (delta: number) =>
      setIndex(
        (current) =>
          (((current + delta) % bottles.length) + bottles.length) %
          bottles.length,
      ),
    [bottles.length],
  );
  const pan = usePanGesture({
    enabled: bottles.length > 1,
    activeOffsetX: [-10, 10],
    failOffsetY: [-12, 12],
    onDeactivate: (event) => {
      "worklet";
      if (!event.canceled && Math.abs(event.translationX) >= 50)
        scheduleOnRN(step, event.translationX < 0 ? 1 : -1);
    },
  });
  return (
    <View
      testID={`brand-carousel-${label}`}
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
    >
      <GestureHandlerRootView
        style={{
          height: stageHeight,
          marginHorizontal: 16,
          overflow: "hidden",
        }}
      >
        <GestureDetector gesture={pan} touchAction="pan-y">
          <View
            testID="brand-carousel-stage"
            style={{ width: stageWidth, height: stageHeight }}
          >
            {/* The query is bounded to 12 products. Keep image views mounted
                across selection and the loop boundary instead of reloading them. */}
            {bottles.map((bottle, item) => (
              <CarouselCard
                key={bottle.id ?? item}
                bottle={bottle}
                item={item}
                current={index}
                count={bottles.length}
                baseWidth={baseWidth}
                stageWidth={stageWidth}
                stageHeight={stageHeight}
                extraHeight={extraHeight}
                onSelect={() => choose(item)}
                onExpand={setExpanded}
              />
            ))}
          </View>
        </GestureDetector>
      </GestureHandlerRootView>
      {bottles.length > 1 ? (
        <View
          accessibilityRole="tablist"
          accessibilityLabel={`${label} 제품 선택`}
          style={{
            flexDirection: "row",
            flexWrap: "wrap",
            justifyContent: "center",
            paddingHorizontal: 24,
          }}
        >
          {bottles.map((bottle, item) => (
            <Pressable
              key={bottle.id ?? item}
              accessibilityRole="tab"
              accessibilityLabel={`${item + 1}번째 제품 보기`}
              accessibilityState={{ selected: index === item }}
              aria-selected={index === item}
              onPress={() => choose(item)}
              style={{
                minWidth: 24,
                height: 44,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <CarouselDot active={index === item} />
            </Pressable>
          ))}
        </View>
      ) : null}
      {expanded ? (
        <ImageLightbox
          uri={expanded}
          label={bottles[index]?.name ?? label}
          onClose={() => setExpanded(undefined)}
        />
      ) : null}
    </View>
  );
}
function CarouselCard({
  bottle,
  item,
  current,
  count,
  baseWidth,
  stageWidth,
  stageHeight,
  extraHeight,
  onSelect,
  onExpand,
}: {
  bottle: BottleResponse;
  item: number;
  current: number;
  count: number;
  baseWidth: number;
  stageWidth: number;
  stageHeight: number;
  extraHeight: number;
  onSelect: () => void;
  onExpand: (uri: string) => void;
}) {
  const position = brandCardPosition(item, current, count, baseWidth);
  const center = item === current;
  const animatedStyle = useAnimatedStyle(() => {
    const config = {
      duration: 260,
      easing: Easing.out(Easing.cubic),
      reduceMotion: ReduceMotion.System,
    };
    const height = position.height + extraHeight;
    return {
      width: withTiming(position.width, config),
      height: withTiming(height, config),
      left: withTiming((stageWidth - position.width) / 2 + position.x, config),
      top: withTiming((stageHeight - height) / 2, config),
      opacity: withTiming(position.visible ? 1 : 0, config),
      zIndex: position.zIndex,
    };
  }, [
    position.width,
    position.height,
    position.x,
    position.visible,
    position.zIndex,
    stageWidth,
    stageHeight,
    extraHeight,
  ]);
  const dimStyle = useAnimatedStyle(
    () => ({
      backgroundColor: "black",
      opacity: withTiming(1 - position.brightness, {
        duration: 260,
        easing: Easing.out(Easing.cubic),
        reduceMotion: ReduceMotion.System,
      }),
    }),
    [position.brightness],
  );
  const picture = (
    <Image
      source={
        bottle.imgUrl
          ? { uri: bottle.imgUrl }
          : require("../../../assets/brand/default-bottle-v2.png")
      }
      contentFit="contain"
      contentPosition="center"
      style={s.pictureImage}
    />
  );
  return (
    <Animated.View
      testID={center ? "brand-carousel-center" : `brand-carousel-card-${item}`}
      pointerEvents={position.visible ? "auto" : "none"}
      accessibilityElementsHidden={!position.visible}
      importantForAccessibility={
        position.visible ? "auto" : "no-hide-descendants"
      }
      aria-hidden={!position.visible}
      style={[
        s.card,
        {
          borderColor: center ? "#53443866" : "#53443833",
          backgroundColor: amberCellar.colors.surfaceContainer,
          padding: center ? 14 : Math.abs(position.relative) === 1 ? 12 : 10,
          boxShadow: center
            ? "0px 14px 36px rgba(0, 0, 0, 0.55)"
            : "0px 6px 20px rgba(0, 0, 0, 0.35)",
        },
        animatedStyle,
      ]}
    >
      {bottle.series ? (
        <View style={s.badgeWrap}>
          <Text numberOfLines={1} style={s.badge}>
            {bottle.series}
          </Text>
        </View>
      ) : null}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${bottle.name ?? "제품"} 이미지 확대`}
        accessible={center}
        aria-hidden={!center}
        disabled={!center || !bottle.imgUrl}
        onPress={() => bottle.imgUrl && onExpand(bottle.imgUrl)}
        style={s.picture}
      >
        {picture}
      </Pressable>
      <Link href={`/archive/${bottle.id}`} asChild>
        <Pressable
          accessibilityRole="link"
          accessibilityLabel={`${bottle.name ?? "제품"} 상세 보기`}
          accessible={center}
          aria-hidden={!center}
          disabled={!center}
          style={s.titleLink}
        >
          <Text numberOfLines={2} style={s.name}>
            {bottle.name}
          </Text>
        </Pressable>
      </Link>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${bottle.name ?? "제품"} 가운데로 보기`}
        accessible={!center}
        accessibilityElementsHidden={center}
        importantForAccessibility={center ? "no-hide-descendants" : "auto"}
        aria-hidden={center}
        pointerEvents={center ? "none" : "auto"}
        onPress={onSelect}
        style={StyleSheet.absoluteFill}
      />
      <Animated.View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, dimStyle]}
      />
    </Animated.View>
  );
}
const s = StyleSheet.create({
  card: {
    position: "absolute",
    borderWidth: 1,
    borderRadius: amberCellar.radii.lg,
    borderCurve: "continuous",
    overflow: "hidden",
    justifyContent: "space-between",
  },
  badgeWrap: {
    alignSelf: "flex-start",
    maxWidth: "100%",
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: amberCellar.radii.pill,
    backgroundColor: "#e0c29124",
    borderWidth: 1,
    borderColor: "#e0c2914d",
  },
  badge: {
    fontFamily: "NaviSansMedium",
    fontSize: 10.5,
    lineHeight: 14,
    color: amberCellar.colors.secondary,
  },
  picture: {
    flex: 1,
    minHeight: 0,
    marginVertical: 10,
    padding: 8,
    backgroundColor: amberCellar.colors.surfaceLow,
    borderRadius: 12,
    borderCurve: "continuous",
    overflow: "hidden",
  },
  pictureImage: {
    width: "100%",
    height: "100%",
  },
  titleLink: {
    minHeight: 38,
    justifyContent: "center",
    alignItems: "center",
  },
  name: {
    fontFamily: "NaviSansBold",
    fontSize: 13.5,
    lineHeight: 18,
    textAlign: "center",
    color: amberCellar.colors.onSurface,
  },
});

function CarouselDot({ active }: { active: boolean }) {
  const width = useSharedValue(active ? 20 : 6);
  const progress = useSharedValue(active ? 1 : 0);

  useEffect(() => {
    width.set(
      withSpring(active ? 20 : 6, {
        damping: 22,
        stiffness: 280,
        mass: 0.75,
        reduceMotion: ReduceMotion.System,
      }),
    );
    progress.set(
      withTiming(active ? 1 : 0, {
        duration: 180,
        easing: Easing.out(Easing.cubic),
        reduceMotion: ReduceMotion.System,
      }),
    );
  }, [active, progress, width]);

  const dotStyle = useAnimatedStyle(() => ({
    width: width.get(),
    backgroundColor: interpolateColor(
      progress.get(),
      [0, 1],
      ["rgba(83, 68, 56, 0.6)", amberCellar.colors.primaryContainer],
    ),
  }));

  return (
    <Animated.View
      style={[
        {
          height: 6,
          borderRadius: amberCellar.radii.pill,
        },
        dotStyle,
      ]}
    />
  );
}
