import Image from 'next/image';
import { cn } from '@/lib/utils';

// 🏋️ Images Coaching / Sport (optimisées WebP)
const SPORT_IMAGES = [
  { src: '/img/sabrina/sport/webp/IMG_9920_1_1.webp', alt: 'Coaching sportif personnalisé' },
  { src: '/img/sabrina/sport/webp/IMG_9956_1.webp', alt: 'Entraînement fitness' },
  { src: '/img/sabrina/sport/webp/IMG_9758.webp', alt: 'Remise en forme' },
  { src: '/img/sabrina/sport/webp/IMG_0469_1.webp', alt: 'Sport à domicile' },
  { src: '/img/sabrina/sport/webp/IMG_0393.webp', alt: 'Programme coaching' },
  { src: '/img/sabrina/sport/webp/IMG_9800_1.webp', alt: 'Préparation physique' },
];

// 💆 Images Massage / Bien-être (optimisées WebP)
const MASSAGE_IMAGES = [
  { src: '/img/sabrina/massage/webp/111111111.webp', alt: 'Massage bien-être' },
  { src: '/img/sabrina/massage/webp/756.webp', alt: 'Massage relaxant' },
  { src: '/img/sabrina/massage/webp/18.webp', alt: 'Soin massage' },
  { src: '/img/sabrina/massage/webp/112233.webp', alt: 'Massage à domicile' },
  { src: '/img/sabrina/massage/webp/8.webp', alt: 'Massage récupération' },
  { src: '/img/sabrina/massage/webp/s.webp', alt: 'Moment détente' },
];

// 📸 Images portrait Sabrina
const PORTRAIT_IMAGES = [
  { src: '/img/sabrina/sabrina-2.webp', alt: 'Sabrina coach sportif' },
  { src: '/img/sabrina/sabrina-3.webp', alt: 'Sabrina masseuse' },
  { src: '/img/sabrina/sabrina-4.webp', alt: 'Expertise bien-être' },
  { src: '/img/sabrina/sabrina-5.webp', alt: 'Passion sport et massage' },
];

// Rangée 1 : alternance portrait → sport → massage
const ROW1_IMAGES = [
  PORTRAIT_IMAGES[0], SPORT_IMAGES[0], MASSAGE_IMAGES[0],
  PORTRAIT_IMAGES[1], SPORT_IMAGES[1], MASSAGE_IMAGES[1],
  PORTRAIT_IMAGES[2], SPORT_IMAGES[2], MASSAGE_IMAGES[2],
  PORTRAIT_IMAGES[3], SPORT_IMAGES[3], MASSAGE_IMAGES[3],
];

// Rangée 2 : inversé pour variété visuelle
const ROW2_IMAGES = [
  MASSAGE_IMAGES[4], SPORT_IMAGES[4], PORTRAIT_IMAGES[0],
  MASSAGE_IMAGES[5], SPORT_IMAGES[5], PORTRAIT_IMAGES[1],
  MASSAGE_IMAGES[0], SPORT_IMAGES[0], PORTRAIT_IMAGES[2],
  MASSAGE_IMAGES[1], SPORT_IMAGES[1], PORTRAIT_IMAGES[3],
];

const SCROLL_CLASSES =
  'flex overflow-x-auto md:overflow-hidden snap-x snap-mandatory scroll-px-4 select-none [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden';

/**
 * Marquee photo.
 * - Desktop : défilement en animation CSS pure (compositeur GPU, zéro JS par frame).
 * - Mobile : pas d'animation continue (trop lourde sur certains téléphones) →
 *   simple défilement natif au swipe (scroll-snap), une seule copie des images,
 *   aucun calque `will-change` géant.
 * Remplace l'ancienne version framer-motion qui créait 24 listeners de scroll.
 */
export function PhotoMarquee() {
  const row1 = [...ROW1_IMAGES, ...ROW1_IMAGES];
  const row2 = [...ROW2_IMAGES, ...ROW2_IMAGES];

  return (
    <section className="py-24 overflow-hidden bg-white">
      <div className="container mx-auto px-4 mb-16">
        <h2 className="text-4xl md:text-6xl font-black text-slate-900 tracking-tighter">
          L&apos;expertise <br />
          <span className="">
            En Action
          </span>
        </h2>
      </div>

      <div className="flex flex-col gap-8">
        {/* Rangée 1 - défilement vers la gauche (desktop) / swipe (mobile) */}
        <div className={SCROLL_CLASSES} aria-hidden="true">
          <div className="flex flex-nowrap gap-4 px-4 md:gap-8 md:px-0 md:pr-8 md:will-change-transform marquee-track marquee-left">
            {row1.map((image, i) => (
              <div
                key={`r1-${i}`}
                className={cn(
                  'relative w-[240px] md:w-[400px] flex-shrink-0 aspect-[4/5] rounded-2xl overflow-hidden shadow-lg snap-center md:snap-align-none',
                  i >= ROW1_IMAGES.length && 'hidden md:block'
                )}
              >
                <Image
                  src={image.src}
                  alt={image.alt}
                  fill
                  loading="lazy"
                  decoding="async"
                  sizes="(max-width: 768px) 240px, 400px"
                  className="object-cover"
                />
              </div>
            ))}
          </div>
        </div>

        {/* Rangée 2 - défilement vers la droite (desktop) / swipe (mobile) */}
        <div className={SCROLL_CLASSES} aria-hidden="true">
          <div className="flex flex-nowrap gap-4 px-4 md:gap-8 md:px-0 md:pr-8 md:will-change-transform marquee-track marquee-right">
            {row2.map((image, i) => (
              <div
                key={`r2-${i}`}
                className={cn(
                  'relative w-[200px] md:w-[320px] flex-shrink-0 aspect-[1/1] rounded-2xl overflow-hidden shadow-lg snap-center md:snap-align-none',
                  i >= ROW2_IMAGES.length && 'hidden md:block'
                )}
              >
                <Image
                  src={image.src}
                  alt={image.alt}
                  fill
                  loading="lazy"
                  decoding="async"
                  sizes="(max-width: 768px) 200px, 320px"
                  className="object-cover"
                />
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
