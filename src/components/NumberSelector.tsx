import { useSudokuStore } from '../store/useSudokuStore'

export default function NumberSelector() {
  const selectedNumber = useSudokuStore((s) => s.selectedNumber)
  const placeNumber = useSudokuStore((s) => s.placeNumber)
  const selectedCell = useSudokuStore((s) => s.selectedCell)
  const isWon = useSudokuStore((s) => s.isWon)

  const handleEraseClick = () => {
    if (selectedCell) {
      placeNumber(null)
    }
  }

  if (isWon) return null

  return (
    <div className="flex flex-col items-center gap-2 pointer-events-auto">
      <div className="flex items-center gap-4 bg-surface-800/80 px-6 py-3 rounded-xl backdrop-blur-md shadow-lg border border-surface-700">
        <div className="flex flex-col items-center">
          <span className="text-xs text-primary-300 font-medium tracking-wider uppercase mb-1">
            Current Ammo
          </span>
          <div className="text-3xl font-bold text-accent-400 drop-shadow-[0_0_10px_rgba(250,204,21,0.5)]">
            {selectedNumber}
          </div>
          <span className="text-[10px] text-primary-400 mt-1">Scroll to change</span>
        </div>
        
        <div className="w-px h-12 bg-surface-600 mx-2"></div>
        
        <button
          onClick={handleEraseClick}
          disabled={!selectedCell}
          className="w-16 h-12 flex items-center justify-center text-sm font-bold rounded-lg bg-surface-700 text-red-400 hover:bg-red-500/20 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
        >
          DEL
        </button>
      </div>
    </div>
  )
}
