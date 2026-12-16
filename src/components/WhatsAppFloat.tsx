import React from 'react';
import { MessageCircle } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export function WhatsAppFloat() {
  const { settings } = useStore();
  if (settings.whatsappEnabled === false) return null;

  const cleanPhone = settings.whatsappNumber.replace(/[^0-9]/g, '');
  if (!cleanPhone) return null;

  const message =
    settings.whatsappMessage?.trim() ||
    `Hello ${settings.storeName || 'Ghani Online Shop'}! I would like assistance with a smartphone or order.`;

  const href = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Chat with ${settings.storeName} on WhatsApp`}
      className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2.5 px-4 py-3 rounded-full bg-[#16A34A] text-white text-xs sm:text-sm font-semibold shadow-lg hover:bg-[#15803D] transition-transform hover:scale-[1.03]"
    >
      <MessageCircle className="w-5 h-5" />
      <span className="hidden sm:inline">WhatsApp Concierge</span>
    </a>
  );
}
