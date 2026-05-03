import { useState, useEffect } from "react";
import { 
  collection, 
  query, 
  orderBy, 
  onSnapshot, 
  addDoc, 
  updateDoc, 
  doc, 
  serverTimestamp 
} from "firebase/firestore";
import { db, handleFirestoreError, OperationType } from "../lib/firebase";
import { Appointment } from "../types";
import { 
  Plus, 
  Calendar, 
  Clock, 
  User, 
  Phone, 
  Car, 
  Search, 
  CheckCircle2, 
  XCircle,
  ChevronLeft,
  ChevronRight,
  X,
  Filter
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export default function Appointments() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [isAdding, setIsAdding] = useState(false);
  const [filter, setFilter] = useState("all");

  useEffect(() => {
    const q = query(collection(db, "appointments"), orderBy("date", "asc"));
    const unsubscribe = onSnapshot(q, (s) => 
      setAppointments(s.docs.map(d => ({ id: d.id, ...d.data() } as Appointment))),
      (e) => handleFirestoreError(e, OperationType.LIST, "appointments")
    );
    return unsubscribe;
  }, []);

  const [newApp, setNewApp] = useState({
    customerName: "",
    phone: "",
    vehicle: "",
    date: "",
    serviceType: "",
    status: "pending" as const
  });

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await addDoc(collection(db, "appointments"), {
        ...newApp,
        date: new Date(newApp.date).toISOString()
      });
      setIsAdding(false);
      setNewApp({ customerName: "", phone: "", vehicle: "", date: "", serviceType: "", status: "pending" });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, "appointments");
    }
  };

  const updateStatus = async (id: string, status: string) => {
    try {
      await updateDoc(doc(db, "appointments", id), { status });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `appointments/${id}`);
    }
  };

  const filteredApps = appointments.filter(a => filter === "all" || a.status === filter);

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-2">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 uppercase">Agenda de Serviços</h1>
          <p className="text-sm text-slate-500 mt-1">Planejamento e Reserva de Oficina.</p>
        </div>
        <button 
          onClick={() => setIsAdding(true)}
          className="flex items-center gap-2 bg-indigo-600 text-white px-5 py-2.5 rounded-xl font-semibold text-sm shadow-lg shadow-indigo-600/20 hover:bg-indigo-700 transition-all active:scale-95 mt-4 md:mt-0"
        >
          <Plus size={18} />
          <span>Novo Agendamento</span>
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        {["all", "pending", "confirmed", "cancelled"].map(f => (
          <button 
            key={f} 
            onClick={() => setFilter(f)}
            className={cn(
              "px-4 py-2 text-[10px] font-bold uppercase tracking-widest rounded-xl transition-all border",
              filter === f 
                ? "bg-slate-900 text-white border-slate-900 shadow-lg shadow-slate-200" 
                : "bg-white border-slate-200 text-slate-500 hover:bg-slate-50"
            )}
          >
            {f === "all" ? "Todos" : f === "pending" ? "Pendentes" : f === "confirmed" ? "Confirmados" : "Cancelados"}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredApps.map(app => (
          <motion.div 
            layout
            key={app.id}
            className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm hover:shadow-md transition-all relative group"
          >
            <div className="flex justify-between items-start mb-6">
              <div className={cn(
                "px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest rounded-full",
                app.status === 'confirmed' ? "bg-emerald-50 text-emerald-600" : 
                app.status === 'cancelled' ? "bg-rose-50 text-rose-600" : "bg-indigo-50 text-indigo-600"
              )}>
                {app.status === 'pending' ? 'Pendente' : app.status === 'confirmed' ? 'Confirmado' : 'Cancelado'}
              </div>
              <div className="flex gap-2">
                {app.status === 'pending' && (
                  <button onClick={() => updateStatus(app.id!, 'confirmed')} className="w-8 h-8 flex items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 hover:bg-emerald-100 transition-colors">
                    <CheckCircle2 size={16} />
                  </button>
                )}
                <button onClick={() => updateStatus(app.id!, 'cancelled')} className="w-8 h-8 flex items-center justify-center rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 transition-colors">
                  <XCircle size={16} />
                </button>
              </div>
            </div>

            <div className="space-y-6">
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 ml-1">Cliente</p>
                <div className="flex items-center gap-3 bg-slate-50 p-3 rounded-xl border border-slate-100">
                  <div className="w-10 h-10 bg-white rounded-lg flex items-center justify-center text-slate-400">
                    <User size={18} />
                  </div>
                  <div>
                    <p className="font-bold text-slate-900 uppercase tracking-tight">{app.customerName}</p>
                    <div className="flex items-center gap-1.5 text-xs text-slate-500 font-medium">
                      <Phone size={12} className="text-slate-300" /> {app.phone}
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="bg-slate-50/50 p-3 rounded-xl border border-slate-100/50">
                  <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mb-1">Veículo</p>
                  <div className="flex items-center gap-2">
                    <Car size={14} className="text-indigo-600" />
                    <p className="text-xs font-bold text-slate-900 uppercase">{app.vehicle}</p>
                  </div>
                </div>
                <div className="bg-slate-50/50 p-3 rounded-xl border border-slate-100/50">
                   <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mb-1">Horário</p>
                   <div className="flex items-center gap-2">
                    <Clock size={14} className="text-indigo-600" />
                    <p className="text-xs font-bold text-slate-900">{new Date(app.date).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</p>
                   </div>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex justify-between items-center">
                 <p className="text-[10px] font-bold uppercase tracking-widest text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-md">{app.serviceType}</p>
                 <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{new Date(app.date).toLocaleDateString('pt-BR')}</p>
              </div>
            </div>
          </motion.div>
        ))}
        {filteredApps.length === 0 && (
          <div className="col-span-full py-24 text-center">
            <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4 text-slate-300">
              <Calendar size={32} />
            </div>
            <p className="text-slate-400 text-sm italic italic uppercase tracking-widest">Agenda limpa para o período</p>
          </div>
        )}
      </div>

      {/* Modal: Add Appointment */}
      <AnimatePresence>
        {isAdding && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-6">
            <motion.div 
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }} 
              exit={{ opacity: 0 }} 
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-md" 
              onClick={() => setIsAdding(false)} 
            />
            <motion.div 
              initial={{ scale: 0.95, opacity: 0, y: 30 }} 
              animate={{ scale: 1, opacity: 1, y: 0 }} 
              exit={{ scale: 0.95, opacity: 0, y: 30 }} 
              className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl overflow-hidden"
            >
              <div className="p-8 border-b border-slate-100 flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-bold text-slate-900 tracking-tight">Agendar Novo Serviço</h2>
                  <p className="text-xs text-slate-500">Cadastre uma nova reserva de horário.</p>
                </div>
                <button onClick={() => setIsAdding(false)} className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-slate-100 transition-colors"><X size={20} /></button>
              </div>

              <form onSubmit={handleAdd} className="p-8 space-y-6">
                <InputField label="Nome do Cliente" value={newApp.customerName} onChange={(v: string) => setNewApp({...newApp, customerName: v})} required />
                <div className="grid grid-cols-2 gap-6">
                  <InputField label="Telefone" value={newApp.phone} onChange={(v: string) => setNewApp({...newApp, phone: v})} required />
                  <InputField label="Veículo" value={newApp.vehicle} onChange={(v: string) => setNewApp({...newApp, vehicle: v})} required />
                </div>
                <div className="grid grid-cols-2 gap-6">
                  <InputField label="Data e Hora" type="datetime-local" value={newApp.date} onChange={(v: string) => setNewApp({...newApp, date: v})} required />
                  <InputField label="Tipo de Serviço" value={newApp.serviceType} onChange={(v: string) => setNewApp({...newApp, serviceType: v})} required />
                </div>

                <div className="pt-6 flex justify-end gap-3">
                  <button type="button" onClick={() => setIsAdding(false)} className="px-6 py-2.5 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-100">Cancelar</button>
                  <button type="submit" className="px-8 py-2.5 bg-indigo-600 text-white rounded-xl text-sm font-semibold shadow-lg shadow-indigo-600/20 hover:bg-indigo-700 transition-all">Salvar Agendamento</button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

function InputField({ label, value, onChange, type = "text", required = false }: any) {
  return (
    <div className="space-y-1.5">
      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest ml-1">{label}</label>
      <input 
        type={type} required={required} value={value} onChange={(e) => onChange(e.target.value)}
        className="w-full bg-slate-50 border-none rounded-xl p-3 text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all placeholder:text-slate-300"
      />
    </div>
  );
}
