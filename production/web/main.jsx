import { AppRegistry } from "react-native";
import Restaurant from "../src/restaurant";
AppRegistry.registerComponent("Dough", () => Restaurant);
AppRegistry.runApplication("Dough", {
  rootTag: document.getElementById("root"),
});
if (
  "serviceWorker" in navigator &&
  location.protocol !== "file:" &&
  import.meta.env.PROD
)
  navigator.serviceWorker
    .register("./sw.js", { scope: "./", updateViaCache: "none" })
    .catch(() => {
      document.getElementById("offline").hidden = false;
    });
