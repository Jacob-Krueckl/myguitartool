const OPEN_STRINGS = [
  { string: 6, note: "E" },
  { string: 5, note: "A" },
  { string: 4, note: "D" },
  { string: 3, note: "G" },
  { string: 2, note: "B" },
  { string: 1, note: "E" }
]

const CHROMATIC_SHARP = [
  "C", "C#", "D", "D#", "E", "F",
  "F#", "G", "G#", "A", "A#", "B"
]

const NOTE_EQUIVALENTS = {
  "A#/Bb": ["A#", "Bb"],
  "C#/Db": ["C#", "Db"],
  "D#/Eb": ["D#", "Eb"],
  "F#/Gb": ["F#", "Gb"],
  "G#/Ab": ["G#", "Ab"],
  "A": ["A"],
  "B": ["B"],
  "C": ["C"],
  "D": ["D"],
  "E": ["E"],
  "F": ["F"],
  "G": ["G"]
}

const FLAT_TO_SHARP = {
  Bb: "A#",
  Db: "C#",
  Eb: "D#",
  Gb: "F#",
  Ab: "G#"
}

function normalizeNote(note) {
  return FLAT_TO_SHARP[note] || note
}

function getNoteAtFret(openNote, fret) {
  const startIndex = CHROMATIC_SHARP.indexOf(normalizeNote(openNote))
  const noteIndex = (startIndex + fret) % 12
  return CHROMATIC_SHARP[noteIndex]
}

export function getFretboardNotes(maxFrets = 12) {
  return OPEN_STRINGS.map((openString) => {
    const frets = []

    for (let fret = 0; fret <= maxFrets; fret++) {
      frets.push({
        fret,
        note: getNoteAtFret(openString.note, fret),
        string: openString.string
      })
    }

    return {
      string: openString.string,
      openNote: openString.note,
      frets
    }
  })
}

export function getMatchingPositions(targetNote, maxFrets = 12) {
  if (!targetNote) return []

  const accepted = (NOTE_EQUIVALENTS[targetNote] || [targetNote]).map(normalizeNote)
  const fretboard = getFretboardNotes(maxFrets)
  const matches = []

  for (const stringData of fretboard) {
    for (const fretData of stringData.frets) {
      if (accepted.includes(fretData.note)) {
        matches.push({
          string: fretData.string,
          fret: fretData.fret,
          note: fretData.note
        })
      }
    }
  }

  return matches
}
