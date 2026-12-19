import {
  useEffect,
  useLayoutEffect,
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
}: {
  images: (string | undefined)[];
  label: string;
  badge?: string;
  onImagePress: (uri: string) => void;
}) {
  const unique = [
    ...new Set(images.filter((uri): uri is string => Boolean(uri))),
  ];
  return (
    <ImagePager
      key={JSON.stringify(unique)}
      images={unique}
      label={label}
      badge={badge}
      onImagePress={onImagePress}
    />
  );
}

function ImagePager({
  images,
  label,
  badge,
  onImagePress,
}: {
  images: string[];
  label: string;
  badge?: string;
  onImagePress: (uri: string) => void;
}) {
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const current = useRef(0);
  const [index, setIndex] = useState(0);
  const [width, setWidth] = useState(0);
  const count = images.length;
  const looping = count > 1;
  // One matching image at each edge lets the native pager cross either boundary.
  const slides = looping ? [images[count - 1], ...images, images[0]] : images;

  useEffect(() => () => clearTimeout(timer.current), []);
  useLayoutEffect(() => {
    clearTimeout(timer.current);
    if (width)
      scroll.current?.scrollTo({
        x: (current.current + (looping ? 1 : 0)) * width,
        animated: false,
      });
  }, [width, looping]);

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
        onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
        style={{
          backgroundColor: amberCellar.colors.surfaceLow,
          borderRadius: amberCellar.radii.lg,
          borderCurve: "continuous",
          borderWidth: 1,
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
        ) : width > 0 ? (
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
            {slides.map((uri, page) => {
              const original = looping ? page - 1 : page;
              const active = original === index;
              return (
                <View
                  key={`${page}:${uri}`}
                  aria-hidden={!active}
                  accessibilityElementsHidden={!active}
                  importantForAccessibility={
                    active ? "auto" : "no-hide-descendants"
                  }
                  style={{
                    width,
                    aspectRatio: 4 / 5,
                    padding: 16,
                  }}
                >
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`${label} 이미지 확대`}
                    onPress={() => onImagePress(uri)}
                    style={{ width: "100%", height: "100%" }}
                  >
                    <Photo
                      uri={uri}
                      label={label}
                      backgroundColor="transparent"
                      fill
                    />
                  </Pressable>
                </View>
              );
            })}
          </ScrollView>
        ) : (
          <View style={{ width: "100%", aspectRatio: 4 / 5 }} />
        )}
        {badge ? (
          <View
            pointerEvents="none"
            style={{
              position: "absolute",
              top: 14,
              left: 14,
              maxWidth: "75%",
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
          {images.map((uri, i) => (
            <Pressable
              key={uri}
              accessibilityRole="button"
              accessibilityLabel={`${i + 1}번째 이미지 보기`}
              accessibilityState={{ selected: i === index }}
              aria-pressed={i === index}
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
                minWidth: i === index ? 24 : 18,
                height: 32,
                alignItems: "center",
                justifyContent: "center",
                paddingHorizontal: 3,
              }}
            >
              <View
                style={{
                  width: i === index ? 16 : 6,
                  height: 6,
                  borderRadius: amberCellar.radii.pill,
                  backgroundColor:
                    i === index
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
