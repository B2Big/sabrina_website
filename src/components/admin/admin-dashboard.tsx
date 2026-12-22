'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Plus, Pencil, Trash2, ArrowLeft, LogOut, Shield, History, ArrowUp, ArrowDown, Save, CalendarDays } from 'lucide-react'
import Link from 'next/link'
import { ServiceFormData, upsertService, deleteService, reorderServices } from '@/app/admin/actions'
import { logoutAction } from '@/app/login/actions'
import { ServiceForm } from '@/components/admin/service-form'
import { PromoList } from '@/components/admin/promo-list'
import { NewsletterList } from '@/components/admin/newsletter-list'
import { AuditLogPanel } from '@/components/admin/audit-log'
import { BookingManager } from '@/components/admin/booking-manager'
import { useRouter } from 'next/navigation'
import { cn } from '@/lib/utils'
import { ThemeToggle } from '@/components/theme-toggle'

interface AdminDashboardProps {
  services: any[]
  promotions: any[]
  newsletterSubscribers?: any[]
  newsletterStats?: any
}

export function AdminDashboard({ services, promotions, newsletterSubscribers, newsletterStats }: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<'services' | 'promotions' | 'newsletter' | 'bookings' | 'audit'>('services')
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editingService, setEditingService] = useState<ServiceFormData | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [localServices, setLocalServices] = useState(services)
  const [hasOrderChanged, setHasOrderChanged] = useState(false)
  const router = useRouter()

  // Synchroniser localServices quand services change
  useEffect(() => {
    setLocalServices(services)
  }, [services])

  const handleSignOut = async () => {
    console.log('Client: handleSignOut clicked');
    // Utiliser logoutAction qui logue l'audit
    await logoutAction()
    console.log('Client: signOut action completed, redirecting...');
    window.location.href = '/login?reason=logout' // Force full reload
  }

  const handleCreate = () => {
    setEditingService(null)
    setIsFormOpen(true)
  }

  const handleEdit = (service: any) => {
    // Transformer les données Prisma en ServiceFormData
    const formData: ServiceFormData = {
      id: service.id,
      title: service.title,
      category: service.category,
      price: service.price,
      originalPrice: service.originalPrice || '',
      description: service.description,
      duration: service.duration || '',
      durationMinutes: service.durationMinutes ?? 60,
      subcategory: service.subcategory || '',
      sessionsIncluded: service.sessionsIncluded ?? 1,
      bookingMode: service.bookingMode || 'slot',
      image: service.image || '',
      objective: service.objective || '',
      popular: service.popular,
      bestValue: service.bestValue,
      note: service.note || '',
      features: service.features || [],
      paymentLink: service.paymentLink || ''
    }
    setEditingService(formData)
    setIsFormOpen(true)
  }

  const handleDelete = async (id: string) => {
    if (confirm('Êtes-vous sûr de vouloir supprimer ce service ?')) {
      await deleteService(id)
    }
  }

  const handleSubmit = async (data: ServiceFormData) => {
    setIsLoading(true)
    const res = await upsertService(data)
    setIsLoading(false)
    if (res.success) {
      setIsFormOpen(false)
    } else {
      alert(res.error)
    }
  }

  // Réordonner les services
  const moveService = (index: number, direction: 'up' | 'down') => {
    const newIndex = direction === 'up' ? index - 1 : index + 1
    if (newIndex < 0 || newIndex >= localServices.length) return

    const newServices = [...localServices]
    const [movedService] = newServices.splice(index, 1)
    newServices.splice(newIndex, 0, movedService)
    
    setLocalServices(newServices)
    setHasOrderChanged(true)
  }

  const saveOrder = async () => {
    setIsLoading(true)
    const orderedIds = localServices.map(s => s.id)
    const res = await reorderServices(orderedIds)
    setIsLoading(false)
    
    if (res.success) {
      setHasOrderChanged(false)
    } else {
      alert(res.error)
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header amélioré avec badge sécurité */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <div className="flex items-center gap-4 mb-2">
                <Link href="/" className="text-slate-400 hover:text-slate-600 flex items-center gap-2 font-medium transition-colors">
                <ArrowLeft size={16} /> Retour au site
                </Link>
            </div>
            <div className="flex items-center gap-3">
              <h1 className="text-3xl font-black text-slate-900">Dashboard Admin</h1>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-green-100 text-green-700 text-xs font-bold rounded-full">
                <Shield className="w-3 h-3" />
                SECURE
              </span>
            </div>
          </div>
          
          {/* Actions : thème + déconnexion */}
          <div className="flex items-center gap-2">
            <ThemeToggle variant="panel" />
            <button 
              onClick={handleSignOut} 
              className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 text-slate-600 hover:text-red-600 hover:border-red-200 hover:bg-red-50 rounded-xl font-medium text-sm transition-all shadow-sm"
            >
              <LogOut size={16} /> Déconnexion
            </button>
          </div>
        </div>

        {/* Tabs avec onglet Audit */}
        <div className="flex gap-2 mb-8 bg-white p-1.5 rounded-2xl w-fit border border-slate-200 shadow-sm backdrop-blur-xl">
            <button
                onClick={() => setActiveTab('services')}
                className={cn(
                    "px-6 py-2.5 rounded-xl font-bold text-sm transition-all duration-300",
                    activeTab === 'services' ? "bg-blue-500 text-white shadow-lg shadow-blue-200" : "text-slate-500 hover:text-blue-500 hover:bg-blue-50"
                )}
            >
                Services
            </button>
            <button
                onClick={() => setActiveTab('promotions')}
                className={cn(
                    "px-6 py-2.5 rounded-xl font-bold text-sm transition-all duration-300",
                    activeTab === 'promotions' ? "bg-rose-400 text-white shadow-lg shadow-rose-200" : "text-slate-500 hover:text-rose-400 hover:bg-rose-50"
                )}
            >
                Promotions
            </button>
            <button
                onClick={() => setActiveTab('newsletter')}
                className={cn(
                    "px-6 py-2.5 rounded-xl font-bold text-sm transition-all duration-300",
                    activeTab === 'newsletter' ? "bg-purple-500 text-white shadow-lg shadow-purple-200" : "text-slate-500 hover:text-purple-500 hover:bg-purple-50"
                )}
            >
                Newsletter
            </button>
            <button
                onClick={() => setActiveTab('bookings')}
                className={cn(
                    "px-6 py-2.5 rounded-xl font-bold text-sm transition-all duration-300 flex items-center gap-2",
                    activeTab === 'bookings' ? "bg-emerald-500 text-white shadow-lg shadow-emerald-200" : "text-slate-500 hover:text-emerald-500 hover:bg-emerald-50"
                )}
            >
                <CalendarDays className="w-4 h-4" />
                Réservations
            </button>
            <button
                onClick={() => setActiveTab('audit')}
                className={cn(
                    "px-6 py-2.5 rounded-xl font-bold text-sm transition-all duration-300 flex items-center gap-2",
                    activeTab === 'audit' ? "bg-slate-800 text-white shadow-lg shadow-slate-200" : "text-slate-500 hover:text-slate-700 hover:bg-slate-100"
                )}
            >
                <History className="w-4 h-4" />
                Audit
            </button>
        </div>

        {/* Content */}
        {activeTab === 'bookings' ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-4 md:p-6">
              <BookingManager />
            </div>
        ) : activeTab === 'audit' ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <AuditLogPanel />
              <div className="bg-white rounded-2xl border border-slate-200 p-6">
                <h3 className="font-bold text-slate-900 mb-4">Sécurité</h3>
                <div className="space-y-4 text-sm text-slate-600">
                  <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl">
                    <Shield className="w-5 h-5 text-green-500" />
                    <div>
                      <p className="font-medium text-slate-900">Authentification sécurisée</p>
                      <p className="text-xs">Connexion via Supabase Auth avec chiffrement</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl">
                    <History className="w-5 h-5 text-blue-500" />
                    <div>
                      <p className="font-medium text-slate-900">Audit trail activé</p>
                      <p className="text-xs">Toutes les actions sont enregistrées et tracées</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl">
                    <LogOut className="w-5 h-5 text-amber-500" />
                    <div>
                      <p className="font-medium text-slate-900">Timeout de session</p>
                      <p className="text-xs">Déconnexion automatique après 1h d&apos;inactivité</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
        ) : activeTab === 'promotions' ? (
            <PromoList promotions={promotions} services={services} />
        ) : activeTab === 'newsletter' ? (
            <NewsletterList
              subscribers={newsletterSubscribers || []}
              stats={newsletterStats || { total: 0, active: 0, unsubscribed: 0, newThisWeek: 0 }}
            />
        ) : (
            <>
                <div className="flex justify-between items-center mb-6">
                    {hasOrderChanged ? (
                        <Button 
                            onClick={saveOrder} 
                            disabled={isLoading}
                            className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl px-6 py-6 font-bold shadow-xl shadow-emerald-200 transition-all active:scale-95"
                        >
                            <Save size={20} className="mr-2" /> 
                            {isLoading ? 'Sauvegarde...' : 'Sauvegarder l\'ordre'}
                        </Button>
                    ) : (
                        <div className="text-sm text-slate-500">
                            💡 Utilisez les flèches ↑↓ pour réorganiser les services
                        </div>
                    )}
                    <Button onClick={handleCreate} className="bg-blue-600 hover:bg-blue-700 text-white rounded-2xl px-6 py-6 font-bold shadow-xl shadow-blue-200 transition-all active:scale-95">
                        <Plus size={20} className="mr-2" /> Ajouter un Service
                    </Button>
                </div>

                <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-xl shadow-slate-200/50 overflow-hidden">
                    <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                    <thead>
                        <tr className="bg-slate-50/80 backdrop-blur-sm">
                        <th className="p-6 font-black text-slate-400 text-xs uppercase tracking-widest pl-10">Prestation</th>
                        <th className="p-6 font-black text-slate-400 text-xs uppercase tracking-widest">Catégorie</th>
                        <th className="p-6 font-black text-slate-400 text-xs uppercase tracking-widest">Tarif</th>
                        <th className="p-6 font-black text-slate-400 text-xs uppercase tracking-widest text-right pr-10">Gestion</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                        {localServices.map((s, index) => (
                        <tr key={s.id} className="group hover:bg-blue-50/30 transition-all">
                            <td className="p-6 pl-10">
                                <div className="flex items-center gap-3">
                                    <div className="flex flex-col gap-1">
                                        <button
                                            onClick={() => moveService(index, 'up')}
                                            disabled={index === 0}
                                            className="p-1 text-slate-300 hover:text-blue-500 hover:bg-blue-50 rounded transition-all disabled:opacity-30 disabled:cursor-not-allowed"
                                            title="Monter"
                                        >
                                            <ArrowUp size={16} />
                                        </button>
                                        <button
                                            onClick={() => moveService(index, 'down')}
                                            disabled={index === localServices.length - 1}
                                            className="p-1 text-slate-300 hover:text-blue-500 hover:bg-blue-50 rounded transition-all disabled:opacity-30 disabled:cursor-not-allowed"
                                            title="Descendre"
                                        >
                                            <ArrowDown size={16} />
                                        </button>
                                    </div>
                                    <div>
                                        <div className="font-bold text-slate-900 text-lg group-hover:text-blue-600 transition-colors">{s.title}</div>
                                        <div className="flex gap-2 mt-1">
                                            {s.popular && <span className="text-[10px] bg-blue-100 text-blue-700 font-bold px-2 py-0.5 rounded-full">POPULAIRE</span>}
                                            {s.bestValue && <span className="text-[10px] bg-emerald-100 text-emerald-700 font-bold px-2 py-0.5 rounded-full">OFFRE SPÉCIALE</span>}
                                        </div>
                                    </div>
                                </div>
                            </td>
                            <td className="p-6">
                            <span className={`px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest shadow-sm ${
                                s.category === 'Coaching' || s.category === 'Training' ? 'bg-blue-500 text-white' : 
                                s.category === 'Massages' || s.category === 'Care' ? 'bg-rose-400 text-white' :
                                'bg-slate-900 text-white'
                            }`}>
                                {s.category}
                            </span>
                            </td>
                            <td className="p-6">
                                <span className="font-black text-slate-900 text-lg">{s.price}</span>
                                {s.originalPrice && <span className="text-slate-300 line-through text-sm ml-2 font-medium">{s.originalPrice}</span>}
                            </td>
                            <td className="p-6 text-right pr-10">
                            <div className="flex items-center justify-end gap-3">
                                <button 
                                    onClick={() => handleEdit(s)}
                                    className="p-3 text-slate-400 hover:text-blue-500 hover:bg-white rounded-2xl transition-all shadow-sm hover:shadow-md border border-transparent hover:border-blue-100"
                                >
                                <Pencil size={18} />
                                </button>
                                <button 
                                    onClick={() => handleDelete(s.id)}
                                    className="p-3 text-slate-400 hover:text-rose-500 hover:bg-white rounded-2xl transition-all shadow-sm hover:shadow-md border border-transparent hover:border-rose-100"
                                >
                                <Trash2 size={18} />
                                </button>
                            </div>
                            </td>
                        </tr>
                        ))}
                        {localServices.length === 0 && (
                        <tr>
                            <td colSpan={5} className="p-12 text-center text-slate-400 font-medium">
                            Aucun service pour le moment. Commencez par en ajouter un !
                            </td>
                        </tr>
                        )}
                    </tbody>
                    </table>
                    </div>
                </div>

                {isFormOpen && (
                    <ServiceForm 
                        initialData={editingService} 
                        onSubmit={handleSubmit} 
                        onCancel={() => setIsFormOpen(false)} 
                        isLoading={isLoading}
                    />
                )}
            </>
        )}
      </div>
    </div>
  )
}
