import { useEffect, useRef, useState } from "react"

import { days, shows } from "./season.json"
import streets from "./streets.svg?url"

const date = (i: number) =>
  i < 28
    ? String(i + 4).padStart(2, "0") + "/01"
    : String(i - 27).padStart(2, "0") + "/02"
const peak = Math.max(...days.map((groups) => groups.length))
export function Calendar() {
  const [day, pick] = useState<number | null>(null)
  return (
    <section>
      <h2>46 jours de carnaval</h2>
      <p>Nombre de groupes signalés par jour, de 6 h à 6 h le lendemain.</p>
      <div className="weeks">
        <span />
        {days.map((_, i) =>
          i % 7 === 0 ? <small key={i}>{date(i)}</small> : null,
        )}
        {["Dim", "Lun", "Mar", "Mer", "Jeu", "Ven", "Sam"].map((w, i) => (
          <small key={w} style={{ gridRow: i + 2, gridColumn: 1 }}>
            {w}
          </small>
        ))}
        {days.map((groups, i) => {
          const count = groups.length
          const label =
            date(i) + " · " + count + (count === 1 ? " groupe" : " groupes")
          const week = Math.floor(i / 7)
          return (
            <button
              key={i}
              style={{
                gridColumn: 2 + week,
                gridRow: 2 + (i % 7),
                background:
                  count === 0
                    ? "white"
                    : `color-mix(in srgb, #390e89 ${Math.sqrt(count / peak) * 100}%, white)`,
              }}
              aria-label={label}
              onPointerEnter={(event) => {
                if (event.pointerType !== "touch") pick(i)
              }}
              onPointerLeave={(event) => {
                if (event.pointerType !== "touch") pick(null)
              }}
              onFocus={() => pick(i)}
              onBlur={() => pick(null)}
              onClick={(event) => {
                event.currentTarget.focus({ preventScroll: true })
                pick(i)
              }}
              onKeyDown={(event) => {
                if (event.key === "Escape") pick(null)
              }}
            >
              {day === i && (
                <span
                  role="tooltip"
                  className={
                    week < 2
                      ? "align-start"
                      : week > 4
                        ? "align-end"
                        : undefined
                  }
                >
                  {label}
                </span>
              )}
            </button>
          )
        })}
      </div>
    </section>
  )
}
const ink = ["#5520d9", "#bd3510", "#006e72", "#a00968", "#1647ab"]
const clock = (t: number) =>
  Math.floor(t / 60) + " h " + String(Math.floor(t % 60)).padStart(2, "0")
