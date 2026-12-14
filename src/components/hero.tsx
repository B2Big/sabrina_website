'use client';

import { motion } from 'framer-motion';
import { Button } from './ui/button';
import Link from 'next/link';
import { ArrowRight, Sparkles, Activity, ChevronLeft, ChevronRight } from 'lucide-react';
import Image from 'next/image';
import { useState, useEffect, useCallback, useRef } from 'react';

const HERO_IMAGES = [
  { src: '/img/sabrina/hero/webp/11.webp', alt: 'Sabrina en séance de coaching fitness personnalisé' },
  { src: '/img/sabrina/hero/webp/7.webp', alt: 'Massage bien-être relaxant et récupération' },
  { src: '/img/sabrina/hero/webp/IMG_0439.webp', alt: 'Coaching sportif personnalisé dans le Var' },
  { src: '/img/sabrina/hero/webp/IMG_0732.webp', alt: 'Séance de sport intense et bien-être' },
  { src: '/img/sabrina/hero/webp/IMG_9611.webp', alt: 'Moment de détente et soin du corps' },
];

const SLIDE_INTERVAL = 5000;

function HeroCarousel() {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const count = HERO_IMAGES.length;

  const onScroll = useCallback(() => {
    const el = scrollerRef.current;
    if (!el || el.clientWidth === 0) return;
    const idx = Math.min(count - 1, Math.round(el.scrollLeft / el.clientWidth));
    setActive(idx);
  }, [count]);

  const goTo = useCallback((i: number) => {
    const el = scrollerRef.current;
    if (!el) return;
    el.scrollTo({ left: i * el.clientWidth, behavior: 'smooth' });
  }, []);

  const nextSlide = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const idx = Math.min(count - 1, Math.round(el.scrollLeft / el.clientWidth));
    goTo((idx + 1) % count);
  }, [count, goTo]);

  const prevSlide = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const idx = Math.min(count - 1, Math.round(el.scrollLeft / el.clientWidth));
    goTo((idx - 1 + count) % count);
  }, [count, goTo]);

  // Défilement auto léger (scroll natif, sans re-render) — désactivé si mouvement réduit
  useEffect(() => {
    if (isPaused) return;
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const id = setInterval(nextSlide, SLIDE_INTERVAL);
    return () => clearInterval(id);
  }, [isPaused, nextSlide]);

  return (
    <div
      className="relative aspect-[4/5] rounded-2xl overflow-hidden"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onTouchStart={() => setIsPaused(true)}
      onTouchEnd={() => setTimeout(() => setIsPaused(false), 4000)}
    >
      <div
        ref={scrollerRef}
        onScroll={onScroll}
        className="flex h-full w-full overflow-x-auto snap-x snap-mandatory scroll-smooth [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
      >
        {HERO_IMAGES.map((img, i) => (
          <div key={img.src} className="relative h-full w-full flex-shrink-0 snap-center">
            <Image
              src={img.src}
              alt={img.alt}
              fill
              className="object-cover"
              priority={i === 0}
              loading={i === 0 ? 'eager' : 'lazy'}
              sizes="(max-width: 768px) 100vw, 40vw"
              quality={80}
            />
          </div>
        ))}
      </div>

      {/* Navigation flèches — desktop uniquement */}
      <button
        onClick={prevSlide}
        className="absolute left-3 top-1/2 -translate-y-1/2 z-10 w-10 h-10 rounded-full bg-black/30 hover:bg-black/50 backdrop-blur-sm flex items-center justify-center text-white transition-all opacity-0 md:opacity-100 focus:opacity-100"
        aria-label="Image précédente"
      >
        <ChevronLeft className="w-5 h-5" />
      </button>
      <button
        onClick={nextSlide}
        className="absolute right-3 top-1/2 -translate-y-1/2 z-10 w-10 h-10 rounded-full bg-black/30 hover:bg-black/50 backdrop-blur-sm flex items-center justify-center text-white transition-all opacity-0 md:opacity-100 focus:opacity-100"
        aria-label="Image suivante"
      >
        <ChevronRight className="w-5 h-5" />
      </button>

      {/* Indicateurs */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2 z-10">
        {HERO_IMAGES.map((_, i) => (
          <button
            key={i}
            onClick={() => goTo(i)}
            className={`h-2 rounded-full transition-all duration-300 ${
              i === active ? 'bg-white w-6' : 'bg-white/50 w-2 hover:bg-white/70'
            }`}
            aria-label={`Aller à l'image ${i + 1}`}
          />
        ))}
      </div>
    </div>
  );
}

