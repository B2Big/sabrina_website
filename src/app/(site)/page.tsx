import { Hero } from "@/components/hero";
import { ServiceCard } from "@/components/service-card";
import { ContactForm } from "@/components/contact-form";
import { Marquee } from "@/components/ui/marquee";
import { ParallaxBackground } from "@/components/parallax-background";
import { AbstractShape } from "@/components/ui/abstract-shape";
import { SmoothScroller } from "@/components/ui/smooth-scroller";
import { CustomCursor } from "@/components/ui/cursor";
import { PhotoMarquee } from "@/components/photo-marquee";
import { AboutSection } from "@/components/about-section";
import { Service } from "@/data/content";
import { FloatingCart } from "@/components/ui/floating-cart";
import { getAllServices, getActivePromotions } from "@/lib/db-services";
import { parsePriceToNumber, applyPromotionDiscount } from "@/lib/pricing";
import { PromoBanner } from "@/components/promo-banner";
import { WhyChoose } from "@/components/sections/why-choose";
import { StatsSection } from "@/components/sections/stats-section";
import { CoachingProcess } from "@/components/sections/coaching-process";
import { MassageAmbiance } from "@/components/sections/massage-ambiance";
import { TestimonialsV2 } from "@/components/sections/testimonials-v2";
import { FaqVisual } from "@/components/sections/faq-visual";
import { MapPin } from "lucide-react";

