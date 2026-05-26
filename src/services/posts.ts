import { supabase, getSupabaseUrl } from '../supabase/client';
import type { Post, Comment, Like } from '../types';

export async function fetchPosts(limit = 50, offset = 0): Promise<Post[]> {
  const { data, error } = await supabase
    .from('posts')
    .select(`
      *,
      profiles:user_id (id, username, avatar_url, exp_points)
    `)
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1);

  if (error) throw error;
  return (data || []) as unknown as Post[];
}

export async function createPost(originalInput: string, aiReport: string): Promise<Post> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('请先登录');

  const { data, error } = await supabase
    .from('posts')
    .insert({
      user_id: user.id,
      original_input: originalInput,
      ai_report: aiReport,
    })
    .select()
    .single();

  if (error) throw error;

  // 增加经验值
  await supabase.rpc('increment_exp', { user_id: user.id, amount: 10 });

  return data as Post;
}

export async function deletePost(postId: string): Promise<void> {
  const { error } = await supabase
    .from('posts')
    .delete()
    .eq('id', postId);

  if (error) throw error;
}

export async function toggleLike(postId: string, userId: string): Promise<{ liked: boolean; newCount: number }> {
  // 检查是否已点赞
  const { data: existingLike } = await supabase
    .from('likes')
    .select('*')
    .eq('post_id', postId)
    .eq('user_id', userId)
    .maybeSingle();

  if (existingLike) {
    // 取消点赞
    await supabase.from('likes').delete().eq('post_id', postId).eq('user_id', userId);
    // 使用 RPC 函数更新点赞数（绕过RLS），直接返回新值
    const { data: newCount } = await supabase.rpc('increment_likes', { post_id: postId, delta: -1 });
    return { liked: false, newCount: newCount || 0 };
  } else {
    // 点赞
    await supabase.from('likes').insert({ post_id: postId, user_id: userId });
    // 使用 RPC 函数更新点赞数（绕过RLS），直接返回新值
    const { data: newCount } = await supabase.rpc('increment_likes', { post_id: postId, delta: 1 });
    return { liked: true, newCount: newCount || 0 };
  }
}

export async function checkIfLiked(postId: string, userId: string): Promise<boolean> {
  const { data } = await supabase
    .from('likes')
    .select('*')
    .eq('post_id', postId)
    .eq('user_id', userId)
    .maybeSingle();
  return !!data;
}

export async function fetchComments(postId: string): Promise<Comment[]> {
  const { data, error } = await supabase
    .from('comments')
    .select(`
      *,
      profiles:user_id (id, username, avatar_url, exp_points)
    `)
    .eq('post_id', postId)
    .order('created_at', { ascending: true });

  if (error) throw error;
  return (data || []) as unknown as Comment[];
}

export async function addComment(postId: string, content: string): Promise<Comment> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('请先登录');

  const { data, error } = await supabase
    .from('comments')
    .insert({
      post_id: postId,
      user_id: user.id,
      content,
    })
    .select()
    .single();

  if (error) throw error;
  return data as Comment;
}

export async function requestProfiling(observation: string): Promise<string> {
  const { data, error } = await supabase.functions.invoke('ai-profile', {
    body: { observation },
  });

  if (error) {
    throw new Error(error.message || 'AI分析失败');
  }

  return data.report;
}
