import React from 'react';
import { ArrowLeft, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import type { CmsPageSlug } from '../types';

export function CmsPageView() {
  const { activePageSlug, openCmsPage, cmsPages, settings, setView } = useStore();

  const page = cmsPages.find((p) => p.slug === activePageSlug) || cmsPages[0];

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
        <button
          type="button"
          onClick={() => setView('home')}
          className="inline-flex items-center gap-2 text-sm text-[#52525B] hover:text-[#111113] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Storefront
        </button>

        <div className="flex flex-wrap gap-2">
          {(
            [
              ['about', 'About Us'],
              ['contact', 'Contact Us'],
              ['privacy', 'Privacy Policy'],
              ['terms', 'Terms & Conditions'],
            ] as [CmsPageSlug, string][]
          ).map(([slug, label]) => (
            <button
              key={slug}
              type="button"
              onClick={() => openCmsPage(slug)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                activePageSlug === slug
                  ? 'bg-[#111113] text-white border-[#111113]'
                  : 'bg-white text-[#52525B] border-[#E7E5DF] hover:border-[#111113]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <article className="bg-white border border-[#E7E5DF] rounded-2xl p-8 sm:p-12 shadow-sm">
        <p className="text-xs uppercase tracking-[0.2em] text-[#9E7D38] font-semibold mb-2">
          {settings.storeName || 'Ghani Online Shop'}
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#111113] mb-3">
          {page?.title || 'Information'}
        </h1>
        {page?.subtitle && (
          <p className="text-base text-[#52525B] leading-relaxed pb-6 mb-6 border-b border-[#E7E5DF]">
            {page.subtitle}
          </p>
        )}

        <div className="space-y-4 text-sm sm:text-base text-[#27272A] leading-relaxed whitespace-pre-line">
          {page?.body}
        </div>

        {activePageSlug === 'contact' && (
          <div className="mt-10 pt-8 border-t border-[#E7E5DF] grid sm:grid-cols-2 gap-4">
            <div className="p-5 rounded-xl bg-[#FAFAFA] border border-[#E7E5DF] space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#9E7D38]">
                Direct Channels
              </p>
              {settings.contactPhone && (
                <p className="text-sm font-medium text-[#111113] flex items-center gap-2">
                  <Phone className="w-4 h-4 text-[#9E7D38]" />
                  {settings.contactPhone}
                </p>
              )}
              {settings.contactEmail && (
                <p className="text-sm text-[#52525B] flex items-center gap-2">
                  <Mail className="w-4 h-4 text-[#9E7D38]" />
                  {settings.contactEmail}
                </p>
              )}
              {settings.storeAddress && (
                <p className="text-sm text-[#52525B] flex items-start gap-2">
                  <MapPin className="w-4 h-4 text-[#9E7D38] shrink-0 mt-0.5" />
                  {settings.storeAddress}
                </p>
              )}
            </div>

            <div className="p-5 rounded-xl bg-[#111113] text-white flex flex-col justify-between gap-4">
              <div>
                <p className="text-xs uppercase tracking-wider text-[#DFBE6F] font-semibold">
                  Instant Concierge
                </p>
                <p className="text-sm text-zinc-300 mt-1">
                  Speak directly with our product specialists for availability and express delivery updates.
                </p>
              </div>
              <a
                href={`https://wa.me/${settings.whatsappNumber.replace(/[^0-9]/g, '')}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-lg bg-[#16A34A] text-white text-xs font-semibold hover:bg-[#15803D] transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                Chat on WhatsApp
              </a>
            </div>
          </div>
        )}
      </article>
    </div>
  );
}
