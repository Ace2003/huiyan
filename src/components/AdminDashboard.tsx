import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Shield, Trash2, Users, FileText, AlertTriangle } from 'lucide-react';
import { supabase } from '../supabase/client';
import { deletePost } from '../services/posts';
import type { Profile, Post } from '../types';

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState<'posts' | 'users'>('posts');
  const [posts, setPosts] = useState<Post[]>([]);
  const [users, setUsers] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, [activeTab]);

  const loadData = async () => {
    setLoading(true);
    try {
      if (activeTab === 'posts') {
        const { data, error } = await supabase
          .from('posts')
          .select('*, profiles:user_id (username)')
          .order('created_at', { ascending: false })
          .limit(100);
        if (error) throw error;
        setPosts((data || []) as unknown as Post[]);
      } else {
        const { data, error } = await supabase
          .from('profiles')
          .select('*')
          .order('exp_points', { ascending: false });
        if (error) throw error;
        setUsers((data || []) as Profile[]);
      }
    } catch (err) {
      console.error('加载数据失败:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleDeletePost = async (postId: string) => {
    if (!confirm('确定要删除这条帖子吗？')) return;
    try {
      await deletePost(postId);
      setPosts(prev => prev.filter(p => p.id !== postId));
    } catch (err) {
      console.error('删除失败:', err);
      alert('删除失败');
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <div className="flex items-center gap-3 mb-6">
        <Shield className="w-6 h-6 text-yellow-400" />
        <h2 className="text-2xl font-bold text-white" style={{ fontFamily: "'Courier New', monospace" }}>
          Admin Dashboard
        </h2>
      </div>

      <div className="flex gap-2 mb-6">
        <button
          onClick={() => setActiveTab('posts')}
          className={`px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2 transition-all ${
            activeTab === 'posts'
              ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/25'
              : 'bg-white/5 text-gray-400 hover:text-white'
          }`}
        >
          <FileText className="w-4 h-4" />
          帖子管理
        </button>
        <button
          onClick={() => setActiveTab('users')}
          className={`px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2 transition-all ${
            activeTab === 'users'
              ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/25'
              : 'bg-white/5 text-gray-400 hover:text-white'
          }`}
        >
          <Users className="w-4 h-4" />
          用户列表
        </button>
      </div>

      <div className="backdrop-blur-xl rounded-2xl border border-white/10 overflow-hidden" style={{ background: 'rgba(15, 23, 42, 0.8)' }}>
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="w-8 h-8 border-2 border-blue-500/30 border-t-blue-500 rounded-full animate-spin" />
          </div>
        ) : activeTab === 'posts' ? (
          <div className="divide-y divide-white/5">
            {posts.length === 0 ? (
              <div className="p-8 text-center text-gray-500">暂无帖子</div>
            ) : (
              posts.map(post => (
                <div key={post.id} className="p-4 flex items-start gap-3 hover:bg-white/5 transition-colors">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-sm font-medium text-gray-300">
                        {(post as any).profiles?.username || 'Unknown'}
                      </span>
                      <span className="text-xs text-gray-600">
                        {new Date(post.created_at).toLocaleString()}
                      </span>
                    </div>
                    <p className="text-xs text-gray-500 truncate">{post.original_input}</p>
                    <p className="text-xs text-gray-600 mt-1 truncate font-mono">{post.ai_report.slice(0, 100)}...</p>
                  </div>
                  <button
                    onClick={() => handleDeletePost(post.id)}
                    className="p-2 rounded-lg text-red-400 hover:bg-red-500/10 transition-colors"
                    title="删除帖子"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        ) : (
          <div className="divide-y divide-white/5">
            {users.length === 0 ? (
              <div className="p-8 text-center text-gray-500">暂无用户</div>
            ) : (
              users.map(user => (
                <div key={user.id} className="p-4 flex items-center gap-3 hover:bg-white/5 transition-colors">
                  <img
                    src={user.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.username}`}
                    className="w-10 h-10 rounded-full"
                    alt=""
                  />
                  <div className="flex-1">
                    <p className="text-sm font-medium text-white">{user.username}</p>
                    <p className="text-xs text-gray-500">EXP: {user.exp_points}</p>
                  </div>
                  <span className="text-xs text-gray-600">
                    {new Date(user.created_at).toLocaleDateString()}
                  </span>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
