
import React from 'react';
import { Card as CardType, Suit, Rank } from '../types';
import { motion } from 'motion/react';

interface CardProps {
  card: CardType;
  selected?: boolean;
  onClick?: () => void;
  isWild?: boolean;
  className?: string;
  hidden?: boolean;
}

const Card: React.FC<CardProps> = ({ card, selected, onClick, isWild, className = '', hidden }) => {
  const isRed = card.suit === Suit.HEART || card.suit === Suit.DIAMOND || (card.suit === Suit.JOKER && card.rank === Rank.BIG_JOKER);

  if (hidden) {
    return (
      <div className={`w-16 h-24 sm:w-20 sm:h-28 bg-indigo-800 rounded-lg border-2 border-white/20 shadow-lg flex items-center justify-center ${className}`}>
        <div className="w-10 h-16 border border-white/10 rounded opacity-20" />
      </div>
    );
  }

  const displayRank = () => {
    if (card.rank === Rank.SMALL_JOKER) return 'Joker';
    if (card.rank === Rank.BIG_JOKER) return 'Joker';
    if (card.rank === Rank.RA) return 'A';
    if (card.rank === Rank.RK) return 'K';
    if (card.rank === Rank.RQ) return 'Q';
    if (card.rank === Rank.RJ) return 'J';
    return card.rank.toString();
  };

  return (
    <motion.div
      whileHover={{ y: -5 }}
      animate={{ y: selected ? -20 : 0 }}
      onClick={onClick}
      className={`
        relative w-16 h-24 sm:w-20 sm:h-28 bg-white rounded-lg shadow-md cursor-pointer select-none
        border-2 ${selected ? 'border-yellow-400' : 'border-gray-200'}
        flex flex-col p-1 sm:p-2
        ${className}
      `}
    >
      <div className={`text-sm sm:text-lg font-bold leading-none ${isRed ? 'text-red-600' : 'text-gray-900'}`}>
        {displayRank()}
      </div>
      <div className={`text-xs sm:text-base ${isRed ? 'text-red-600' : 'text-gray-900'}`}>
        {card.suit !== Suit.JOKER ? card.suit : ''}
      </div>
      
      <div className="absolute inset-0 flex items-center justify-center opacity-10 pointer-events-none">
        <span className="text-4xl sm:text-6xl">{card.suit !== Suit.JOKER ? card.suit : '🃏'}</span>
      </div>

      {isWild && (
        <div className="absolute top-0 right-0 bg-yellow-400 text-[8px] sm:text-[10px] px-1 rounded-bl-md font-bold text-black">
          WILD
        </div>
      )}
    </motion.div>
  );
};

export default Card;
