<script setup>
import { computed } from "vue"
import { getFretboardNotes } from "../utils/fretboard"

const props = defineProps({
  currentNote: {
    type: String,
    default: null
  },
  nextNote: {
    type: String,
    default: null
  },
  assistedMode: {
    type: Boolean,
    default: false
  },
  maxFrets: {
    type: Number,
    default: 12
  }
})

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

const SINGLE_MARKER_FRETS = [3, 5, 7, 9]
const DOUBLE_MARKER_FRETS = [12]

function normalizeNote(note) {
  return FLAT_TO_SHARP[note] || note
}

function getAcceptedNotes(note) {
  if (!note) return []
  return (NOTE_EQUIVALENTS[note] || [note]).map(normalizeNote)
}

const acceptedCurrentNotes = computed(() => getAcceptedNotes(props.currentNote))
const acceptedNextNotes = computed(() => getAcceptedNotes(props.nextNote))

const strings = computed(() => {
  return getFretboardNotes(props.maxFrets).map((stringData) => ({
    ...stringData,
    frets: stringData.frets.filter((fretData) => fretData.fret !== 0)
  }))
})

function getCellState(note) {
  if (!props.assistedMode) return null

  const normalized = normalizeNote(note)

  if (acceptedCurrentNotes.value.includes(normalized)) return "current"
  if (acceptedNextNotes.value.includes(normalized)) return "next"

  return null
}

function getOpenStringState(openNote) {
  if (!props.assistedMode) return null

  const normalized = normalizeNote(openNote)

  if (acceptedCurrentNotes.value.includes(normalized)) return "current"
  if (acceptedNextNotes.value.includes(normalized)) return "next"

  return null
}

function markerType(fret) {
  if (DOUBLE_MARKER_FRETS.includes(fret)) return "double"
  if (SINGLE_MARKER_FRETS.includes(fret)) return "single"
  return null
}
</script>

<template>
  <div class="panel fretboard-wrap">
    <div class="fretboard-legend" v-if="assistedMode">
      <span class="legend-current">Current</span>
      <span class="legend-next">Next</span>
    </div>

    <div class="fretboard">
      <div class="header-row">
        <div class="string-label spacer"></div>
        <div
          v-for="fret in maxFrets"
          :key="`header-${fret}`"
          class="fret-label"
        >
          {{ fret }}
        </div>
      </div>

      <div
        v-for="stringData in strings"
        :key="stringData.string"
        class="string-row"
      >
        <div
          class="string-label"
          :class="getOpenStringState(stringData.openNote)"
        >
          {{ stringData.openNote }}
        </div>

        <div
          v-for="fretData in stringData.frets"
          :key="`${stringData.string}-${fretData.fret}`"
          class="fret-cell"
          :class="[getCellState(fretData.note), { firstFret: fretData.fret === 1 }]"
        >
          <span v-if="getCellState(fretData.note)">
            {{ fretData.fret }}
          </span>
        </div>
      </div>

      <div class="marker-row">
        <div class="string-label spacer"></div>

        <div
          v-for="fret in maxFrets"
          :key="`marker-${fret}`"
          class="marker-cell"
        >
          <template v-if="markerType(fret) === 'single'">
            <div class="marker-dot"></div>
          </template>

          <template v-else-if="markerType(fret) === 'double'">
            <div class="marker-double">
              <div class="marker-dot"></div>
              <div class="marker-dot"></div>
            </div>
          </template>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.fretboard-wrap {
  overflow-x: auto;
}

.fretboard {
  min-width: 760px;
}

.fretboard-legend {
  display: flex;
  gap: 10px;
  margin-bottom: 10px;
}

.legend-current,
.legend-next {
  font-size: 0.75rem;
  padding: 4px 8px;
  border-radius: 6px;
  font-weight: 700;
}

.legend-current {
  background: #10b981;
  color: #052e26;
}

.legend-next {
  background: rgba(59, 130, 246, 0.2);
  color: #bfdbfe;
  border: 1px solid #3b82f6;
}

.header-row,
.string-row,
.marker-row {
  display: grid;
  grid-template-columns: 44px repeat(12, 1fr);
  gap: 4px;
  margin-bottom: 6px;
  align-items: center;
}

.string-label {
  font-weight: 700;
  color: #cbd5e1;
  text-align: center;
  padding: 6px 4px;
  border-radius: 8px;
  transition: background 0.15s ease, color 0.15s ease, border-color 0.15s ease;
  font-size: 0.9rem;
  border: 1px solid transparent;
}

.string-label.current {
  background: #10b981;
  color: #052e26;
}

.string-label.next {
  background: rgba(59, 130, 246, 0.2);
  color: #bfdbfe;
  border-color: #3b82f6;
}

.spacer {
  opacity: 0;
}

.fret-label {
  text-align: center;
  color: #94a3b8;
  font-size: 0.72rem;
}

.fret-cell {
  height: 34px;
  border-radius: 8px;
  border: 1px solid #243041;
  background: #0b1220;
  display: flex;
  align-items: center;
  justify-content: center;
  color: transparent;
  font-weight: 800;
  font-size: 0.78rem;
  transition: background 0.15s ease, border-color 0.15s ease, color 0.15s ease;
}

.fret-cell.firstFret {
  border-left: 4px solid #94a3b8;
}

.fret-cell.current {
  background: #10b981;
  border-color: #10b981;
  color: #052e26;
}

.fret-cell.next {
  background: rgba(59, 130, 246, 0.2);
  border-color: #3b82f6;
  color: #bfdbfe;
}

.marker-cell {
  height: 18px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.marker-dot {
  width: 8px;
  height: 8px;
  border-radius: 999px;
  background: #64748b;
}

.marker-double {
  display: flex;
  gap: 8px;
  align-items: center;
  justify-content: center;
}

.marker-double .marker-dot {
  background: #94a3b8;
}
</style>
