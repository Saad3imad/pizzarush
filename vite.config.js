import { viteSingleFile } from "vite-plugin-singlefile";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
const notices = ["three", "@fontsource/barlow-condensed", "@fontsource/inter"]
  .map((name) => readFileSync("node_modules/" + name + "/LICENSE", "utf8"))
  .join("\n");
export default {
  base: "./",
  assetsInclude: ["**/*.glb"],
  plugins: [
    viteSingleFile(),
    {
      name: "pizza-offline",
      apply: "build",
      writeBundle({ dir }) {
        const source = readFileSync("scripts/sw.js", "utf8");
        const hash = createHash("sha256").update(source);
        for (const name of ["index.html", ...readdirSync("public").sort()])
          hash.update(readFileSync(dir + "/" + name));
        writeFileSync(
          dir + "/sw.js",
          source.replace("BUILD_DIGEST", hash.digest("hex").slice(0, 16)),
        );
      },
    },
    {
      name: "license-notices",
      transformIndexHtml: {
        order: "post",
        handler: (html) => html + "\n<!--\n" + notices + "\n-->",
      },
    },
  ],
  build: { chunkSizeWarningLimit: 2000 },
};
