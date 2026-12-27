import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ComponentRef,
  type ReactNode,
  type RefObject,
} from "react";
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  TextInput,
  View,
  type KeyboardEvent,
  type LayoutChangeEvent,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import {
  computeKeyboardVerticalOffset,
  computeScrollTargetForFocusedInput,
  resolveScrollInnerNativeRef,
} from "@/lib/keyboard";

export type KeyboardState = {
  visible: boolean;
  height: number;
};

const INITIAL_KEYBOARD_STATE: KeyboardState = { visible: false, height: 0 };

let keyboardSnapshot: KeyboardState = INITIAL_KEYBOARD_STATE;
const keyboardListeners = new Set<() => void>();
let showSub: { remove: () => void } | null = null;
let hideSub: { remove: () => void } | null = null;

function emitKeyboard(next: KeyboardState) {
  if (
    next.visible === keyboardSnapshot.visible &&
    next.height === keyboardSnapshot.height
  ) {
    return;
  }
  keyboardSnapshot = next;
  for (const listener of keyboardListeners) listener();
}

function subscribeKeyboard(listener: () => void) {
  if (Platform.OS === "web") {
    return () => {};
  }
  const wasEmpty = keyboardListeners.size === 0;
  keyboardListeners.add(listener);
  if (wasEmpty) {
    const showEvent =
      Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";
    const hideEvent =
      Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";
    showSub = Keyboard.addListener(showEvent, (event: KeyboardEvent) => {
      const height = Math.max(0, event.endCoordinates?.height ?? 0);
      emitKeyboard({ visible: height > 0, height });
    });
    hideSub = Keyboard.addListener(hideEvent, () => {
      emitKeyboard(INITIAL_KEYBOARD_STATE);
    });
  }
  return () => {
    keyboardListeners.delete(listener);
    if (keyboardListeners.size === 0) {
      showSub?.remove();
      showSub = null;
      hideSub?.remove();
      hideSub = null;
      keyboardSnapshot = INITIAL_KEYBOARD_STATE;
    }
  };
}

function getKeyboardSnapshot(): KeyboardState {
  return Platform.OS === "web" ? INITIAL_KEYBOARD_STATE : keyboardSnapshot;
}

export function useKeyboardState(): KeyboardState {
  return useSyncExternalStore(
    subscribeKeyboard,
    getKeyboardSnapshot,
    getKeyboardSnapshot,
  );
}

export function KeyboardContainer({
  children,
  style,
  enabled = true,
  extraOffset = 0,
  testID,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  enabled?: boolean;
  extraOffset?: number;
  testID?: string;
}) {
  const containerRef = useRef<ComponentRef<typeof View>>(null);
  const frameYRef = useRef(0);
  const [verticalOffset, setVerticalOffset] = useState(0);

  const measureOffset = useCallback(() => {
    if (Platform.OS === "web") return;
    containerRef.current?.measureInWindow((_x, windowY) => {
      const next = computeKeyboardVerticalOffset({
        windowY,
        frameY: frameYRef.current,
      });
      setVerticalOffset((prev) => (Math.abs(prev - next) > 1 ? next : prev));
    });
  }, []);

  useEffect(() => {
    if (Platform.OS === "web") return;
    const frame = requestAnimationFrame(measureOffset);
    return () => cancelAnimationFrame(frame);
  }, [measureOffset]);

  const handleLayout = useCallback(
    (event: LayoutChangeEvent) => {
      frameYRef.current = event.nativeEvent.layout.y;
      measureOffset();
    },
    [measureOffset],
  );

  if (Platform.OS === "web") {
    return (
      <View testID={testID} style={style}>
        {children}
      </View>
    );
  }

  return (
    <View
      ref={containerRef}
      testID={testID}
      onLayout={handleLayout}
      style={{ flex: 1 }}
    >
      <KeyboardAvoidingView
        style={[{ flex: 1 }, style]}
        behavior="padding"
        enabled={enabled}
        keyboardVerticalOffset={verticalOffset + extraOffset}
      >
        {children}
      </KeyboardAvoidingView>
    </View>
  );
}

export function useScrollToFocusedInput({
  scrollRef,
  scrollOffsetRef,
  viewportHeightRef,
  clearance = 48,
}: {
  scrollRef: RefObject<ComponentRef<typeof ScrollView> | null>;
  scrollOffsetRef: RefObject<number>;
  viewportHeightRef: RefObject<number>;
  clearance?: number;
}) {
  const scrollFocusedIntoView = useCallback(() => {
    if (Platform.OS === "web") return;
    const scrollView = scrollRef.current;
    if (!scrollView) return;
    const focusedInput = TextInput.State.currentlyFocusedInput?.();
    if (!focusedInput || typeof focusedInput.measureLayout !== "function") {
      return;
    }
    const innerRef = resolveScrollInnerNativeRef(scrollView);
    if (!innerRef) {
      return;
    }
    try {
      (
        focusedInput as unknown as {
          measureLayout: (
            relativeToNativeComponentRef: unknown,
            onSuccess: (x: number, y: number, w: number, h: number) => void,
            onFail?: () => void,
          ) => void;
        }
      ).measureLayout(
        innerRef,
        (_x, y, _w, height) => {
          const target = computeScrollTargetForFocusedInput({
            inputY: y,
            inputHeight: height,
            currentScrollY: scrollOffsetRef.current ?? 0,
            viewportHeight: viewportHeightRef.current ?? 0,
            clearance,
          });
          if (target != null) {
            scrollRef.current?.scrollTo({ y: target, animated: true });
          }
        },
        () => {},
      );
    } catch {
      // Focused input may live in a different native hierarchy (e.g. another Modal).
    }
  }, [clearance, scrollOffsetRef, scrollRef, viewportHeightRef]);

  useEffect(() => {
    if (Platform.OS === "web") return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const sub = Keyboard.addListener("keyboardDidShow", () => {
      clearTimeout(timer);
      timer = setTimeout(scrollFocusedIntoView, 120);
    });
    return () => {
      clearTimeout(timer);
      sub.remove();
    };
  }, [scrollFocusedIntoView]);

  return scrollFocusedIntoView;
}