export default async function Home() {
  const [dbServices, promotions] = await Promise.all([
    getAllServices(),
    getActivePromotions()
  ]);

  let services: Service[] = [];

  if (dbServices && dbServices.length > 0) {
      services = dbServices.map(s => {
          // 1. Vérifier la promo active pour ce service (logique partagée avec le checkout)
          const basePrice = parsePriceToNumber(s.price);
          const discountedPrice = applyPromotionDiscount(basePrice, promotions, s.id);

          const hasDiscount = discountedPrice < basePrice;

          return {
            ...s,
            price: hasDiscount ? `${discountedPrice} €` : s.price,
            originalPrice: hasDiscount ? s.price : s.originalPrice,
            bestValue: hasDiscount ? true : s.bestValue,
            category: s.category as any,
            features: s.features || [],
            paymentLink: s.paymentLink || undefined,
            note: s.note || undefined,
            duration: s.duration || undefined,
            objective: s.objective || undefined,
          };
      }) as Service[];
  }

  // Dernière prestation ajoutée par catégorie (badge « Nouveauté »)
  const newestId = (arr: typeof dbServices) =>
    arr.slice().sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())[0]?.id;
  const latestCoachingId = newestId(dbServices.filter((s) => s.category === "Coaching"));
  const latestSoinId = newestId(
    dbServices.filter((s) => s.category === "Massages" || s.category === "Cures")
  );

  const coachingServices = services
    .filter((s) => s.category === "Coaching")
    .sort((a, b) => parsePriceToNumber(a.price) - parsePriceToNumber(b.price));
  const massageServices = services
    .filter((s) => s.category === "Massages" || s.category === "Cures")
    .sort((a, b) => parsePriceToNumber(a.price) - parsePriceToNumber(b.price));

  return (
    <div className="relative min-h-screen font-sans overflow-x-hidden text-slate-900 selection:bg-training/30 lg:cursor-none" role="main" itemScope itemType="https://schema.org/WebPage">
      {/* H1 SEO - caché visuellement mais présent pour les bots */}
      <h1 className="sr-only absolute top-0 left-0 w-px h-px overflow-hidden" itemProp="name">
        Sab-Fit Coaching Fitness & Massage dans le Var (83) - Domicile et Cabinet
      </h1>
      
      {/* 0. PANIC SELL BANNER */}
      <PromoBanner promotions={promotions} />

      {/* UX ENHANCEMENTS */}
      <SmoothScroller />
      <CustomCursor />

      {/* 1. GLOBAL PARALLAX BACKGROUND */}
      <ParallaxBackground />

      {/* Content z-index 10 to stay above background */}
      <div className="relative z-10">
        <Hero />
        <FloatingCart />

        {/* Marquee Separator */}
        <Marquee 
          items={["PERFORMANCE", "RÉCUPÉRATION", "BIEN-ÊTRE", "ÉQUILIBRE", "FORCE", "SÉRÉNITÉ"]} 
          speed={30}
        />

        <div className="bg-night">
          {/* WHY CHOOSE SECTION */}
          <WhyChoose />

          {/* STATS SECTION */}
          <StatsSection />
        </div>

        {/* ABOUT SECTION - E-E-A-T Signal */}
        <AboutSection />

        {/* Services Section - Coaching */}
        <section id="coaching" className="py-20 relative bg-coaching-dark rounded-t-[50%_2.5rem] -mt-12 z-10 overflow-hidden" itemScope itemType="https://schema.org/Service">
          <meta itemProp="serviceType" content="Coaching Sportif" />
          <div className="container relative mx-auto px-4 md:px-8">
            
            {/* Header avec Forme Abstraite 3D */}
            <header className="flex flex-col lg:flex-row items-center justify-between mb-20 gap-12">
              <div className="space-y-6 lg:w-1/2 relative">
                <span className="inline-block px-4 py-1.5 rounded-full bg-training text-white font-bold text-xs uppercase tracking-widest shadow-lg shadow-training/30">
                  Performance
                </span>
                <h2 className="text-6xl md:text-8xl font-black text-white tracking-tighter leading-[0.9]" itemProp="name">
                  Coaching <br/>
                  <span className="">
                    Fitness Sur Mesure
                  </span>
                </h2>
                <p className="text-slate-200 text-lg font-medium leading-relaxed max-w-md backdrop-blur-sm bg-white/10 p-4 rounded-xl border border-white/20" itemProp="description">
                  Programmes de coaching sportif personnalisés dans le Var. 
                  <span className="block mt-2 font-bold text-white">
                    Perte de poids, remise en forme, préparation physique.
                  </span>
                </p>
              </div>

              {/* Forme Abstraite Training */}
              <div className="lg:w-1/2 w-full flex justify-center">
                <AbstractShape type="training" />
              </div>
            </header>

            {/* COACHING PROCESS */}
            <CoachingProcess />

            <article className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 md:gap-8 lg:gap-10 relative z-10">
              {coachingServices.map((service, index) => (
                <ServiceCard key={service.id} service={service} index={index} isNew={service.id === latestCoachingId} />
              ))}
            </article>
          </div>
        </section>

        {/* Photo Gallery Marquee */}
        <PhotoMarquee />

        {/* Services Section - Massage */}
        <section id="massage" className="py-20 relative bg-soin-pearl rounded-t-[50%_2.5rem] -mt-12 z-10 overflow-hidden" itemScope itemType="https://schema.org/Service">
          <meta itemProp="serviceType" content="Massage Bien-être" />
          <div className="container relative mx-auto px-4 md:px-8">
            
            {/* Header avec Forme Abstraite Care */}
            <header className="flex flex-col lg:flex-row-reverse items-center justify-between mb-20 gap-12">
               <div className="space-y-6 lg:w-1/2 text-center lg:text-right relative">
                <span className="inline-block px-4 py-1.5 rounded-full bg-care text-white font-bold text-xs uppercase tracking-widest shadow-lg shadow-care/30">
                  Self Care · Réservé aux femmes
                </span>
                <h2 className="text-5xl sm:text-6xl md:text-7xl lg:text-8xl font-script font-bold text-slate-900 leading-[0.95]" itemProp="name">
                  Massage & <br/>
                  <span className="">
                    Récupération Sportive
                  </span>
                </h2>
                <p className="text-slate-600 text-base md:text-lg font-medium leading-relaxed max-w-md mx-auto lg:ml-auto lg:mr-0 backdrop-blur-sm bg-white/30 p-4 rounded-xl border border-white/40" itemProp="description">
                  Massages bien-être à domicile dans le Var (83), réservés aux femmes. 
                  <span className="block mt-2 font-bold text-slate-900">
                    Madérothérapie, drainage lymphatique, massage sportif.
                  </span>
                </p>
              </div>

              {/* Forme Abstraite Care */}
              <div className="lg:w-1/2 w-full flex justify-center">
                <AbstractShape type="care" />
              </div>
            </header>

            {/* MASSAGE AMBIANCE */}
            <MassageAmbiance />

            <article className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 md:gap-8 lg:gap-10 relative z-10">
              {massageServices.map((service, index) => (
                <ServiceCard key={service.id} service={service} index={index} isNew={service.id === latestSoinId} />
              ))}
            </article>
          </div>
        </section>

        {/* SOCIAL PROOF (TestimonialsV2) */}
        <div className="bg-minimal rounded-t-[50%_2.5rem] -mt-12 relative z-10 overflow-hidden">
          <TestimonialsV2 />

          {/* FAQ VISUAL SECTION */}
          <FaqVisual />
        </div>

        {/* Contact Section - WITH SCARCITY */}
        <section id="contact" className="py-24 relative overflow-hidden bg-night rounded-t-[50%_2.5rem] -mt-12 z-10" itemScope itemType="https://schema.org/ContactPoint">
          <meta itemProp="contactType" content="Réservation Coaching et Massage" />
          <meta itemProp="areaServed" content="Var, Provence-Alpes-Côte d'Azur" />
          <meta itemProp="availableLanguage" content="French" />
          <div className="container relative mx-auto px-0 md:px-8">
            <div className="bg-white/[0.06] backdrop-blur-md rounded-none md:rounded-3xl md:p-16 border-0 md:border border-white/10 shadow-2xl relative overflow-hidden text-white">
              
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-0 lg:gap-16 relative z-10">
                <div className="space-y-10 flex flex-col justify-center px-4 md:px-0 py-8 md:py-0">
                  <div>
                    <h2 className="text-5xl md:text-7xl font-black tracking-tight mb-6">
                      Let&apos;s <span className="">Start</span>.
                    </h2>
                    <p className="text-slate-400 text-xl leading-relaxed max-w-md">
                      Prêt(e) à changer ? N&apos;attendez plus, les créneaux partent vite.
                    </p>
                  </div>

                  <div className="flex flex-col gap-6">
                     <div className="flex items-center gap-6 p-4 rounded-2xl bg-white/5 hover:bg-white/10 transition-colors border border-white/5 cursor-hover">
                        <div className="h-12 w-12 rounded-full bg-training flex items-center justify-center">
                          <MapPin className="w-6 h-6 text-white" />
                        </div>
                        <div>
                          <h4 className="font-bold text-lg">Zone Var (83)</h4>
                          <p className="text-slate-400 text-sm">Domicile ou Cabinet</p>
                        </div>
                     </div>
                  </div>
                </div>

                <div className="bg-white rounded-t-3xl md:rounded-3xl p-5 md:p-8 text-slate-900 shadow-xl">
                  <h3 className="text-2xl font-black mb-6">Réservation</h3>
                  <ContactForm />
                </div>
              </div>
            </div>
          </div>
        </section>

      </div>
    </div>
  );
}