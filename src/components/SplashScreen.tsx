/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { 
  Flame, 
  Package, 
  Truck, 
  TrendingUp, 
  Coins, 
  FileText, 
  Users, 
  Settings, 
  ShoppingBag,
  Layers
} from 'lucide-react';

const logoAsset = '/src/assets/images/torticontrol_pro_logo_1782863831839.jpg';

interface SplashScreenProps {
  onComplete: () => void;
}

export default function SplashScreen({ onComplete }: SplashScreenProps) {
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;
  const hasTriggeredRef = useRef(false);
  const [canSkip, setCanSkip] = useState(false);

  const triggerComplete = () => {
    if (!hasTriggeredRef.current) {
      hasTriggeredRef.current = true;
      onCompleteRef.current();
    }
  };

  useEffect(() => {
    // Show skip option after 1.5s
    const skipTimer = setTimeout(() => setCanSkip(true), 1500);

    // Auto-complete after 3000ms
    const completeTimer = setTimeout(() => {
      triggerComplete();
    }, 3000);

    return () => {
      clearTimeout(skipTimer);
      clearTimeout(completeTimer);
    };
  }, []);

  const handleContainerClick = () => {
    if (canSkip) {
      triggerComplete();
    }
  };

  const backgroundIcons = [
    { Icon: Flame, x: '10%', y: '15%', size: 36, delay: 0 },
    { Icon: Package, x: '80%', y: '12%', size: 32, delay: 0.2 },
    { Icon: Truck, x: '15%', y: '45%', size: 40, delay: 0.4 },
    { Icon: TrendingUp, x: '75%', y: '38%', size: 42, delay: 0.1 },
    { Icon: Coins, x: '20%', y: '75%', size: 34, delay: 0.3 },
    { Icon: FileText, x: '85%', y: '70%', size: 36, delay: 0.5 },
    { Icon: Users, x: '45%', y: '82%', size: 38, delay: 0.2 },
    { Icon: ShoppingBag, x: '50%', y: '10%', size: 30, delay: 0.6 },
    { Icon: Layers, x: '10%', y: '30%', size: 32, delay: 0.3 },
    { Icon: Settings, x: '90%', y: '48%', size: 28, delay: 0.7 }
  ];

  return (
    <div
      id="t_splash_screen"
      onClick={handleContainerClick}
      className={`fixed inset-0 z-[9999] flex flex-col items-center justify-between p-8 overflow-hidden bg-gradient-to-b from-[#0F172A] to-[#163D2A] text-white select-none ${canSkip ? 'cursor-pointer' : ''}`}
    >
      <div className="absolute inset-0 overflow-hidden pointer-events-none opacity-[0.06]">
        {backgroundIcons.map((item, index) => (
          <motion.div key={index} className="absolute" style={{ left: item.x, top: item.y }} initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 1.2, delay: item.delay }}>
            <item.Icon size={item.size} strokeWidth={1.5} />
          </motion.div>
        ))}
      </div>
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff03_1px,transparent_1px),linear-gradient(to_bottom,#ffffff03_1px,transparent_1px)] bg-[size:32px_32px] pointer-events-none" />
      <div className="h-10" />
      <div className="flex flex-col items-center justify-center max-w-sm px-4">
        <div className="relative flex items-center justify-center mb-8">
          <motion.div className="absolute w-52 h-52 bg-emerald-500/25 rounded-full blur-3xl" animate={{ scale: [1, 1.2, 1], opacity: [0.6, 0.8, 0.6] }} transition={{ duration: 3, repeat: Infinity }} />
          <motion.div className="relative w-36 h-36 bg-slate-900/40 p-1.5 rounded-2xl border border-white/10 backdrop-blur-md overflow-hidden shadow-2xl flex items-center justify-center" initial={{ opacity: 0, scale: 0.6, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} transition={{ type: 'spring', stiffness: 100, damping: 15 }}>
            <img src={logoAsset} alt="TControlPro Logo" className="w-full h-full object-cover rounded-xl" onError={(e) => { e.currentTarget.style.display = 'none'; }} />
          </motion.div>
        </div>
        <motion.div className="text-center" initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.3 }}>
          <div className="flex items-center justify-center gap-1.5 mb-1.5">
            <h1 className="text-3xl font-black bg-gradient-to-r from-white via-white to-emerald-300 bg-clip-text text-transparent">TControl</h1>
            <span className="bg-emerald-500 text-[#0F172A] font-black text-xs px-2 py-0.5 rounded-md">PRO</span>
          </div>
          <p className="text-slate-300/90 text-sm font-medium tracking-wide">"Control total. Mayor rentabilidad."</p>
        </motion.div>
      </div>
      <div className="flex flex-col items-center gap-4 mb-6">
        <div className="relative w-8 h-8 flex items-center justify-center">
          <motion.div className="w-full h-full border-[3px] border-emerald-500/20 border-t-emerald-400 rounded-full" animate={{ rotate: 360 }} transition={{ duration: 0.8, repeat: Infinity, ease: 'linear' }} />
          <div className="absolute w-2 h-2 bg-emerald-400 rounded-full blur-[2px]" />
        </div>
        <motion.div className="flex flex-col items-center gap-1" animate={{ opacity: 1 }} initial={{ opacity: 0 }}>
          <span className="text-[11px] font-semibold text-emerald-400 tracking-wider uppercase font-mono">
            {canSkip ? 'Toca para continuar...' : 'Inicializando sistema...'}
          </span>
          <span className="text-[9px] text-slate-400 tracking-widest">v3.3.0 Stable</span>
        </motion.div>
      </div>
    </div>
  );
}
