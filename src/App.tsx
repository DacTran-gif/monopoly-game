import { useCallback, useEffect, useRef, useState } from 'react'
import { Building2, RotateCcw } from 'lucide-react'
import { Board } from './components/Board'
import { BoardCenter } from './components/BoardCenter'
import { GameSetup, type PlayerSetup } from './components/GameSetup'
import { PlayerPanel } from './components/PlayerPanel'
import { getBotAction } from './engine/botAI'
import { initGame, selectTargetTile } from './engine/gameEngine'
import type { GameState } from './engine/types'
import { loadSession, saveSession, type Session } from './savedGame'

const botDelay = 650

export default function App() {
  const [session, setSession] = useState<Session | null>(() => loadSession())
  const [playing, setPlaying] = useState(false)
  const [saveFailed, setSaveFailed] = useState(false)
  const activeSession = useRef<Session | null>(null)

  const updateSession = useCallback((next: Session) => {
    activeSession.current = next
    setSaveFailed(!saveSession(next))
    setSession(next)
  }, [])

  const applyAction = useCallback((previous: Session, action: (state: GameState) => GameState) => {
    if (activeSession.current !== previous) return
    const game = action(previous.game)
    if (game !== previous.game) updateSession({ ...previous, game })
  }, [updateSession])

  useEffect(() => {
    if (!playing || !session) return
    const action = getBotAction(session.game)
    if (!action) return
    const timeout = window.setTimeout(() => applyAction(session, action), botDelay)
    return () => window.clearTimeout(timeout)
  }, [applyAction, playing, session])

  function startGame(players: PlayerSetup[]) {
    updateSession({
      game: initGame(players.map(player => player.name), Date.now(), players.map(player => player.kind)),
      tokenColors: players.map(player => player.color),
    })
    setPlaying(true)
  }

  function resumeGame() {
    if (session) {
      activeSession.current = session
      setPlaying(true)
    }
  }

  function returnToSetup() {
    activeSession.current = null
    setPlaying(false)
  }

  function play(action: (state: GameState) => GameState) {
    const previous = activeSession.current
    if (!previous || previous.game.players[previous.game.currentPlayer].kind === 'bot') return
    applyAction(previous, action)
  }

  const active = playing ? session : null
  let savedGameSummary: string | undefined
  if (session) {
    const { players, currentPlayer, winnerId } = session.game
    const status = winnerId === null ? `Lượt của ${players[currentPlayer].name}` : `${players[winnerId].name} đã thắng`
    savedGameSummary = `${players.length} người chơi · ${status}`
  }

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="app-header-inner">
          <div className="app-brand">
            <span className="brand-mark"><Building2 size={20} aria-hidden="true" /></span>
            <span>Monopoly Game</span>
          </div>
          {active && (
            <button type="button" className="button-secondary restart-button" onClick={returnToSetup}>
              <RotateCcw size={16} aria-hidden="true" /> Ván mới
            </button>
          )}
        </div>
      </header>

      {saveFailed && (
        <p role="status" className="mx-auto max-w-6xl px-4 pt-3 text-sm text-red-800">
          Trình duyệt không lưu được ván hiện tại. Tiến độ mới có thể mất khi tải lại trang.
        </p>
      )}

      {active ? (
        <main className="game-layout" aria-label="Ván Cờ Tỷ Phú Việt Nam">
          <Board game={active.game} tokenColors={active.tokenColors}
            onSelectTile={tileId => play(state => selectTargetTile(state, tileId))}>
            <BoardCenter game={active.game} />
          </Board>
          <PlayerPanel game={active.game} tokenColors={active.tokenColors} onAction={play} />
        </main>
      ) : (
        <GameSetup onStart={startGame} onResume={session ? resumeGame : undefined}
          savedGameSummary={savedGameSummary} />
      )}
    </div>
  )
}
