'use client';

import { useCart } from '@/context/cart-context';
import { ShoppingBag, ArrowRight, X, Trash2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useState } from 'react';

export function FloatingCart() {
  const { items, total, removeFromCart } = useCart();
  const [open, setOpen] = useState(false);

  const handleCheckout = () => {
    setOpen(false);
    // Scroll vers le formulaire de contact
    const contactSection = document.getElementById('contact');
    if (contactSection) {
      contactSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
      contactSection.classList.add('ring-4', 'ring-blue-500/30', 'ring-offset-4');
      setTimeout(() => {
        contactSection.classList.remove('ring-4', 'ring-blue-500/30', 'ring-offset-4');
      }, 2000);
    }
  };

  return (
    <AnimatePresence>
      {items.length > 0 && (
        <motion.div
          initial={{ y: 100, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 100, opacity: 0 }}
          className="fixed bottom-[90px] md:bottom-8 left-4 right-4 z-[60] md:left-auto md:right-8 md:w-[340px]"
        >
          {/* Contenu du panier */}
          <AnimatePresence>
            {open && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 10 }}
                className="mb-2 bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden"
              >
                <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                  <span className="text-sm font-black text-slate-900">Mon panier ({items.length})</span>
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    className="w-8 h-8 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center"
                    aria-label="Fermer le panier"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="max-h-[45vh] overflow-y-auto divide-y divide-slate-100">
                  {items.map((item) => (
                    <div key={item.id} className="flex items-center justify-between gap-3 px-4 py-2.5">
                      <span className="text-sm font-bold text-slate-800 leading-tight">{item.title}</span>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-sm font-black text-slate-900">{item.price}</span>
                        <button
                          type="button"
                          onClick={() => removeFromCart(item.id)}
                          className="text-slate-400 hover:text-red-500 p-1"
                          aria-label={`Retirer ${item.title}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="px-4 py-3 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-xs font-black uppercase tracking-wider text-slate-500">Total</span>
                  <span className="text-lg font-black text-slate-900">{total} €</span>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <button
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            className="w-full flex items-center justify-between bg-slate-900 text-white p-4 rounded-2xl shadow-2xl shadow-slate-900/30 hover:scale-[1.02] transition-transform group cursor-pointer"
          >
            <div className="flex items-center gap-4 pr-6">
              <div className="relative">
                <ShoppingBag className="w-6 h-6" />
                <span className="absolute -top-2 -right-2 bg-red-500 text-white text-[10px] font-bold w-5 h-5 flex items-center justify-center rounded-full border-2 border-slate-900">
                  {items.reduce((acc, i) => acc + i.quantity, 0)}
                </span>
              </div>
              <div className="flex flex-col text-left">
                <span className="text-sm font-medium text-slate-300">Ma Sélection</span>
                <span className="text-lg font-black leading-none">{total} €</span>
              </div>
            </div>
            <div className="flex items-center gap-2 bg-white/10 px-4 py-2 rounded-xl text-sm font-bold group-hover:bg-white/20 transition-colors">
              {open ? 'Fermer' : 'Voir'} <ArrowRight className={`w-4 h-4 transition-transform ${open ? 'rotate-180' : ''}`} />
            </div>
          </button>

          {open && (
            <button
              type="button"
              onClick={handleCheckout}
              className="mt-2 w-full flex items-center justify-center gap-2 min-h-[48px] rounded-2xl bg-white text-slate-900 font-black text-sm shadow-xl border-2 border-slate-200 hover:bg-slate-50"
            >
              Continuer vers la réservation
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
