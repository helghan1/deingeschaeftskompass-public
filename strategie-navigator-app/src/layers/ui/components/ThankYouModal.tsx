import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { PartyPopper, CheckCircle2, Heart, X, ArrowRight } from "lucide-react";

interface ThankYouModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ThankYouModal: React.FC<ThankYouModalProps> = ({ isOpen, onClose }) => {
  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-6 bg-black/60 backdrop-blur-sm">
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className="bg-[#1c1c1c] border border-white/10 rounded-[3rem] p-10 max-w-lg w-full relative shadow-[0_30px_100px_rgba(0,140,186,0.2)] overflow-hidden"
          >
            {/* Deko-Elemente */}
            <div className="absolute -right-20 -top-20 w-60 h-60 bg-[#008cba]/10 blur-[5rem] rounded-full pointer-events-none" />

            <button
              onClick={onClose}
              className="absolute top-8 right-8 p-2 text-slate-500 hover:text-white transition-colors"
            >
              <X size={24} />
            </button>

            <div className="flex flex-col items-center text-center space-y-8 relative z-10">
              <div className="relative">
                <motion.div
                  animate={{
                    rotate: [0, 10, -10, 10, 0],
                    scale: [1, 1.1, 1],
                  }}
                  transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
                  className="w-24 h-24 bg-[#008cba]/20 rounded-[2.5rem] flex items-center justify-center text-[#008cba]"
                >
                  <PartyPopper size={48} />
                </motion.div>
                <motion.div
                  initial={{ opacity: 0, scale: 0 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.3 }}
                  className="absolute -bottom-2 -right-2 w-10 h-10 bg-emerald-500 rounded-2xl flex items-center justify-center text-black border-4 border-[#1c1c1c]"
                >
                  <CheckCircle2 size={20} />
                </motion.div>
              </div>

              <div className="space-y-4">
                <h2 className="text-4xl font-black tracking-tighter text-white">Update erfolgreich!</h2>
                <p className="text-slate-400 text-lg leading-relaxed font-medium">
                  Dankeschön, dass du deine Finanzen so gewissenhaft pflegst. Kontinuität ist der Schlüssel zu echter
                  finanzieller Freiheit.
                </p>
              </div>

              <button
                onClick={onClose}
                className="w-full bg-[#008cba] text-black py-5 rounded-2xl font-black flex items-center justify-center gap-3 hover:bg-[#60e5ff] transition-all shadow-xl shadow-[#008cba]/20 uppercase tracking-widest text-xs"
              >
                Zurück zum Cockpit <ArrowRight size={16} />
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
