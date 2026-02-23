# Guandan (æ· è) - Professional Card Game

A high-performance, beautifully designed Guandan card game built with React, Tailwind CSS, and Gemini AI.

## Features

- **Authentic Guandan Rules**: Implements full Guandan logic including Wild Cards (é¢äººé), leveling, and team-based play.
- **AI Opponents**: Smart AI players that cooperate with teammates and use strategic hand evaluation.
- **Beautiful UI**: Crafted with a "Hardware/Specialist Tool" aesthetic, featuring smooth animations and clear visual feedback.
- **Leveling System**: Track your progress through the ranks (2 to A) with standard Guandan leveling rules.
- **Hint System**: Get suggestions for the best hand to play.

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite
- **Styling**: Tailwind CSS 4
- **Animations**: Motion (formerly Framer Motion)
- **Icons**: Lucide React
- **AI**: Google Gemini API (for future enhancements and strategy)

## Deployment to Vercel

1. **Push to GitHub**: Upload this repository to your GitHub account.
2. **Connect to Vercel**:
   - Go to [Vercel](https://vercel.com) and click "Add New" -> "Project".
   - Import your GitHub repository.
3. **Configure Environment Variables**:
   - In the Vercel project settings, add `GEMINI_API_KEY` with your Google Gemini API key.
4. **Deploy**: Vercel will automatically detect Vite and deploy your application.

## Local Development

```bash
# Install dependencies
npm install

# Start development server
npm run dev
```

## Guandan Rules Implemented

- **Wild Card**: The Heart of the current rank is the "Wild Card" (é¢äººé).
- **Hand Types**: Single, Pair, Three, Three with Pair, Straight, Consecutive Pairs, Three Consecutive Pairs, Bombs, and Straight Flush.
- **Leveling**:
  - Double Win (åä¸): Advance 3 levels.
  - Single Win (åä¸): Advance 2 levels.
  - Narrow Win (é©è): Advance 1 level.
- **Winning the Game**: To win at Level A, you must achieve a Double Win.

## License

MIT
