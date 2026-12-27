import type { ExpoConfig } from "expo/config";

const config: ExpoConfig = {
  name: "元气运动搭子",
  slug: "dazi",
  version: "0.1.0",
  orientation: "portrait",
  scheme: "dazi",
  userInterfaceStyle: "automatic",
  ios: {
    supportsTablet: false,
    bundleIdentifier: "com.dazi.app",
  },
  android: {
    package: "com.dazi.app",
  },
  plugins: [
    "expo-router",
    "expo-secure-store",
    "expo-sqlite",
    [
      "expo-notifications",
      {
        color: "#239F83",
      },
    ],
  ],
  experiments: {
    typedRoutes: true,
  },
};

export default config;
