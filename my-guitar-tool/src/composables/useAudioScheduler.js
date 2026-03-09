import { ref } from "vue"

export function useAudioScheduler(cadenceSecondsRef, onTick) {
  const isRunning = ref(false)

  let audioContext = null
  let timerId = null
  let nextTickTime = 0

  async function start() {
    if (isRunning.value) return

    if (!audioContext) {
      audioContext = new window.AudioContext()
    }

    if (audioContext.state === "suspended") {
      await audioContext.resume()
    }

    const lookaheadMs = 25
    const scheduleAheadSeconds = 0.15

    nextTickTime = audioContext.currentTime + 0.1
    isRunning.value = true

    const scheduler = () => {
      if (!audioContext || !isRunning.value) return

      while (nextTickTime < audioContext.currentTime + scheduleAheadSeconds) {
        onTick(nextTickTime, audioContext)
        nextTickTime += Number(cadenceSecondsRef.value)
      }
    }

    scheduler()
    timerId = window.setInterval(scheduler, lookaheadMs)
  }

  async function stop() {
    isRunning.value = false

    if (timerId) {
      window.clearInterval(timerId)
      timerId = null
    }

    if (audioContext) {
      try {
        await audioContext.close()
      } catch (error) {
        console.error("Failed to close AudioContext", error)
      } finally {
        audioContext = null
      }
    }
  }

  return {
    isRunning,
    start,
    stop
  }
}
