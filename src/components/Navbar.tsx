import React from 'react';
import { LogIn, LogOut, User as UserIcon, ShieldCheck } from 'lucide-react';
import { auth, loginWithGoogle, logout } from '../lib/firebase';
import { Button } from './ui/Button';
import { useAuthState } from 'react-firebase-hooks/auth';

export const Navbar = () => {
  const [user, loading] = useAuthState(auth);

  return (
    <nav className="h-16 border-b border-stone-200 bg-white/80 backdrop-blur-md sticky top-0 z-50 px-6 flex items-center justify-between">
      <div className="flex items-center gap-2">
        <div className="w-10 h-10 bg-stone-900 rounded-xl flex items-center justify-center text-white">
          <ShieldCheck size={22} />
        </div>
        <div className="flex flex-col">
          <div className="flex items-center gap-1.5">
            <span className="text-xl font-bold tracking-tight text-stone-900 leading-none">lexer.ai</span>
            <span className="px-1 py-0.5 bg-stone-900 text-white text-[8px] font-black uppercase tracking-widest rounded">Pro</span>
          </div>
          <span className="text-[10px] font-black uppercase tracking-widest text-stone-400 mt-0.5">Academic Suite</span>
        </div>
      </div>

      <div className="flex items-center gap-4">
        {loading ? (
          <div className="w-8 h-8 rounded-full bg-stone-100 animate-pulse" />
        ) : user ? (
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 px-3 py-1.5 bg-stone-50 rounded-full border border-stone-200">
              {user.photoURL ? (
                <img src={user.photoURL} alt={user.displayName || 'User'} className="w-6 h-6 rounded-full" referrerPolicy="no-referrer" />
              ) : (
                <UserIcon size={16} className="text-stone-500" />
              )}
              <span className="text-sm font-medium text-stone-700 hidden sm:inline">{user.displayName || user.email}</span>
            </div>
            <Button variant="ghost" size="sm" onClick={() => logout()} className="text-stone-500 hover:text-red-500">
              <LogOut size={18} />
            </Button>
          </div>
        ) : (
          <Button variant="primary" size="sm" onClick={() => loginWithGoogle()} className="gap-2">
            <LogIn size={18} />
            <span>Sign In</span>
          </Button>
        )}
      </div>
    </nav>
  );
};
