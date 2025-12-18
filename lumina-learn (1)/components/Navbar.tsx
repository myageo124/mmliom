
import React from 'react';
import { User } from '../types';

interface NavbarProps {
  onGoHome: () => void;
  user: User | null;
  onLogout: () => void;
}

const Navbar: React.FC<NavbarProps> = ({ onGoHome, user, onLogout }) => {
  return (
    <nav className="sticky top-0 z-40 w-full border-b border-neutral-100 bg-white/80 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
        <div 
          className="flex items-center gap-2 cursor-pointer group" 
          onClick={onGoHome}
        >
          <div className="w-8 h-8 bg-neutral-900 rounded-lg flex items-center justify-center text-white font-bold group-hover:scale-105 transition-transform">
            L
          </div>
          <span className="font-serif text-xl font-bold tracking-tight">Lumina Learn</span>
        </div>
        
        <div className="flex gap-4 items-center">
          {user && (
            <div className="flex items-center gap-4">
              <div className="hidden md:flex flex-col items-end mr-2">
                <span className="text-[10px] font-black text-neutral-900 uppercase tracking-widest">{user.username}</span>
                <span className="text-[9px] text-neutral-400 font-medium">{user.email}</span>
              </div>
              <button 
                onClick={onLogout}
                className="px-5 py-2 border border-neutral-200 text-neutral-900 text-[10px] font-black uppercase tracking-widest rounded-full hover:bg-neutral-50 transition-colors"
              >
                Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
