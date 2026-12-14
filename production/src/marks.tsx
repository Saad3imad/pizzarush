import Svg, { Path, Circle, G } from "react-native-svg";
export const line = {
  Kitchen:
    "M3 9V5l2-2h14l2 2v4q-2 4-6 1-3 3-6 0-4 3-6-1ZM5 12v9h14v-9M10 21v-6h4v6M9 4v5m6-5v5",
  Build: "m3 7 5-4 5 1 8 8-4 4-7-8-5 2zM12 11 4 19l2 2 8-8",
  Team: "M15 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM3 21v-2a7 6 0 0 1 14 0v2zM18 5q5 3 0 6m1 3q3 1 3 6",
  City: "M2 6l7-3 6 3 7-3v15l-7 3-6-3-7 3V6ZM9 3v15m6-12v15",
  Studio: "M6 15a5 5 0 1 1 2-9 5 5 0 0 1 9 0 5 5 0 1 1 1 9v6H6zM6 17h12",
  pause: "M8 5v14M16 5v14",
  back: "M9 5 3 11l6 6M4 11h10q7 0 7 8",
  close: "M5 5l14 14M5 19 19 5",
  camera:
    "M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0Z",
  more: "M4 12h16M12 4v16",
  less: "M4 12h16",
  rotate: "M4 10a8 8 0 1 1 1 7M3 4v7h7",
  clock: "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 7v5l4 2",
  check: "M4 12l5 5L20 6",
  settings:
    "M3 7h3m5 0h10M3 17h10m5 0h3M11 7a2.5 2.5 0 1 0-5 0 2.5 2.5 0 1 0 5 0ZM18 17a2.5 2.5 0 1 0-5 0 2.5 2.5 0 1 0 5 0Z",
  arrow: "M4 12h16m-6-6 6 6-6 6",
  star: "m12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z",
};
export type IconName = keyof typeof line;
export function Icon({
  name,
  color = "#174635",
  size = 24,
}: {
  name: IconName;
  color?: string;
  size?: number;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d={line[name]}
        stroke={color}
        fill={name === "star" ? color : "none"}
        strokeWidth={name === "pause" ? 4.3 : 2.1}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}
export function Pie() {
  return (
    <Svg width={42} height={42} viewBox="0 0 44 44">
      <Circle
        cx={22}
        cy={22}
        r={20}
        fill="#d0842d"
        stroke="#843c20"
        strokeWidth={1.6}
      />
      <Circle
        cx={22}
        cy={22}
        r={15.6}
        stroke="#c04623"
        strokeWidth={2.5}
        fill="#ffda61"
      />
      <Path d="M22 6v32M6 22h32M11 11l22 22M11 33l22-22" stroke="#d18821" />
      <Path
        d="M24 19Q22 10 32 10Q31 19 24 19M18 27Q10 24 11 32Q17 33 18 27"
        fill="#428034"
      />
    </Svg>
  );
}
export function Biscuit({ size = 86 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 128 128">
      <G stroke="#572817" strokeWidth={4} strokeLinejoin="round">
        <Path
          fill="#ed5a28"
          d="M24 98Q0 65 15 23Q37 24 51 49H77Q94 23 113 23Q127 65 104 98Z"
        />
        <Path
          fill="#ff9c33"
          d="M12 81Q13 42 64 39Q115 42 116 81Q118 111 64 113Q10 111 12 81Z"
        />
        <Path
          fill="#fff2ce"
          d="M32 47V36C10 29 27 3 46 13Q64 -2 82 13C103 2 118 30 96 36V47Q64 40 32 47Z"
        />
      </G>
      <Path
        d="M32 40Q64 32 96 40M52 35L48 26M76 35L80 26"
        stroke="#d9ac70"
        strokeWidth={4}
        strokeLinecap="round"
        fill="none"
      />
      <Path
        d="M49 46l6 11 3-12m6 0 3 15 4-15m5 0 1 12 6-11M15 72l15 6-16 2m100-8-15 6 16 2"
        fill="#be5020"
      />
      <Path
        d="M27 91Q29 76 53 80Q64 70 75 80Q99 76 101 91Q97 110 64 110Q31 110 27 91"
        fill="#fff1ce"
      />
      <Path
        d="M34 71q6-9 13 0m34 0q7-9 13 0M51 89q7 6 13-3 5 9 13 3"
        stroke="#512719"
        strokeWidth={4.5}
        strokeLinecap="round"
        fill="none"
      />
      <Path d="M56 80q8-4 16 0l-8 8z" fill="#682f21" />
    </Svg>
  );
}
