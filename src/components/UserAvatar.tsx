import { useState } from 'react';
import { PROFILE_AVATAR_IMG } from '../data/initialData';

interface UserAvatarProps {
  name: string;
  className?: string;
}

export function UserAvatar({
  name,
  className = 'w-8 h-8 rounded-full object-cover',
}: UserAvatarProps) {
  const [failed, setFailed] = useState(false);
  const initial = (name.trim()[0] || 'J').toUpperCase();

  if (failed) {
    return (
      <div
        className={`flex items-center justify-center bg-primary-fixed text-primary font-display font-bold text-sm ${className}`}
        aria-label={name}
      >
        {initial}
      </div>
    );
  }

  return (
    <img
      src={PROFILE_AVATAR_IMG}
      alt={`Foto profil ${name}`}
      onError={() => setFailed(true)}
      className={`object-cover object-[50%_20%] ${className}`}
    />
  );
}
