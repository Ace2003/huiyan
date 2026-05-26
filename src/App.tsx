import React, { useState, useEffect } from 'react';
import { HashRouter, Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, LayoutGrid, Shield, LogOut, Eye } from 'lucide-react';
import { supabase } from './supabase/client';
import type { Session } from '@supabase/supabase-js';
import AuthPage from './components/AuthPage';
import ProfileTask from './components/ProfileTask';
import CommunityFeed from './components/CommunityFeed';
import AdminDashboard from './components/AdminDashboard';
import UserAvatar from './components/UserAvatar';
import { getCurrentProfile, signOut } from './services/auth';
import type { Profile } from './types';

type UserProfile = Profile & { role: string };

function AppContent() {
  const navigate = useNavigate();
  const location = useLocation();
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [feedRefreshKey, setFeedRefreshKey] = useState(0);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      if (session?.user) {
        setTimeout(() => loadProfile(), 0);
      } else {
        setLoading(false);
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      setSession(session);
      if (session?.user) {
        setTimeout(() => loadProfile(), 0);
      } else {
        setProfile(null);
        setLoading(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const loadProfile = async () => {
    try {
      const p = await getCurrentProfile();
      setProfile(p);
    } catch (err) {
      console.error('加载用户信息失败:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut();
      navigate('/');
    } catch (err) {
      console.error('登出失败:', err);
    }
  };

  const handlePostCreated = () => {
    setFeedRefreshKey(k => k + 1);
    loadProfile(); // Refresh EXP
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: '#0f172a' }}>
        <div className="w-10 h-10 border-2 border-blue-500/30 border-t-blue-500 rounded-full animate-spin" />
      </div>
    );
  }

  if (!session) {
    return <AuthPage onAuthSuccess={() => {}} />;
  }

  const navItems = [
    { path: '/task', label: '侧写任务', icon: Search },
    { path: '/feed', label: '社区动态', icon: LayoutGrid },
  ];

  if (profile?.role === 'admin') {
    navItems.push({ path: '/admin', label: '管理面板', icon: Shield });
  }

  return (
    <div className="min-h-screen" style={{ background: 'linear-gradient(180deg, #0f172a 0%, #1e1b4b 100%)' }}>
      {/* Navigation */}
      <nav className="sticky top-0 z-50 backdrop-blur-xl border-b border-white/10" style={{ background: 'rgba(15, 23, 42, 0.9)' }}>
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2 cursor-pointer" onClick={() => navigate('/task')}>
            <Eye className="w-6 h-6 text-blue-400" />
            <span className="text-lg font-bold text-white tracking-wider" style={{ fontFamily: "'Courier New', monospace" }}>
              INSIGHT
            </span>
          </div>

          <div className="flex items-center gap-1">
            {navItems.map(item => (
              <button
                key={item.path}
                onClick={() => navigate(item.path)}
                className={`px-3 py-2 rounded-lg text-sm font-medium flex items-center gap-2 transition-all ${
                  location.pathname === item.path
                    ? 'bg-blue-600/20 text-blue-400'
                    : 'text-gray-400 hover:text-white hover:bg-white/5'
                }`}
              >
                <item.icon className="w-4 h-4" />
                <span className="hidden sm:inline">{item.label}</span>
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3">
            {profile && (
              <UserAvatar
                avatarUrl={profile.avatar_url}
                username={profile.username}
                expPoints={profile.exp_points}
                size="sm"
              />
            )}
            <button
              onClick={handleSignOut}
              className="p-2 rounded-lg text-gray-500 hover:text-white hover:bg-white/5 transition-colors"
              title="退出登录"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="pb-20">
        <AnimatePresence mode="wait">
          <Routes>
            <Route path="/" element={<Navigate to="/task" replace />} />
            <Route
              path="/task"
              element={
                <motion.div
                  key="task"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  transition={{ duration: 0.2 }}
                >
                  <ProfileTask onPostCreated={handlePostCreated} />
                </motion.div>
              }
            />
            <Route
              path="/feed"
              element={
                <motion.div
                  key="feed"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  transition={{ duration: 0.2 }}
                >
                  <CommunityFeed currentUserId={session.user.id} refreshKey={feedRefreshKey} />
                </motion.div>
              }
            />
            {profile?.role === 'admin' && (
              <Route
                path="/admin"
                element={
                  <motion.div
                    key="admin"
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 20 }}
                    transition={{ duration: 0.2 }}
                  >
                    <AdminDashboard />
                  </motion.div>
                }
              />
            )}
          </Routes>
        </AnimatePresence>
      </main>
    </div>
  );
}

export default function App() {
  return (
    <HashRouter>
      <AppContent />
    </HashRouter>
  );
}
