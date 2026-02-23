
import { Card, Hand, HandType, Rank, Suit } from '../types';
import { isWildCard, getCardValue } from './cardUtils';

/**
 * Guandan Hand Evaluator
 * Handles Wild Card (逢人配) - Heart of current rank
 */

export const evaluateHand = (selectedCards: Card[], currentRank: Rank): Hand | null => {
  if (selectedCards.length === 0) return null;

  const cards = [...selectedCards];
  const wildCards = cards.filter(c => isWildCard(c, currentRank));
  const normalCards = cards.filter(c => !isWildCard(c, currentRank));
  const wildCount = wildCards.length;

  // 1. Four Jokers (Special Bomb)
  if (cards.length === 4 && cards.every(c => c.suit === Suit.JOKER)) {
    return { type: HandType.FOUR_JOKERS, cards, mainRank: 1000 };
  }

  // 2. Bombs (4+ cards)
  // Check if all normal cards are same rank
  if (normalCards.length > 0) {
    const firstRank = normalCards[0].rank;
    if (normalCards.every(c => c.rank === firstRank) && !normalCards.some(c => c.suit === Suit.JOKER)) {
      if (cards.length >= 4) {
        const dummyCard = { suit: Suit.SPADE, rank: firstRank, id: 'dummy' };
        return { 
          type: HandType.BOMB, 
          cards, 
          mainRank: getCardValue(dummyCard, currentRank), 
          bombCount: cards.length 
        };
      }
    }
  } else if (wildCount >= 4) {
    const dummyCard = { suit: Suit.SPADE, rank: currentRank, id: 'dummy' };
    return { type: HandType.BOMB, cards, mainRank: getCardValue(dummyCard, currentRank), bombCount: wildCount };
  }

  // 3. Straight Flush (5 cards)
  if (cards.length === 5 && !cards.some(c => c.suit === Suit.JOKER)) {
    const possibleSuits = normalCards.length > 0 ? [normalCards[0].suit] : [Suit.SPADE, Suit.HEART, Suit.CLUB, Suit.DIAMOND];
    for (const suit of possibleSuits) {
      if (normalCards.every(c => c.suit === suit)) {
        const straight = checkStraight(cards, wildCount, normalCards);
        if (straight) {
            const dummyCard = { suit: Suit.SPADE, rank: straight.maxRank as Rank, id: 'dummy' };
            return { type: HandType.STRAIGHT_FLUSH, cards, mainRank: getCardValue(dummyCard, currentRank) };
        }
      }
    }
  }

  // 4. Normal Hand Types
  if (cards.length === 1) {
    return { type: HandType.SINGLE, cards, mainRank: getCardValue(cards[0], currentRank) };
  }

  if (cards.length === 2) {
    if (wildCount === 2 || (wildCount === 1 && normalCards[0].suit !== Suit.JOKER) || (normalCards.length === 2 && normalCards[0].rank === normalCards[1].rank)) {
      const rank = normalCards.length > 0 ? normalCards[0].rank : currentRank;
      const dummyCard = { suit: Suit.SPADE, rank, id: 'dummy' };
      return { type: HandType.PAIR, cards, mainRank: getCardValue(dummyCard, currentRank) };
    }
  }

  if (cards.length === 3) {
    if (checkSameRank(normalCards, wildCount, 3)) {
      const rank = normalCards.length > 0 ? normalCards[0].rank : currentRank;
      const dummyCard = { suit: Suit.SPADE, rank, id: 'dummy' };
      return { type: HandType.THREE, cards, mainRank: getCardValue(dummyCard, currentRank) };
    }
  }

  if (cards.length === 5) {
    // Three with pair
    const ranks = Array.from(new Set(normalCards.map(c => c.rank)));
    if (ranks.length <= 2) {
        for (const r of ranks) {
            const count = normalCards.filter(c => c.rank === r).length;
            // Try making r the "three"
            for (let i = 0; i <= wildCount; i++) {
                if (count + i >= 3) {
                    const otherRanks = ranks.filter(rank => rank !== r);
                    const otherCount = otherRanks.length > 0 ? normalCards.filter(c => c.rank === otherRanks[0]).length : 0;
                    if (otherCount + (wildCount - i) >= 2) {
                        const dummyCard = { suit: Suit.SPADE, rank: r, id: 'dummy' };
                        return { type: HandType.THREE_WITH_PAIR, cards, mainRank: getCardValue(dummyCard, currentRank) };
                    }
                }
            }
        }
    }

    // Straight
    const straight = checkStraight(cards, wildCount, normalCards);
    if (straight) {
        // For straight, mainRank is the value of the highest card
        // Note: A2345 highest is 5, 10JQKA highest is A
        const dummyCard = { suit: Suit.SPADE, rank: straight.maxRank as Rank, id: 'dummy' };
        return { type: HandType.STRAIGHT, cards, mainRank: getCardValue(dummyCard, currentRank) };
    }
  }

  // Consecutive Pairs (3 pairs)
  if (cards.length === 6) {
    const cp = checkConsecutive(cards, wildCount, normalCards, 2, 3);
    if (cp) return { type: HandType.CONSECUTIVE_PAIRS, cards, mainRank: cp.maxRank };
    
    const ct = checkConsecutive(cards, wildCount, normalCards, 3, 2);
    if (ct) return { type: HandType.CONSECUTIVE_THREE, cards, mainRank: ct.maxRank };
  }

  return null;
};

