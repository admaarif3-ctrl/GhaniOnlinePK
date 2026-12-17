import React from 'react';
import { ArrowLeft, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatSafeEmail } from '../lib/firebase';
import type { CmsPageSlug } from '../types';

export function CmsPageView() {
  const { activePageSlug, openCmsPage, cmsPages, settings, setView, t } = useStore();

  const page = cmsPages.find((p) => p.slug === activePageSlug) || cmsPages[0];
  const safeContactEmail = formatSafeEmail(settings.contactEmail, '');

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
        <button
          type="button"
          onClick={() => setView('home')}
          className="inline-flex items-center gap-2 text-sm text-[#52525B] hover:text-[#09090B] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
          {t('backToStorefront')}
        </button>

        <div className="flex flex-wrap gap-2">
          {(
            [
              ['about', t('about')],
              ['contact', t('contact')],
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
                  ? 'bg-[#09090B] text-white border-[#09090B]'
                  : 'bg-white text-[#52525B] border-[#E4E4E7] hover:border-[#09090B]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <article className="bg-white border border-[#E4E4E7] rounded-2xl p-8 sm:p-12 shadow-sm">
        <p className="text-xs uppercase tracking-[0.2em] text-[#DC2626] font-semibold mb-2">
          {settings.storeName || 'GHANI-ONLINE STORE'}
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#09090B] mb-3">
          {page?.title || 'Information'}
        </h1>
        {page?.subtitle && (
          <p className="text-base text-[#52525B] leading-relaxed pb-6 mb-6 border-b border-[#E4E4E7]">
            {page.subtitle}
          </p>
        )}

        <div className="space-y-4 text-sm sm:text-base text-[#27272A] leading-relaxed whitespace-pre-line">
          {page?.body}
        </div>

        {activePageSlug === 'contact' && (
          <div className="mt-10 pt-8 border-t border-[#E4E4E7] grid sm:grid-cols-2 gap-4">
            <div className="p-5 rounded-xl bg-[#FAFAFA] border border-[#E4E4E7] space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#DC2626]">
                {t('customerSupport')}
              </p>
              {settings.contactPhone && (
                <p className="text-sm font-medium text-[#09090B] flex items-center gap-2">
                  <Phone className="w-4 h-4 text-[#DC2626]" />
                  <span className="ltr-price">{settings.contactPhone}</span>
                </p>
              )}
              {safeContactEmail && (
                <p className="text-sm text-[#52525B] flex items-center gap-2">
                  <Mail className="w-4 h-4 text-[#DC2626]" />
                  {safeContactEmail}
                </p>
              )}
              {settings.storeAddress && (
                <p className="text-sm text-[#52525B] flex items-start gap-2">
                  <MapPin className="w-4 h-4 text-[#DC2626] shrink-0 mt-0.5" />
                  {settings.storeAddress}
                </p>
              )}
            </div>

            <div className="p-5 rounded-xl bg-[#09090B] text-white flex flex-col justify-between gap-4">
              <div>
                <p className="text-xs uppercase tracking-wider text-[#F87171] font-semibold">
                  WhatsApp
                </p>
                <p className="text-sm text-zinc-300 mt-1">
                  {t('verifiedWarranty')}
                </p>
              </div>
              <a
                href={`https://wa.me/${settings.whatsappNumber.replace(/[^0-9]/g, '')}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-lg bg-[#16A34A] text-white text-xs font-semibold hover:bg-[#15803D] transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                WhatsApp
              </a>
            </div>
          </div>
        )}
      </article>
    </div>
  );
}
