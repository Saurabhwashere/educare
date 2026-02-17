import { useState, useEffect } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { Inbox, Users, LogOut, CheckCircle } from 'lucide-react';
import type { User } from '@supabase/supabase-js';

export default function AppShell() {
    const [user, setUser] = useState<User | null>(null);
    const navigate = useNavigate();

    useEffect(() => {
        supabase.auth.getUser().then(({ data: { user } }) => {
            if (!user) navigate('/login');
            setUser(user);
        });

        const {
            data: { subscription },
        } = supabase.auth.onAuthStateChange((_event, session) => {
            if (!session) navigate('/login');
            setUser(session?.user ?? null);
        });

        return () => subscription.unsubscribe();
    }, [navigate]);

    const handleLogout = async () => {
        await supabase.auth.signOut();
        navigate('/login');
    };

    const getInitials = (email?: string) => {
        if (!email) return 'OP';
        return email.substring(0, 2).toUpperCase();
    };

    const today = new Date().toLocaleDateString('en-AU', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
    });

    if (!user) return null;

    return (
        <div className="flex h-screen bg-background font-sans text-neutral-800">
            {/* Sidebar */}
            <aside className="w-64 bg-white border-r border-neutral-200 flex flex-col fixed h-full z-10">
                <div className="p-6 border-b border-neutral-100">
                    <h1 className="text-xl font-bold text-primary flex items-center gap-2">
                        <CheckCircle className="w-6 h-6" />
                        Educare
                    </h1>
                    <p className="text-xs text-neutral-500 mt-1 uppercase tracking-wide font-medium">
                        Little Stars Epping
                    </p>
                </div>

                <nav className="flex-1 p-4 space-y-1">
                    <NavLink
                        to="/"
                        className={({ isActive }) =>
                            `flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors ${isActive
                                ? 'bg-secondary text-primary'
                                : 'text-neutral-600 hover:bg-neutral-50 hover:text-neutral-900'
                            }`
                        }
                    >
                        <Inbox className="w-5 h-5" />
                        Approvals
                    </NavLink>
                    <NavLink
                        to="/contacts"
                        className={({ isActive }) =>
                            `flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors ${isActive
                                ? 'bg-secondary text-primary'
                                : 'text-neutral-600 hover:bg-neutral-50 hover:text-neutral-900'
                            }`
                        }
                    >
                        <Users className="w-5 h-5" />
                        Contacts
                    </NavLink>
                </nav>

                <div className="p-4 border-t border-neutral-100">
                    <button
                        onClick={handleLogout}
                        className="flex items-center gap-3 px-3 py-2 w-full text-left text-sm font-medium text-neutral-600 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors"
                    >
                        <LogOut className="w-5 h-5" />
                        Sign Out
                    </button>
                </div>
            </aside>

            {/* Main Content */}
            <div className="flex-1 ml-64 flex flex-col min-w-[768px]">
                {/* Header */}
                <header className="h-16 bg-white border-b border-neutral-200 px-8 flex items-center justify-between sticky top-0 z-10 w-full">
                    <div className="text-sm font-medium text-neutral-500">
                        {today}
                    </div>
                    <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-bold ring-2 ring-white">
                            {getInitials(user.email)}
                        </div>
                    </div>
                </header>

                {/* Page Content */}
                <main className="flex-1 p-8 overflow-auto">
                    <div className="max-w-6xl mx-auto">
                        <Outlet />
                    </div>
                </main>
            </div>
        </div>
    );
}
