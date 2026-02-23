
export enum Suit {
  SPADE = '♠',
  HEART = '♥',
  CLUB = '♣',
  DIAMOND = '♦',
  JOKER = 'JOKER'
}

export enum Rank {
  R2 = 2, R3 = 3, R4 = 4, R5 = 5, R6 = 6, R7 = 7, R8 = 8, R9 = 9, R10 = 10,
  RJ = 11, RQ = 12, RK = 13, RA = 14,
  SMALL_JOKER = 15,
  BIG_JOKER = 16
}

export interface Card {
  id: string;
  suit: Suit;
  rank: Rank;
  isWild?: boolean;
}

export enum HandType {
  SINGLE = 'SINGLE',
  PAIR = 'PAIR',
  THREE = 'THREE',
  THREE_WITH_PAIR = 'THREE_WITH_PAIR',
  STRAIGHT = 'STRAIGHT', // 5 cards
  CONSECUTIVE_PAIRS = 'CONSECUTIVE_PAIRS', // 3 pairs (木板)
  CONSECUTIVE_THREE = 'CONSECUTIVE_THREE', // 2 three-of-a-kind (钢板)
  BOMB = 'BOMB', // 4+ cards
  STRAIGHT_FLUSH = 'STRAIGHT_FLUSH',
  FOUR_JOKERS = 'FOUR_JOKERS'
}

export interface Hand {
  type: HandType;
  cards: Card[];
  mainRank: number; // For comparison (e.g., the rank of the three in three-with-pair)
  bombCount?: number; // For bombs
}

export type PlayerPosition = 'BOTTOM' | 'RIGHT' | 'TOP' | 'LEFT';

export interface Player {
  id: string;
  name: string;
  position: PlayerPosition;
  hand: Card[];
  isAI: boolean;
  team: number; // 0 or 1
  finishedOrder?: number; // 1, 2, 3, 4
}

export interface GameState {
  currentRank: Rank; // Current level (2, 3, ..., A)
  players: Player[];
  turnIndex: number;
  lastHand?: Hand;
  lastPlayerIndex?: number;
  history: { playerIndex: number; hand?: Hand }[];
  status: 'WAITING' | 'PLAYING' | 'TRIBUTE' | 'FINISHED';
  scores: [number, number]; // Team 0, Team 1 ranks
  winners: number[]; // Indices of players who finished
}
