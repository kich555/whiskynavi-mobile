import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentRef,
} from "react";
import { ZoomIn } from "lucide-react-native";
import {
  Platform,
  Pressable,
  ScrollView,
  Text,
  useWindowDimensions,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from "react-native";
import { amberCellar } from "@/constants/amber-cellar";
import { Photo } from "./ui";

export function ArchiveImageCarousel({
  images,
  label,
  badge,
  onImagePress,
  fullBleed = false,
  topInset = 0,
}: {
  images: (string | undefined)[];
  label: string;
  badge?: string;
  onImagePress: (uri: string) => void;
  fullBleed?: boolean;
  topInset?: number;
}) {
  const unique = useMemo(
    () => [...new Set(images.filter((uri): uri is string => Boolean(uri)))],
    [images],
  );
  const { width: windowWidth } = useWindowDimensions();
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const current = useRef(0);
  const [index, setIndex] = useState(0);
  const [width, setWidth] = useState(() =>
    Math.max(1, Math.min(windowWidth, 760) - (fullBleed ? 0 : 32)),
  );
  const count = unique.length;
  const looping = count > 1;
  // One matching image at each edge lets the native pager cross either boundary.
  const slides = useMemo(
    () =>
      looping
        ? [
            {
              key: `clone-start:${unique[count - 1]}`,
              uri: unique[count - 1]!,
            },
            ...unique.map((uri) => ({ key: `slide:${uri}`, uri })),
            { key: `clone-end:${unique[0]}`, uri: unique[0]! },
          ]
        : unique.map((uri) => ({ key: `slide:${uri}`, uri })),
    [count, looping, unique],
  );

  const safeIndex = count > 0 ? Math.min(index, count - 1) : 0;

  useEffect(() => () => clearTimeout(timer.current), []);
  useLayoutEffect(() => {
    clearTimeout(timer.current);
    const clamped = count > 0 ? Math.min(current.current, count - 1) : 0;
    current.current = clamped;
    if (clamped !== index) setIndex(clamped);
    if (width > 0 && count > 0) {
      scroll.current?.scrollTo({
        x: (clamped + (looping ? 1 : 0)) * width,
        animated: false,
      });
    }
  }, [width, looping, count, index]);

  const settle = (offset: number) => {
    if (!width || !looping) return;
    const page = Math.round(offset / width);
    if (Math.abs(offset - page * width) > 1) return;
    const next = (((page - 1) % count) + count) % count;
    current.current = next;
    setIndex(next);
    if (page === 0 || page === count + 1) {
      // Rebase onto the identical original without animating across the other images.
      scroll.current?.scrollTo({ x: (next + 1) * width, animated: false });
    }
  };
  const settleNative = (event: NativeSyntheticEvent<NativeScrollEvent>) =>
    settle(event.nativeEvent.contentOffset.x);

  return (
    <View testID="archive-image-carousel">
      <View
        onLayout={(event) => {
          const next = event.nativeEvent.layout.width;
          if (next > 0 && Math.abs(next - width) > 1) {
            setWidth(next);
          }
        }}
        style={{
          backgroundColor: amberCellar.colors.surfaceLow,
          borderRadius: fullBleed ? 0 : amberCellar.radii.lg,
          borderCurve: "continuous",
          borderWidth: fullBleed ? 0 : 1,
          borderBottomWidth: fullBleed ? 1 : 1,
          borderColor: "#53443838",
          overflow: "hidden",
          position: "relative",
        }}
      >
        {count === 0 ? (
          <Photo
            label={label}
            aspectRatio={4 / 5}
            backgroundColor={amberCellar.colors.surfaceLow}
          />
        ) : (
          <ScrollView
            ref={scroll}
            testID="archive-image-scroll"
            horizontal
            pagingEnabled
            directionalLockEnabled
            decelerationRate="fast"
            disableIntervalMomentum
            snapToInterval={width}
            bounces={false}
            overScrollMode="never"
            scrollEnabled={looping}
            showsHorizontalScrollIndicator={false}
            contentOffset={{ x: looping ? width : 0, y: 0 }}
            onScrollEndDrag={
              Platform.OS === "web"
                ? undefined
                : (event) => {
                    // A drag released exactly on a page may have no momentum phase.
                    if (event.nativeEvent.velocity?.x === 0)
                      settleNative(event);
                  }
            }
            onMomentumScrollEnd={
              Platform.OS === "web" ? undefined : settleNative
            }
            scrollEventThrottle={16}
            onScroll={
              Platform.OS === "web"
                ? (event) => {
                    clearTimeout(timer.current);
                    const offset = event.nativeEvent.contentOffset.x;
                    timer.current = setTimeout(() => settle(offset), 150);
                  }
                : undefined
            }
          >
            {slides.map((slide, page) => {
              const original = looping ? page - 1 : page;
              const active = original === safeIndex;
              return (
                <View
                  key={slide.key}
                  aria-hidden={!active}
                  accessibilityElementsHidden={!active}
                  importantForAccessibility={
                    active ? "auto" : "no-hide-descendants"
                  }
                  style={{
                    width,
                    aspectRatio: 4 / 5,
                    padding: 16,
                    paddingTop: 16 + topInset,
                  }}
                >
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`${label} 이미지 확대`}
                    onPress={() => onImagePress(slide.uri)}
                    style={{ width: "100%", height: "100%" }}
                  >
                    <Photo
                      uri={slide.uri}
                      label={label}
                      backgroundColor="transparent"
                      fill
                    />
                  </Pressable>
                </View>
              );
            })}
          </ScrollView>
        )}
        {badge ? (
          <View
            pointerEvents="none"
            style={{
              position: "absolute",
              ...(fullBleed ? { bottom: 14, left: 16 } : { top: 14, left: 14 }),
              maxWidth: "70%",
              paddingHorizontal: 12,
              paddingVertical: 4,
              borderRadius: amberCellar.radii.pill,
              backgroundColor: "#131313cc",
              borderWidth: 1,
              borderColor: "#e0c2914d",
            }}
          >
            <Text
              numberOfLines={1}
              style={{
                fontFamily: "NaviSansMedium",
                fontSize: 12,
                lineHeight: 16,
                color: amberCellar.colors.secondary,
              }}
            >
              {badge}
            </Text>
          </View>
        ) : null}
        {count > 0 ? (
          <View
            pointerEvents="none"
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            aria-hidden
            style={{
              position: "absolute",
              bottom: 14,
              right: 14,
              width: 36,
              height: 36,
              borderRadius: 18,
              backgroundColor: "#2a2a2ad9",
              borderWidth: 1,
              borderColor: "#53443855",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <ZoomIn size={17} color={amberCellar.colors.onSurfaceVariant} />
          </View>
        ) : null}
      </View>
      {looping ? (
        <View
          style={{
            marginTop: 6,
            flexDirection: "row",
            flexWrap: "wrap",
            justifyContent: "center",
            alignItems: "center",
          }}
        >
          {unique.map((uri, i) => (
            <Pressable
              key={uri}
              accessibilityRole="button"
              accessibilityLabel={`${i + 1}번째 이미지 보기`}
              accessibilityState={{ selected: i === safeIndex }}
              aria-pressed={i === safeIndex}
              onPress={() => {
                clearTimeout(timer.current);
                current.current = i;
                setIndex(i);
                scroll.current?.scrollTo({
                  x: (i + 1) * width,
                  animated: false,
                });
              }}
              style={{
                minWidth: i === safeIndex ? 24 : 18,
                height: 32,
                alignItems: "center",
                justifyContent: "center",
                paddingHorizontal: 3,
              }}
            >
              <View
                style={{
                  width: i === safeIndex ? 16 : 6,
                  height: 6,
                  borderRadius: amberCellar.radii.pill,
                  backgroundColor:
                    i === safeIndex
                      ? amberCellar.colors.primaryContainer
                      : amberCellar.colors.surfaceHighest,
                }}
              />
            </Pressable>
          ))}
        </View>
      ) : null}
    </View>
  );
}
