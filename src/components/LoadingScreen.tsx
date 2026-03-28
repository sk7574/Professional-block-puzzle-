import { motion } from 'motion/react';

export default function LoadingScreen() {
  return (
    <div className="w-full h-full flex flex-col items-center justify-center bg-stone-900 relative overflow-hidden">
      {/* Wood texture background */}
      <div className="absolute inset-0 opacity-10 pointer-events-none" style={{
        backgroundImage: 'repeating-linear-gradient(45deg, rgba(0,0,0,0.2), rgba(0,0,0,0.2) 2px, transparent 2px, transparent 6px)'
      }} />
      
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.8, ease: "easeOut" }}
        className="z-10 flex flex-col items-center"
      >
        <div className="w-32 h-32 bg-amber-700 rounded-2xl shadow-2xl shadow-black/50 border-4 border-amber-900 flex items-center justify-center mb-8 relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-white/20 to-transparent" />
          <div className="grid grid-cols-2 gap-1 w-16 h-16">
            <div className="bg-amber-300 rounded-sm shadow-inner" />
            <div className="bg-amber-400 rounded-sm shadow-inner" />
            <div className="bg-amber-500 rounded-sm shadow-inner" />
            <div className="bg-amber-600 rounded-sm shadow-inner" />
          </div>
        </div>
        
        <h1 className="text-3xl font-bold text-amber-100 tracking-wider uppercase mb-12 drop-shadow-lg">
          Wood Block
        </h1>

        <div className="w-48 h-2 bg-stone-800 rounded-full overflow-hidden shadow-inner">
          <motion.div
            initial={{ width: "0%" }}
            animate={{ width: "100%" }}
            transition={{ duration: 1.5, ease: "easeInOut" }}
            className="h-full bg-amber-500"
          />
        </div>
      </motion.div>
    </div>
  );
}
