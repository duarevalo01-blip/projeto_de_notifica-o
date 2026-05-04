import { useEffect, useState } from "react";

type Props = {
  token: string;
  username: string;
  hasAvatar: boolean;
  className?: string;
  label: string;
};

export function AvatarImage({ token, username, hasAvatar, className, label }: Props) {
  const [src, setSrc] = useState<string | null>(null);

  useEffect(() => {
    if (!hasAvatar) {
      setSrc(null);
      return;
    }
    let cancelled = false;
    let objectUrl: string | null = null;
    void (async () => {
      try {
        const res = await fetch(`/api/avatars/${encodeURIComponent(username)}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) {
          if (!cancelled) setSrc(null);
          return;
        }
        const blob = await res.blob();
        objectUrl = URL.createObjectURL(blob);
        if (!cancelled) setSrc(objectUrl);
      } catch {
        if (!cancelled) setSrc(null);
      }
    })();
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [token, username, hasAvatar]);

  const initials = username.slice(0, 2).toUpperCase();

  if (src) {
    return <img src={src} alt="" className={className} title={label} />;
  }
  return (
    <span className={className} title={label} aria-hidden>
      {initials}
    </span>
  );
}
