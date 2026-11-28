// Writes capacitor.config.json for the fully offline app (files are bundled inside the APK).
import fs from "node:fs";

const config = {
  appId: process.env.APP_ID || "com.momentum.app",
  appName: process.env.APP_NAME || "momentum2.0",
  webDir: "www",
  server: { androidScheme: "https" },
  android: { allowMixedContent: false, webContentsDebuggingEnabled: false },
};
fs.writeFileSync("capacitor.config.json", JSON.stringify(config, null, 2));
console.log("Wrote capacitor.config.json");
