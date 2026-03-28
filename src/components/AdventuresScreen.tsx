import { useGameStore } from '../store/useGameStore';
import { motion } from 'motion/react';
import { Lock, Star } from 'lucide-react';
import { playSound } from '../utils/audio';

interface AdventuresScreenProps {
  onStartGame: (level: number) => void;
}

export default function AdventuresScreen({ onStartGame }: AdventuresScreenProps) {
  const { highestLevel } = useGameStore();
  const totalLevels = 20;

  const handleLevelClick = (level: number) => {
    if (level <= highestLevel) {
      playSound('click');
      onStartGame(level);
    } else {
      playSound('error');
    }
  };

  return (
    <div className="w-full h-full flex flex-col p-6 overflow-y-auto pb-24">
      <h2 className="text-3xl font-bold text-amber-500 tracking-widest uppercase mb-8 mt-12 text-center drop-shadow-md">
        Adventures
      </h2>

      <div className="grid grid-cols-4 gap-4 max-w-md mx-auto w-full">
        {Array.from({ length: totalLevels }).map((_, i) => {
          const level = i + 1;
          const isUnlocked = level <= highestLevel;
          const isCompleted = level < highestLevel;
          const isCurrent = level === highestLevel;

          return (
            <motion.button
              key={level}
              whileHover={isUnlocked ? { scale: 1.05 } : {}}
              whileTap={isUnlocked ? { scale: 0.95 } : {}}
              onClick={() => handleLevelClick(level)}
              className={`relative aspect-square rounded-2xl flex flex-col items-center justify-center border-2 shadow-lg overflow-hidden
                ${isCurrent ? 'bg-amber-600 border-amber-400 text-white shadow-amber-500/50' : ''}
                ${isCompleted ? 'bg-amber-800 border-amber-700 text-amber-200' : ''}
                ${!isUnlocked ? 'bg-stone-800 border-stone-700 text-stone-500' : ''}
              `}
            >
              {isUnlocked && (
                <div className="absolute inset-0 opacity-10 pointer-events-none" style={{
                  backgroundImage: 'repeating-linear-gradient(45deg, rgba(0,0,0,0.2), rgba(0,0,0,0.2) 2px, transparent 2px, transparent 6px)'
                }} />
              )}
              
              <span className="text-2xl font-black z-10 drop-shadow-sm">{level}</span>
              
              {isCompleted && (
                <Star size={12} className="absolute bottom-2 text-amber-300 fill-amber-300 z-10" />
              )}
              {!isUnlocked && (
                <Lock size={16} className="absolute inset-0 m-auto opacity-50" />
              )}
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}
