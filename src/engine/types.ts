export type Dice = [number, number]
export type Deck = 'community_chest' | 'chance'
export type Color = 'brown' | 'light_blue' | 'pink' | 'orange' | 'red' | 'yellow' | 'green' | 'dark_blue'
export type PlayerKind = 'human' | 'bot'
export type TurnPhase = 'ROLL' | 'BUY' | 'AUCTION' | 'END' | 'FINISHED' | 'AWAITING_TILE_SELECTION'

interface Space {
  index: number
  name: string
}

export interface Land extends Space {
  region: 'bac' | 'trung' | 'nam' | 'tnb'
  landmark?: 'hue' | 'hoian' | 'benthanh' | 'hoankiem' | 'nguyenhue'
  type: 'property'
  color: Color
  price: number
  houseCost: number
  rentTiers: readonly [number, number, number, number, number, number]
  mortgageValue: number
}

interface Service extends Space {
  type: 'beach' | 'company'
  price: number
  mortgageValue: number
}

export type Property = Land | Service
export type BoardSpace = Property
  | (Space & { type: 'tax'; amount: number })
  | (Space & { type: 'go' | 'jail' | 'free_parking' | 'go_to_jail' | Deck })

type CardEffect =
  | { kind: 'cash'; amount: number }
  | { kind: 'move'; destination: number }
  | { kind: 'back'; spaces: number }
  | { kind: 'jail' }
  | { kind: 'jailCard' }
  | { kind: 'repairs'; perHouse: number; perHotel: number }
  | { kind: 'collect_from_all'; amount: number }
  | { kind: 'pay_to_all'; amount: number }
  | { kind: 'collect_from_richest'; amount: number }
  | { kind: 'choose_destination' }
  | { kind: 'move_and_double_rent'; destination: number }

export type Card = CardEffect & { text: string }

export interface Player {
  id: number
  name: string
  kind?: PlayerKind
  cash: number
  position: number
  inJail: boolean
  jailTurns: number
  jailCards: number
  bankrupt: boolean
}

export interface Ownership {
  ownerId: number
  buildings: number
  mortgaged: boolean
}

export interface Auction {
  index: number
  highestBid: number
  highestBidderId: number | null
  bidders: number[]
  turn: number
}

export type GameEffect =
  | { type: 'auction_start' | 'pass'; playerId: number; index: number }
  | { type: 'bid'; playerId: number; index: number; amount: number }
  | { type: 'auction_result'; playerId: number | null; index: number; amount: number }
  | { type: 'dice'; playerId: number; dice: Dice }
  | { type: 'move'; playerId: number; from: number; to: number; steps: number }
  | { type: 'teleport'; playerId: number; from: number; to: number }
  | { type: 'cash'; playerId: number; amount: number }
  | { type: 'pot'; amount: number }
  | { type: 'card'; playerId: number; deck: Deck; text: string }
  | { type: 'buy'; playerId: number; index: number }
  | { type: 'build'; playerId: number; index: number; buildings: number }
  | { type: 'mortgage'; playerId: number; index: number; mortgaged: boolean }
  | { type: 'jail'; playerId: number; inJail: boolean }
  | { type: 'bankrupt'; playerId: number }
  | { type: 'win'; playerId: number }

export interface TradeSide {
  properties: number[]
  cash: number
  jailCards: number
}

export interface TradeOffer {
  fromId: number
  toId: number
  give: TradeSide
  take: TradeSide
}

export type GameAction =
  | { kind: 'roll' }
  | { kind: 'buy' }
  | { kind: 'endTurn' }
  | { kind: 'build'; index: number }
  | { kind: 'sell'; index: number }
  | { kind: 'mortgage'; index: number }
  | { kind: 'unmortgage'; index: number }
  | { kind: 'payJailFine' }
  | { kind: 'useJailCard' }
  | { kind: 'selectTile'; index: number }
  | { kind: 'placeBid'; amount: number }
  | { kind: 'passBid' }
  | { kind: 'proposeTrade'; offer: TradeOffer }
  | { kind: 'acceptTrade' }
  | { kind: 'rejectTrade' }
  | { kind: 'timeUp' }
  | { kind: 'endEarly' }

/** Lý do ván kết thúc: người cuối cùng chưa phá sản, chạm mốc tài sản, hết giờ, hoặc kết thúc sớm. */
export type EndReason = 'lastStanding' | 'target' | 'time' | 'early'

export interface GameState {
  trade: TradeOffer | null
  auction: Auction | null
  effects: GameEffect[]
  actionId: number
  players: Player[]
  properties: Partial<Record<number, Ownership>>
  currentPlayer: number
  turnPhase: TurnPhase
  freeParkingPot: number
  extraRoll: boolean
  consecutiveDoubles: number
  lastDice: Dice | null
  lastCard: { deck: Deck; card: Card } | null
  events: string[]
  winnerId: number | null
  /** Lý do kết thúc ván; null khi ván chưa kết thúc. */
  endReason: EndReason | null
  /** Vòng hiện tại, tăng mỗi khi lượt quay lại người ngồi đầu. */
  round: number
  /** Số phút của ván; null là không giới hạn. */
  timeLimitMinutes: number | null
  /** Tổng tài sản của từng người: mốc đầu là lúc bắt đầu, sau đó là cuối mỗi vòng, mốc cuối là lúc kết thúc ván. */
  worthHistory: number[][]
  randomSeed: number
  decks: Record<Deck, Card[]>
}