type Track = (typeof shows)[number][number]
// Each frame contains the street vertices from the preceding intersection.
function trail(track: Track, t: number) {
  const points: number[][] = []
  for (const frame of track.frames) {
    if (frame.minute <= t) {
      points.push(...frame.points)
      continue
    }
    const previous = track.frames[track.frames.indexOf(frame) - 1]
    if (!previous) break
    const lengths = frame.points.map(([x = 0, y = 0], i) => {
      const [a = x, b = y] = frame.points[i - 1] ?? []
      return Math.hypot(x - a, y - b)
    })
    let remaining =
      (lengths.reduce((s, n) => s + n, 0) * (t - previous.minute)) /
      (frame.minute - previous.minute)
    for (const [i, p] of frame.points.entries()) {
      const length = lengths[i] ?? 0
      if (length <= remaining) {
        points.push(p)
        remaining -= length
        continue
      }
      const [x = 0, y = 0] = frame.points[i - 1] ?? []
      points.push([
        x + (((p[0] ?? x) - x) * remaining) / length,
        y + (((p[1] ?? y) - y) * remaining) / length,
      ])
      break
    }
    break
  }
  return points
}
export function Replay() {
  const [night, setNight] = useState(0),
    [solo, focus] = useState(""),
    [playingFrom, play] = useState<number | null>(null),
    [time, seek] = useState(1194)
  const tracks = (shows[night] ?? []).filter((g) => !solo || g.name === solo)
  const minutes = tracks.flatMap((g) => g.frames.map((f) => f.minute)),
    start = Math.min(...minutes),
    end = Math.max(...minutes)
  useEffect(() => {
    if (playingFrom === null) return
    const origin = performance.now(),
      initial = playingFrom
    const timer = window.setInterval(() => {
      const t = initial + (performance.now() - origin) * 0.006
      seek(Math.min(t, end))
      if (t >= end) play(null)
    }, 40)
    return () => window.clearInterval(timer)
  }, [playingFrom, end])
  const boxes: number[][] = []
  return (
    <section className="replay">
      <b>Pointe-à-Pitre · Parcours estimés</b>
      <h2>Rejoue la soirée</h2>
      <div className="choices">
        {["17 février", "25 janvier"].map((n, i) => (
          <button
            key={n}
            aria-pressed={night === i}
            onClick={() => {
              play(null)
              focus("")
              setNight(i)
              seek(i ? 1138 : 1194)
            }}
          >
            {n}
          </button>
        ))}
        <strong>{clock(time)}</strong>
      </div>
      <svg
        role="img"
        aria-label="Déplacements simulés à Pointe-à-Pitre"
        viewBox="0 0 570 612"
      >
        <image href={streets} width="570" height="612" />
        {tracks.map((g) => {
          const line = trail(g, time),
            point = line.at(-1)
          if (!point) return null
          const [x = 0, y = 0] = point,
            color = ink[shows[night]?.indexOf(g) ?? 0],
            active = time <= (g.frames.at(-1)?.minute ?? 0)
          const w = g.name.length * 12 + 30,
            left = Math.max(5, Math.min(x - w / 2, 565 - w))
          const top =
            [-55, 20, -100, 65, -145, 110]
              .map((delta) => y + delta)
              .find(
                (v) =>
                  v > 0 &&
                  v < 570 &&
                  !boxes.some(
                    ([a = 0, b = 0, c = 0]) =>
                      Math.abs(b - v) < 40 && a < left + w && a + c > left,
                  ),
              ) ?? 5
          if (active) boxes.push([left, top, w])
          return (
            <g key={g.name} fill={color} opacity={active ? 1 : 0.3}>
              <polyline
                stroke={color}
                fill="none"
                strokeWidth="7"
                strokeLinejoin="round"
                points={line.join(" ")}
              />
              {active && (
                <>
                  <line
                    x1={x}
                    y1={y}
                    x2={left + w / 2}
                    y2={top + 17}
                    stroke={color}
                    strokeWidth="3"
                  />
                  <circle cx={x} cy={y} r={11} stroke="white" strokeWidth="4" />
                  <rect x={left} y={top} width={w} height="35" rx="8" />
                  <text
                    x={left + w / 2}
                    y={top + 25}
                    textAnchor="middle"
                    fill="white"
                  >
                    {g.name}
                  </text>
                </>
              )}
            </g>
          )
        })}
      </svg>
      <div className="choices">
        <button
          onClick={() => {
            if (time >= end) seek(start)
            play(playingFrom !== null ? null : time >= end ? start : time)
          }}
        >
          {playingFrom !== null ? "Pause" : time >= end ? "Rejouer" : "Lecture"}
        </button>
        <input
          aria-label="Heure de la soirée"
          type="range"
          min={start}
          max={end}
          step={0.01}
          value={time}
          onChange={(e) => {
            play(null)
            seek(+e.target.value)
          }}
        />
      </div>
      <div className="choices">
        {shows[night]?.map((g, i) => (
          <button
            key={g.name}
            aria-pressed={solo === g.name}
            onClick={() => {
              play(null)
              focus(solo === g.name ? "" : g.name)
              seek(g.frames[0]?.minute ?? start)
            }}
          >
            <i style={{ background: ink[i] }} />
            {g.name}
          </button>
        ))}
      </div>
      <p>
        Choisis un groupe pour l’isoler. Les tracés pâles indiquent les
        séquences terminées.
      </p>
      <small>
        Simulation entre carrefours sur le réseau de rues, à partir de
        signalements sélectionnés. Les heures de réception sont arrondies à cinq
        minutes. Le parcours réel peut différer. Carte et itinéraires ©{" "}
        <a href="https://www.openstreetmap.org/copyright">
          OpenStreetMap et ses contributeurs
        </a>{" "}
        (ODbL).
      </small>
    </section>
  )
}
interface Block {
  name: string
  dates: string[]
}
function tiles(
  items: Block[],
  ratio: number,
  x = 0,
  y = 0,
  w = 100,
  h = 100,
): (Block & { x: number; y: number; w: number; h: number })[] {
  const first = items[0]
  if (!first) return []
  if (items.length === 1) return [{ ...first, x, y, w, h }]
  const total = items.reduce((s, g) => s + g.dates.length, 0)
  let n = 1,
    sum = first.dates.length
  while (n < items.length - 1) {
    const next = items[n]?.dates.length ?? 0
    if (Math.abs(sum + next - total / 2) >= Math.abs(sum - total / 2)) break
    sum += next
    n++
  }
  const dx = w * ratio >= h ? (w * sum) / total : 0,
    dy = w * ratio < h ? (h * sum) / total : 0
  return [
    ...tiles(items.slice(0, n), ratio, x, y, dx || w, dy || h),
    ...tiles(items.slice(n), ratio, x + dx, y + dy, w - dx, h - dy),
  ]
}
export function Groups() {
  const container = useRef<HTMLDivElement>(null)
  const [ratio, resize] = useState(1)
  useEffect(() => {
    const element = container.current
    if (!element) return
    const observer = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect
      if (rect?.height) resize(rect.width / rect.height)
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [])
  const [period, change] = useState(0),
    [selected, select] = useState("")
  const data = Array.from(new Set(days.flat()))
    .map((name) => ({
      name,
      dates: days.flatMap((groups, i) =>
        groups.includes(name) &&
        [i % 7 === 0 || i >= 44, i < 28, i >= 28, true][period]
          ? [date(i)]
          : [],
      ),
    }))
    .filter((b) => b.dates.length)
    .sort((a, b) => b.dates.length - a.dates.length)
  const current = data.find((g) => g.name === selected) ?? data[0]
  return (
    <section>
      <h2>Les groupes au fil des jours</h2>
      <p>
        La surface de chaque bloc représente le nombre de jours où le groupe a
        été signalé.
      </p>
      <div className="choices">
        {[
          "7 dimanches + 17 et 18 février",
          "Janvier",
          "Février",
          "46 jours",
        ].map((label, i) => (
          <button
            key={label}
            aria-pressed={i === period}
            onClick={() => change(i)}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="blocks" ref={container}>
        {tiles(data, ratio).map(({ name, dates, x, y, w, h }) => (
          <button
            key={name}
            title={name + " · " + dates.length + " j"}
            onClick={() => select(name)}
            aria-pressed={current?.name === name}
            style={{
              left: x + "%",
              top: y + "%",
              width: w + "%",
              height: h + "%",
              background:
                dates.length >= 7
                  ? "var(--purple)"
                  : dates.length >= 5
                    ? "var(--sun)"
                    : dates.length >= 3
                      ? "var(--lilac)"
                      : "#ebdfff",
              color: dates.length >= 7 ? "white" : "var(--ink)",
            }}
          >
            <span>
              {name}
              <small>{dates.length} j</small>
            </span>
          </button>
        ))}
      </div>
      <p aria-live="polite">
        <strong>{current?.name}</strong> · {current?.dates.join(" · ")}
      </p>
    </section>
  )
}
