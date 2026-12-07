import { useEffect, useState } from 'react';
import { User } from 'lucide-react';
import { usePagiku } from '../context/PagikuContext';

interface UserAvatarProps {
  name: string;
  src?: string | null;
  className?: string;
}

export function UserAvatar({
  name,
  src,
  className = 'w-8 h-8 rounded-full',
}: UserAvatarProps) {
  const { profile } = usePagiku();
  const resolvedSrc = src !== undefined ? src : profile.avatarDataUrl;
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [resolvedSrc]);

  if (!resolvedSrc || failed) {
    return (
      <div
        role="img"
        aria-label={`Foto profil ${name}`}
        className={`flex items-center justify-center shrink-0 bg-primary-fixed/70 dark:bg-sky-900/50 text-[#0e5fab] dark:text-[#6ca8f9] ${className}`}
      >
        <User className="w-[52%] h-[52%]" strokeWidth={1.9} />
      </div>
    );
  }

  return (
    <img
      src={resolvedSrc}
      alt={`Foto profil ${name}`}
      onError={() => setFailed(true)}
      className={`object-cover object-[50%_20%] ${className}`}
    />
  );
}
