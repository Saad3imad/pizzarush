import {
  useEffect,
  useReducer,
  useState,
  createContext,
  useContext,
} from "react";
import {
  View,
  Text,
  Pressable,
  TextInput,
  ScrollView,
  AppState,
  AccessibilityInfo,
  Switch,
  StyleSheet,
  KeyboardAvoidingView,
  PanResponder,
  type ViewStyle,
} from "react-native";
import { Service } from "./service";
import { Surface, useScreen, debugMode, native, silence } from "./device";
import { Biscuit, Icon, Pie, type IconName } from "./marks";
import {
  bakeTime,
  price,
  type Station,
  names,
  route,
  prompts,
} from "./kitchen";
import { aprons, hair, tones } from "./models";
const pine = "#153f32",
  paper = "#fff6df",
  gold = "#ffd469",
  red = "#b63420",
  sage = "#d6e5c7";
const ctx = createContext<Service>(null!);
const useCafe = () => useContext(ctx);
const s = StyleSheet.create({
  root: { flex: 1, overflow: "hidden", backgroundColor: pine },
  row: { flexDirection: "row", alignItems: "center", gap: 8 },
  float: { position: "absolute", left: 0, right: 0, alignItems: "center" },
  text: { fontSize: 16, fontWeight: "700", color: pine },
  label: { fontSize: 13, fontWeight: "700", color: pine },
  dock: {
    backgroundColor: pine,
    borderRadius: 16,
    padding: 6,
    flexDirection: "row",
    justifyContent: "space-between",
    boxShadow: "0 3px 0 #40250f55",
  },
  paper: {
    backgroundColor: paper,
    borderRadius: 14,
    padding: 12,
    boxShadow: "0 3px 0 #40250f45",
  },
  title: { fontSize: 25, fontWeight: "900", letterSpacing: -0.65, color: pine },
  panel: {
    width: "100%",
    maxWidth: 520,
    alignSelf: "center",
    backgroundColor: paper,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    paddingHorizontal: 20,
    paddingTop: 9,
    gap: 10,
  },
  input: {
    fontSize: 18,
    color: pine,
    borderWidth: 1.5,
    borderColor: "#81977d",
    backgroundColor: "#fffef7",
    borderRadius: 11,
    padding: 12,
    fontWeight: "600",
  },
  line: { height: 1, backgroundColor: "#a59e785c", marginVertical: 4 },
});
type ButtonProps = {
  name: string;
  icon?: IconName;
  run: () => void;
  bg?: string;
  fg?: string;
  only?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
};
function Btn({
  name,
  icon,
  run,
  bg = pine,
  fg = bg === pine || bg === red ? paper : pine,
  only,
  disabled,
  style,
}: ButtonProps) {
  const { p } = useCafe();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={name}
      disabled={disabled}
      onPress={run}
      style={({ pressed }) => [
        s.row,
        {
          justifyContent: "center",
          minHeight: 48,
          minWidth: 48,
          borderRadius: only ? 26 : 13,
          paddingHorizontal: only ? 0 : 13,
          backgroundColor: bg,
          opacity: disabled ? 0.55 : 1,
          transform: [{ scale: pressed ? 0.96 : 1 }],
        },
        style,
      ]}
    >
      {icon && <Icon name={icon} color={fg} size={only ? 23 : 21} />}
      {!only && (
        <Text
          style={[
            s.text,
            {
              color: fg,
              fontWeight: "800",
              fontSize: p.large ? 19 : 16,
              textAlign: "center",
              flexShrink: 1,
            },
          ]}
        >
          {name}
        </Text>
      )}
    </Pressable>
  );
}
function Pair({ label, value }: { label: string; value: string }) {
  return (
    <View style={[s.row, { justifyContent: "space-between" }]}>
      <Text style={[s.text, { flexShrink: 1, fontWeight: "500" }]}>
        {label}
      </Text>
      <Text selectable style={[s.text, { fontVariant: ["tabular-nums"] }]}>
        {value}
      </Text>
    </View>
  );
}
function Title() {
  const a = useCafe(),
    { c, p } = a,
    short = c.height - c.top - c.bottom < 620,
    wide = c.width > c.height;
  return (
    <>
      <View
        pointerEvents="none"
        style={[
          s.float,
          { top: c.top + 12 },
          wide && { alignItems: "flex-start", left: 16 },
        ]}
      >
        <View
          style={{ alignItems: "center", transform: [{ rotate: "-4deg" }] }}
        >
          {!short && (
            <View style={{ marginBottom: -17, zIndex: 1 }}>
              <Biscuit size={91} />
            </View>
          )}
          <View
            style={{
              backgroundColor: pine,
              borderColor: paper,
              borderWidth: 3,
              borderRadius: 22,
              paddingHorizontal: 21,
              paddingVertical: 6,
              boxShadow: "0 5px 0 #793419",
            }}
          >
            <Text
              style={{
                fontSize: short ? 32 : 46,
                fontFamily: native ? "Georgia" : "Georgia, serif",
                fontWeight: "900",
                letterSpacing: -1.25,
                fontStyle: "italic",
                color: paper,
              }}
            >
              Dough<Text style={{ color: gold }}> &amp; Co.</Text>
            </Text>
          </View>
        </View>
      </View>
      <View
        style={[
          s.float,
          { bottom: c.bottom + 19, gap: 10 },
          wide && { alignItems: "flex-end", right: 20 },
        ]}
      >
        <Btn
          name={a.career ? "Continue · Day " + p.day : "Start cooking"}
          bg={gold}
          style={{
            width: 245,
            minHeight: 56,
            borderWidth: 3,
            borderColor: paper,
            boxShadow: "0 4px 0 #8a421b",
          }}
          run={() => a.enter()}
        />
        <View style={s.row}>
          <Btn name="Practice" bg={paper} run={() => a.begin(true)} />
          <Btn
            only
            name="Settings"
            bg={paper}
            icon="settings"
            run={() => a.sheet("Settings")}
          />
        </View>
      </View>
    </>
  );
}
function Plan() {
  const a = useCafe(),
    { p, c } = a;
  return (
    <>
      <View
        style={[
          s.row,
          { justifyContent: "space-between", paddingTop: c.top + 8 },
        ]}
      >
        <View style={[s.paper, { flexShrink: 1, paddingVertical: 8 }]}>
          <Text style={[s.label, { color: "#735333" }]}>
            Day {p.day} · ${p.cash}
          </Text>
          <Text numberOfLines={1} style={[s.title, { fontSize: 20 }]}>
            {p.shop}
          </Text>
        </View>
        <Btn
          name="Settings"
          only
          bg={paper}
          icon="settings"
          run={() => a.sheet("Settings")}
        />
      </View>
      <View style={[s.float, { bottom: c.bottom + 9, gap: 10 }]}>
        <Btn
          name="Start shift"
          bg={gold}
          style={{
            minWidth: 190,
            borderWidth: 2,
            borderColor: paper,
            minHeight: 51,
            boxShadow: "0 3px 0 #7d401d",
          }}
          icon="arrow"
          run={() => a.begin()}
        />
        <View style={[s.dock, { width: "100%", maxWidth: 514 }]}>
          {(["Kitchen", "Build", "Team", "City", "Studio"] as const).map(
            (name) => (
              <Pressable
                key={name}
                accessibilityRole="button"
                accessibilityLabel={name}
                onPress={() => a.sheet(name)}
                style={({ pressed }) => ({
                  flex: 1,
                  alignItems: "center",
                  justifyContent: "center",
                  minHeight: 58,
                  gap: 4,
                  opacity: pressed ? 0.6 : 1,
                })}
              >
                <Icon name={name} color={gold} />
                <Text
                  style={[
                    s.label,
                    { color: paper, fontSize: p.large ? 15 : 13 },
                  ]}
                >
                  {name}
                </Text>
              </Pressable>
            ),
          )}
        </View>
      </View>
    </>
  );
}
function Shift() {
  const a = useCafe(),
    { g, p, c, world: w } = a,
    short = c.width < 367,
    wide = c.width > c.height;
  const o = g.active,
    secs = Math.ceil(g.remaining),
    oven = w?.targets.find((t) => t.s === "Oven");
  const now = g.queue[0],
    info =
      g.until > g.time
        ? g.message
        : p.teach && a.cue
          ? a.cue === "Serve"
            ? "Tap the bell"
            : "Tap " + (a.cue === "Oven" ? "the oven" : a.cue)
          : now
            ? prompts[now.step]
            : "Tap a station";
  const left = short ? 5 : 12,
    ready = g.readyIn <= 0;
  return (
    <>
      <View
        pointerEvents="box-none"
        style={[
          s.row,
          { marginTop: c.top + 8, justifyContent: "space-between", gap: 6 },
        ]}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Switch order"
          onPress={() => {
            a.cycle();
          }}
          style={[
            s.row,
            s.paper,
            {
              paddingHorizontal: left,
              paddingVertical: 8,
              maxWidth: 223,
              flex: 1,
              gap: 5,
            },
          ]}
        >
          {!short && <Pie />}
          <View style={{ flexShrink: 1 }}>
            <Text style={s.label}>
              #{o?.id || 1} · {names[((o?.id || 1) - 1) % 6]}
              {g.orders.length > 1 ? "  +" + (g.orders.length - 1) : ""}
            </Text>
            <Text
              style={[s.title, { fontSize: p.large ? 21 : short ? 16 : 18 }]}
            >
              {o?.extra ? "Extra cheese" : "Cheese pizza"}
            </Text>
          </View>
        </Pressable>
        <View
          style={[
            s.row,
            {
              height: 45,
              paddingHorizontal: 12,
              gap: 5,
              backgroundColor: pine,
              borderRadius: 25,
            },
          ]}
        >
          <Icon name="clock" size={18} color={gold} />
          <Text
            style={[s.text, { color: paper, fontVariant: ["tabular-nums"] }]}
          >
            {Math.floor(secs / 60)}:{String(secs % 60).padStart(2, "0")}
          </Text>
        </View>
        <Btn
          only
          name="Pause"
          icon="pause"
          bg={paper}
          run={() => a.sheet("Pause")}
        />
      </View>
      {g.oven && oven && (
        <View
          pointerEvents="none"
          style={[
            s.row,
            {
              position: "absolute",
              left: Math.max(0, Math.min(c.width - 127, oven.x - 64)),
              top: Math.max(
                c.top + 78,
                Math.min(c.height - c.bottom - 175, oven.y - 86),
              ),
              backgroundColor: ready ? pine : paper,
              paddingHorizontal: 12,
              borderWidth: 2,
              borderColor: paper,
              height: 37,
              borderRadius: 21,
            },
          ]}
        >
          <Icon
            name={ready ? "check" : "clock"}
            size={18}
            color={ready ? gold : pine}
          />
          <Text style={[s.text, { color: ready ? paper : pine }]}>
            {ready ? "Ready" : Math.ceil(g.readyIn) + "s"}
          </Text>
        </View>
      )}
      <View
        pointerEvents="box-none"
        style={[s.float, { bottom: c.bottom + 9, gap: 6 }]}
      >
        {a.camera && (
          <View style={[s.dock, { gap: 4, flexWrap: "wrap" }]}>
            {(["less", "more", "rotate", "camera"] as const).map((ic, i) => (
              <Btn
                only
                icon={ic}
                name={["Zoom out", "Zoom in", "Rotate kitchen", "Center"][i]}
                key={ic}
                bg={paper}
                run={() => {
                  if (i < 2)
                    w?.pinch(i ? 1.2 : 1 / 1.2, c.width / 2, c.height / 2);
                  else if (i === 2) w?.rotate();
                  else {
                    a.setCenter();
                  }
                }}
              />
            ))}
            <Btn
              name={w?.follow ? "Following" : "Follow"}
              bg={gold}
              run={() => {
                a.follow();
              }}
            />
          </View>
        )}
        {!!g.queue.length && (
          <View
            style={[
              s.row,
              {
                backgroundColor: paper,
                borderRadius: 13,
                paddingLeft: 10,
                alignSelf: "stretch",
                gap: 3,
              },
            ]}
          >
            <ScrollView
              horizontal
              style={{ flex: 1 }}
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ alignItems: "center", gap: 8 }}
            >
              {g.queue.map((j, i) => (
                <Text
                  key={i}
                  style={[
                    s.label,
                    { fontWeight: "800", color: i ? "#526047" : red },
                  ]}
                >
                  {i ? "› " : ""}
                  {j.station}
                </Text>
              ))}
            </ScrollView>
            <Btn
              only
              name="Undo last tap"
              icon="back"
              bg={paper}
              run={() => {
                g.undo();
                a.refresh();
              }}
            />
            <Btn
              only
              name="Clear queue"
              icon="close"
              bg={paper}
              run={() => {
                g.undo(true);
                a.refresh();
              }}
            />
          </View>
        )}
        <View
          style={[
            s.row,
            {
              flexDirection: p.left ? "row-reverse" : "row",
              width: "100%",
              maxWidth: wide ? 450 : 520,
            },
          ]}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Station list"
            style={[
              s.dock,
              {
                flex: 1,
                paddingHorizontal: 14,
                paddingVertical: 9,
                minHeight: 58,
                alignItems: "center",
                gap: 7,
              },
            ]}
            onPress={() => a.sheet("Stations")}
          >
            <Text
              accessibilityLiveRegion="polite"
              style={[
                s.text,
                { fontSize: p.large ? 19 : 16, color: gold, flexShrink: 1 },
              ]}
            >
              {info}
            </Text>
            <View style={{ maxWidth: "51%" }}>
              <Text style={[s.label, { color: paper }]}>
                {now
                  ? prompts[now.step]
                  : g.hand === "Empty"
                    ? "Hands free"
                    : g.hand}
              </Text>
              <Text style={[s.label, { color: "#bbd7b9" }]}>
                {g.queue.length ? g.queue.length + " queued" : "Queue empty"}
              </Text>
            </View>
          </Pressable>
          <Btn
            only
            icon={a.camera ? "close" : "camera"}
            name="Camera controls"
            bg={paper}
            run={() => {
              a.toggleCamera();
            }}
          />
        </View>
      </View>
    </>
  );
}
function Names() {
  const a = useCafe();
  return (
    <>
      {(["chef", "shop"] as const).map((k) => (
        <View key={k} style={{ gap: 5 }}>
          <Text style={s.label}>
            {k === "chef" ? "Chef name" : "Restaurant name"}
          </Text>
          <TextInput
            style={s.input}
            accessibilityLabel={k === "chef" ? "Chef name" : "Restaurant name"}
            value={a.p[k]}
            maxLength={21}
            selectTextOnFocus
            returnKeyType="done"
            onChangeText={(v) => a.patch({ [k]: v })}
            onBlur={() => {
              if (!a.p[k].trim())
                a.patch({ [k]: k === "chef" ? "Oli" : "Basil Street" });
            }}
          />
        </View>
      ))}
    </>
  );
}
function Toggle({
  field,
  label,
}: {
  field: "large" | "quiet" | "reduced" | "left" | "teach";
  label: string;
}) {
  const a = useCafe();
  return (
    <View style={[s.row, { minHeight: 46, justifyContent: "space-between" }]}>
      <Text style={s.text}>{label}</Text>
      <Switch
        accessibilityLabel={label}
        value={a.p[field]}
        trackColor={{ true: pine }}
        onValueChange={(v) => {
          a.patch({ [field]: v });
          if (a.career) a.save();
        }}
      />
    </View>
  );
}
function Report() {
  const a = useCafe(),
    { g } = a;
  return (
    <>
      <View style={s.row}>
        {[1, 2, 3].map((i) => (
          <Icon
            name="star"
            size={30}
            key={i}
            color={g.stars >= i ? "#d78312" : "#c9c1a3"}
          />
        ))}
        <Text style={s.title}>{g.served} served</Text>
      </View>
      <Text style={s.title}>
        {g.net < 0 ? "−" : "+"}${Math.abs(g.net)} · {g.xp} XP
      </Text>
      <Pair label="Pizza sales" value={"$" + g.sales} />
      <Pair label="Tips" value={"$" + g.tips} />
      <Pair label="Ingredients" value={"−$" + g.spent} />
      <Pair label="Wages" value={g.wages ? "−$" + g.wages : "$0"} />
      <Pair label="Burnt pizzas" value={String(g.waste)} />
      <View style={s.line} />
      <Text style={s.text}>{g.advice}</Text>
      <Text style={s.label}>
        {a.practice
          ? "Practice shift"
          : g.settle().xp >= 30
            ? "Chef cap unlocked in Studio"
            : 30 - g.settle().xp + " XP to unlock the chef cap"}
      </Text>
      <Text style={s.label}>
        {a.practice
          ? "Practice leaves your career unchanged."
          : "Best streak " +
            g.best +
            "  ·  " +
            g.settle().stars +
            " reputation"}
      </Text>
      <Btn
        name={a.practice ? "Back to title" : "Collect & continue"}
        run={() => (a.practice ? a.go("title") : a.collect())}
      />
      <Btn name="Replay shift" bg={sage} run={() => a.begin(a.practice)} />
    </>
  );
}
function Content() {
  const a = useCafe(),
    { p, modal: m, g } = a;
  if (a.mode === "results") return <Report />;
  if (m === "Welcome")
    return (
      <>
        <Text style={s.text}>Give your shop a name, or keep ours.</Text>
        <Names />
        <Toggle field="teach" label="Guide my first pizza" />
        <Btn name="Open the shutters" run={() => a.open()} />
      </>
    );
  if (m === "Settings")
    return (
      <>
        <Toggle field="quiet" label="Quiet mode" />
        <Toggle field="reduced" label="Reduce motion" />
        <Toggle field="large" label="Larger controls" />
        <Toggle field="left" label="Camera on left" />
        <Toggle field="teach" label="Station hints" />
        {debugMode && (
          <Btn
            name="Viewport overlay"
            bg={sage}
            run={() => {
              a.debug();
            }}
          />
        )}
        <Btn name="Practice a shift" bg={sage} run={() => a.begin(true)} />
        {a.mode !== "title" && (
          <Btn
            name="Title screen"
            bg={sage}
            run={() => {
              silence();
              a.go("title");
            }}
          />
        )}
        <Text style={s.label}>
          Dough &amp; Co. · Basil Street{"\n"}Original kitchen, characters and
          score. Built with Three.js, Expo and React Native.
        </Text>
        <Btn name="Done" run={() => a.close()} />
      </>
    );
  if (m === "Studio")
    return (
      <>
        <Names />
        {(["tone", "hair", "apron"] as const).map((k, i) => (
          <View style={[s.row, { justifyContent: "space-between" }]} key={k}>
            <Text style={s.text}>{["Skin", "Hair", "Apron"][i]}</Text>
            <View style={[s.row, { gap: 1 }]}>
              {[tones, hair, aprons][i].map((color, j) => (
                <Pressable
                  key={j}
                  accessibilityRole="button"
                  accessibilityLabel={k + " " + (j + 1)}
                  accessibilityState={{ selected: p[k] === j }}
                  onPress={() => a.patch({ [k]: j })}
                  style={{
                    width: 45,
                    height: 45,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <View
                    style={{
                      width: 35,
                      height: 35,
                      borderRadius: 18,
                      backgroundColor:
                        "#" + color.toString(16).padStart(6, "0"),
                      borderWidth: p[k] === j ? 3 : 0,
                      borderColor: gold,
                    }}
                  />
                </Pressable>
              ))}
            </View>
          </View>
        ))}
        <Btn
          name={
            p.xp < 30
              ? "Cap unlocks at 30 XP"
              : p.hat
                ? "Wear chef hat"
                : "Wear cap"
          }
          disabled={p.xp < 30}
          bg={sage}
          run={() => a.patch({ hat: 1 - p.hat })}
        />
        <Btn name="Save look" run={() => a.commit()} />
      </>
    );
  if (m === "Kitchen")
    return (
      <>
        <Text style={s.title}>{p.shop}</Text>
        <Pair label="Day" value={String(p.day)} />
        <Pair label="Cash" value={"$" + p.cash} />
        <Pair label="Best shift" value={p.record + " pizzas"} />
        <Pair label="Pizza kits" value={String(p.stock)} />
        <Text style={s.text}>
          Each pizza uses $3 of ingredients. Empty bins take 2.5 seconds to
          refill.
        </Text>
        <View style={s.line} />
        <Text style={s.title}>Cheese pizza · $12</Text>
        <Text style={s.text}>
          Tap Dough, Prep, Sauce, Prep, Cheese, Prep. Tap Prep again to lift,
          then Oven. When ready, tap Oven, Box and the service bell.
        </Text>
        <Text style={s.title}>Extra cheese · $15</Text>
        <Text style={s.text}>
          Tap Cheese and Prep a second time before lifting. The extra portion
          costs $1.
        </Text>
        <Text style={s.label}>
          Tap ahead while {p.chef} walks. Use the arrow to undo the last step.
        </Text>
        <Btn name="Start shift" run={() => a.begin()} />
      </>
    );
  if (m === "Build")
    return (
      <>
        <Text style={s.text}>Available cash ${p.cash}</Text>
        {(["oven", "shoes"] as const).map((item) => (
          <View key={item} style={{ gap: 9 }}>
            <Text style={s.title}>
              {item === "oven" ? "Brick oven" : "Chef shoes"}
            </Text>
            <Text style={s.text}>
              {item === "oven"
                ? bakeTime(p) +
                  " seconds per pizza" +
                  (p.oven < 2 ? " → " + (bakeTime(p) - 1) + " seconds" : "")
                : (3.9 + p.shoes * 0.8).toFixed(1) +
                  " tiles per second" +
                  (p.shoes < 2 ? " → " + (4.7 + p.shoes * 0.8).toFixed(1) : "")}
            </Text>
            <Btn
              name={
                p[item] === 2
                  ? "Fully upgraded"
                  : "Upgrade for $" + price(p[item])
              }
              bg={sage}
              disabled={p[item] === 2 || p.cash < price(p[item])}
              run={() => {
                a.purchase(item);
              }}
            />
          </View>
        ))}
        <View style={s.line} />
        <Text style={s.text}>Preview the worktop layout</Text>
        <Btn
          name="Swap dough and boxes"
          bg={sage}
          run={() => a.swap("Dough", "Box")}
        />
        <Btn
          name="Swap sauce and cheese"
          bg={sage}
          run={() => a.swap("Sauce", "Cheese")}
        />
        {a.undoBuild && (
          <Btn
            name="Undo last change"
            bg={sage}
            run={() => {
              a.revert();
            }}
          />
        )}
        <Btn name="Confirm layout" run={() => a.commit()} />
      </>
    );
  if (m === "Team")
    return (
      <>
        <Text style={s.title}>Pip · Kitchen assistant</Text>
        <Text style={s.text}>
          Pip restocks four pizza kits when you have one left. You still make
          every pizza.
        </Text>
        <Pair label="Shift wages" value="$6" />
        <Pair label="Available cash" value={"$" + p.cash} />
        <Btn
          name={p.helper ? "On the team" : "Hire Pip for $36"}
          disabled={p.helper || p.cash < 36}
          run={() => a.buy("helper")}
        />
      </>
    );
  if (m === "City")
    return (
      <>
        <Text style={s.title}>Basil Street</Text>
        <Text style={s.text}>Your first neighborhood pizzeria</Text>
        <Pair label="Reputation" value={p.stars + " stars"} />
        <Pair label="Experience" value={p.xp + " XP"} />
        <Text style={s.text}>
          Serve three pizzas for two stars. Serve five without burning one for
          all three.
        </Text>
        <Btn name="Back to the shop" run={() => a.close()} />
      </>
    );
  if (m === "Pause")
    return (
      <>
        <Pair label="Pizzas served" value={String(g.served)} />
        <Pair label="Earnings" value={"$" + g.net} />
        <Toggle field="teach" label="Station hints" />
        <Toggle field="quiet" label="Quiet mode" />
        <Btn name="Resume" run={() => a.close()} />
        <Btn name="Finish shift" bg={sage} run={() => a.results()} />
        <Btn name="Restart shift" bg={sage} run={() => a.begin(a.practice)} />
      </>
    );
  if (m === "Stations")
    return (
      <>
        <Text style={s.text}>
          Choose a station. Cooking resumes when you return.
        </Text>
        {Array.from(new Set(route)).map((n: Station) => (
          <Btn
            key={n}
            name={n}
            bg={a.cue === n ? gold : sage}
            run={() => {
              a.close();
              a.tap(n);
            }}
          />
        ))}
      </>
    );
  return null;
}
function Panel() {
  const a = useCafe(),
    { modal: m, c } = a,
    fixed = a.mode === "results",
    preview = m === "Studio" || m === "Build";
  const [drag] = useState(() =>
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => g.dy > 5,
      onPanResponderRelease: (_, g) => {
        if (g.dy > 38 && a.mode !== "results") a.close();
      },
    }),
  );
  const heading = fixed
    ? a.practice
      ? "Practice results"
      : "Day " + a.p.day + " results"
    : m === "Welcome"
      ? "Your first kitchen"
      : m;
  return (
    <KeyboardAvoidingView
      style={[
        StyleSheet.absoluteFill,
        {
          justifyContent: "flex-end",
          backgroundColor: preview ? "transparent" : "#09251e66",
        },
      ]}
      behavior={native ? "padding" : undefined}
    >
      {!fixed && (
        <Pressable
          style={StyleSheet.absoluteFill}
          accessibilityLabel="Dismiss sheet"
          onPress={() => a.close()}
        />
      )}
      <View
        accessibilityViewIsModal
        style={[
          s.panel,
          {
            maxHeight: Math.max(
              180,
              (c.height - c.top - 7) * (preview && c.height > 600 ? 0.51 : 1),
            ),
            paddingBottom: c.bottom + 12,
          },
        ]}
      >
        <View
          {...drag.panHandlers}
          style={{ alignItems: "center", padding: 4 }}
        >
          <View
            style={{
              width: 45,
              height: 5,
              borderRadius: 4,
              backgroundColor: "#86947d",
            }}
          />
        </View>
        <View style={[s.row, { justifyContent: "space-between" }]}>
          <Text accessibilityRole="header" style={s.title}>
            {heading}
          </Text>
          {!fixed && (
            <Btn
              only
              name="Close"
              icon="close"
              bg={sage}
              run={() => a.close()}
            />
          )}
        </View>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          style={{ flexShrink: 1 }}
          contentContainerStyle={{ gap: 12, paddingBottom: 8 }}
        >
          <Content />
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
  );
}
export default function Restaurant() {
  const [, refresh] = useReducer((n) => n + 1, 0);
  const [a] = useState(() => new Service(refresh));
  const screen = useScreen();
  const { width, height, left, right, top, bottom } = screen,
    { c, world: w } = a;
  Object.assign(c, { width, height, top, bottom });
  const [retry, reset] = useReducer((n) => n + 1, 0);
  useEffect(() => {
    void a.load().then(() =>
      AccessibilityInfo.isReduceMotionEnabled()
        .then((reduced) => {
          if (reduced && !a.career) a.patch({ reduced: true });
        })
        .catch(() => {}),
    );
    const sub = AppState.addEventListener("change", (v) =>
      a.background(v !== "active"),
    );
    return () => {
      sub.remove();
      a.stop();
      silence();
    };
  }, [a]);
  const ready = w && a.readySave;
  return (
    <ctx.Provider value={a}>
      <View style={s.root}>
        <Surface
          key={retry}
          ready={a.attach}
          gesture={a.gesture}
          fail={a.fail}
        />
        <View
          style={[
            StyleSheet.absoluteFill,
            { left: left + 10, right: right + 10 },
          ]}
          pointerEvents="box-none"
        >
          {ready && !a.failed ? (
            a.mode === "title" ? (
              <Title />
            ) : a.mode === "plan" ? (
              <Plan />
            ) : a.mode === "shift" ? (
              <Shift />
            ) : a.mode === "opening" ? (
              <View style={[s.float, { bottom: bottom + 16 }]}>
                <Btn name="Skip" bg={paper} run={() => a.go("plan")} />
              </View>
            ) : null
          ) : (
            <View
              style={[
                StyleSheet.absoluteFill,
                {
                  alignItems: "center",
                  justifyContent: "center",
                  backgroundColor: pine,
                  gap: 16,
                },
              ]}
            >
              <Biscuit size={130} />
              <Text style={[s.title, { color: paper }]}>Dough &amp; Co.</Text>
              <Text style={[s.text, { color: paper }]}>
                {a.failed
                  ? "The 3D kitchen could not start."
                  : !w
                    ? "Building the kitchen…"
                    : "Opening your save…"}
              </Text>
              {a.failed && (
                <Btn
                  name="Retry"
                  bg={gold}
                  run={() => {
                    a.retry();
                    reset();
                  }}
                />
              )}
            </View>
          )}
        </View>
        {!!(a.saveError || a.toast) && (
          <View pointerEvents="none" style={[s.float, { top: top + 89 }]}>
            <Text style={[s.paper, s.text]}>{a.saveError || a.toast}</Text>
          </View>
        )}
        {(!!a.modal || a.mode === "results") && <Panel />}
        {debugMode && c.debug && w && (
          <View pointerEvents="none" style={StyleSheet.absoluteFill}>
            <View
              style={{
                position: "absolute",
                top,
                bottom,
                left,
                right,
                borderWidth: 2,
                borderColor: "cyan",
              }}
            />
            {w.targets.map((t) => (
              <View
                key={t.s}
                style={{
                  position: "absolute",
                  left: t.x - t.w / 2,
                  top: t.y - t.h / 2,
                  width: t.w,
                  height: t.h,
                  borderColor: "#ffee44",
                  borderWidth: 2,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Text style={{ backgroundColor: "white", fontSize: 11 }}>
                  {t.s}
                </Text>
              </View>
            ))}
            <Text
              style={{
                position: "absolute",
                top: top + 77,
                backgroundColor: "black",
                color: "white",
                fontSize: 11,
              }}
            >
              {width}×{height} · {top}/{bottom} · {w.gl.drawingBufferWidth}×
              {w.gl.drawingBufferHeight} · {w.calls} calls · {w.triangles} tris
            </Text>
          </View>
        )}
      </View>
    </ctx.Provider>
  );
}
