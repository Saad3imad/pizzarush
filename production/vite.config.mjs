import { viteSingleFile } from "vite-plugin-singlefile";
import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
export default {
  root: "web",
  base: "./",
  resolve: {
    alias: [
      {
        find: "react-native-svg",
        replacement: new URL("./web/svg.jsx", import.meta.url).pathname.replace(
          /^\/(.:)/,
          "$1",
        ),
      },
      { find: /^react-native$/, replacement: "react-native-web" },
    ],
    extensions: [
      ".web.tsx",
      ".web.ts",
      ".web.js",
      ".ts",
      ".tsx",
      ".jsx",
      ".js",
      ".mjs",
      ".json",
    ],
  },
  define: {
    __DEV__: false,
    "process.env.NODE_ENV": JSON.stringify("production"),
  },
  esbuild: { jsx: "automatic" },
  build: {
    rollupOptions: {
      onwarn(w, handler) {
        if (w.code !== "MODULE_LEVEL_DIRECTIVE") handler(w);
      },
    },
    outDir: "../dist",
    emptyOutDir: true,
  },
  plugins: [
    viteSingleFile(),
    {
      name: "notices",
      transformIndexHtml: {
        order: "post",
        handler(html) {
          const texts = [
            "three",
            "react",
            "react-dom",
            "react-native-web",
            "scheduler",
            "@babel/runtime",
            "invariant",
            "fbjs",
            "styleq",
            "react-native",
          ].map((pkg) =>
            readFileSync("node_modules/" + pkg + "/LICENSE", "utf8"),
          );
          return (
            html +
            "\n<!--\n" +
            texts.join("\n").replaceAll("--", "- -") +
            "\n-->"
          );
        },
      },
    },
    {
      name: "offline",
      closeBundle() {
        const digest = createHash("sha256")
          .update(readFileSync("dist/index.html"))
          .digest("hex")
          .slice(0, 16);
        writeFileSync(
          "dist/sw.js",
          readFileSync("scripts/worker.js", "utf8").replace("DIGEST", digest),
        );
      },
    },
  ],
};
