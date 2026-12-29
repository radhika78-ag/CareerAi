import React from 'react';
import { Sparkles } from 'lucide-react';

export default function BrandLogo({ compact = false, light = false }) {
  return (
    <div className="flex items-center gap-2.5 select-none">
      <div
        className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 shadow-sm ${
          light
            ? 'bg-white/20 backdrop-blur-sm border border-white/30 text-white'
            : 'bg-pink-gradient text-white shadow-pink'
        }`}
      >
        <Sparkles className="w-5 h-5" />
      </div>
      {!compact && (
        <div className="leading-tight overflow-hidden">
          <div
            className={`font-extrabold text-[16px] tracking-tight truncate ${
              light ? 'text-white' : 'text-brand-plum'
            }`}
          >
            Career<span className={light ? 'text-[#F5B8CC]' : 'text-brand-primary'}>AI</span>
          </div>
          <div
            className={`font-medium text-[10px] tracking-wide truncate ${
              light ? 'text-white/80' : 'text-brand-muted'
            }`}
          >
            Career-Ready Platform
          </div>
        </div>
      )}
    </div>
  );
}
