import { ScrollView, View } from "react-native"
import { SafeAreaView } from "react-native-safe-area-context"
import { useLocalSearchParams, useRouter } from "expo-router"

import GroupDetailPanel from "~/components/group-detail-panel"
import GroupEmblem from "~/components/group-emblem"
import { useCatalog } from "~/lib/catalog"
import { visiblePosition } from "~/lib/catalog-model"
import { Button, Label, LoadingIndicator, Notice, styles } from "~/theme/ui"

export default function DirectoryGroup() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const router = useRouter()
  const catalog = useCatalog()
  const data = catalog.data
  const group = data?.groups.find((entry) => entry.id === id)
  return (
    <SafeAreaView edges={["left", "right"]} style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={styles.content}>
        {group && data ? (
          <>
            <View
              style={{ flexDirection: "row", alignItems: "center", gap: 16 }}
            >
              <GroupEmblem group={group} size={60} />
              <Label
                accessibilityRole="header"
                style={[styles.title, { flex: 1 }]}
              >
                {group.title}
              </Label>
            </View>
            <GroupDetailPanel
              group={group}
              catalog={data}
              now={catalog.now}
              offline={catalog.offline}
              canWrite={catalog.canWrite}
              userLocation={null}
            />
            {visiblePosition(group, data, catalog.now) && (
              <Button
                title="Voir sur la carte"
                icon="map"
                variant="secondary"
                onPress={() =>
                  router.navigate({
                    pathname: "/",
                    params: { groupId: group.id },
                  })
                }
              />
            )}
          </>
        ) : catalog.loaded ? (
          <Notice>
            {catalog.error ?? "La fiche de ce groupe est indisponible."}
          </Notice>
        ) : (
          <LoadingIndicator />
        )}
      </ScrollView>
    </SafeAreaView>
  )
}
