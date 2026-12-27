"use client";
import { motion, AnimatePresence } from 'framer-motion';
import { useRef, useState } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { CONTACT_EMAIL } from "@/lib/contacts";
import Link from 'next/link';

export const FloatingContactButton = () => {
  const toggle = useRef<HTMLButtonElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const { t } = useLanguage();

  return (
    <div onKeyDown={event => {
      if (isOpen && event.key === 'Escape') {
        setIsOpen(false);
        toggle.current?.focus();
      }
    }} className="fixed bottom-6 right-6 z-[100]" style={{ position: 'fixed' }}>
      {/* Botão flutuante - MINIMALISTA */}
      <motion.button ref={toggle}
        onClick={() => setIsOpen(!isOpen)}
        className="relative w-12 h-12 cursor-pointer"
        whileTap={{ scale: 0.95 }}
        aria-expanded={isOpen}
        aria-label={isOpen ? t('floatingButton.closeMenu') : t('floatingButton.openMenu')}
      >
        {/* Pulso branco atrás */}
        {!isOpen && (
          <motion.span
            className="absolute inset-0 rounded-full border border-white"
            animate={{
              scale: [1, 1.5, 1],
              opacity: [0.5, 0, 0.5],
            }}
            transition={{
              duration: 2,
              repeat: Infinity,
              ease: "easeInOut",
            }}
          />
        )}

        {/* Botão principal - só borda branca */}
        <div className="relative w-12 h-12 rounded-full border-2 border-white bg-black/50 backdrop-blur-sm flex items-center justify-center cursor-pointer">
          {isOpen ? (
            <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          ) : (
            <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
            </svg>
          )}
        </div>
      </motion.button>

      {/* Menu de contato - MINIMALISTA */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.9 }}
            className="absolute bottom-20 right-0 bg-black/90 backdrop-blur-md rounded-2xl border border-white/20 p-6 w-72 max-w-[calc(100vw-3rem)]"
          >
            <div className="flex flex-col gap-4">
              <Link
                href="/contato/"
                onClick={() => setIsOpen(false)}
                className="bg-white text-black hover:bg-white/90 font-medium px-6 py-3 text-sm rounded-full transition-all text-center"
              >
                {t('floatingButton.contactMe')}
              </Link>

              <a
                href={`mailto:${CONTACT_EMAIL}`}
                className="flex items-center gap-3 px-4 py-3 rounded-full border border-white/20 hover:border-white/40 transition-all"
              >
                <svg className="w-4 h-4 text-white flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M2.003 5.884L10 9.882l7.997-3.998A2 2 0 0016 4H4a2 2 0 00-1.997 1.884z" />
                  <path d="M18 8.118l-8 4-8-4V14a2 2 0 002 2h12a2 2 0 002-2V8.118z" />
                </svg>
                <span className="text-xs text-white/80 truncate">{CONTACT_EMAIL}</span>
              </a>

            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
