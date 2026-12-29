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
import { useAppStore } from './store/useAppStore'

const gameCanvasImporter = () => import('./scenes/GameCanvas')
const LazyGameCanvas = lazy(gameCanvasImporter)

/** Warms up the 3D engine chunk in the background while the player is in Main Lobby */
export function preloadGameCanvas(): void {
  void gameCanvasImporter()
}

export default function App() {
  const screen = useAppStore((s) => s.screen)
  const selectedMap = useAppStore((s) => s.selectedMap)
  const [isSceneReady, setIsSceneReady] = useState(false)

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
