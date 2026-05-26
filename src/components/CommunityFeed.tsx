import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Heart, MessageCircle, Send, X, Quote } from 'lucide-react';
import { supabase } from '../supabase/client';
import { fetchPosts, toggleLike, checkIfLiked, fetchComments, addComment } from '../services/posts';
import UserAvatar from './UserAvatar';
import type { Post, Comment } from '../types';
import { formatDistanceToNow } from 'date-fns';
import { zhCN } from 'date-fns/locale';

interface CommunityFeedProps {
  currentUserId: string | null;
  refreshKey: number;
}

export default function CommunityFeed({ currentUserId, refreshKey }: CommunityFeedProps) {
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [likedPosts, setLikedPosts] = useState<Set<string>>(new Set());
  const [openComments, setOpenComments] = useState<string | null>(null);
  const [comments, setComments] = useState<Record<string, Comment[]>>({});
  const [commentText, setCommentText] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);
  const [expandedPosts, setExpandedPosts] = useState<Set<string>>(new Set());

  useEffect(() => {
    loadPosts();
  }, [refreshKey]);

  // 只在 currentUserId 变化时加载点赞状态，不依赖 posts
  useEffect(() => {
    if (currentUserId && posts.length > 0) {
      loadLikedStatus();
    }
  }, [currentUserId]);

  const loadPosts = async () => {
    setLoading(true);
    try {
      const data = await fetchPosts(50);
      // 获取每个帖子的评论数
      const postsWithCommentCount = await Promise.all(
        data.map(async (post) => {
          const { count } = await supabase
            .from('comments')
            .select('*', { count: 'exact', head: true })
            .eq('post_id', post.id);
          return { ...post, comment_count: count || 0 };
        })
      );
      setPosts(postsWithCommentCount);
    } catch (err) {
      console.error('加载帖子失败:', err);
    } finally {
      setLoading(false);
    }
  };

  const loadLikedStatus = async () => {
    if (!currentUserId) return;
    const liked = new Set<string>();
    for (const post of posts) {
      const isLiked = await checkIfLiked(post.id, currentUserId);
      if (isLiked) liked.add(post.id);
    }
    setLikedPosts(liked);
  };

  const handleLike = async (postId: string) => {
    if (!currentUserId) return;
    try {
      const result = await toggleLike(postId, currentUserId);
      // 直接更新本地状态，不依赖重新加载
      setPosts(prev => prev.map(p =>
        p.id === postId ? { ...p, likes_count: result.newCount } : p
      ));
      setLikedPosts(prev => {
        const next = new Set(prev);
        if (result.liked) next.add(postId);
        else next.delete(postId);
        return next;
      });
    } catch (err) {
      console.error('点赞失败:', err);
    }
  };

  const handleOpenComments = async (postId: string) => {
    if (openComments === postId) {
      setOpenComments(null);
      return;
    }
    setOpenComments(postId);
    if (!comments[postId]) {
      try {
        const data = await fetchComments(postId);
        setComments(prev => ({ ...prev, [postId]: data }));
      } catch (err) {
        console.error('加载评论失败:', err);
      }
    }
  };

  const handleSubmitComment = async (postId: string) => {
    if (!commentText.trim() || submittingComment) return;
    setSubmittingComment(true);
    try {
      const newComment = await addComment(postId, commentText);
      setComments(prev => ({
        ...prev,
        [postId]: [...(prev[postId] || []), { ...newComment, profiles: undefined, user_roles: undefined } as any],
      }));
      // Reload to get full profile data
      const data = await fetchComments(postId);
      setComments(prev => ({ ...prev, [postId]: data }));
      setCommentText('');
    } catch (err) {
      console.error('评论失败:', err);
    } finally {
      setSubmittingComment(false);
    }
  };

  const toggleExpand = (postId: string) => {
    setExpandedPosts(prev => {
      const next = new Set(prev);
      if (next.has(postId)) next.delete(postId);
      else next.add(postId);
      return next;
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="w-8 h-8 border-2 border-blue-500/30 border-t-blue-500 rounded-full animate-spin" />
      </div>
    );
  }

  if (posts.length === 0) {
    return (
      <div className="text-center py-20 text-gray-500">
        <Quote className="w-12 h-12 mx-auto mb-4 opacity-30" />
        <p>暂无侧写报告，成为第一个打卡的人吧</p>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-6 space-y-4">
      {posts.map((post, index) => {
        const profile = post.profiles;
        const isLiked = likedPosts.has(post.id);
        const postComments = comments[post.id] || [];

        return (
          <motion.div
            key={post.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.05 }}
            className="backdrop-blur-xl rounded-2xl border border-white/10 overflow-hidden"
            style={{ background: 'rgba(15, 23, 42, 0.8)' }}
          >
            {/* Header */}
            <div className="p-4 flex items-start gap-3">
              {profile && (
                <UserAvatar
                  avatarUrl={profile.avatar_url}
                  username={profile.username}
                  expPoints={profile.exp_points}
                  size="md"
                />
              )}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 text-xs text-gray-500">
                  <span>{formatDistanceToNow(new Date(post.created_at), { locale: zhCN, addSuffix: true })}</span>
                </div>
              </div>
            </div>

            {/* Original Input Quote */}
            <div className="mx-4 mb-3 p-3 rounded-lg bg-white/5 border-l-2 border-blue-500/50">
              <p className="text-sm text-gray-400 italic font-mono">"{post.original_input}"</p>
            </div>

            {/* AI Report */}
            <div className="px-4 pb-4">
              <div
                className={`font-mono text-sm leading-relaxed text-gray-300 whitespace-pre-wrap cursor-pointer transition-all ${
                  expandedPosts.has(post.id) ? '' : 'line-clamp-6'
                }`}
                onClick={() => toggleExpand(post.id)}
              >
                {post.ai_report}
              </div>
              {post.ai_report.length > 200 && (
                <button
                  onClick={() => toggleExpand(post.id)}
                  className="mt-2 text-xs text-blue-400 hover:text-blue-300 flex items-center gap-1 transition-colors"
                >
                  {expandedPosts.has(post.id) ? '收起' : '展开全文'}
                  <svg
                    className={`w-3 h-3 transition-transform ${expandedPosts.has(post.id) ? 'rotate-180' : ''}`}
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </button>
              )}
            </div>

            {/* Actions */}
            <div className="px-4 py-3 border-t border-white/5 flex items-center gap-4">
              <button
                onClick={() => handleLike(post.id)}
                className={`flex items-center gap-1.5 text-sm transition-colors ${isLiked ? 'text-red-400' : 'text-gray-500 hover:text-gray-300'}`}
              >
                <Heart className={`w-4 h-4 ${isLiked ? 'fill-current' : ''}`} />
                <span>{post.likes_count}</span>
              </button>

              <button
                onClick={() => handleOpenComments(post.id)}
                className={`flex items-center gap-1.5 text-sm transition-colors ${openComments === post.id ? 'text-blue-400' : 'text-gray-500 hover:text-gray-300'}`}
              >
                <MessageCircle className="w-4 h-4" />
                <span>{(post as any).comment_count ?? postComments.length}</span>
              </button>
            </div>

            {/* Comments Section */}
            <AnimatePresence>
              {openComments === post.id && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="border-t border-white/5 bg-black/20"
                >
                  <div className="p-4 space-y-3 max-h-60 overflow-y-auto scrollbar-thin">
                    {postComments.length === 0 ? (
                      <p className="text-xs text-gray-600 text-center py-2">暂无评论</p>
                    ) : (
                      postComments.map(comment => (
                        <div key={comment.id} className="flex gap-2">
                          {comment.profiles && (
                            <img
                              src={comment.profiles.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${comment.profiles.username}`}
                              className="w-6 h-6 rounded-full flex-shrink-0"
                              alt=""
                            />
                          )}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-baseline gap-2">
                              <span className="text-xs font-medium text-gray-300">{comment.profiles?.username}</span>
                              <span className="text-[10px] text-gray-600">
                                {formatDistanceToNow(new Date(comment.created_at), { locale: zhCN, addSuffix: true })}
                              </span>
                            </div>
                            <p className="text-sm text-gray-400 mt-0.5">{comment.content}</p>
                          </div>
                        </div>
                      ))
                    )}
                  </div>

                  {currentUserId && (
                    <div className="p-3 pt-0 flex gap-2">
                      <input
                        type="text"
                        value={commentText}
                        onChange={(e) => setCommentText(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleSubmitComment(post.id)}
                        placeholder="写下你的看法..."
                        className="flex-1 px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-blue-500/50"
                      />
                      <button
                        onClick={() => handleSubmitComment(post.id)}
                        disabled={!commentText.trim() || submittingComment}
                        className="px-3 py-2 rounded-lg bg-blue-600 text-white disabled:opacity-50"
                      >
                        <Send className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        );
      })}
    </div>
  );
}
