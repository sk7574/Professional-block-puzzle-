import { motion } from 'motion/react';
import { Play } from 'lucide-react';
import { playSound } from '../utils/audio';
import { useGameStore, Difficulty } from '../store/useGameStore';

interface HomeScreenProps {
  onStartGame: () => void;
}

export default function HomeScreen({ onStartGame }: HomeScreenProps) {
  const { highestLevel, difficulty, setDifficulty } = useGameStore();

  const handlePlay = () => {
    playSound('click');
    onStartGame();
  };

  const handleDifficultyChange = (newDifficulty: Difficulty) => {
    playSound('click');
    setDifficulty(newDifficulty);
  };

  return (
    <div className="w-full h-full flex flex-col items-center justify-center p-6 relative">
      <div className="absolute top-12 text-center">
        <h1 className="text-4xl font-black text-amber-500 tracking-widest uppercase drop-shadow-md">
          Wood Block
        </h1>
        <p className="text-stone-400 mt-2 text-sm uppercase tracking-widest">Classic Puzzle</p>
      </div>

      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={handlePlay}
        className="relative group flex flex-col items-center justify-center w-64 h-64 rounded-full bg-gradient-to-b from-amber-600 to-amber-800 shadow-[0_10px_20px_rgba(0,0,0,0.5),inset_0_2px_0_rgba(255,255,255,0.2)] border-4 border-amber-900 overflow-hidden"
      >
        <div className="absolute inset-0 bg-black/10 group-hover:bg-transparent transition-colors" />
        <div className="absolute inset-0 opacity-10 pointer-events-none" style={{
          backgroundImage: 'repeating-linear-gradient(45deg, rgba(0,0,0,0.2), rgba(0,0,0,0.2) 2px, transparent 2px, transparent 6px)'
        }} />
        
        <Play size={64} className="text-amber-100 fill-amber-100 mb-2 drop-shadow-lg z-10 ml-4" />
        <span className="text-2xl font-bold text-amber-100 uppercase tracking-wider drop-shadow-md z-10">
          Classic Game
        </span>
      </motion.button>

      <div className="mt-8 w-full max-w-xs">
        <p className="text-stone-400 text-sm uppercase tracking-widest mb-2 text-center">Difficulty</p>
        <div className="flex bg-stone-800/80 border border-stone-700 rounded-xl p-1 shadow-inner">
          {(['easy', 'medium', 'hard'] as Difficulty[]).map((d) => (
            <button
              key={d}
              onClick={() => handleDifficultyChange(d)}
              className={`flex-1 py-2 px-4 rounded-lg text-sm font-bold uppercase tracking-wider transition-colors ${
                difficulty === d
                  ? 'bg-amber-600 text-white shadow-md'
                  : 'text-stone-400 hover:text-stone-200 hover:bg-stone-700/50'
              }`}
            >
              {d}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-6 text-center">
        <p className="text-stone-400 text-sm uppercase tracking-widest mb-1">Current Level</p>
        <div className="inline-flex items-center justify-center px-6 py-2 bg-stone-800/80 border border-stone-700 rounded-full shadow-inner">
          <span className="text-2xl font-black text-amber-500">{highestLevel}</span>
        </div>
      </div>
    </div>
  );
}
