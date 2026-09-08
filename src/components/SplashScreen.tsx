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
  Layers,
  Sparkles
} from 'lucide-react';

// Use the generated premium logo asset
const logoAsset = '/src/assets/images/torticontrol_pro_logo_1782863831839.jpg';

interface SplashScreenProps {
  onComplete: () => void;
}

export default function SplashScreen({ onComplete }: SplashScreenProps) {
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;
  const [canSkip, setCanSkip] = useState(false);

  useEffect(() => {
    // Show skip option after 1.5s in case the device is slow
    const skipTimer = setTimeout(() => setCanSkip(true), 1500);

    // Guaranteed auto-complete after 2400ms
    const completeTimer = setTimeout(() => {
      onCompleteRef.current();
    }, 2400);

    return () => {
      clearTimeout(skipTimer);
      clearTimeout(completeTimer);
    };
  }, []);

  const handleContainerClick = () => {
    onCompleteRef.current();
  };

  // Faint background icons config with fixed coordinates for a beautiful, organic layout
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
      className="fixed inset-0 z-50 flex flex-col items-center justify-between p-8 overflow-hidden bg-gradient-to-b from-[#0F172A] to-[#163D2A] text-white select-none cursor-pointer"
    >
      {/* 1. Subdued Floating Background Icons (Less than 10% opacity) */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none opacity-[0.06]">
        {backgroundIcons.map((item, index) => {
          const { Icon } = item;
          return (
            <motion.div
              key={index}
              className="absolute"
              style={{ left: item.x, top: item.y }}
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 1.2, delay: item.delay, ease: 'easeOut' }}
            >
              <Icon size={item.size} strokeWidth={1.5} />
            </motion.div>
          );
        })}
      </div>

      {/* Grid Pattern overlay for depth */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff03_1px,transparent_1px),linear-gradient(to_bottom,#ffffff03_1px,transparent_1px)] bg-[size:32px_32px] pointer-events-none" />

      {/* Top spacing */}
      <div className="h-10" />

      {/* 2. Centered Logo and Brand */}
      <div className="flex flex-col items-center justify-center max-w-sm px-4">
        {/* Subtle glow background behind the logo */}
        <div className="relative flex items-center justify-center mb-8">
          <motion.div 
            className="absolute w-52 h-52 bg-emerald-500/25 dark:bg-emerald-400/20 rounded-full blur-3xl"
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: [1, 1.2, 1], opacity: [0.6, 0.8, 0.6] }}
            transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
          />

          {/* Glowing Outer Border ring */}
          <motion.div
            className="absolute inset-0 border border-emerald-400/20 rounded-2xl scale-110 pointer-events-none"
            initial={{ rotate: 0 }}
            animate={{ rotate: 360 }}
            transition={{ duration: 15, repeat: Infinity, ease: 'linear' }}
          />

          {/* Corporate logo frame */}
          <motion.div
            className="relative w-36 h-36 bg-slate-900/40 p-1.5 rounded-2xl border border-white/10 backdrop-blur-md overflow-hidden shadow-2xl flex items-center justify-center"
            initial={{ opacity: 0, scale: 0.6, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ type: 'spring', stiffness: 100, damping: 15 }}
          >
            {/* Logo Image */}
            <img 
              src={logoAsset} 
              alt="TControlPro Logo" 
              className="w-full h-full object-cover rounded-xl"
              referrerPolicy="no-referrer"
              onError={(e) => {
                // If image fails to load, gracefully fallback to a gorgeous vector tortilla and leaf design
                e.currentTarget.style.display = 'none';
                const container = e.currentTarget.parentElement;
                if (container) {
                  const fb = document.createElement('div');
                  fb.className = "flex flex-col items-center justify-center text-emerald-400 gap-1.5";
                  fb.innerHTML = `
                    <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-flame fill-emerald-500/30"><path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/></svg>
                    <span class="text-xs font-black tracking-widest text-white uppercase">TPRO</span>
                  `;
                  container.appendChild(fb);
                }
              }}
            />
          </motion.div>
        </div>

        {/* Brand Text with Material Design 3 spacing and tracking */}
        <motion.div 
          className="text-center"
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.3 }}
        >
          <div className="flex items-center justify-center gap-1.5 mb-1.5">
            <h1 className="text-3xl font-black tracking-tight bg-gradient-to-r from-white via-white to-emerald-300 bg-clip-text text-transparent">
              TControl
            </h1>
            <span className="bg-emerald-500 text-[#0F172A] font-black text-xs px-2 py-0.5 rounded-md shadow-sm">
              PRO
            </span>
          </div>
          
          <p className="text-slate-300/90 text-sm font-medium tracking-wide">
            "Control total. Mayor rentabilidad."
          </p>
        </motion.div>
      </div>

      {/* 3. Bottom Minimalist Loading Progress Indicator */}
      <div className="flex flex-col items-center gap-4 mb-6">
        {/* Animated circular loader */}
        <div className="relative w-8 h-8 flex items-center justify-center">
          <motion.div 
            className="w-full h-full border-[3px] border-emerald-500/20 border-t-emerald-400 rounded-full"
            animate={{ rotate: 360 }}
            transition={{ duration: 0.8, repeat: Infinity, ease: 'linear' }}
          />
          <div className="absolute w-2 h-2 bg-emerald-400 rounded-full blur-[2px]" />
        </div>

        <motion.div
          className="flex flex-col items-center gap-1"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.6 }}
        >
          <span className="text-[11px] font-semibold text-emerald-400 tracking-wider uppercase font-mono">
            {canSkip ? 'Toca para continuar...' : 'Inicializando sistema...'}
          </span>
          <span className="text-[9px] text-slate-400 tracking-widest">
            v3.2.0 Enterprise
          </span>
        </motion.div>
      </div>
    </div>
  );
}
