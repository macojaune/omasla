import type { ConfigContext, ExpoConfig } from "expo/config"

const iconForeground = "./assets/icon-foreground.png"
const iconBackground = "#361097"

// EAS provides the profile on the worker, after loading the project's variables.
const profile = process.env.EAS_BUILD_PROFILE
if (profile === "preview" || profile === "beta") {
  const clerkKey = process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY?.match(
    /^pk_test_([A-Za-z0-9+/_-]+=*)$/,
  )
  const clerkHost = Buffer.from(clerkKey?.[1] ?? "", "base64url").toString(
    "utf8",
  )
  if (
    process.env.EXPO_PUBLIC_API_URL !== "https://omasla-dev.marvinl.com" ||
    process.env.EXPO_PUBLIC_CONVEX_URL !==
      "https://lovable-rhinoceros-529.convex.cloud" ||
    clerkHost !== "living-hare-1417.clerk.accounts.dev$"
  ) {
    throw new Error(
      "Build interrompu. Vérifie les variables publiques API, Convex et Clerk d’Omasla DEV dans l’environnement EAS preview.",
    )
  }
}

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: "Omasla",
  slug: "omasla-app",
  owner: "marvinldotcom",
  scheme: "omasla",
  version: "2.0.0",
  orientation: "portrait",
  icon: "./assets/icon.png",
  userInterfaceStyle: "automatic",
  updates: { url: "https://u.expo.dev/1674bb77-7b4b-4066-a363-51d3329987c7" },
  ios: {
    bundleIdentifier: "com.marvinl.omasla",
    supportsTablet: true,
    infoPlist: {
      ITSAppUsesNonExemptEncryption: false,
      UIBackgroundModes: ["location"],
    },
  },
  android: {
    package: "com.marvinl.omasla",
    // The app only needs its private storage and never draws over other apps.
    blockedPermissions: [
      "android.permission.READ_EXTERNAL_STORAGE",
      "android.permission.WRITE_EXTERNAL_STORAGE",
      "android.permission.SYSTEM_ALERT_WINDOW",
    ],
    ...(process.env.GOOGLE_SERVICES_JSON
      ? { googleServicesFile: process.env.GOOGLE_SERVICES_JSON }
      : {}),
    ...(process.env.GOOGLE_MAPS_API_KEY
      ? { config: { googleMaps: { apiKey: process.env.GOOGLE_MAPS_API_KEY } } }
      : {}),
    adaptiveIcon: {
      foregroundImage: iconForeground,
      backgroundColor: iconBackground,
    },
  },
  web: { bundler: "metro", output: "single", favicon: "./assets/icon.png" },
  extra: {
    androidMapsConfigured: Boolean(process.env.GOOGLE_MAPS_API_KEY),
    eas: { projectId: "1674bb77-7b4b-4066-a363-51d3329987c7" },
  },
  experiments: { typedRoutes: true },
  plugins: [
    "@maplibre/maplibre-react-native",
    "expo-router",
    ["@clerk/expo", { appleSignIn: false }],
    "expo-secure-store",
    [
      "expo-splash-screen",
      {
        image: iconForeground,
        // The adaptive foreground includes padding, leaving a 129 dp mark.
        imageWidth: 288,
        backgroundColor: iconBackground,
      },
    ],
    [
      "expo-location",
      {
        isIosBackgroundLocationEnabled: true,
        isAndroidBackgroundLocationEnabled: true,
        isAndroidForegroundServiceEnabled: true,
        locationWhenInUsePermission:
          "Ta position permet de te retrouver sur la carte, d’ajouter la position d’un groupe ou de diffuser celle du tien, uniquement à ta demande.",
        locationAlwaysAndWhenInUsePermission:
          "En tant que membre d’un groupe, partage la position de ton groupe même lorsque l’écran est verrouillé, jusqu’à l’arrêt du suivi.",
      },
    ],
    "expo-notifications",
  ],
  runtimeVersion: { policy: "appVersion" },
})
