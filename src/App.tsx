import { UpdateNotice } from './components/UpdateNotice'
import { enableAudio, muteAudio, playEffectSound } from './audio/sounds'
import { actionScale, botDelays, nextBotSpeed, readBotSpeed } from './animation/botSpeed'
import { useEffectPlayer } from './animation/useEffectPlayer'
import { type CSSProperties, useCallback, useEffect, useRef, useState } from 'react'
import { Building2, Gauge, House, Volume2, VolumeX } from 'lucide-react'
import { BoardModeContext, GameBoard, type BoardMode } from './components/GameBoard'
import { GameSetup, type PlayerSetup } from './components/GameSetup'
import { PlayerPanel } from './components/PlayerPanel'
import { chooseBotAction } from './engine/botAI'
import { actingPlayerId, applyAction, initGame } from './engine/gameEngine'
import type { GameAction } from './engine/types'
import { popHistory, pushHistory } from './history'
import { loadSession, saveSession, type Session } from './savedGame'


const settingsKey = 'monopoly_settings_v1'

function readSettings() {
  try {
    const settings = JSON.parse(localStorage.getItem(settingsKey) ?? '{}')
    return settings && typeof settings === 'object' ? settings : {}
  } catch {
    return {}
  }
}

export default function App() {
  const [boardMode, setBoardMode] = useState<BoardMode>(() => readSettings().boardMode === 'Phẳng' ? 'Phẳng' : '3D')
  const [soundEnabled, setSoundEnabled] = useState(() => readSettings().soundEnabled !== false)
  const [botSpeed, setBotSpeed] = useState(() => readBotSpeed(readSettings().botSpeed))
  const [allowUndo, setAllowUndo] = useState(() => readSettings().allowUndo !== false)
  const [history, setHistory] = useState<Session[]>([])
  const [undoCount, setUndoCount] = useState(0)
  const [scale, setScale] = useState(1)
  const SoundIcon = soundEnabled ? Volume2 : VolumeX

  function toggleSound() {
    const enabled = !soundEnabled
    if (enabled) enableAudio()
    else muteAudio()
    setSoundEnabled(enabled)
  }

  useEffect(() => {
    try {
      localStorage.setItem(settingsKey, JSON.stringify({ ...readSettings(), soundEnabled, botSpeed, allowUndo, boardMode }))
    } catch {
      // Vẫn áp dụng lựa chọn trong phiên này nếu không thể lưu.
    }
  }, [soundEnabled, botSpeed, allowUndo, boardMode])

  const [session, setSession] = useState<Session | null>(() => loadSession())
  const [inGame, setInGame] = useState(false)
  const [saveFailed, setSaveFailed] = useState(false)
  const activeSession = useRef<Session | null>(null)

  const updateSession = useCallback((next: Session) => {
    activeSession.current = next
    setSaveFailed(!saveSession(next))
    setSession(next)
  }, [])

  const dispatchAction = useCallback((previous: Session, action: GameAction) => {
    if (activeSession.current !== previous) return
    const game = applyAction(previous.game, action)
    if (game === previous.game) return
    // Chốt tốc độ theo người thực hiện trước khi hành động chuyển lượt.
    const actor = previous.game.players[actingPlayerId(previous.game)]
    if (allowUndo && actor.kind === 'human') {
      setHistory(stack => pushHistory(stack, previous))
    }
    setScale(actionScale(botSpeed, actor.kind === 'bot'))
    updateSession({ ...previous, game })
  }, [updateSession, botSpeed, allowUndo])

  const { playing, positions, cash, changes, currentEffect, pot } = useEffectPlayer(
    inGame && session ? session.game : null, playEffectSound, scale, 360,
  )

  useEffect(() => {
    if (playing || !inGame || !session) return
    const action = chooseBotAction(session.game)
    if (!action) return
    const timeout = window.setTimeout(() => dispatchAction(session, action), botDelays[botSpeed])
    return () => window.clearTimeout(timeout)
  }, [dispatchAction, botSpeed, playing, inGame, session])

  function startGame(players: PlayerSetup[]) {
    setHistory([])
    updateSession({
      game: initGame(players.map(player => player.name), Date.now(), players.map(player => player.kind)),
      tokenColors: players.map(player => player.color),
    })
    setInGame(true)
  }

  function resumeGame() {
    if (session) {
      if (!allowUndo) setHistory([])
      activeSession.current = session
      setInGame(true)
    }
  }

  function returnToSetup() {
    activeSession.current = null
    setInGame(false)
  }

  function play(action: GameAction) {
    const previous = activeSession.current
    if (playing || !previous || previous.game.players[actingPlayerId(previous.game)].kind === 'bot') return
    dispatchAction(previous, action)
  }

  function undo() {
    if (!allowUndo || playing || !session || session.game.winnerId !== null || activeSession.current !== session) return
    const previous = popHistory(history)
    if (!previous.session) return
    setHistory(previous.stack)
    // Dựng lại bàn cờ để không phát hoạt ảnh đi ngược về vị trí cũ.
    setUndoCount(count => count + 1)
    updateSession(previous.session)
  }

  const active = inGame ? session : null
  let savedGameSummary: string | undefined
  if (session) {
    const { players, currentPlayer, winnerId } = session.game
    const status = winnerId === null ? `Lượt của ${players[currentPlayer].name}` : `${players[winnerId].name} đã thắng`
    savedGameSummary = `${players.length} người chơi · ${status}`
  }

  return (
    <div className="app-shell" data-board-mode={boardMode} onClickCapture={soundEnabled ? enableAudio : undefined}>
      <UpdateNotice />
      <header className="app-header">
        <div className="app-header-inner">
          <div className="app-brand">
            <span className="brand-mark"><Building2 size={20} aria-hidden="true" /></span>
            <span>Monopoly Game</span>
          </div>
          <button type="button" className="button-secondary sound-toggle" onClick={toggleSound}
            aria-label="Âm thanh" aria-pressed={soundEnabled} title={soundEnabled ? 'Tắt âm thanh' : 'Bật âm thanh'}>
            <SoundIcon size={18} aria-hidden="true" />
          </button>
          <button type="button" className="button-secondary speed-toggle"
            onClick={() => setBotSpeed(nextBotSpeed)}
            aria-label={`Tốc độ bot: ${botSpeed}`} title={`Tốc độ bot: ${botSpeed}`}>
            <Gauge size={18} aria-hidden="true" /> {botSpeed}
          </button>
          <button type="button" className="button-secondary mode-toggle" aria-label={`Bàn cờ: ${boardMode}`}
            onClick={() => setBoardMode(mode => mode === '3D' ? 'Phẳng' : '3D')}>
            Bàn cờ: {boardMode}
          </button>
          {active && (
            <button type="button" aria-label="Màn hình chính" className="button-secondary restart-button" onClick={returnToSetup}>
              <House size={16} aria-hidden="true" /> <span>Màn hình chính</span>
            </button>
          )}
        </div>
      </header>

      {saveFailed && (
        <p role="status" className="mx-auto max-w-6xl px-4 pt-3 text-sm text-red-800">
          Trình duyệt không lưu được ván hiện tại. Tiến độ mới có thể mất khi tải lại trang.
        </p>
      )}

      <BoardModeContext.Provider value={boardMode}>
      {active ? (
        <main style={{ '--action-scale': scale } as CSSProperties} className="game-layout" aria-label="Ván Cờ Tỷ Phú Việt Nam">
          <GameBoard changes={changes} pot={pot} currentEffect={currentEffect} key={undoCount} positions={positions} playing={playing} game={active.game}
            tokenColors={active.tokenColors} onAction={play} />
          <PlayerPanel onUndo={allowUndo ? undo : undefined} hasHistory={history.length > 0}
            changes={changes} cash={cash} playing={playing} game={active.game} tokenColors={active.tokenColors} onAction={play} />
        </main>
      ) : (
        <GameSetup botSpeed={botSpeed} allowUndo={allowUndo} onAllowUndoChange={setAllowUndo}
          onStart={startGame} onResume={session ? resumeGame : undefined}
          hasUnfinishedGame={session?.game.winnerId === null}
          savedGameSummary={savedGameSummary} />
      )}
      </BoardModeContext.Provider>
    </div>
  )
}
