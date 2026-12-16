import React, { useState } from 'react';
import { Smartphone } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export function BrandLogo({ dark = false }: { dark?: boolean }) {
  const { settings } = useStore();
  const storeName = settings.storeName || 'Ghani Online Shop';
  const accent = settings.accentColor || '#C69C46';

  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0">
      {settings.logoUrl ? (
        <img
          src={settings.logoUrl}
          alt={storeName}
          referrerPolicy="no-referrer"
          className="h-8 w-8 rounded-lg object-cover border border-black/10 shrink-0"
        />
      ) : (
        <svg
          width="30"
          height="30"
          viewBox="0 0 36 36"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
          className="shrink-0"
        >
          <rect
            x="1"
            y="1"
            width="34"
            height="34"
            rx="9"
            fill={dark ? '#18181B' : settings.primaryColor || '#111113'}
            stroke={accent}
            strokeWidth="1.5"
          />
          <path
            d="M23.5 13.5C22.2 11.9 20.2 11 18 11C14.134 11 11 14.134 11 18C11 21.866 14.134 25 18 25C21.3 25 24.06 22.71 24.8 19.63H18.5"
            stroke="#DFBE6F"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="24.5" cy="18" r="1.5" fill="#DFBE6F" />
        </svg>
      )}
      <span
        className={`font-display text-lg font-semibold tracking-tight ${
          dark ? 'text-white' : 'text-[#111113]'
        }`}
      >
        {storeName}
      </span>
    </span>
  );
}

interface ProductImageProps {
  src?: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}

export function ProductImage({
  src,
  alt,
  className = 'w-full h-full object-cover',
  fallbackLabel,
}: ProductImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div className="w-full h-full bg-gradient-to-br from-[#F4F3EF] via-[#ECEAE2] to-[#E2DFD5] flex flex-col items-center justify-center p-4 text-center">
        <Smartphone className="w-8 h-8 text-[#9E7D38] mb-2 opacity-80" />
        <span className="text-xs font-medium text-[#52525B] line-clamp-2 max-w-[160px]">
          {fallbackLabel || alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
