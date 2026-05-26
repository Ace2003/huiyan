import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, FileText, Share2, Loader2, CheckCircle, AlertCircle } from 'lucide-react';
import { requestProfiling, createPost } from '../services/posts';

interface ProfileTaskProps {
  onPostCreated: () => void;
}

export default function ProfileTask({ onPostCreated }: ProfileTaskProps) {
  const [observation, setObservation] = useState('');
  const [report, setReport] = useState('');
  const [status, setStatus] = useState<'idle' | 'analyzing' | 'complete' | 'sharing' | 'shared'>('idle');
  const [error, setError] = useState('');

  const handleAnalyze = async () => {
    if (!observation.trim()) {
      setError('请输入观察内容');
      return;
    }

    setStatus('analyzing');
    setError('');
    setReport('');

    try {
      const result = await requestProfiling(observation);
      setReport(result);
      setStatus('complete');
    } catch (err: any) {
      setError(err.message || '分析失败，请重试');
      setStatus('idle');
    }
  };

  const handleShare = async () => {
    setStatus('sharing');
    try {
      await createPost(observation, report);
      setStatus('shared');
      setTimeout(() => {
        setObservation('');
        setReport('');
        setStatus('idle');
        onPostCreated();
      }, 1500);
    } catch (err: any) {
      setError(err.message || '分享失败');
      setStatus('complete');
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-y-6"
      >
        <div className="text-center mb-8">
          <h2 className="text-2xl font-bold text-white mb-2" style={{ fontFamily: "'Courier New', monospace" }}>
            <Search className="inline w-6 h-6 mr-2 text-blue-400" />
            侧写任务
          </h2>
          <p className="text-gray-400 text-sm">输入你的观察片段，AI将生成心理侧写报告</p>
        </div>

        <div className="backdrop-blur-xl rounded-2xl p-6 border border-white/10" style={{ background: 'rgba(15, 23, 42, 0.8)' }}>
          <label className="block text-sm font-medium text-gray-300 mb-3">
            观察记录 <span className="text-gray-500">(时间、地点、行为、细节)</span>
          </label>
          <textarea
            value={observation}
            onChange={(e) => setObservation(e.target.value)}
            placeholder="例如：下午三点，咖啡馆角落，一个穿着整洁西装的男人反复擦拭已经干净的桌面，目光始终盯着门口..."
            className="w-full h-32 px-4 py-3 rounded-lg border border-white/10 bg-white/5 text-white placeholder-gray-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all resize-none font-mono text-sm leading-relaxed"
            disabled={status !== 'idle' && status !== 'complete'}
          />

          <div className="mt-4 flex justify-end">
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={handleAnalyze}
              disabled={!observation.trim() || status === 'analyzing' || status === 'sharing'}
              className="px-6 py-2.5 rounded-lg bg-blue-600 text-white font-medium flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-blue-500/25"
            >
              {status === 'analyzing' ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  分析中...
                </>
              ) : (
                <>
                  <FileText className="w-4 h-4" />
                  生成侧写报告
                </>
              )}
            </motion.button>
          </div>
        </div>

        <AnimatePresence>
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="flex items-center gap-2 p-4 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400"
            >
              <AlertCircle className="w-5 h-5" />
              {error}
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {(status === 'complete' || status === 'sharing' || status === 'shared') && report && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
              className="backdrop-blur-xl rounded-2xl p-6 border border-blue-500/30"
              style={{ background: 'rgba(15, 23, 42, 0.9)' }}
            >
              <div className="flex items-center gap-2 mb-4 pb-4 border-b border-white/10">
                <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
                <span className="text-sm font-medium text-blue-400 tracking-wider uppercase">Analysis Report</span>
              </div>

              <div className="font-mono text-sm leading-loose text-gray-300 whitespace-pre-wrap">
                {report}
              </div>

              <div className="mt-6 pt-4 border-t border-white/10 flex justify-end">
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={handleShare}
                  disabled={status === 'sharing' || status === 'shared'}
                  className="px-6 py-2.5 rounded-lg bg-gradient-to-r from-emerald-600 to-teal-600 text-white font-medium flex items-center gap-2 disabled:opacity-50 shadow-lg shadow-emerald-500/25"
                >
                  {status === 'sharing' ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      发布中...
                    </>
                  ) : status === 'shared' ? (
                    <>
                      <CheckCircle className="w-4 h-4" />
                      已发布
                    </>
                  ) : (
                    <>
                      <Share2 className="w-4 h-4" />
                      打卡并分享到社区
                    </>
                  )}
                </motion.button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
