import React, { useEffect, useState } from 'react';
import { Smartphone } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { OFFICIAL_LOGO_URL, resolveSafeLogoUrl } from '../data/seedCatalog';

interface OfficialLogoMarkProps {
  sizeClass?: string;
  className?: string;
  src?: string;
  alt?: string;
}

export function OfficialLogoMark({
  sizeClass = 'w-24 h-24 sm:w-28 sm:h-28',
  className = '',
  src,
  alt,
}: OfficialLogoMarkProps) {
  const { settings } = useStore();
  const candidateSrc = resolveSafeLogoUrl(src !== undefined ? src : settings.logoUrl);
  const [logoSrc, setLogoSrc] = useState<string>(candidateSrc);
  const storeName = alt?.trim() || settings.storeName || 'GHANI-ONLINE STORE';

  useEffect(() => {
    setLogoSrc(candidateSrc);
  }, [candidateSrc]);

  return (
    <div
      className={`bg-white rounded-2xl p-1.5 border border-[#E4E4E7] shadow-sm inline-flex items-center justify-center shrink-0 ${sizeClass} ${className}`}
    >
      <img
        src={logoSrc}
        alt={storeName}
        loading="eager"
        decoding="async"
        referrerPolicy="no-referrer"
        onError={() => {
          if (logoSrc !== OFFICIAL_LOGO_URL) {
            setLogoSrc(OFFICIAL_LOGO_URL);
          }
        }}
        className="w-full h-full object-contain"
      />
    </div>
  );
}

export function BrandLogo({
  dark = false,
  compact = false,
}: {
  dark?: boolean;
  compact?: boolean;
}) {
  const { settings } = useStore();
  const storeName = settings.storeName || 'GHANI-ONLINE STORE';
  const candidateSrc = resolveSafeLogoUrl(settings.logoUrl);
  const [logoSrc, setLogoSrc] = useState<string>(candidateSrc);

  useEffect(() => {
    setLogoSrc(candidateSrc);
  }, [candidateSrc]);

  const dashIdx = storeName.indexOf(' ');
  const primaryPart = dashIdx > 0 ? storeName.slice(0, dashIdx) : storeName;
  const secondaryPart = dashIdx > 0 ? storeName.slice(dashIdx + 1) : '';

  return (
    <span className="inline-flex items-center gap-2.5 sm:gap-3 whitespace-nowrap shrink-0">
      <span
        className={`inline-flex items-center justify-center bg-white rounded-xl overflow-hidden shrink-0 border ${
          dark ? 'border-white/20 shadow-sm' : 'border-[#E4E4E7] shadow-xs'
        } ${compact ? 'w-10 h-10 p-0.5' : 'w-11 h-11 sm:w-12 sm:h-12 p-0.5'}`}
      >
        <img
          src={logoSrc}
          alt={storeName}
          loading="eager"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => {
            if (logoSrc !== OFFICIAL_LOGO_URL) {
              setLogoSrc(OFFICIAL_LOGO_URL);
            }
          }}
          className="w-full h-full object-contain"
        />
      </span>
      <span className="inline-flex items-baseline gap-1.5 font-display text-base sm:text-lg font-bold tracking-tight">
        <span className={dark ? 'text-white' : 'text-[#09090B]'}>{primaryPart}</span>
        {secondaryPart && (
          <span className="text-[#DC2626]">{secondaryPart}</span>
        )}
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
      <div className="w-full h-full bg-gradient-to-br from-[#F4F4F5] via-[#FAFAFA] to-[#E4E4E7] flex flex-col items-center justify-center p-4 text-center">
        <Smartphone className="w-8 h-8 text-[#DC2626] mb-2 opacity-80" />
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
