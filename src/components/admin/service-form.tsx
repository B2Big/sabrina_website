'use client'

import { useState, useEffect, useRef } from 'react'
import { Button } from '@/components/ui/button'
import { ServiceFormData, uploadServiceImage } from '@/app/admin/actions'
import { Plus, X, Trash2 } from 'lucide-react'
import { formatServiceDuration } from '@/lib/duration'

const DURATION_OPTIONS = [
  { value: 30, label: '30 min' },
  { value: 45, label: '45 min' },
  { value: 60, label: '1h (60 min)' },
  { value: 75, label: '1h15 (75 min)' },
  { value: 90, label: '1h30 (90 min)' },
  { value: 120, label: '2h (120 min)' },
]

const SUBCATEGORY_OPTIONS = ['', 'Unité', 'Pack', 'Programme', 'Collectif', 'Cure']

const BOOKING_MODE_OPTIONS = [
  { value: 'slot', label: 'Créneau requis (paiement en ligne ou sur place)' },
  { value: 'slot_onsite', label: 'Créneau requis — paiement sur place uniquement' },
  { value: 'none', label: 'Sans créneau (non réservable en ligne)' },
]

// Mocking UI components if they don't exist in the project yet to avoid errors.
// Since I haven't checked for ui/input, ui/textarea, ui/switch, ui/label, I will use standard HTML elements styled with Tailwind 
// where I'm unsure, OR I'll create simple versions inline if needed.
// Based on file list, `button.tsx` exists. Others might not. I'll stick to standard Tailwind for form elements to be safe.

interface ServiceFormProps {
  initialData?: ServiceFormData | null
  onSubmit: (data: ServiceFormData) => void
  onCancel: () => void
  isLoading: boolean
}


// Redimensionne/compresse la photo côté téléphone avant l'envoi (max 1600px, JPEG ~0.5 Mo)
async function compressImageFile(file: File): Promise<File> {
  try {
    if (!file.type.startsWith('image/')) return file;
    const bitmap = await createImageBitmap(file);
    const MAX = 1600;
    const scale = Math.min(1, MAX / Math.max(bitmap.width, bitmap.height));
    if (scale === 1 && file.size < 900_000) {
      bitmap.close?.();
      return file;
    }
    const width = Math.round(bitmap.width * scale);
    const height = Math.round(bitmap.height * scale);
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      bitmap.close?.();
      return file;
    }
    ctx.drawImage(bitmap, 0, 0, width, height);
    bitmap.close?.();
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/jpeg', 0.82)
    );
    if (!blob) return file;
    return new File([blob], file.name.replace(/\.[^.]+$/, '') + '.jpg', { type: 'image/jpeg' });
  } catch {
    return file;
  }
}

