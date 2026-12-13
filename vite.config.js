import { viteSingleFile } from "vite-plugin-singlefile";
import { readFileSync } from "node:fs";
const notices = ["three", "@fontsource/barlow-condensed", "@fontsource/inter"]
  .map((name) => readFileSync("node_modules/" + name + "/LICENSE", "utf8"))
  .join("\n");
export default {
  assetsInclude: ["**/*.glb"],
  plugins: [
    viteSingleFile(),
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