const checkSameRank = (normalCards: Card[], wildCount: number, target: number): boolean => {
    if (normalCards.some(c => c.suit === Suit.JOKER)) return false;
    const ranks = Array.from(new Set(normalCards.map(c => c.rank)));
    return ranks.length <= 1 && (normalCards.length + wildCount === target);
};

const checkStraight = (cards: Card[], wildCount: number, normalCards: Card[]) => {
    if (normalCards.some(c => c.suit === Suit.JOKER)) return null;
    const ranks = normalCards.map(c => c.rank === Rank.RA ? 14 : c.rank).sort((a, b) => a - b);
    // Special case for A2345
    // In Guandan, A can be 1 or 14. 
    // Let's handle normal 14 first.
    const results = [];
    
    // Try A as 14
    results.push(solveStraight(ranks, wildCount, 5));
    // Try A as 1
    const ranksWithA1 = normalCards.map(c => c.rank === Rank.RA ? 1 : c.rank).sort((a, b) => a - b);
    results.push(solveStraight(ranksWithA1, wildCount, 5));

    const valid = results.filter(r => r !== null).sort((a, b) => b!.maxRank - a!.maxRank);
    return valid.length > 0 ? valid[0] : null;
};

const solveStraight = (ranks: number[], wildCount: number, length: number) => {
    if (new Set(ranks).size !== ranks.length) return null; // No duplicates in straight
    const min = ranks.length > 0 ? Math.min(...ranks) : 2;
    const max = ranks.length > 0 ? Math.max(...ranks) : 2;
    
    if (max - min >= length) return null;
    
    // The range must be at most length-1
    // We can shift the window
    for (let start = Math.max(1, max - length + 1); start <= Math.min(14 - length + 1, min); start++) {
        const end = start + length - 1;
        let needed = 0;
        for (let r = start; r <= end; r++) {
            if (!ranks.includes(r)) needed++;
        }
        if (needed <= wildCount) return { maxRank: end };
    }
    return null;
};

const checkConsecutive = (cards: Card[], wildCount: number, normalCards: Card[], perRank: number, count: number) => {
    if (normalCards.some(c => c.suit === Suit.JOKER)) return null;
    const rankCounts: Record<number, number> = {};
    normalCards.forEach(c => {
        const r = c.rank === Rank.RA ? 14 : c.rank;
        rankCounts[r] = (rankCounts[r] || 0) + 1;
    });

    const solve = (rCounts: Record<number, number>) => {
        const distinctRanks = Object.keys(rCounts).map(Number).sort((a, b) => a - b);
        if (distinctRanks.length > count) return null;
        
        const min = distinctRanks.length > 0 ? Math.min(...distinctRanks) : 2;
        const max = distinctRanks.length > 0 ? Math.max(...distinctRanks) : 2;

        for (let start = Math.max(2, max - count + 1); start <= Math.min(14 - count + 1, min); start++) {
            const end = start + count - 1;
            if (end === 14) continue; // In Guandan, consecutive patterns usually don't include A as high in some rules, but let's allow up to K. Actually A can be used.
            
            let needed = 0;
            for (let r = start; r <= end; r++) {
                const has = rCounts[r] || 0;
                if (has > perRank) { needed = 999; break; }
                needed += (perRank - has);
            }
            if (needed <= wildCount) return { maxRank: end };
        }
        return null;
    };

    return solve(rankCounts);
};

export const compareHands = (newHand: Hand, lastHand: Hand, currentRank: Rank): boolean => {
  const getPriority = (h: Hand) => {
    if (h.type === HandType.FOUR_JOKERS) return 1000;
    if (h.type === HandType.STRAIGHT_FLUSH) return 750;
    if (h.type === HandType.BOMB) {
        if (h.bombCount! >= 8) return 900 + h.bombCount!;
        if (h.bombCount! >= 6) return 800 + h.bombCount!;
        if (h.bombCount! >= 4) return 700 + h.bombCount!;
    }
    return 0;
  };

  const pNew = getPriority(newHand);
  const pLast = getPriority(lastHand);

  if (pNew > pLast) return true;
  if (pNew < pLast && pLast > 0) return false;

  // Same priority level
  if (pNew > 0) {
    // Both are bombs or special
    if (newHand.type === lastHand.type) {
        if (newHand.type === HandType.BOMB) {
            if (newHand.bombCount! !== lastHand.bombCount!) return newHand.bombCount! > lastHand.bombCount!;
        }
        return newHand.mainRank > lastHand.mainRank;
    }
    // If different types but same priority (e.g. Bomb vs Straight Flush)
    return pNew > pLast;
  }

  // Normal types
  if (newHand.type !== lastHand.type) return false;
  if (newHand.cards.length !== lastHand.cards.length) return false;

  return newHand.mainRank > lastHand.mainRank;
};
