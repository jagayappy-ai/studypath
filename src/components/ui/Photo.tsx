import { useState } from 'react';
import { GraduationCap } from 'lucide-react';
import { cn } from '@/lib/cn';
import { photoSrcSet } from '@/lib/photo';

interface PhotoProps {
  src?: string;
  alt: string;
  className?: string;
  /** Text drawn on the fallback when the photo can't load. */
  fallbackLabel?: string;
  eager?: boolean;
  /** How wide the photo is shown, for picking the right size. */
  sizes?: string;
}

/** Image with lazy loading, a fade-in, and a designed fallback if it fails. */
export function Photo({
  src,
  alt,
  className,
  fallbackLabel,
  eager,
  sizes = '100vw',
}: PhotoProps) {
  const [loaded, setLoaded] = useState<'loading' | 'loaded' | 'error'>('loading');
  const state = src ? loaded : 'error';
  return (
    <div className={cn('bg-surface-2 relative overflow-hidden', className)}>
      {state !== 'error' && (
        <img
          src={src}
          srcSet={photoSrcSet(src)}
          sizes={sizes}
          alt={alt}
          loading={eager ? 'eager' : 'lazy'}
          decoding="async"
          onLoad={() => setLoaded('loaded')}
          onError={() => setLoaded('error')}
          className={cn(
            'size-full object-cover transition-opacity duration-500',
            state === 'loaded' ? 'opacity-100' : 'opacity-0',
          )}
        />
      )}
      {state === 'error' && (
        <div
          role="img"
          aria-label={alt}
          className="bg-primary text-on-primary absolute inset-0 flex items-end p-4"
        >
          <svg className="absolute inset-0 size-full opacity-[0.12]" aria-hidden>
            <defs>
              <pattern id="sp-grid" width="22" height="22" patternUnits="userSpaceOnUse">
                <path d="M22 0H0V22" fill="none" stroke="currentColor" strokeWidth="1" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#sp-grid)" />
          </svg>
          <GraduationCap className="absolute top-4 right-4 size-6 opacity-60" aria-hidden />
          {fallbackLabel && (
            <span className="font-display relative line-clamp-2 text-2xl font-extrabold break-words">
              {fallbackLabel}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
