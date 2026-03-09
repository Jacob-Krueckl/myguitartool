const NATURAL_NOTES = ["A", "B", "C", "D", "E", "F", "G"]

const CHROMATIC_NOTES = [
  "A",
  "A#/Bb",
  "B",
  "C",
  "C#/Db",
  "D",
  "D#/Eb",
  "E",
  "F",
  "F#/Gb",
  "G",
  "G#/Ab"
]

export function getNotePool(includeAccidentals) {
  return includeAccidentals ? CHROMATIC_NOTES : NATURAL_NOTES
}

export function getRandomNote(pool, exclude = null) {
  if (!pool || pool.length === 0) return null

  let candidates = pool

  if (exclude && pool.length > 1) {
    candidates = pool.filter((note) => note !== exclude)
  }

  const index = Math.floor(Math.random() * candidates.length)
  return candidates[index]
}

export function buildInitialQueue(pool) {
  const current = getRandomNote(pool)
  const next = getRandomNote(pool, current)

  return {
    previous: null,
    current,
    next
  }
}
