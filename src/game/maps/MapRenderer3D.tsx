/**
 * MapRenderer3D — Code-split Seasonal Map Switcher.
 *
 * Lazily loads only the active seasonal island chunk (`winter`, `spring`, or `autumn`)
 * and exposes `preloadSeasonalMap(mapId)` so the Main Lobby warms up the selected
 * map in the background before the player clicks Enter Arena.
 */

import { Suspense, lazy } from 'react'
import { useAppStore } from '../../store/useAppStore'
import { useSudokuStore } from '../../store/useSudokuStore'
import type { MapId } from '../../types/gameFlow'

const winterImporter = () => import('./WinterAuroraMap3D')
const springImporter = () => import('./SpringSanctuaryMap3D')
const autumnImporter = () => import('./AutumnAmberMap3D')
const vietnamImporter = () => import('./VietnamVillageMap3D')
const oceanImporter = () => import('./OceanDepthsMap3D')
const gardenImporter = () => import('./MiniatureGardenMap3D')
const candyImporter = () => import('./CandyKingdomMap3D')
const toyImporter = () => import('./ToyWorldMap3D')
const prehistoricImporter = () => import('./PrehistoricEraMap3D')
const planetsImporter = () => import('./TinyPlanetsMap3D')
const clockworkImporter = () => import('./ClockworkCityMap3D')

const WinterAuroraMap3D = lazy(winterImporter)
const SpringSanctuaryMap3D = lazy(springImporter)
const AutumnAmberMap3D = lazy(autumnImporter)
const VietnamVillageMap3D = lazy(vietnamImporter)
const OceanDepthsMap3D = lazy(oceanImporter)
const MiniatureGardenMap3D = lazy(gardenImporter)
const CandyKingdomMap3D = lazy(candyImporter)
const ToyWorldMap3D = lazy(toyImporter)
const PrehistoricEraMap3D = lazy(prehistoricImporter)
const TinyPlanetsMap3D = lazy(planetsImporter)
const ClockworkCityMap3D = lazy(clockworkImporter)

export function preloadSeasonalMap(mapId: MapId): void {
  switch (mapId) {
    case 'spring':
      void springImporter()
      break
    case 'autumn':
      void autumnImporter()
      break
    case 'vietnam':
      void vietnamImporter()
      break
    case 'ocean':
      void oceanImporter()
      break
    case 'garden':
      void gardenImporter()
      break
    case 'candy':
      void candyImporter()
      break
    case 'toy':
      void toyImporter()
      break
    case 'prehistoric':
      void prehistoricImporter()
      break
    case 'planets':
      void planetsImporter()
      break
    case 'clockwork':
      void clockworkImporter()
      break
    default:
      void winterImporter()
      break
  }
}

export default function MapRenderer3D() {
  const selectedMap = useAppStore((s) => s.selectedMap)
  const selectedNumber = useSudokuStore((s) => s.selectedNumber)
  const completedNumbers = useSudokuStore((s) => s.completedNumbers)
  const isWon = useSudokuStore((s) => s.isWon)
  const sharedProps = { activeNumber: selectedNumber, completedNumbers, isWon }

  return (
    <Suspense fallback={null}>
      {selectedMap === 'spring' ? (
        <SpringSanctuaryMap3D {...sharedProps} />
      ) : selectedMap === 'autumn' ? (
        <AutumnAmberMap3D {...sharedProps} />
      ) : selectedMap === 'vietnam' ? (
        <VietnamVillageMap3D {...sharedProps} />
      ) : selectedMap === 'ocean' ? (
        <OceanDepthsMap3D {...sharedProps} />
      ) : selectedMap === 'garden' ? (
        <MiniatureGardenMap3D {...sharedProps} />
      ) : selectedMap === 'candy' ? (
        <CandyKingdomMap3D {...sharedProps} />
      ) : selectedMap === 'toy' ? (
        <ToyWorldMap3D {...sharedProps} />
      ) : selectedMap === 'prehistoric' ? (
        <PrehistoricEraMap3D {...sharedProps} />
      ) : selectedMap === 'planets' ? (
        <TinyPlanetsMap3D {...sharedProps} />
      ) : selectedMap === 'clockwork' ? (
        <ClockworkCityMap3D {...sharedProps} />
      ) : (
        <WinterAuroraMap3D {...sharedProps} />
      )}
    </Suspense>
  )
}
