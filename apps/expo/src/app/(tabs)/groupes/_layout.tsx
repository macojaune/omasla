import { Stack } from "expo-router"

import { usePalette } from "~/theme/ui"

export const unstable_settings = { initialRouteName: "index" }

export default function DirectoryLayout() {
  const c = usePalette()
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: c.surface },
        headerTintColor: c.ink,
        headerShadowVisible: false,
        contentStyle: { backgroundColor: c.surface },
      }}
    >
      <Stack.Screen
        name="index"
        options={{ headerShown: false, title: "Groupes" }}
      />
      <Stack.Screen
        name="[id]"
        options={{ title: "Fiche groupe", headerBackTitle: "Groupes" }}
      />
    </Stack>
  )
}
