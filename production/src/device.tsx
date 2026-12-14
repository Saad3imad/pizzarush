import { GLView } from "expo-gl";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { createAudioPlayer } from "expo-audio";
import { selectionAsync } from "expo-haptics";
import {
  useWindowDimensions,
  View,
  type GestureResponderEvent,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import type { Gesture } from "./gesture";
import type { Cue } from "./kitchen";
export const store = AsyncStorage;
export const debugMode = __DEV__;
export const native = true;
export function useScreen() {
  return { ...useWindowDimensions(), ...useSafeAreaInsets() };
}
const sounds: Record<Cue, number> = {
  tap: require("../assets/sounds/tap.wav"),
  pop: require("../assets/sounds/pop.wav"),
  bell: require("../assets/sounds/bell.wav"),
  sale: require("../assets/sounds/sale.wav"),
  fire: require("../assets/sounds/fire.wav"),
  flour: require("../assets/sounds/flour.wav"),
  cat: require("../assets/sounds/cat.wav"),
  pour: require("../assets/sounds/pour.wav"),
  box: require("../assets/sounds/box.wav"),
  music: require("../assets/sounds/music.wav"),
};
const players = new Map<Cue, ReturnType<typeof createAudioPlayer>>();
export function play(c: Cue) {
  try {
    let a = players.get(c);
    if (!a) {
      a = createAudioPlayer(sounds[c]);
      players.set(c, a);
    }
    if (c === "music") {
      a.loop = true;
      a.volume = 0.32;
    } else if (a.currentTime > 0) void a.seekTo(0).catch(() => {});
    a.play();
    if (c === "tap" && process.env.EXPO_OS === "ios")
      void selectionAsync().catch(() => {});
  } catch {}
}
export function silence() {
  players.forEach((a) => a.pause());
}
export type SurfaceProps = {
  ready: (gl: WebGL2RenderingContext, present: () => void) => void;
  gesture: Gesture;
  fail: () => void;
};
export function Surface({ ready, gesture }: SurfaceProps) {
  function update(e: GestureResponderEvent) {
    const touches = e.nativeEvent.touches.map((t) => ({
      x: t.pageX,
      y: t.pageY,
    }));
    gesture.change(touches, { x: e.nativeEvent.pageX, y: e.nativeEvent.pageY });
  }
  return (
    <View
      style={{ position: "absolute", inset: 0 }}
      onStartShouldSetResponder={() => true}
      onMoveShouldSetResponder={() => true}
      onResponderGrant={update}
      onResponderStart={update}
      onResponderMove={update}
      onResponderEnd={update}
      onResponderTerminate={() => gesture.change([], undefined, true)}
    >
      <GLView
        style={{ flex: 1 }}
        msaaSamples={2}
        onContextCreate={(gl) =>
          ready(gl as unknown as WebGL2RenderingContext, () => gl.endFrameEXP())
        }
      />
    </View>
  );
}
