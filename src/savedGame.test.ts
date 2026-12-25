import { describe, expect, it } from 'vitest'
import { getBotAction } from './engine/botAI'
import { applyAction, buyProperty, endTurn, initGame, mortgageProperty, rollDiceAndMove, selectTargetTile } from './engine/gameEngine'
import { loadSession, saveSession, type Session } from './savedGame'

function memoryStorage() {
  const entries = new Map<string, string>()
  return {
    entries,
    getItem: (key: string) => entries.get(key) ?? null,
    setItem: (key: string, value: string) => { entries.set(key, value) },
  }
}

const session: Session = {
  game: initGame(['Lan', 'Máy'], 27, ['human', 'bot']),
  tokenColors: ['#aa3545', '#2a5eb2'],
}

describe('Lưu và phục hồi ván chơi', () => {
  it('nâng cấp ván phiên bản 1 với danh sách hiệu ứng rỗng và actionId bằng 0', () => {
    const storage = memoryStorage()
    const game = rollDiceAndMove(session.game, [1, 2])
    const legacy = JSON.parse(JSON.stringify(game))
    delete legacy.actionId
    delete legacy.effects
    storage.setItem('monopoly_game_save_1b_v1', JSON.stringify({ ...session, version: 1, game: legacy }))
    expect(loadSession(storage)).toEqual({ ...session, game: { ...game, actionId: 0, effects: [], worthHistory: [] } })
  })

  it.each([
    { effects: undefined },
    { effects: {} },
    { effects: [null] },
    { effects: [{ type: 123 }] },
    { effects: [{ type: 'cash', playerId: 0, amount: 'sai' }] },
    { actionId: -1 },
    { actionId: 1.5 },
  ])('từ chối ván phiên bản 2 có dữ liệu không hợp lệ %j', fields => {
    const storage = memoryStorage()
    const game = { ...session.game, ...fields }
    storage.setItem('monopoly_game_save_1b_v1', JSON.stringify({ ...session, version: 2, game }))
    expect(loadSession(storage)).toBeNull()
  })

  it('giữ nguyên effects và actionId khi lưu rồi tải lại phiên bản 7', () => {
    const storage = memoryStorage()
    const game = rollDiceAndMove(session.game, [1, 2])
    expect(game.effects.length).toBeGreaterThan(0)
    expect(game.actionId).toBe(1)
    expect(saveSession({ ...session, game }, storage)).toBe(true)
    expect(JSON.parse([...storage.entries.values()][0]).version).toBe(7)
    expect(loadSession(storage)?.game).toEqual(game)
  })

  it('nâng cấp ván phiên bản 4 về vòng 1 và không giới hạn thời gian', () => {
    const storage = memoryStorage()
    const game = rollDiceAndMove(session.game, [1, 2])
    const legacy = JSON.parse(JSON.stringify(game))
    delete legacy.round
    delete legacy.timeLimitMinutes
    delete legacy.worthHistory
    storage.setItem('monopoly_game_save_1b_v1', JSON.stringify({ ...session, version: 4, game: legacy }))
    expect(loadSession(storage)).toEqual({ ...session, game: { ...game, round: 1, timeLimitMinutes: null, worthHistory: [] } })
  })

  it('nâng cấp ván phiên bản 5 với lịch sử tài sản rỗng', () => {
    const storage = memoryStorage()
    const legacy = JSON.parse(JSON.stringify(session.game))
    delete legacy.worthHistory
    storage.setItem('monopoly_game_save_1b_v1', JSON.stringify({ ...session, version: 5, game: legacy }))
    expect(loadSession(storage)?.game).toEqual({ ...session.game, worthHistory: [] })
  })

  it('nâng cấp ván phiên bản 6 với lý do kết thúc suy ra từ ván', () => {
    const storage = memoryStorage()
    const timed = applyAction(initGame(['Lan', 'Máy'], 27, ['human', 'bot'], { timeLimitMinutes: 20 }), { kind: 'timeUp' })
    for (const [game, reason] of [[session.game, null], [timed, 'time']] as const) {
      const legacy = JSON.parse(JSON.stringify(game))
      delete legacy.endReason
      storage.setItem('monopoly_game_save_1b_v1', JSON.stringify({ ...session, version: 6, game: legacy }))
      expect(loadSession(storage)?.game).toEqual({ ...game, endReason: reason })
    }
  })

  it.each([
    { endReason: 'early' },
    { endReason: 'other' },
    { endReason: undefined },
  ])('từ chối ván phiên bản 7 có lý do kết thúc không khớp %j', fields => {
    const storage = memoryStorage()
    storage.setItem('monopoly_game_save_1b_v1', JSON.stringify({ ...session, version: 7, game: { ...session.game, ...fields } }))
    expect(loadSession(storage)).toBeNull()
  })

  it.each([
    { worthHistory: undefined },
    { worthHistory: [[1]] },
    { worthHistory: [[1, -1]] },
    { worthHistory: [[1, 1.5]] },
    { worthHistory: [[1, 1], [1, 1], [1, 1]] },
  ])('từ chối ván phiên bản 6 có lịch sử tài sản không hợp lệ %j', fields => {
    const storage = memoryStorage()
    storage.setItem('monopoly_game_save_1b_v1', JSON.stringify({ ...session, version: 6, game: { ...session.game, ...fields } }))
    expect(loadSession(storage)).toBeNull()
  })

  it.each([
    { round: 0 },
    { round: 1.5 },
    { round: undefined },
    { timeLimitMinutes: 0 },
    { timeLimitMinutes: '30' },
    { timeLimitMinutes: undefined },
  ])('từ chối ván phiên bản 6 có vòng hoặc thời lượng không hợp lệ %j', fields => {
    const storage = memoryStorage()
    storage.setItem('monopoly_game_save_1b_v1', JSON.stringify({ ...session, version: 6, game: { ...session.game, ...fields } }))
    expect(loadSession(storage)).toBeNull()
  })

  it('lưu và phục hồi thời gian đã chơi cùng thời lượng ván', () => {
    const storage = memoryStorage()
    const game = initGame(['Lan', 'Máy'], 27, ['human', 'bot'], { timeLimitMinutes: 45 })
    expect(saveSession({ ...session, game, elapsedMs: 125_000 }, storage)).toBe(true)
    expect(loadSession(storage)).toEqual({ ...session, game, elapsedMs: 125_000 })
  })

  it.each([-1, 1.5, '10', null])('bỏ qua thời gian đã chơi không hợp lệ %j nhưng vẫn giữ ván', elapsedMs => {
    const storage = memoryStorage()
    storage.setItem('monopoly_game_save_1b_v1', JSON.stringify({ ...session, version: 6, elapsedMs }))
    expect(loadSession(storage)).toEqual(session)
  })

  it('ghi đè sau từng bước và phục hồi đúng lượt bot, tài sản, màu và bộ thẻ', () => {
    const storage = memoryStorage()
    expect(loadSession(storage)).toBeNull()
    expect(saveSession(session, storage)).toBe(true)

    const landed = rollDiceAndMove(session.game, [1, 2])
    expect(saveSession({ ...session, game: landed }, storage)).toBe(true)
    expect(loadSession(storage)?.game).toEqual(landed)

    const mortgaged = mortgageProperty(buyProperty(landed), 3)
    const botTurn = endTurn(mortgaged)
    expect(saveSession({ ...session, game: botTurn }, storage)).toBe(true)

    const restored = loadSession(storage)!
    expect(restored).toEqual({ ...session, game: botTurn })
    expect(restored.game.properties[3]).toMatchObject({ ownerId: 0, mortgaged: true })
    expect(restored.game.players[restored.game.currentPlayer].kind).toBe('bot')
    expect(applyAction(restored.game, getBotAction(restored.game)!)).toEqual(applyAction(botTurn, getBotAction(botTurn)!))
  })

  it('giữ thẻ đã rút và kết quả xúc xắc khi tải lại giữa lượt', () => {
    const storage = memoryStorage()
    const game = structuredClone(session.game)
    game.decks.community_chest = [{ kind: 'cash', amount: 50_000_000, text: 'Nhận thưởng.' }]

    const rolled = rollDiceAndMove(game, [1, 1])
    saveSession({ ...session, game: rolled }, storage)

    expect(loadSession(storage)?.game).toMatchObject({
      currentPlayer: 0, turnPhase: 'END', extraRoll: true, lastDice: [1, 1], consecutiveDoubles: 1,
      lastCard: { deck: 'community_chest', card: { kind: 'cash', amount: 50_000_000, text: 'Nhận thưởng.' } },
    })
  })

  it('phục hồi ván sáu người đang chọn ô bay và giữ nguyên quỹ Bãi Đỗ Xe', () => {
    const storage = memoryStorage()
    const game = initGame(['An', 'Bình', 'Chi', 'Dũng', 'Hà', 'Lan'])
    game.players[0].position = 1
    const taxed = rollDiceAndMove(game, [1, 2])
    const nextTurn = endTurn(taxed)
    nextTurn.players[1].position = 4
    const card = { kind: 'choose_destination', text: 'Chuyên cơ riêng.' } as const
    nextTurn.decks.chance = [card]
    const choosing = rollDiceAndMove(nextTurn, [1, 2])
    const sixPlayers = {
      game: choosing,
      tokenColors: ['#aa3545', '#2a5eb2', '#a86428', '#782b9a', '#29a3c4', '#b1335f'],
    }
    expect(saveSession(sixPlayers, storage)).toBe(true)

    const restored = loadSession(storage)!
    expect(restored).toEqual(sixPlayers)
    expect(restored.game).toMatchObject({
      turnPhase: 'AWAITING_TILE_SELECTION', lastCard: { deck: 'chance', card },
      freeParkingPot: 100_000_000, lastDice: [1, 2], currentPlayer: 1,
    })
    const landed = selectTargetTile(restored.game, 20)
    expect(landed).toMatchObject({ freeParkingPot: 0, turnPhase: 'END' })
    expect(landed.players[1]).toMatchObject({ cash: 1_100_000_000, position: 20 })
  })

  it('lưu ở khóa riêng và bỏ qua ván dùng hệ tiền cũ', () => {
    const storage = memoryStorage()
    const legacyKey = 'monopoly-game:session'
    const legacyValue = JSON.stringify({ version: 1, game: { phase: 'roll' } })
    storage.setItem(legacyKey, legacyValue)
    expect(loadSession(storage)).toBeNull()
    expect(saveSession(session, storage)).toBe(true)
    expect(storage.getItem('monopoly_game_save_1b_v1')).not.toBeNull()
    expect(storage.getItem(legacyKey)).toBe(legacyValue)
    expect(loadSession(storage)).toEqual(session)
  })

  it('bỏ qua dữ liệu hỏng, phiên bản lạ và ván không thể phục hồi', () => {
    const storage = memoryStorage()
    saveSession(session, storage)
    const [key, raw] = [...storage.entries][0]
    storage.setItem(key, '{')
    expect(loadSession(storage)).toBeNull()
    storage.setItem(key, JSON.stringify({ ...JSON.parse(raw), version: 999 }))
    expect(loadSession(storage)).toBeNull()
    saveSession({ ...session, game: { ...session.game, currentPlayer: 9 } }, storage)
    expect(loadSession(storage)).toBeNull()
  })

  it('báo việc lưu thất bại khi trình duyệt chặn storage', () => {
    const blocked = () => { throw new Error('Storage unavailable') }
    expect(loadSession({ getItem: blocked })).toBeNull()
    expect(saveSession(session, { setItem: blocked })).toBe(false)
  })
})
