import React from 'react';
import { useStore } from '../context/StoreContext';
import { formatSafeEmail } from '../lib/firebase';
import { BrandLogo, OfficialLogoMark } from './ProductVisual';

export function Footer() {
  const { openCatalogWithFilter, openCmsPage, setView, isAdmin, categories, settings, t, tCategory } = useStore();
  const socials = settings.socialLinks;
  const socialEntries = [
    { label: 'Instagram', url: socials?.instagram },
    { label: 'Facebook', url: socials?.facebook },
    { label: 'TikTok', url: socials?.tiktok },
    { label: 'YouTube', url: socials?.youtube },
    { label: 'X', url: socials?.twitter },
  ].filter((s) => Boolean(s.url && s.url.trim()));

  const safeSupportEmail = formatSafeEmail(settings.contactEmail, '');

  return (
    <footer
      style={{ backgroundColor: settings.primaryColor || '#09090B' }}
      className="text-zinc-300 border-t border-white/10"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10 pb-12 border-b border-white/10">
          <div className="space-y-4">
            <OfficialLogoMark sizeClass="w-24 h-24 sm:w-28 sm:h-28" />
            <div>
              <BrandLogo dark compact />
            </div>
            <p className="text-sm text-zinc-400 leading-relaxed max-w-xs">
              {settings.footerTagline ||
                'GHANI-ONLINE STORE — All iPhone, Android Phones, Accessories and Luxury Watches delivered with official sealed warranty.'}
            </p>
            {(settings.contactPhone || safeSupportEmail || settings.storeAddress) && (
              <div className="space-y-1 text-xs text-zinc-400">
                {settings.contactPhone && <p className="ltr-price inline-block">{settings.contactPhone}</p>}
                {safeSupportEmail && <p>{safeSupportEmail}</p>}
                {settings.storeAddress && <p>{settings.storeAddress}</p>}
              </div>
            )}
            {socialEntries.length > 0 && (
              <div className="flex flex-wrap gap-3 pt-1 text-xs">
                {socialEntries.map((s) => (
                  <a
                    key={s.label}
                    href={s.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#F87171] hover:text-white transition-colors"
                  >
                    {s.label}
                  </a>
                ))}
              </div>
            )}
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-widest text-[#F87171] mb-4">
              {t('shopMobile')}
            </h3>
            <ul className="space-y-2.5 text-sm">
              {categories.slice(0, 6).map((cat) => (
                <li key={cat.id}>
                  <button
                    type="button"
                    onClick={() => openCatalogWithFilter({ category: cat.name, brand: 'All' })}
                    className="hover:text-white transition-colors cursor-pointer text-start"
                  >
                    {tCategory(cat.name)}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-widest text-[#F87171] mb-4">
              {t('quickLinks')}
            </h3>
            <ul className="space-y-2.5 text-sm">
              {categories.slice(6, 12).map((cat) => (
                <li key={cat.id}>
                  <button
                    type="button"
                    onClick={() => openCatalogWithFilter({ category: cat.name, brand: 'All' })}
                    className="hover:text-white transition-colors cursor-pointer text-start"
                  >
                    {tCategory(cat.name)}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-widest text-[#F87171] mb-4">
              {t('customerSupport')}
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <button
                  type="button"
                  onClick={() => openCmsPage('about')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  {t('about')}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => openCmsPage('contact')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  {t('contact')}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => openCmsPage('privacy')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  {t('legalInfo')}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => {
                    setView('account');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  {t('orderHistory')}
                </button>
              </li>
              <li>
                <a
                  href={`https://wa.me/${settings.whatsappNumber.replace(/[^0-9]/g, '')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-white transition-colors"
                >
                  WhatsApp
                </a>
              </li>
              {isAdmin && (
                <li>
                  <button
                    type="button"
                    onClick={() => {
                      setView('admin');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="text-[#F87171] hover:text-white transition-colors cursor-pointer"
                  >
                    {t('adminDashboardTitle')}
                  </button>
                </li>
              )}
            </ul>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-zinc-500">
          <p>
            {settings.footerCopyright?.trim()
              ? settings.footerCopyright
              : `© ${new Date().getFullYear()} ${settings.storeName || 'GHANI-ONLINE STORE'}. ${t('allRightsReserved')}`}
          </p>
          <p>{t('currencyPkrNotice')} · {t('verifiedWarranty')}</p>
        </div>
      </div>
    </footer>
  );
}
