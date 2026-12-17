"use client";

import React, { useState, useEffect } from 'react';
import {
  FaHome,
  FaUser,
  FaBriefcase,
  FaCode,
  FaEnvelope,
  FaGamepad,
  FaLaptopCode,
  FaClock,
  FaChartBar,
  FaQuestionCircle,
  FaFlask,
  FaStar,
  FaBookOpen,
  FaQuoteRight,
  FaLayerGroup,
  FaBuilding,
  FaTags,
  FaGraduationCap,
  FaHistory,
  FaCheckCircle,
} from 'react-icons/fa';

interface NavigatorItem {
  id: string;
  label: string;
  icon: string;
  href: string;
}

interface NavigatorStyle {
  backgroundColor: string;
  activeColor: string;
  inactiveColor: string;
  hoverColor: string;
}

interface NavigatorConfig {
  enabled: boolean;
  position: 'right' | 'left';
  items: NavigatorItem[];
  style: NavigatorStyle;
}

interface FloatingNavigatorProps {
  config: NavigatorConfig;
  mode: "vertical" | "horizontal";
  currentSlide: number;
  onNavigate: (index: number) => void;
  sections?: string[]; // IDs of the sections in order
}

// Icon mapping
const iconMap: Record<string, typeof FaHome> = {
  FaHome,
  FaUser,
  FaBriefcase,
  FaCode,
  FaEnvelope,
  FaGamepad,
  FaLaptopCode,
  FaClock,
  FaChartBar,
  FaQuestionCircle,
  FaFlask,
  FaStar,
  FaBookOpen,
  FaQuoteRight,
  FaLayerGroup,
  FaBuilding,
  FaTags,
  FaGraduationCap,
  FaHistory,
  FaCheckCircle,
};

