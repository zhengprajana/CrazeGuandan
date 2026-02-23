
import { Card, Rank, Suit } from '../types';

export const getCardValue = (card: Card, currentRank: Rank): number => {
  if (card.rank === Rank.BIG_JOKER) return 100;
  if (card.rank === Rank.SMALL_JOKER) return 90;
  if (card.rank === currentRank) {
    return card.suit === Suit.HEART ? 85 : 80; // Heart rank is "Wild"
  }
  if (card.rank === Rank.RA) return 70;
  return card.rank;
};

export const createDeck = (): Card[] => {
  const suits = [Suit.SPADE, Suit.HEART, Suit.CLUB, Suit.DIAMOND];
  const ranks = [Rank.R2, Rank.R3, Rank.R4, Rank.R5, Rank.R6, Rank.R7, Rank.R8, Rank.R9, Rank.R10, Rank.RJ, Rank.RQ, Rank.RK, Rank.RA];
  
  let deck: Card[] = [];
  // 2 decks
  for (let i = 0; i < 2; i++) {
    for (const suit of suits) {
      for (const rank of ranks) {
        deck.push({ id: `${i}-${suit}-${rank}`, suit, rank });
      }
    }
    deck.push({ id: `${i}-SJ`, suit: Suit.JOKER, rank: Rank.SMALL_JOKER });
    deck.push({ id: `${i}-BJ`, suit: Suit.JOKER, rank: Rank.BIG_JOKER });
  }
  return deck;
};

export const shuffle = (deck: Card[]): Card[] => {
  const newDeck = [...deck];
  for (let i = newDeck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [newDeck[i], newDeck[j]] = [newDeck[j], newDeck[i]];
  }
  return newDeck;
};

export const sortCards = (cards: Card[], currentRank: Rank): Card[] => {
  return [...cards].sort((a, b) => {
    const valA = getCardValue(a, currentRank);
    const valB = getCardValue(b, currentRank);
    if (valA !== valB) return valB - valA;
    return a.suit.localeCompare(b.suit);
  });
};

export const isWildCard = (card: Card, currentRank: Rank): boolean => {
  return card.rank === currentRank && card.suit === Suit.HEART;
};