export function ServiceForm({ initialData, onSubmit, onCancel, isLoading }: ServiceFormProps) {
  // Helper to strip " €" for the form display
  const cleanPrice = (price: string) => price.replace(/[^0-9.]/g, '');

  // Fonction pour créer le state initial
  const createInitialState = (data?: ServiceFormData | null): ServiceFormData => {
    if (!data) {
      return {
        title: '',
        category: 'Coaching',
        price: '',
        description: '',
        features: [],
        popular: false,
        bestValue: false,
        originalPrice: '',
        duration: '',
        durationMinutes: 60,
        subcategory: '',
        sessionsIncluded: 1,
        bookingMode: 'slot',
        image: '',
        objective: '',
        note: '',
        paymentLink: ''
      }
    }
    
    const hasOriginalPrice = data.originalPrice && data.originalPrice.trim() !== '' && data.originalPrice !== 'null' && data.originalPrice !== 'undefined'
    
    return {
      ...data,
      price: cleanPrice(data.price || ''),
      originalPrice: hasOriginalPrice ? cleanPrice(data.originalPrice || '') : ''
    }
  }

  const [formData, setFormData] = useState<ServiceFormData>(() => createInitialState(initialData))
  const [newFeature, setNewFeature] = useState('')
  const [uploadingImage, setUploadingImage] = useState(false)
  const [imageError, setImageError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Synchroniser le state quand initialData change
  useEffect(() => {
    setFormData(createInitialState(initialData))
  }, [initialData?.id])

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target
    if (name === 'durationMinutes' || name === 'sessionsIncluded') {
      const n = Number(value)
      setFormData(prev => {
        const next = { ...prev, [name]: Number.isFinite(n) ? n : prev[name as 'durationMinutes' | 'sessionsIncluded'] }
        // Recalcule automatiquement le texte d'affichage ("1h", "5 x 1h"...)
        return {
          ...next,
          duration: formatServiceDuration(next.durationMinutes, next.sessionsIncluded),
        }
      })
      return
    }
    setFormData(prev => ({ ...prev, [name]: value }))
  }

  const handleCheckboxChange = (name: string, checked: boolean) => {
    setFormData(prev => ({ ...prev, [name]: checked }))
  }

  const addFeature = () => {
    if (newFeature.trim()) {
      setFormData(prev => ({ ...prev, features: [...prev.features, newFeature.trim()] }))
      setNewFeature('')
    }
  }

  const removeFeature = (index: number) => {
    setFormData(prev => ({ ...prev, features: prev.features.filter((_, i) => i !== index) }))
  }

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setImageError(null)
    setUploadingImage(true)
    try {
      const optimized = await compressImageFile(file)
      if (optimized.size > 6 * 1024 * 1024) {
        setImageError('Photo trop lourde, choisis une autre image')
        return
      }
      const fd = new FormData()
      fd.append('file', optimized)
      const res = await uploadServiceImage(fd)
      if (res.success && res.url) {
        setFormData(prev => ({ ...prev, image: res.url }))
      } else {
        setImageError(res.error || "Envoi échoué")
      }
    } catch {
      setImageError("Erreur lors de l'envoi — vérifie ta connexion et réessaie")
    } finally {
      setUploadingImage(false)
      e.target.value = ''
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl flex flex-col">
        <div className="p-6 border-b border-slate-100 flex justify-between items-center sticky top-0 bg-white z-10">
          <h2 className="text-xl font-bold text-slate-900">
            {initialData ? 'Modifier le Service' : 'Nouveau Service'}
          </h2>
          <button onClick={onCancel} className="text-slate-400 hover:text-slate-600">
            <X size={24} />
          </button>
        </div>

        <div className="p-6 space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-700">Titre</label>
              <input
                name="title"
                value={formData.title}
                onChange={handleChange}
                className="w-full p-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-slate-900/10 outline-none"
                placeholder="Ex: Coaching 1-to-1"
                required
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-700">Catégorie</label>
              <select
                name="category"
                value={formData.category}
                onChange={handleChange}
                className="w-full p-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-slate-900/10 outline-none bg-white"
              >
                <option value="Coaching">Coaching</option>
                <option value="Massages">Massages</option>
                <option value="Cures">Cures</option>
              </select>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-700">Description</label>
            <textarea
              name="description"
              value={formData.description}
              onChange={handleChange}
              rows={3}
              className="w-full p-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-slate-900/10 outline-none"
              placeholder="Description courte du service..."
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-700">Prix (en €)</label>
              <div className="relative">
                <input
                  name="price"
                  type="number"
                  value={formData.price}
                  onChange={handleChange}
                  className="w-full p-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-slate-900/10 outline-none pr-8"
                  placeholder="50"
                  required
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 font-medium">€</span>
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-700">Prix Barré (Optionnel)</label>
              <div className="relative flex gap-2">
                <div className="relative flex-1">
                  <input
                    name="originalPrice"
                    type="number"
                    value={formData.originalPrice || ''}
                    onChange={handleChange}
                    className="w-full p-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-slate-900/10 outline-none pr-8"
                    placeholder="montant barré"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 font-medium">€</span>
                </div>
                {formData.originalPrice ? (
                  <button
                    type="button"
                    onClick={() => setFormData(prev => ({ ...prev, originalPrice: '' }))}
                    className="px-3 py-2 bg-rose-500 text-white hover:bg-rose-600 border border-rose-500 hover:border-rose-600 rounded-lg transition-all flex items-center justify-center shadow-md font-bold"
                    title="Supprimer le prix barré"
                    style={{ minWidth: '44px' }}
                  >
                    <X size={18} strokeWidth={3} />
                  </button>
                ) : null}
              </div>
              <p className="text-xs text-slate-400">Laissez vide ou cliquez sur ✕ pour supprimer le prix barré</p>
            </div>
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-700">Durée d&apos;une séance</label>
              <select
                name="durationMinutes"
                value={formData.durationMinutes}
                onChange={handleChange}
                className="w-full p-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-slate-900/10 outline-none bg-white"
              >
                {!DURATION_OPTIONS.some(o => o.value === formData.durationMinutes) && (
                  <option value={formData.durationMinutes}>{formData.durationMinutes} min</option>
                )}
                {DURATION_OPTIONS.map(o => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-700">Format</label>
              <select
                name="subcategory"
                value={formData.subcategory || ''}
                onChange={handleChange}
                className="w-full p-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-slate-900/10 outline-none bg-white"
              >
                {SUBCATEGORY_OPTIONS.map(o => (
                  <option key={o} value={o}>{o || 'Non classé'}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-700">Séances incluses</label>
              <input
                name="sessionsIncluded"
                type="number"
                min={1}
                max={100}
                inputMode="numeric"
                value={formData.sessionsIncluded}
                onChange={handleChange}
                className="w-full p-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-slate-900/10 outline-none"
                placeholder="1"
              />
              <p className="text-xs text-slate-400">1 = séance simple, 5/10/20 pour un pack</p>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-700">Durée affichée</label>
              <input
                name="duration"
                value={formData.duration || ''}
                onChange={handleChange}
                className="w-full p-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-slate-900/10 outline-none"
                placeholder="Auto (ex: 1h, 5 x 1h)"
              />
              <p className="text-xs text-slate-400">Générée automatiquement, modifiable</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-700">Mode de réservation</label>
              <select
                name="bookingMode"
                value={formData.bookingMode}
                onChange={handleChange}
                className="w-full p-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-slate-900/10 outline-none bg-white"
              >
                {BOOKING_MODE_OPTIONS.map(o => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-700">Objectif</label>
              <input
                name="objective"
                value={formData.objective || ''}
                onChange={handleChange}
                className="w-full p-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-slate-900/10 outline-none"
                placeholder="Ex: Détente"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-700">Photo de la prestation</label>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={handleImageUpload}
            />
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploadingImage}
                className="min-h-[44px] px-4 rounded-lg bg-slate-900 text-white text-sm font-bold hover:bg-slate-800 disabled:opacity-50"
              >
                {uploadingImage ? 'Envoi en cours...' : formData.image ? 'Changer la photo' : 'Choisir une photo'}
              </button>
              {formData.image && !uploadingImage && (
                <button
                  type="button"
                  onClick={() => setFormData(prev => ({ ...prev, image: '' }))}
                  className="min-h-[44px] px-4 rounded-lg border border-slate-200 text-slate-500 text-sm font-bold hover:bg-slate-50"
                >
                  Retirer
                </button>
              )}
            </div>
            {imageError && (
              <p className="text-xs text-red-600 font-bold">{imageError}</p>
            )}
            {formData.image && (
              <img
                src={formData.image}
                alt="Aperçu"
                className="w-full h-40 object-cover rounded-lg border border-slate-200"
              />
            )}
            <input
              name="image"
              value={formData.image || ''}
              onChange={handleChange}
              className="w-full p-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-slate-900/10 outline-none text-xs text-slate-500"
              placeholder="ou chemin/URL d'une image"
            />
            <p className="text-xs text-slate-400">Depuis ton téléphone, choisis une photo (JPG/PNG, max 5 Mo). Elle s&apos;affiche automatiquement sur la carte du site.</p>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-700">Lien de Paiement (Stripe URL)</label>
            <input
              name="paymentLink"
              value={formData.paymentLink || ''}
              onChange={handleChange}
              className="w-full p-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-slate-900/10 outline-none text-blue-600 underline-offset-2"
              placeholder="https://buy.stripe.com/..."
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-700">Caractéristiques (Liste ✅)</label>
            <div className="flex gap-2">
              <input
                value={newFeature}
                onChange={(e) => setNewFeature(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addFeature())}
                className="flex-1 p-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-slate-900/10 outline-none"
                placeholder="Ajouter une caractéristique..."
              />
              <button
                type="button"
                onClick={addFeature}
                className="bg-slate-100 hover:bg-slate-200 text-slate-900 p-2 rounded-lg"
              >
                <Plus size={20} />
              </button>
            </div>
            <div className="flex flex-wrap gap-2 mt-2">
              {formData.features.map((feature, i) => (
                <span key={i} className="bg-slate-50 text-slate-700 px-3 py-1 rounded-full text-sm border border-slate-200 flex items-center gap-2">
                  {feature}
                  <button onClick={() => removeFeature(i)} className="hover:text-red-500">
                    <X size={14} />
                  </button>
                </span>
              ))}
            </div>
          </div>
          
           <div className="space-y-2">
              <label className="text-sm font-medium text-slate-700">Note Spéciale (bulle jaune)</label>
              <input
                name="note"
                value={formData.note || ''}
                onChange={handleChange}
                className="w-full p-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-slate-900/10 outline-none"
                placeholder="Ex: Min. 5 personnes"
              />
            </div>

          <div className="flex gap-6 pt-2">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.popular}
                onChange={(e) => handleCheckboxChange('popular', e.target.checked)}
                className="w-4 h-4 rounded border-slate-300 text-slate-900 focus:ring-slate-900"
              />
              <span className="text-sm font-medium text-slate-700">Populaire</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.bestValue}
                onChange={(e) => handleCheckboxChange('bestValue', e.target.checked)}
                className="w-4 h-4 rounded border-slate-300 text-slate-900 focus:ring-slate-900"
              />
              <span className="text-sm font-medium text-slate-700">Meilleur Rapport Qualité/Prix</span>
            </label>
          </div>
        </div>

        <div className="p-6 border-t border-slate-100 flex justify-end gap-3 sticky bottom-0 bg-white rounded-b-2xl">
          <Button variant="outline" onClick={onCancel} className="rounded-xl">
            Annuler
          </Button>
          <Button 
            onClick={() => {
                // Ensure prices have € symbol
                const finalData = { ...formData };
                if (finalData.price && !finalData.price.includes('€')) {
                    finalData.price = `${finalData.price.trim()} €`;
                }
                // Si le prix barré est vide, on envoie null pour le supprimer
                // Sinon on ajoute le symbole € si nécessaire
                if (finalData.originalPrice && !finalData.originalPrice.includes('€')) {
                    finalData.originalPrice = `${finalData.originalPrice.trim()} €`;
                } else if (!finalData.originalPrice) {
                    finalData.originalPrice = null as any;
                }
                onSubmit(finalData);
            }} 
            disabled={isLoading}
            className="bg-slate-900 text-white rounded-xl font-bold hover:bg-slate-800"
          >
            {isLoading ? 'Sauvegarde...' : 'Enregistrer'}
          </Button>
        </div>
      </div>
    </div>
  )
}
