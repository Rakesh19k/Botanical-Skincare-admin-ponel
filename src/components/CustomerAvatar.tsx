import { useState } from 'react';

interface CustomerAvatarProps {
  name: string;
  initials: string;
  avatarUrl?: string;
  sizeClass?: string;
}

export function CustomerAvatar({
  name,
  initials,
  avatarUrl,
  sizeClass = 'w-9 h-9',
}: CustomerAvatarProps) {
  const [imgFailed, setImgFailed] = useState(false);

  if (avatarUrl && !imgFailed) {
    return (
      <img
        src={avatarUrl}
        alt={name}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className={`${sizeClass} rounded-full object-cover border border-light-outline-variant shrink-0`}
      />
    );
  }

  return (
    <div
      className={`${sizeClass} rounded-full bg-light-secondary-container text-light-on-secondary-container flex items-center justify-center font-label text-label-sm shrink-0`}
      aria-label={name}
    >
      {initials}
    </div>
  );
}
