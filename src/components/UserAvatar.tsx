import React from 'react';
import { getRankByExp } from '../types';

interface UserAvatarProps {
  avatarUrl: string | null;
  username: string;
  expPoints: number;
  size?: 'sm' | 'md' | 'lg';
  showRank?: boolean;
}

export default function UserAvatar({ avatarUrl, username, expPoints, size = 'md', showRank = true }: UserAvatarProps) {
  const rank = getRankByExp(expPoints);

  const sizeClasses = {
    sm: 'w-8 h-8',
    md: 'w-10 h-10',
    lg: 'w-14 h-14',
  };

  const borderWidth = size === 'sm' ? '2px' : size === 'md' ? '2px' : '3px';

  return (
    <div className="flex items-center gap-2">
      <div className="relative">
        <div
          className={`${sizeClasses[size]} rounded-full overflow-hidden`}
          style={{
            border: `${borderWidth} solid ${rank.borderColor}`,
            boxShadow: `0 0 8px ${rank.glowColor}`,
          }}
        >
          <img
            src={avatarUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${username}`}
            alt={username}
            className="w-full h-full object-cover"
          />
        </div>
        {showRank && (
          <div
            className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full flex items-center justify-center text-[8px] font-bold text-black"
            style={{ background: rank.color }}
            title={rank.title}
          >
            {rank.title[0]}
          </div>
        )}
      </div>
      {showRank && (
        <div className="flex flex-col">
          <span className="text-sm font-medium text-white">{username}</span>
          <span className="text-xs" style={{ color: rank.color }}>{rank.title}</span>
        </div>
      )}
    </div>
  );
}
