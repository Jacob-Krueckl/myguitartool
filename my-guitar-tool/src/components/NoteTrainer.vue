<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue"
import { buildInitialQueue, getNotePool, getRandomNote } from "../utils/noteGenerator"
import { useAudioScheduler } from "../composables/useAudioScheduler"
import Fretboard from "./Fretboard.vue"
import logo from "../assets/logo.svg"


const includeAccidentals = ref(true)
const avoidImmediateRepeats = ref(true)

const previousNote = ref(null)
const currentNote = ref(null)
const nextNote = ref(null)
const flash = ref(false)
const assistedMode = ref(true)
const metronomeEnabled = ref(true)
const metronomeVolume = ref(0.18)
const currentBeat = ref(1)
const displayBeat = ref(1)
const downbeatFlash = ref(false)
const controlsOpen = ref(true)

const tempo = ref(60)
const tempoOptions = [30, 40, 50, 60, 70, 80, 90, 100, 120]

const notePool = computed(() => getNotePool(includeAccidentals.value))
const cadence = computed(() => 60 / tempo.value)

function handleKeydown(e) {
  if (e.code !== "Space") return

  const tag = document.activeElement?.tagName
  if (tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA") return

  e.preventDefault()

  if (scheduler.isRunning.value) {
    stopTrainer()
  } else {
    startTrainer()
  }
}

onMounted(() => {
  window.addEventListener("keydown", handleKeydown)
})

function seedQueue() {
  const initial = buildInitialQueue(notePool.value)
  previousNote.value = initial.previous
  currentNote.value = initial.current
  nextNote.value = initial.next
}

function advanceNotes() {
  previousNote.value = currentNote.value
  currentNote.value = nextNote.value

  const exclude = avoidImmediateRepeats.value ? currentNote.value : null
  nextNote.value = getRandomNote(notePool.value, exclude)
}

function handleScheduledTick(time, audioContext) {
  const beat = currentBeat.value

  playMetronomeClick(time, audioContext, beat)

  const shouldAdvanceNote = beat === 1
  const delayMs = Math.max(0, (time - audioContext.currentTime) * 1000)

  window.setTimeout(() => {
    displayBeat.value = beat

    flash.value = true
    window.setTimeout(() => {
      flash.value = false
    }, 120)

    if (beat === 1) {
      downbeatFlash.value = true
      window.setTimeout(() => {
        downbeatFlash.value = false
      }, 180)
    }

    if (shouldAdvanceNote) {
      advanceNotes()
    }

    currentBeat.value = beat === 4 ? 1 : beat + 1
  }, delayMs)
}

const scheduler = useAudioScheduler(cadence, handleScheduledTick)

async function startTrainer() {
  if (!currentNote.value || !nextNote.value) {
    seedQueue()
  }

  currentBeat.value = 1
  displayBeat.value = 1
  controlsOpen.value = false
  await scheduler.start()
}

async function stopTrainer() {
  await scheduler.stop()
}

function playMetronomeClick(time, audioContext, beat) {
  if (!metronomeEnabled.value || !audioContext) return

  const isDownbeat = beat === 1

  const oscillator = audioContext.createOscillator()
  const gainNode = audioContext.createGain()

  oscillator.type = "square"
  oscillator.frequency.setValueAtTime(isDownbeat ? 1600 : 1100, time)

  gainNode.gain.setValueAtTime(0.0001, time)
  gainNode.gain.exponentialRampToValueAtTime(
    isDownbeat ? metronomeVolume.value * 1.4 : metronomeVolume.value,
    time + 0.002
  )
  gainNode.gain.exponentialRampToValueAtTime(0.0001, time + 0.05)

  oscillator.connect(gainNode)
  gainNode.connect(audioContext.destination)

  oscillator.start(time)
  oscillator.stop(time + 0.06)
}

watch(includeAccidentals, () => {
  seedQueue()
})

onBeforeUnmount(async () => {
  window.removeEventListener("keydown", handleKeydown)
  await scheduler.stop()
})

seedQueue()
</script>

<template>
  <div class="trainer">
    <div class="site-header">
      <img :src="logo" class="logo" />

      <div>
        <h1>My Guitar Tool</h1>
        <p class="subtitle">
          Practice fast note recognition across the guitar fretboard.
        </p>
      </div>
    </div>

    <section class="panel controls-panel">
      <div class="controls-header">
        <button class="controls-toggle" @click="controlsOpen = !controlsOpen" type="button">
          <span>Controls</span>
          <span class="chevron">{{ controlsOpen ? "▾" : "▸" }}</span>
        </button>

        <div class="header-volume">
          <label for="metronomeVolumeHeader">Volume</label>
          <input
            id="metronomeVolumeHeader"
            v-model.number="metronomeVolume"
            type="range"
            min="0.02"
            max="0.4"
            step="0.01"
          />
        </div>

      <button
        class="header-transport"
        :class="scheduler.isRunning.value ? 'is-stop' : 'is-start'"
        @click="scheduler.isRunning.value ? stopTrainer() : startTrainer()"
        type="button"
      >
        {{ scheduler.isRunning.value ? "Stop" : "Start" }}
      </button>
      </div>

      <div v-if="controlsOpen" class="controls">
        <div class="control-group">
          <label for="tempo">Tempo</label>
          <select id="tempo" v-model.number="tempo">
            <option v-for="value in tempoOptions" :key="value" :value="value">
              {{ value }} BPM
            </option>
          </select>
        </div>

        <label class="checkbox">
          <input v-model="includeAccidentals" type="checkbox" />
          Include sharps / flats
        </label>

        <label class="checkbox">
          <input v-model="avoidImmediateRepeats" type="checkbox" />
          Avoid immediate repeats
        </label>

        <label class="checkbox">
          <input v-model="assistedMode" type="checkbox" />
          Assisted Mode
        </label>

        <label class="checkbox">
          <input v-model="metronomeEnabled" type="checkbox" />
          Metronome
        </label>
      </div>
    </section>

    <section class="panel notes">
      <div class="note-card small previous">
        <div class="label">Previous</div>
        <div class="note">{{ previousNote ?? "—" }}</div>
      </div>

      <div class="note-card current" :class="{ flash, downbeat: downbeatFlash }">
        <div class="label">Current</div>
        <div class="note">{{ currentNote ?? "—" }}</div>

        <div class="beat-indicator">
          <span :class="{ active: displayBeat === 1 }">1</span>
          <span :class="{ active: displayBeat === 2 }">2</span>
          <span :class="{ active: displayBeat === 3 }">3</span>
          <span :class="{ active: displayBeat === 4 }">4</span>
        </div>

        <div class="tempo-display">
          {{ tempo }} BPM
        </div>
      </div>

      <div class="note-card small next">
        <div class="label">Next</div>
        <div class="note">{{ nextNote ?? "—" }}</div>
      </div>
    </section>

    <Fretboard
      v-if="assistedMode"
      :current-note="currentNote"
      :next-note="nextNote"
      :assisted-mode="assistedMode"
      :max-frets="12"
    />

    <section v-if="!scheduler.isRunning.value" class="panel pool">
      <div class="label">Active pool</div>
      <div class="pool-items">
        <span v-for="note in notePool" :key="note" class="pool-note">
          {{ note }}
        </span>
      </div>
    </section>

    <section class="ai-note">
    <p>
      This project was built entirely with the help of AI.
      MyGuitarTool was designed, coded, and refined through collaboration
      between a human guitarist and AI development tools.
    </p>
</section>
  </div>
</template>
<style scoped>
:global(body) {
  margin: 0;
  background: #030712;
}

.trainer {
  max-width: 900px;
  margin: 0 auto;
  padding: 20px 16px 24px;
  font-family: Inter, system-ui, sans-serif;
  color: #e5e7eb;
}

h1 {
  margin: 0 0 8px;
  font-size: 2rem;
}

.site-header {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 14px;
}

.logo {
  width: 40px;
  height: 40px;
}

.site-header h1 {
  margin: 0;
  font-size: 1.7rem;
  font-weight: 800;
}

.subtitle {
  margin: 2px 0 0 0;
  font-size: 0.9rem;
  color: #9ca3af;
}

.ai-note {
  margin-top: 20px;
  font-size: 0.8rem;
  color: #6b7280;
  text-align: center;
  line-height: 1.4;
  opacity: 0.85;
}

.panel {
  background: #111827;
  border: 1px solid #1f2937;
  border-radius: 16px;
  padding: 14px;
  margin-bottom: 12px;
}

label {
  font-weight: 600;
}

select,
button,
input {
  font: inherit;
}

button {
  cursor: pointer;
}

select {
  width: 180px;
  padding: 10px 12px;
  border-radius: 10px;
  border: 1px solid #374151;
  background: #0f172a;
  color: #e5e7eb;
}

input[type="range"] {
  width: 220px;
}

/* Controls */

.header-transport {
  padding: 10px 14px;
  border: none;
  border-radius: 10px;
  font-weight: 700;
  cursor: pointer;
  transition: background 0.15s ease, color 0.15s ease;
}

.header-transport:hover {
  opacity: 0.95;
}

.header-transport.is-start {
  background: #10b981;
  color: #052e26;
}

.header-transport.is-stop {
  background: #374151;
  color: #f3f4f6;
}

.header-transport:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.control-group {
  display: grid;
  gap: 8px;
  align-content: start;
}

.control-group label {
  display: block;
  line-height: 1.2;
  margin: 0;
}

.controls-panel {
  padding: 0;
  overflow: hidden;
}

.controls-header {
  display: grid;
  grid-template-columns: auto minmax(180px, 1fr) auto;
  gap: 16px;
  align-items: center;
  padding: 14px 20px;
}

.controls-toggle {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 0;
  background: transparent;
  color: #e5e7eb;
  border: none;
  border-radius: 0;
  font-weight: 700;
  cursor: pointer;
}

.controls-toggle:hover {
  background: transparent;
}

.chevron {
  font-size: 1rem;
  color: #9ca3af;
}



.header-volume {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.header-volume label {
  font-size: 0.9rem;
  color: #9ca3af;
  font-weight: 600;
  white-space: nowrap;
}

.header-volume input[type="range"] {
  width: 100%;
  min-width: 100px;
}

.header-stop {
  padding: 10px 14px;
  background: #374151;
  color: #f3f4f6;
  border: none;
  border-radius: 10px;
  font-weight: 700;
  cursor: pointer;
}

.header-stop:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.controls {
  display: grid;
  gap: 16px;
  padding: 0 20px 20px;
}

.button-row {
  display: block;
  margin-top: 4px;
}

.start-button {
  width: 100%;
  border: none;
  border-radius: 10px;
  padding: 12px 18px;
  background: #10b981;
  color: #052e26;
  font-weight: 700;
  cursor: pointer;
}

.start-button:hover {
  background: #34d399;
}

.start-button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

/* Notes */

.notes {
  display: grid;
  grid-template-columns: 1fr 1.4fr 1fr;
  gap: 12px;
  align-items: stretch;
}

.note-card {
  background: #0b1220;
  border: 1px solid #1f2937;
  border-radius: 14px;
  padding: 14px;
  text-align: center;
}

.note-card.current {
  border-color: #10b981;
  background: #0a1b18;
  transition: transform 0.12s ease, box-shadow 0.12s ease, border-color 0.12s ease;
}

.note-card.current.flash {
  transform: scale(1.02);
  box-shadow: 0 0 0 2px rgba(16, 185, 129, 0.2);
}

.note-card.current.downbeat {
  transform: scale(1.05);
  box-shadow: 0 0 0 3px rgba(16, 185, 129, 0.35);
  border-color: #34d399;
}

.label {
  margin-bottom: 8px;
  font-size: 0.72rem;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: #9ca3af;
}

.note-card.small .note {
  font-size: 2.25rem;
  font-weight: 700;
}

.note-card.current .note {
  font-size: 4.5rem;
  font-weight: 800;
  line-height: 1;
  transition: transform 0.12s ease;
}

.note-card.current.downbeat .note {
  transform: scale(1.04);
}

.note-card.previous {
  background: #0b1220;
  border-color: #1f2937;
}

.note-card.next {
  background: rgba(59, 130, 246, 0.12);
  border-color: #3b82f6;
}

.note-card.next .note {
  color: #bfdbfe;
}

.note-card.next .label {
  color: #93c5fd;
}

.note-card.previous .note {
  color: #9ca3af;
}

/* Beat indicator */

.beat-indicator {
  margin-top: 16px;
  display: flex;
  justify-content: center;
  gap: 10px;
}

.beat-indicator span {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border-radius: 8px;
  background: #1f2937;
  color: #9ca3af;
  font-size: 0.8rem;
  font-weight: 700;
  transition: all 0.15s ease;
}

.beat-indicator span.active {
  background: #10b981;
  color: #052e26;
  transform: scale(1.15);
  box-shadow: 0 0 10px rgba(16, 185, 129, 0.4);
}

.tempo-display {
  font-size: 0.8rem;
  color: #9ca3af;
  text-align: center;
  margin-top: 4px;
}
/* Fretboards */

.fretboards {
  display: grid;
  grid-template-columns: 1fr;
  gap: 12px;
}

.fretboards .panel {
  padding: 16px;
}

/* Note pool */

.pool-items {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.pool-note {
  background: #0b1220;
  border: 1px solid #243041;
  border-radius: 999px;
  padding: 8px 12px;
  font-weight: 600;
}

/* Responsive */

@media (max-width: 720px) {
  .controls-header {
    grid-template-columns: 1fr;
    align-items: stretch;
  }

  .header-volume {
    justify-content: space-between;
  }

  .header-volume input[type="range"] {
    width: 160px;
  }

  .notes {
    grid-template-columns: 1fr;
  }

  .note-card.current .note {
    font-size: 3.5rem;
  }

  .note-card.small .note {
    font-size: 2rem;
  }
}

@media (max-width: 900px) {
  .fretboards {
    grid-template-columns: 1fr;
  }
}
</style>
