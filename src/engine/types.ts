export type Dice = [number, number]
export type Deck = 'community_chest' | 'chance'
export type Color = 'brown' | 'light_blue' | 'pink' | 'orange' | 'red' | 'yellow' | 'green' | 'dark_blue'
export type PlayerKind = 'human' | 'bot'
export type TurnPhase = 'ROLL' | 'BUY' | 'END' | 'FINISHED' | 'AWAITING_TILE_SELECTION'

interface Space {
  index: number
  name: string
}

export interface Land extends Space {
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

export interface GameState {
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
  randomSeed: number
  decks: Record<Deck, Card[]>
}
