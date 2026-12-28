/**
 * App — Root application router managing the Auth → Main Lobby → 3D Game flow.
 *
 * Uses React.lazy for the heavy WebGL `GameCanvas` + an AAA Storybook Loading Screen
 * (`ArenaLoadingScreen`) that stays visible until WebGL finishes compiling shaders and
 * painting the first frames — eliminating any black flash on entry.
 */

import { Suspense, lazy, useCallback, useEffect, useState } from 'react'
import AuthScreen from './components/auth/AuthScreen'
import MainLobbyScreen from './components/lobby/MainLobbyScreen'
import SudokuHUD from './components/SudokuHUD'
import ArenaLoadingScreen from './components/ArenaLoadingScreen'
import {
  initAudioUnlockListeners,
  stopAllMusicAndAmbience,
  syncAudioEnvironment,
} from './services/soundService'
import { useAppStore } from './store/useAppStore'
import { useSudokuStore } from './store/useSudokuStore'

const gameCanvasImporter = () => import('./scenes/GameCanvas')
const LazyGameCanvas = lazy(gameCanvasImporter)

/** Warms up the 3D engine chunk in the background while the player is in Main Lobby */
export function preloadGameCanvas(): void {
  void gameCanvasImporter()
}

export default function App() {
  const screen = useAppStore((s) => s.screen)
  const selectedMap = useAppStore((s) => s.selectedMap)
  const bgmEnabled = useAppStore((s) => s.settings.bgmEnabled)
  const bgmVolume = useAppStore((s) => s.settings.bgmVolume)
  const ambienceEnabled = useAppStore((s) => s.settings.ambienceEnabled)
  const ambienceVolume = useAppStore((s) => s.settings.ambienceVolume)
  const isTimeCritical = useSudokuStore(
    (s) =>
      !s.isWon &&
      !s.isLost &&
      s.timeLimitSeconds !== null &&
      s.timeLimitSeconds - s.elapsedSeconds <= 60,
  )
  const [isSceneReady, setIsSceneReady] = useState(false)

  // Install one-time gesture unlock listeners for Web Audio API compliance
  useEffect(() => {
    const cleanupUnlock = initAudioUnlockListeners()
    return () => {
      cleanupUnlock()
      stopAllMusicAndAmbience()
    }
  }, [])

  // Synchronize per-world BGM & Ambience whenever screen, map, urgency, or mixer changes
  useEffect(() => {
    syncAudioEnvironment({
      screen,
      mapId: selectedMap,
      isTimeCritical: screen === 'game' && isTimeCritical,
      settings: {
        bgmEnabled,
        bgmVolume,
        ambienceEnabled,
        ambienceVolume,
      },
    })
  }, [
    screen,
    selectedMap,
    isTimeCritical,
    bgmEnabled,
    bgmVolume,
    ambienceEnabled,
    ambienceVolume,
  ])

  // Reset ready flag whenever returning to Lobby or switching maps before a match
  useEffect(() => {
    if (screen !== 'game') {
      setIsSceneReady(false)
    }
  }, [screen, selectedMap])

  const handleSceneReady = useCallback(() => {
    setIsSceneReady(true)
  }, [])

  if (screen === 'auth') {
    return <AuthScreen />
  }

  if (screen === 'lobby') {
    return <MainLobbyScreen />
  }

  return (
    <div
      className="relative h-full w-full overflow-hidden"
      style={{
        background: 'linear-gradient(180deg, #e5d8b4 0%, #dfd2ac 50%, #c8b6a6 100%)',
      }}
    >
      <Suspense fallback={null}>
        <LazyGameCanvas onSceneReady={handleSceneReady} />
      </Suspense>
      <SudokuHUD />
      <ArenaLoadingScreen
        key={`loader-${selectedMap}`}
        mapId={selectedMap}
        isSceneReady={isSceneReady}
      />
    </div>
  )
}
