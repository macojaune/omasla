/** Check the six historical Convex statistics on an isolated, loopback-only rehearsal. */
import assert from "node:assert/strict"
import { readFile } from "node:fs/promises"

const [source, mappingFile, origin] = process.argv.slice(2)
if (!source || !mappingFile || !origin)
  throw new Error(
    "Expected source-positions.jsonl, group-mapping.json and http://127.0.0.1:<port>",
  )
const url = new URL(origin)
assert.equal(url.protocol, "http:")
assert.equal(url.hostname, "127.0.0.1")
const rows = (await readFile(source, "utf8"))
  .trim()
  .split("\n")
  .map((line) => JSON.parse(line))
// Convex's default query order is ascending creation time.
rows.sort(
  (a, b) => a._creationTime - b._creationTime || a._id.localeCompare(b._id),
)
const groups = JSON.parse(await readFile(mappingFile, "utf8"))
const byId = new Map(groups.map((g) => [g.prodId, g]))
const trackers = new Set()
const countByGroup = new Map()
const countByCell = new Map()
const positionsByDay = new Map()
const groupsByDay = new Map()
const hours = Array(24).fill(0)
let app = 0
function count(counts, key) {
  counts.set(key, (counts.get(key) ?? 0) + 1)
}
function daily(counts) {
  return Array.from(counts)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, total]) => ({ date, count: total }))
}
for (const p of rows) {
  assert.ok(byId.has(p.group), "Position references an unmapped group")
  if (p.fromApp) app++
  if (p.owner) trackers.add(p.owner)
  const date = new Date(p._creationTime)
  hours[date.getUTCHours()]++
  count(positionsByDay, date.toISOString().slice(0, 10))
  count(countByGroup, p.group)
  const cell = [p.latitude, p.longitude].map(
    (n) => Math.round(n / 0.001) * 0.001,
  )
  count(countByCell, cell.join(","))
}
for (const g of groups)
  count(groupsByDay, new Date(g.creationTime).toISOString().slice(0, 10))
const sortedCounts = (counts) => Array.from(counts).sort((a, b) => b[1] - a[1])
const expected = {
  getStats: {
    totalGroups: groups.length,
    totalPositions: rows.length,
    appPositions: app,
    webPositions: rows.length - app,
    uniqueTrackers: trackers.size,
  },
  getTopGroups: sortedCounts(countByGroup)
    .slice(0, 10)
    .map(([id, total]) => ({
      id: byId.get(id).targetId,
      title: byId.get(id).title,
      count: total,
    })),
  getHotspots: sortedCounts(countByCell)
    .slice(0, 20)
    .map(([key, total]) => {
      const [lat, lng] = key.split(",").map(Number)
      return { lat, lng, count: total }
    }),
  getActivityByHour: hours.map((total, hour) => ({ hour, count: total })),
  getActivityByDay: daily(positionsByDay),
  getGroupCreationsByDay: daily(groupsByDay),
}
for (const [name, target] of Object.entries(expected)) {
  const response = await fetch(new URL("/api/query", url), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ path: "stats:" + name, args: {}, format: "json" }),
  })
  assert.ok(response.ok, name + " HTTP " + response.status)
  const result = await response.json()
  assert.equal(result.status, "success", name)
  // Diagnostics contain only aggregate counts. Keep source IDs and geographic cells private.
  try {
    assert.deepEqual(result.value, target)
  } catch {
    throw new Error(name + " differs from the archived source")
  }
  console.log(name + " OK")
}