export function Hero() {
  return (
    <header className="relative min-h-screen flex items-center justify-center overflow-hidden bg-minimal" itemScope itemType="https://schema.org/WPHeader">
      <div className="container relative z-10 px-4 md:px-8">
        <div className="flex flex-col lg:flex-row items-center gap-12 lg:gap-24">
          
          {/* Text Content */}
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8, ease: "easeOut" }}
            className="space-y-8 lg:w-3/5 text-center lg:text-left"
          >
            {/* Giant Outline Text Background - HIDDEN ON MOBILE */}
            <div className="hidden md:block absolute top-1/2 left-1/2 lg:left-1/4 -translate-x-1/2 -translate-y-1/2 w-full select-none pointer-events-none z-[-1]">
              <span className="text-[10rem] md:text-[18rem] font-black leading-none text-outline opacity-30 blur-sm block">
                ENERGY
              </span>
            </div>

            {/* Badge */}
            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.2 }}
              className="inline-flex items-center gap-3 px-6 py-2 rounded-full bg-white/80 border border-slate-200 shadow-lg backdrop-blur-md"
            >
              <span className="text-slate-800 font-bold text-sm tracking-wide uppercase">
                Sabrina • Coach & Praticienne
              </span>
            </motion.div>

            {/* Main Title - Visuel H1 mais sémantiquement H2 car H1 unique dans page.tsx */}
            <h2 className="text-6xl md:text-8xl lg:text-9xl font-black tracking-tighter text-slate-900 leading-[0.9]" itemProp="headline">
              <span className="block cursor-default">BOOST</span>
              <span className="block  italic">
                & Balance
              </span>
            </h2>

            <p className="text-xl md:text-2xl text-slate-600 font-medium leading-relaxed max-w-2xl" itemProp="description">
              Coaching fitness personnalisé et massages bien-être dans le Var (83). 
              L&apos;alliance parfaite entre l&apos;intensité du <span className="font-bold text-slate-900">sport</span> et la douceur du <span className="font-bold text-slate-900">soin</span>.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-6 pt-8">
              <Button variant="default" size="lg" className="h-16 px-10 text-xl rounded-2xl w-full sm:w-auto hover:scale-105 transition-transform shadow-xl shadow-slate-900/20" asChild>
                <Link href="#coaching">
                  <Activity className="mr-2 w-6 h-6" />
                  Training
                </Link>
              </Button>

              <Button variant="outline" size="lg" className="h-16 px-10 text-xl rounded-2xl w-full sm:w-auto hover:scale-105 transition-transform border-2 border-slate-300 text-slate-900 hover:bg-slate-100" asChild>
                <Link href="#massage">
                  <Sparkles className="mr-2 w-6 h-6" />
                  Self Care
                </Link>
              </Button>


            </div>
          </motion.div>

          {/* Image Content - Carrousel moderne */}
          <motion.div
            initial={{ opacity: 0, scale: 0.8, rotate: 5 }}
            animate={{ opacity: 1, scale: 1, rotate: 0 }}
            transition={{ duration: 1, delay: 0.4 }}
            className="lg:w-2/5 w-full max-w-md lg:max-w-none relative"
          >
            <div
              className="relative rounded-2xl"
              style={{
                maskImage: 'linear-gradient(to right, transparent 0%, black 2%, black 98%, transparent 100%), linear-gradient(to bottom, transparent 0%, black 2%, black 98%, transparent 100%)',
                WebkitMaskImage: 'linear-gradient(to right, transparent 0%, black 2%, black 98%, transparent 100%), linear-gradient(to bottom, transparent 0%, black 2%, black 98%, transparent 100%)',
                maskComposite: 'intersect',
                WebkitMaskComposite: 'source-in',
              }}
            >
              <HeroCarousel />
            </div>

            {/* Floating decoration */}
            <div className="absolute -bottom-6 -right-6 bg-slate-900 text-white p-6 rounded-3xl shadow-2xl z-20 hidden md:block animate-bounce">
              <span className="text-3xl font-black italic">Var (83)</span>
            </div>
          </motion.div>
        </div>
      </div>
      
      {/* Scroll Hint */}
      <motion.div 
        animate={{ y: [0, 10, 0] }}
        transition={{ repeat: Infinity, duration: 2 }}
        className="absolute bottom-10 left-1/2 -translate-x-1/2 text-slate-400"
      >
        <ArrowRight className="rotate-90 w-6 h-6" />
      </motion.div>
    </header>
  );
}

