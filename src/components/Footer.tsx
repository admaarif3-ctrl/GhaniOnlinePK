import React from 'react';
import { useStore } from '../context/StoreContext';
import { BrandLogo } from './ProductVisual';

export function Footer() {
  const { openCatalogWithFilter, openCmsPage, setView, isAdmin, categories, settings } = useStore();
  const socials = settings.socialLinks;
  const socialEntries = [
    { label: 'Instagram', url: socials?.instagram },
    { label: 'Facebook', url: socials?.facebook },
    { label: 'TikTok', url: socials?.tiktok },
    { label: 'YouTube', url: socials?.youtube },
    { label: 'X', url: socials?.twitter },
  ].filter((s) => Boolean(s.url && s.url.trim()));

  return (
    <footer
      style={{ backgroundColor: settings.primaryColor || '#0B0B0D' }}
      className="text-zinc-300 border-t border-white/10"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10 pb-12 border-b border-white/10">
          <div>
            <div className="mb-4">
              <BrandLogo dark />
            </div>
            <p className="text-sm text-zinc-400 leading-relaxed max-w-xs mb-4">
              {settings.footerTagline ||
                'Luxury flagship smartphones, smart watches, wireless audio, and precision charging hardware delivered with official warranty.'}
            </p>
            {(settings.contactPhone || settings.contactEmail || settings.storeAddress) && (
              <div className="space-y-1 text-xs text-zinc-400">
                {settings.contactPhone && <p>{settings.contactPhone}</p>}
                {settings.contactEmail && <p>{settings.contactEmail}</p>}
                {settings.storeAddress && <p>{settings.storeAddress}</p>}
              </div>
            )}
            {socialEntries.length > 0 && (
              <div className="flex flex-wrap gap-3 mt-4 text-xs">
                {socialEntries.map((s) => (
                  <a
                    key={s.label}
                    href={s.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#DFBE6F] hover:text-white transition-colors"
                  >
                    {s.label}
                  </a>
                ))}
              </div>
            )}
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-widest text-[#DFBE6F] mb-4">
              Smartphones
            </h3>
            <ul className="space-y-2.5 text-sm">
              {categories.slice(0, 6).map((cat) => (
                <li key={cat.id}>
                  <button
                    type="button"
                    onClick={() => openCatalogWithFilter({ category: cat.name, brand: 'All' })}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    {cat.name}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-widest text-[#DFBE6F] mb-4">
              Audio &amp; Essentials
            </h3>
            <ul className="space-y-2.5 text-sm">
              {categories.slice(6, 12).map((cat) => (
                <li key={cat.id}>
                  <button
                    type="button"
                    onClick={() => openCatalogWithFilter({ category: cat.name, brand: 'All' })}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    {cat.name}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-widest text-[#DFBE6F] mb-4">
              Information &amp; Care
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <button
                  type="button"
                  onClick={() => openCmsPage('about')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  About Us
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => openCmsPage('contact')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Contact Us
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => openCmsPage('privacy')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Privacy Policy
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => openCmsPage('terms')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Terms &amp; Conditions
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
                  Track Your Order
                </button>
              </li>
              <li>
                <a
                  href={`https://wa.me/${settings.whatsappNumber.replace(/[^0-9]/g, '')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-white transition-colors"
                >
                  WhatsApp Support
                </a>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => {
                    setView('admin');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="text-[#DFBE6F] hover:text-white transition-colors cursor-pointer"
                >
                  {isAdmin ? 'Super Admin Control Panel' : 'Admin Portal'}
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-zinc-500">
          <p>
            {settings.footerCopyright?.trim()
              ? settings.footerCopyright
              : `© ${new Date().getFullYear()} ${settings.storeName || 'Ghani Online Shop'}. All rights reserved.`}
          </p>
          <p>Official Sealed Inventory · Express Delivery · Verified Warranty</p>
        </div>
      </div>
    </footer>
  );
}