export default function FloatingNavigator({
  config,
  mode,
  currentSlide,
  onNavigate,
  sections = [],
  isMobile = false
}: FloatingNavigatorProps & { isMobile?: boolean }) {
  const [visibleSection, setVisibleSection] = useState('intro');
  const activeSection = mode === 'horizontal' ? sections[currentSlide] : visibleSection;
  const [isExpanded, setIsExpanded] = useState(false);

  // Scroll spy for Vertical Mode (and Mobile if vertical?)
  useEffect(() => {
    if (mode === 'horizontal' || !config?.enabled) return;

    const observerOptions = {
      root: null,
      rootMargin: '-50% 0px -50% 0px',
      threshold: 0,
    };

    const observerCallback = (entries: IntersectionObserverEntry[]) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          setVisibleSection(entry.target.id);
        }
      });
    };

    const observer = new IntersectionObserver(observerCallback, observerOptions);
    config.items.forEach((item) => {
      const element = document.getElementById(item.id);
      if (element) {
        observer.observe(element);
      }
    });

    return () => observer.disconnect();
  }, [config, mode]);

  function handleClick(event: React.MouseEvent<HTMLAnchorElement>, id: string) {
    const index = sections.indexOf(id);
    if (index < 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    onNavigate(index);
    setIsExpanded(false);
  }

  const handlePrev = () => {
    if (currentSlide > 0) onNavigate(currentSlide - 1);
  };

  const handleNext = () => {
    if (currentSlide < sections.length - 1) onNavigate(currentSlide + 1);
  };

  if (!config?.enabled || !config.items?.length) return null;

  // HIDE if on the 'ad-transition' / Showcase 3D slide
  if (sections[currentSlide] === 'ad-transition') {
    return null;
  }

  if (isMobile && mode === 'vertical') {
    return (
      <nav aria-label="Seções da página" className="border-t border-zinc-800 bg-zinc-950 px-5 py-8 text-white">
        <p className="mb-3 font-semibold">Seções da página</p>
        <ul className="grid grid-cols-2 gap-x-3 gap-y-1">
          {config.items.map(item => {
            const Icon = iconMap[item.icon] || FaHome;
            return (
              <li key={item.id}>
                <a href={item.href} onClick={event => handleClick(event, item.id)}
                  className="flex min-h-11 items-center gap-2 rounded px-1 text-sm text-zinc-200 hover:text-yellow-300 focus-visible:outline-2 focus-visible:outline-yellow-300">
                  <Icon aria-hidden="true" className="shrink-0 text-yellow-300" />
                  {item.label}
                </a>
              </li>
            );
          })}
        </ul>
      </nav>
    );
  }

  // Mobile Horizontal Mode (Special UI)
  if (isMobile && mode === 'horizontal') {
    const currentItem = config.items.find(item => item.id === activeSection) || config.items[0];
    const CurrentIcon = iconMap[currentItem.icon] || FaHome;

    return (
      <nav className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[200] flex flex-col items-center gap-4">

        {/* Expanded Menu (popup) */}
        {isExpanded && (
          <div className="bg-black/80 backdrop-blur-md rounded-2xl border border-white/10 p-4 mb-2 animate-in slide-in-from-bottom-5 fade-in duration-300">
            <ul className="grid grid-cols-4 gap-4">
              {config.items.map((item) => {
                const Icon = iconMap[item.icon] || FaHome;
                const isActive = activeSection === item.id;
                return (
                  <li key={item.id}>
                    <a
                      href={item.href}
                      onClick={(e) => handleClick(e, item.id)}
                      className={`flex flex-col items-center justify-center p-2 rounded-lg transition-all ${isActive ? 'text-white bg-white/10' : 'text-white/50 hover:text-white hover:bg-white/5'}`}
                    >
                      <Icon className="text-xl mb-1" />
                      <span className="text-[10px]">{item.label}</span>
                    </a>
                  </li>
                )
              })}
            </ul>
          </div>
        )}

        {/* Control Bar */}
        <div
          className="bg-black/80 backdrop-blur-md rounded-full border border-white/10 p-2 flex items-center gap-4 shadow-lg"
        >
          {/* Prev */}
          <button aria-label="Seção anterior" onClick={handlePrev} className="w-10 h-10 flex items-center justify-center rounded-full text-white/70 hover:text-white hover:bg-white/10">
            <svg className="w-5 h-5 rotate-180" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
          </button>

          {/* Current Indicator */}
          <div className="w-12 h-12 flex items-center justify-center rounded-full bg-white text-black font-bold">
            <CurrentIcon className="text-xl" />
          </div>

          {/* Next */}
          <button aria-label="Próxima seção" onClick={handleNext} className="w-10 h-10 flex items-center justify-center rounded-full text-white/70 hover:text-white hover:bg-white/10">
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
          </button>

          {/* Expand Trigger */}
          <button
            aria-label="Seções da página" aria-expanded={isExpanded}
            onClick={() => setIsExpanded(!isExpanded)}
            className={`w-10 h-10 flex items-center justify-center rounded-full border border-white/20 transition-all ${isExpanded ? 'bg-white text-black' : 'text-white/70 hover:text-white'}`}
          >
            <svg className={`w-5 h-5 transition-transform ${isExpanded ? 'rotate-180' : ''}`} viewBox="0 0 24 24" fill="none" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
        </div>
      </nav>
    );
  }

  // Desktop / Vertical Logic (Original)
  const verticalClass = config.position === 'right' ? 'right-6 top-1/2 -translate-y-1/2 flex-col' : 'left-6 top-1/2 -translate-y-1/2 flex-col';
  const horizontalClass = 'bottom-6 left-1/2 -translate-x-1/2 flex-row';
  const containerClass = mode === 'horizontal' ? horizontalClass : verticalClass;

  return (
    <nav
      aria-label="Seções da página"
      className={`fixed ${containerClass} z-[200] ${mode === 'vertical' ? 'max-[769px]:hidden' : ''}`}
    >
      <div
        className={`backdrop-blur-md rounded-full border border-white/5 shadow-md py-2 px-2 transition-all duration-300`}
        style={{
          backgroundColor: config.style.backgroundColor,
        }}
      >
        <ul className={`flex gap-2 ${mode === 'horizontal' ? 'flex-row' : 'flex-col'}`}>
          {config.items.map((item) => {
            const Icon = iconMap[item.icon] || FaHome;
            const isActive = activeSection === item.id;

            return (
              <li key={item.id}>
                <a
                  href={item.href}
                  onClick={(e) => handleClick(e, item.id)}
                  className="group relative flex items-center justify-center w-8 h-8 rounded-full transition-all duration-300 hover:scale-110 focus:outline-none focus:ring-0"
                  style={{
                    color: isActive ? config.style.activeColor : config.style.inactiveColor,
                  }}
                  title={item.label}
                >
                  <Icon className="text-sm transition-colors duration-300" />

                  {/* Tooltip */}
                  <span
                    className={`absolute ${mode === 'horizontal' ? 'bottom-full mb-2' : 'right-full mr-2'} px-2 py-0.5 rounded text-[10px] font-medium whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none`}
                    style={{
                      backgroundColor: config.style.backgroundColor,
                      color: config.style.activeColor,
                    }}
                  >
                    {item.label}
                  </span>

                  {/* Active indicator */}
                  {isActive && (
                    <span
                      className="absolute inset-0 rounded-full border animate-pulse"
                      style={{
                        borderColor: config.style.activeColor,
                      }}
                    />
                  )}
                </a>
              </li>
            );
          })}
        </ul>
      </div>
    </nav>
  );
}
