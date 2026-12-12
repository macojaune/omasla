import type { Map } from "mapbox-gl"

// Keep Mapbox's real geometry, road classes, collisions and attribution.
// Changing the paint in place also keeps the camera intact across themes.
export function paintStreets(map: Map, dark: boolean) {
  const c = dark
    ? {
        land: "#302743",
        building: "#483954",
        park: "#25645a",
        water: "#075467",
        coast: "#137c86",
        road: "#807693",
        major: "#c99364",
        edge: "#3a304a",
        ink: "#efe7ff",
        label: "#ffdb78",
        halo: "#261c38",
        marine: "#b9f4f3",
      }
    : {
        land: "#efe7d5",
        building: "#ded2bd",
        park: "#afd790",
        water: "#70d3db",
        coast: "#25a5b6",
        road: "#fffdf4",
        major: "#ffce63",
        edge: "#d6c6b7",
        ink: "#4c4057",
        label: "#472b79",
        halo: "#fff8ec",
        marine: "#095767",
      }
  for (const layer of map.getStyle()?.layers ?? []) {
    const { id } = layer
    if (layer.type === "background")
      map.setPaintProperty(id, "background-color", c.land)
    if (!("source-layer" in layer)) continue
    const source = layer["source-layer"]
    const water = source === "water" || source === "waterway"
    if (layer.type === "fill") {
      if (water) map.setPaintProperty(id, "fill-color", c.water)
      else if (source === "building") {
        map.setPaintProperty(id, "fill-color", c.building)
        map.setPaintProperty(id, "fill-outline-color", c.edge)
      } else if (source === "landuse" || source === "landcover") {
        map.setPaintProperty(
          id,
          "fill-color",
          /park|grass|wood|green|forest|vegetation|landcover/.test(id)
            ? c.park
            : [
                "match",
                ["get", "class"],
                [
                  "park",
                  "grass",
                  "wood",
                  "scrub",
                  "garden",
                  "national_park",
                  "pitch",
                  "wetland",
                  "forest",
                ],
                c.park,
                c.land,
              ],
        )
      }
    } else if (layer.type === "line") {
      if (water) map.setPaintProperty(id, "line-color", c.coast)
      else if (source === "road" && !/rail|ferry|traffic/.test(id)) {
        const color = /case|casing|outline|shadow/.test(id)
          ? c.edge
          : /motorway|trunk|primary/.test(id)
            ? c.major
            : c.road
        map.setPaintProperty(id, "line-color", color)
      }
    } else if (layer.type === "symbol" && layer.layout?.["text-field"]) {
      const district =
        source === "place_label" || /neighborhood|settlement|locality/.test(id)
      const sea = /water|marine|ocean/.test(id)
      map.setPaintProperty(
        id,
        "text-color",
        sea ? c.marine : district ? c.label : c.ink,
      )
      map.setPaintProperty(id, "text-halo-color", sea ? c.water : c.halo)
      map.setPaintProperty(id, "text-halo-width", district ? 1.8 : 1.2)
      if (district) map.setLayoutProperty(id, "text-letter-spacing", 0.08)
    }
  }
}
