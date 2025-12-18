
import React, { useState, useEffect } from 'react';

const MESSAGES = [
  "Analyzing document...",
  "Understanding structure...",
  "Extracting key concepts...",
  "Mapping logical units...",
  "Preparing next section...",
  "Synthesizing authority...",
  "Encoding mental models...",
  "Locking progression..."
];

const LoadingOverlay: React.FC = () => {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setIndex((prev) => (prev + 1) % MESSAGES.length);
    }, 2500); // Faster cycle for more dynamic feel
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="fixed inset-0 bg-white/95 backdrop-blur-xl z-[200] flex flex-col items-center justify-center p-6 text-center animate-in fade-in duration-500">
      <div className="relative mb-12">
        <div className="w-24 h-24 border-2 border-neutral-100 rounded-full animate-ping absolute inset-0 opacity-20"></div>
        <div className="w-24 h-24 border-4 border-neutral-100 border-t-neutral-900 rounded-full animate-spin relative"></div>
      </div>
      
      <div className="space-y-4">
        <h2 className="text-3xl font-serif tracking-tight text-neutral-900">Distilling Sequence</h2>
        <div className="h-8 overflow-hidden">
          <p className="text-neutral-500 font-medium transition-all duration-500 transform translate-y-0 text-lg">
            {MESSAGES[index]}
          </p>
        </div>
      </div>

      <div className="mt-20 flex gap-1.5">
        {MESSAGES.map((_, i) => (
          <div 
            key={i} 
            className={`w-1.5 h-1.5 rounded-full transition-all duration-500 ${i === index ? 'bg-neutral-900 w-8' : 'bg-neutral-200'}`}
          />
        ))}
      </div>
      
      <p className="mt-16 text-[10px] text-neutral-300 font-black uppercase tracking-[0.5em]">Cognitive Traversal in Progress</p>
    </div>
  );
};

export default LoadingOverlay;
