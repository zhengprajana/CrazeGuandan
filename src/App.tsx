
import React, { useState, useEffect, useCallback } from 'react';
import { GameState, Player, Rank, Suit, Hand, PlayerPosition, HandType, Card as CardInterface } from './types';
import { createDeck, shuffle, sortCards, isWildCard, getCardValue } from './utils/cardUtils';
import { evaluateHand, compareHands } from './utils/handEvaluator';
import Card from './components/Card';
import { motion, AnimatePresence } from 'motion/react';
import { Trophy, User, Sword, Shield, RotateCcw, Play, Info } from 'lucide-react';

const INITIAL_RANK = Rank.R2;

const RANKS_ORDER = [Rank.R2, Rank.R3, Rank.R4, Rank.R5, Rank.R6, Rank.R7, Rank.R8, Rank.R9, Rank.R10, Rank.RJ, Rank.RQ, Rank.RK, Rank.RA];

const advanceRank = (current: Rank, levels: number): Rank => {
  const currentIndex = RANKS_ORDER.indexOf(current);
  const nextIndex = Math.min(RANKS_ORDER.length - 1, currentIndex + levels);
  return RANKS_ORDER[nextIndex];
};

export default function App() {
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [selectedCardIds, setSelectedCardIds] = useState<Set<string>>(new Set());
  const [message, setMessage] = useState<string>('Welcome to Crazy Guandan!');

  const initGame = useCallback((keepScores = false) => {
    const deck = shuffle(createDeck());
    const players: Player[] = [
      { id: 'p1', name: 'You', position: 'BOTTOM', hand: [], isAI: false, team: 0 },
      { id: 'p2', name: 'AI Left', position: 'LEFT', hand: [], isAI: true, team: 1 },
      { id: 'p3', name: 'AI Top (Teammate)', position: 'TOP', hand: [], isAI: true, team: 0 },
      { id: 'p4', name: 'AI Right', position: 'RIGHT', hand: [], isAI: true, team: 1 },
    ];

    // Deal 27 cards each
    for (let i = 0; i < 108; i++) {
      players[i % 4].hand.push(deck[i]);
    }

    setGameState(prev => {
      const scores: [number, number] = keepScores && prev ? prev.scores : [Rank.R2, Rank.R2];
      const firstWinnerIdx = prev?.winners[0];
      // The winner of previous round starts. If no previous round, player 0 starts.
      const startTurn = firstWinnerIdx !== undefined ? firstWinnerIdx : 0;
      const currentRank = prev ? prev.currentRank : Rank.R2;

      // Sort hands with current rank
      players.forEach(p => {
        p.hand = sortCards(p.hand, currentRank);
      });

      return {
        currentRank,
        players,
        turnIndex: startTurn,
        history: [],
        status: 'PLAYING',
        scores,
        winners: [],
      };
    });

    setSelectedCardIds(new Set());
    setMessage('New Round Started!');
  }, []);

  useEffect(() => {
    initGame();
  }, [initGame]);

  useEffect(() => {
    if (gameState && gameState.status === 'PLAYING' && gameState.players[gameState.turnIndex].isAI) {
      const timer = setTimeout(() => {
        aiPlay(gameState.turnIndex, gameState.lastHand, gameState.players, gameState.currentRank);
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [gameState?.turnIndex, gameState?.status, gameState?.lastHand]);

  const handleCardClick = (id: string) => {
    if (gameState?.status !== 'PLAYING' || gameState.turnIndex !== 0) return;
    const newSelected = new Set(selectedCardIds);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedCardIds(newSelected);
  };

  const playHand = (hand: Hand) => {
    setGameState(prev => {
      if (!prev) return prev;

      const currentPlayer = prev.players[prev.turnIndex];
      const newHand = currentPlayer.hand.filter(c => !hand.cards.find(hc => hc.id === c.id));
      
      const newPlayers = [...prev.players];
      newPlayers[prev.turnIndex] = { ...currentPlayer, hand: newHand };

      let newWinners = [...prev.winners];
      let finishedOrder = undefined;
      if (newHand.length === 0) {
        newWinners.push(prev.turnIndex);
        finishedOrder = newWinners.length;
        newPlayers[prev.turnIndex].finishedOrder = finishedOrder;
      }

      // Check if game ends
      const team0Finished = newPlayers.filter(p => p.team === 0 && p.hand.length === 0).length;
      const team1Finished = newPlayers.filter(p => p.team === 1 && p.hand.length === 0).length;
      
      const isGameOver = team0Finished === 2 || team1Finished === 2 || newWinners.length === 3;

      if (isGameOver) {
          // Calculate leveling
          const firstWinnerIdx = newWinners[0];
          const firstWinnerTeam = newPlayers[firstWinnerIdx].team;
          
          // Determine the positions of the winning team members in newWinners
          const winningTeamPositions = newWinners
            .map((playerIdx, order) => ({ team: newPlayers[playerIdx].team, pos: order + 1 }))
            .filter(item => item.team === firstWinnerTeam)
            .map(item => item.pos);
          
          // If the second player hasn't finished, they are effectively 4th
          const secondPos = winningTeamPositions[1] || 4;
          
          let levelsEarned = 0;
          let resultText = "";
          
          if (secondPos === 2) {
            levelsEarned = 3;
            resultText = "Double Win (双上)!";
          } else if (secondPos === 3) {
            levelsEarned = 2;
            resultText = "Single Win (单上)!";
          } else {
            levelsEarned = 1;
            resultText = "Narrow Win (险胜)!";
          }

          const currentTeamRank = prev.scores[firstWinnerTeam];
          const newScores: [number, number] = [prev.scores[0], prev.scores[1]];
          let gameFinished = false;

          if (currentTeamRank === Rank.RA) {
            if (levelsEarned === 3) {
                setMessage(`🏆 FINAL VICTORY! Team ${firstWinnerTeam} achieved Double Win at Level A!`);
                gameFinished = true;
            } else {
                setMessage(`Team ${firstWinnerTeam} won the round (${resultText}) but failed to win at Level A. Must Double Win!`);
            }
          } else {
            const nextRank = advanceRank(currentTeamRank, levelsEarned);
            newScores[firstWinnerTeam] = nextRank;
            setMessage(`Team ${firstWinnerTeam} wins! ${resultText} Advanced ${levelsEarned} levels to ${nextRank}.`);
          }

          return {
              ...prev,
              players: newPlayers,
              winners: newWinners,
              status: 'FINISHED',
              scores: newScores,
              currentRank: gameFinished ? prev.currentRank : newScores[firstWinnerTeam] // Update current rank for next round
          };
      }

      // Next turn
      let nextTurn = (prev.turnIndex + 1) % 4;
      while (newPlayers[nextTurn].hand.length === 0) {
        nextTurn = (nextTurn + 1) % 4;
      }

      setSelectedCardIds(new Set());
      return {
        ...prev,
        players: newPlayers,
        turnIndex: nextTurn,
        lastHand: hand,
        lastPlayerIndex: prev.turnIndex,
        history: [...prev.history, { playerIndex: prev.turnIndex, hand }],
        winners: newWinners
      };
    });
  };

  const passTurn = () => {
    setGameState(prev => {
      if (!prev) return prev;
      
      const historyWithPass = [...prev.history, { playerIndex: prev.turnIndex }];
      
      // Find how many consecutive passes since the last hand
      let passesSinceLastHand = 0;
      for (let i = historyWithPass.length - 1; i >= 0; i--) {
        if (historyWithPass[i].hand) break;
        passesSinceLastHand++;
      }
      
      const activePlayers = prev.players.filter(p => p.hand.length > 0);
      const isNewRound = passesSinceLastHand >= activePlayers.length - 1 && prev.lastHand !== undefined;

      if (isNewRound) {
        // The one who played the last hand leads the new round
        let leaderIdx = prev.lastPlayerIndex!;
        
        // If leader has no cards (finished), lead passes to teammate
        if (prev.players[leaderIdx].hand.length === 0) {
          leaderIdx = (leaderIdx + 2) % 4;
          // If teammate also has no cards, next available player in clockwise order
          while (prev.players[leaderIdx].hand.length === 0) {
            leaderIdx = (leaderIdx + 1) % 4;
          }
        }
        
        return {
          ...prev,
          turnIndex: leaderIdx,
          lastHand: undefined,
          lastPlayerIndex: undefined,
          history: historyWithPass
        };
      }

      // Normal next turn
      let nextTurn = (prev.turnIndex + 1) % 4;
      while (prev.players[nextTurn].hand.length === 0) {
        nextTurn = (nextTurn + 1) % 4;
      }

      return {
        ...prev,
        turnIndex: nextTurn,
        history: historyWithPass
      };
    });
  };

  const handleHint = () => {
    if (!gameState || gameState.turnIndex !== 0) return;
    const playerHand = gameState.players[0].hand;
    const hintHand = findBeatingHand(playerHand, gameState.lastHand || undefined as any, gameState.currentRank);
    
    if (hintHand) {
      const hintIds = new Set(hintHand.cards.map(c => c.id));
      setSelectedCardIds(hintIds);
      setMessage(`Hint: ${hintHand.type}`);
    } else {
      setMessage("No valid hand found to beat the current one.");
    }
  };

  const aiPlay = (aiIndex: number, lastHand: Hand | undefined, players: Player[], currentRank: Rank) => {
    const aiPlayer = players[aiIndex];
    const teammateIdx = (aiIndex + 2) % 4;
    const teammate = players[teammateIdx];

    // AI Cooperation Logic:
    // 1. If teammate played the last hand and is currently winning
    if (lastHand && gameState?.lastPlayerIndex === teammateIdx) {
        // If teammate is about to win the trick, don't beat them unless we have a very small hand to clear
        // or if teammate has very few cards and we want to take lead to help them.
        if (teammate.hand.length <= 5) {
            // Teammate is close to finishing, let them win the trick if possible
            passTurn();
            return;
        }
        
        // If teammate's hand is strong (e.g. Bomb), definitely pass
        if (lastHand.type === HandType.BOMB || lastHand.type === HandType.FOUR_JOKERS) {
            passTurn();
            return;
        }
    }
    
    // 2. If starting new round
    if (!lastHand) {
        // If teammate has few cards, try to play a single card that they might be able to beat or finish with
        if (teammate.hand.length <= 2) {
            // Play a small single to let teammate finish
            const smallestSingle = findSmallestHand(aiPlayer.hand, currentRank);
            if (smallestSingle) {
                playHand(smallestSingle);
                return;
            }
        }

        const hand = findSmallestHand(aiPlayer.hand, currentRank);
        if (hand) {
            playHand(hand);
            return;
        }
    } else {
        // Try to beat lastHand
        const hand = findBeatingHand(aiPlayer.hand, lastHand, currentRank);
        if (hand) {
            // If it's a bomb, think twice if teammate is winning
            if (hand.type === HandType.BOMB && gameState?.lastPlayerIndex === teammateIdx) {
                passTurn();
                return;
            }
            playHand(hand);
            return;
        }
    }

    passTurn();
  };

  const findSmallestHand = (hand: CardInterface[], currentRank: Rank): Hand | null => {
    const sorted = sortCards(hand, currentRank);
    if (sorted.length === 0) return null;

    // Try to find a pair first (to be slightly smarter)
    const counts: Record<number, CardInterface[]> = {};
    sorted.forEach(c => {
        counts[c.rank] = counts[c.rank] || [];
        counts[c.rank].push(c);
    });

    for (const r in counts) {
        if (counts[r].length === 2) return evaluateHand(counts[r], currentRank);
    }

    const smallest = sorted[sorted.length - 1];
    return evaluateHand([smallest], currentRank);
  };

  const findBeatingHand = (hand: CardInterface[], lastHand: Hand, currentRank: Rank): Hand | null => {
    const sorted = sortCards(hand, currentRank);
    
    if (lastHand.type === HandType.SINGLE) {
        const valid = [...sorted].reverse().find(c => getCardValue(c, currentRank) > lastHand.mainRank);
        if (valid) return evaluateHand([valid], currentRank);
    }

    const counts: Record<number, CardInterface[]> = {};
    sorted.forEach(c => {
        const val = getCardValue({ ...c, suit: Suit.SPADE }, currentRank);
        counts[val] = counts[val] || [];
        counts[val].push(c);
    });

    if (lastHand.type === HandType.PAIR) {
        for (const v in counts) {
            if (counts[v].length >= 2 && Number(v) > lastHand.mainRank) {
                return evaluateHand(counts[v].slice(0, 2), currentRank);
            }
        }
    }

    if (lastHand.type === HandType.THREE) {
        for (const v in counts) {
            if (counts[v].length >= 3 && Number(v) > lastHand.mainRank) {
                return evaluateHand(counts[v].slice(0, 3), currentRank);
            }
        }
    }
    
    // Check for bombs
    if (lastHand.type !== HandType.BOMB && lastHand.type !== HandType.FOUR_JOKERS && (lastHand.type as any) !== HandType.STRAIGHT_FLUSH) {
        for (const v in counts) {
            if (counts[v].length >= 4) return evaluateHand(counts[v], currentRank);
        }
    }

    return null;
  };

  const handlePlayClick = () => {
    if (!gameState) return;
    const selectedCards = gameState.players[0].hand.filter(c => selectedCardIds.has(c.id));
    const hand = evaluateHand(selectedCards, gameState.currentRank);
    
    if (!hand) {
      setMessage('Invalid hand type!');
      return;
    }

    if (gameState.lastHand && !compareHands(hand, gameState.lastHand, gameState.currentRank)) {
      setMessage('Hand is too small!');
      return;
    }

    playHand(hand);
  };

  if (!gameState) return <div className="flex items-center justify-center h-screen bg-emerald-900 text-white">Loading...</div>;

  return (
    <div className="min-h-screen bg-emerald-900 text-white font-sans overflow-hidden flex flex-col">
      {/* Header */}
      <header className="p-4 flex justify-between items-center bg-black/20 backdrop-blur-md border-b border-white/10">
        <div className="flex items-center gap-3">
          <div className="bg-yellow-500 p-2 rounded-lg shadow-lg">
            <Sword className="text-black" size={24} />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight">CRAZY GUANDAN</h1>
            <p className="text-xs text-emerald-300 uppercase tracking-widest">Level: {gameState.currentRank}</p>
          </div>
        </div>
        
        <div className="flex gap-4">
          <div className="flex flex-col items-end">
            <span className="text-[10px] uppercase opacity-50">Team 0 (You)</span>
            <span className="font-mono text-xl">{gameState.scores[0]}</span>
          </div>
          <div className="w-px h-8 bg-white/20" />
          <div className="flex flex-col items-start">
            <span className="text-[10px] uppercase opacity-50">Team 1</span>
            <span className="font-mono text-xl">{gameState.scores[1]}</span>
          </div>
        </div>

        <button onClick={initGame} className="p-2 hover:bg-white/10 rounded-full transition-colors">
          <RotateCcw size={20} />
        </button>
      </header>

      {/* Game Board */}
      <main className="flex-1 relative p-4 flex flex-col items-center justify-center">
        {/* Table Center */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="w-[80%] h-[60%] border-2 border-white/5 rounded-[100px] flex items-center justify-center">
            <div className="text-white/5 text-8xl font-black italic">掼蛋</div>
          </div>
        </div>

        {/* Players */}
        {gameState.players.map((player, idx) => {
          const isCurrent = gameState.turnIndex === idx;
          const pos = player.position;
          const isTeammate = player.team === 0;
          
          return (
            <div key={player.id} className={`absolute transition-all duration-500 ${
              pos === 'BOTTOM' ? 'bottom-8' :
              pos === 'TOP' ? 'top-8' :
              pos === 'LEFT' ? 'left-8 top-1/2 -translate-y-1/2' :
              'right-8 top-1/2 -translate-y-1/2'
            }`}>
              <div className={`flex flex-col items-center gap-3 ${isCurrent ? 'scale-110' : 'opacity-80'}`}>
                <div className="relative group">
                  {/* Avatar Glow/Ring */}
                  <div className={`absolute -inset-1 rounded-full blur-sm transition-opacity duration-500 ${
                    isCurrent ? 'bg-yellow-400 opacity-60 animate-pulse' : 'bg-white/10 opacity-0'
                  }`} />
                  
                  <div className={`
                    relative w-16 h-16 sm:w-20 sm:h-20 rounded-full flex items-center justify-center
                    bg-gradient-to-br ${isTeammate ? 'from-emerald-500 to-emerald-800' : 'from-rose-500 to-rose-800'}
                    border-2 ${isCurrent ? 'border-yellow-400' : 'border-white/20'}
                    shadow-xl overflow-hidden
                  `}>
                    <User size={32} className="text-white/90" />
                    
                    {/* Team Indicator */}
                    <div className={`absolute bottom-0 inset-x-0 h-1/3 flex items-center justify-center text-[8px] font-black uppercase tracking-tighter ${
                      isTeammate ? 'bg-emerald-400/30' : 'bg-rose-400/30'
                    }`}>
                      {isTeammate ? 'Team A' : 'Team B'}
                    </div>
                  </div>

                  {/* Finished Rank Badge */}
                  {player.finishedOrder && (
                    <motion.div 
                      initial={{ scale: 0 }} 
                      animate={{ scale: 1 }}
                      className="absolute -top-1 -right-1 bg-yellow-400 text-black text-xs font-black w-6 h-6 rounded-full flex items-center justify-center border-2 border-emerald-900 shadow-lg"
                    >
                      {player.finishedOrder}
                    </motion.div>
                  )}

                  {/* Thinking Indicator */}
                  {isCurrent && (
                    <div className="absolute -bottom-1 -right-1 bg-yellow-400 rounded-full p-1 shadow-lg">
                      <div className="w-2 h-2 bg-black rounded-full animate-bounce" />
                    </div>
                  )}
                </div>

                <div className="flex flex-col items-center">
                  <span className={`text-xs font-bold tracking-tight ${isCurrent ? 'text-yellow-400' : 'text-white'}`}>
                    {player.name}
                  </span>
                  <div className="flex items-center gap-1 mt-1">
                    <div className="flex gap-0.5">
                      {[...Array(3)].map((_, i) => (
                        <div 
                          key={i} 
                          className={`w-1 h-3 rounded-full ${i < Math.ceil(player.hand.length / 9) ? 'bg-emerald-400' : 'bg-white/10'}`} 
                        />
                      ))}
                    </div>
                    <span className="text-[9px] font-mono text-emerald-300 bg-black/40 px-1.5 py-0.5 rounded">
                      {player.hand.length}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          );
        })}

        {/* Last Played Hand (Center) */}
        <AnimatePresence mode="wait">
          {gameState.lastHand && (
            <motion.div
              initial={{ scale: 0.5, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 1.2, opacity: 0 }}
              className="flex flex-col items-center gap-3 z-10"
            >
              <div className="bg-black/40 backdrop-blur-md px-4 py-1 rounded-full border border-white/10 shadow-lg">
                <span className="text-[10px] uppercase tracking-[0.2em] font-bold text-yellow-400">
                  {gameState.players[gameState.lastPlayerIndex!].name} Played
                </span>
              </div>
              <div className="flex gap-1">
                {gameState.lastHand.cards.map(card => (
                  <Card key={card.id} card={card} className="scale-75 sm:scale-90 shadow-2xl" />
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Message Overlay */}
        <div className="absolute top-1/4 text-center pointer-events-none">
          <motion.p 
            key={message}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-yellow-400 font-bold text-lg drop-shadow-lg"
          >
            {message}
          </motion.p>
        </div>
      </main>

      {/* Controls & Player Hand */}
      <footer className="p-4 bg-black/40 backdrop-blur-xl border-t border-white/10 flex flex-col items-center gap-4">
        {/* Action Buttons */}
        {gameState.turnIndex === 0 && gameState.status === 'PLAYING' && (
          <div className="flex gap-4">
            <button 
              onClick={handleHint}
              className="px-6 py-2 rounded-full bg-indigo-500/20 hover:bg-indigo-500/40 text-indigo-300 transition-all font-bold uppercase tracking-widest text-xs border border-indigo-500/30"
            >
              Hint
            </button>
            <button 
              onClick={passTurn}
              disabled={!gameState.lastHand}
              className="px-8 py-2 rounded-full bg-white/10 hover:bg-white/20 disabled:opacity-30 transition-all font-bold uppercase tracking-widest text-sm"
            >
              Pass
            </button>
            <button 
              onClick={handlePlayClick}
              className="px-10 py-2 rounded-full bg-yellow-500 hover:bg-yellow-400 text-black transition-all font-bold uppercase tracking-widest text-sm shadow-[0_0_20px_rgba(234,179,8,0.3)]"
            >
              Play
            </button>
          </div>
        )}

        {/* Player Hand Cards */}
        <div className="w-full max-w-5xl overflow-x-auto pb-4 no-scrollbar">
          <div className="flex justify-center min-w-max px-8">
            {gameState.players[0].hand.map((card, i) => (
              <div 
                key={card.id} 
                className="transition-all"
                style={{ marginLeft: i === 0 ? 0 : '-2.5rem' }}
              >
                <Card 
                  card={card} 
                  selected={selectedCardIds.has(card.id)}
                  onClick={() => handleCardClick(card.id)}
                  isWild={isWildCard(card, gameState.currentRank)}
                />
              </div>
            ))}
          </div>
        </div>
      </footer>

      {/* Finished Screen Overlay */}
      {gameState.status === 'FINISHED' && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-50 flex items-center justify-center p-6">
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-emerald-800 border-2 border-yellow-400 p-8 rounded-3xl max-w-md w-full text-center shadow-[0_0_50px_rgba(234,179,8,0.2)]"
          >
            <Trophy className="mx-auto text-yellow-400 mb-4" size={64} />
            <h2 className="text-3xl font-black mb-2">GAME OVER</h2>
            <p className="text-emerald-200 mb-6">Congratulations to the winners!</p>
            
            <div className="space-y-2 mb-8">
              {gameState.winners.map((pIdx, i) => (
                <div key={pIdx} className="flex justify-between items-center bg-black/20 p-3 rounded-xl">
                  <span className="font-bold text-yellow-400">#{i + 1}</span>
                  <span>{gameState.players[pIdx].name}</span>
                  <span className="text-xs opacity-50">Team {gameState.players[pIdx].team}</span>
                </div>
              ))}
            </div>

            <button 
              onClick={() => initGame(true)}
              className="w-full py-4 bg-yellow-500 hover:bg-yellow-400 text-black rounded-2xl font-black text-lg transition-all shadow-lg"
            >
              NEXT ROUND
            </button>
            <button 
              onClick={() => initGame(false)}
              className="w-full mt-4 py-2 text-emerald-200 hover:text-white transition-all text-sm uppercase tracking-widest"
            >
              Reset Entire Game
            </button>
          </motion.div>
        </div>
      )}
    </div>
  );
}
