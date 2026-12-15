'use client';

import React, { createContext, useContext, useState, useCallback, useMemo, useRef, useEffect } from 'react';
import { toast } from 'sonner';
import { type Service } from '@/data/content';

type CartItem = Service & { quantity: number };

interface CartContextType {
  items: CartItem[];
  addToCart: (service: Service) => void;
  removeFromCart: (serviceId: string) => void;
  clearCart: () => void;
  total: number;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

// Parse price safely - handles "70 €" format
function parsePrice(price: string): number {
  if (!price || typeof price !== 'string') return 0;
  const numeric = price.replace(/[^0-9.]/g, '');
  const parsed = parseFloat(numeric);
  return isNaN(parsed) ? 0 : parsed;
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  // Panier vide à chaque chargement de page (pas de persistance)
  const [items, setItems] = useState<CartItem[]>([]);
  const itemsRef = useRef<CartItem[]>([]);
  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  const addToCart = useCallback((service: Service) => {
    const already = itemsRef.current.some((i) => i.id === service.id);
    // Alerte réglementaire : les soins à domicile sont réservés aux femmes.
    if (!already && service.category !== 'Coaching') {
      toast.warning(
        'Les soins (massages) sont exclusivement réservés aux femmes (le coaching reste ouvert à toutes et à tous).',
        { duration: 7000 }
      );
    }
    // Réservation = 1 séance par prestation : on n'incrémente pas la quantité
    // (sinon on facturerait N séances pour un seul créneau réservé).
    setItems((prev) =>
      prev.some((i) => i.id === service.id) ? prev : [...prev, { ...service, quantity: 1 }]
    );
  }, []);

  const removeFromCart = useCallback((serviceId: string) => {
    setItems((prev) => prev.filter((i) => i.id !== serviceId));
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  // Calculate total price (parsing "70 €" -> 70)
  const total = useMemo(
    () => items.reduce((sum, item) => sum + parsePrice(item.price) * item.quantity, 0),
    [items]
  );

  // 🔥 Value mémoïsée : évite le re-render de TOUTE la page (12 ServiceCard + FloatingCart + formulaire)
  // à chaque changement du panier — seuls les consommateurs de useCart re-rendent.
  const value = useMemo(
    () => ({ items, addToCart, removeFromCart, clearCart, total }),
    [items, total, addToCart, removeFromCart, clearCart]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (context === undefined) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
}
