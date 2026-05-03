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
import { db, auth, handleFirestoreError, OperationType } from "../lib/firebase";
import { ServiceOrder, Part } from "../types";
import { 
  Plus, 
  ClipboardList, 
  Search, 
  Clock, 
  CheckCircle2, 
  XCircle, 
  AlertCircle,
  Package,
  Wrench,
  User,
  Car,
  DollarSign,
  ChevronRight,
  X
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export default function ServiceOrders() {
  const [orders, setOrders] = useState<ServiceOrder[]>([]);
  const [parts, setParts] = useState<Part[]>([]);
  const [search, setSearch] = useState("");
  const [isAdding, setIsAdding] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<ServiceOrder | null>(null);

  useEffect(() => {
    const qManual = query(collection(db, "service_orders"), orderBy("updatedAt", "desc"));
    const unsubOrders = onSnapshot(qManual, (s) => 
      setOrders(s.docs.map(d => ({ id: d.id, ...d.data() } as ServiceOrder))),
      (e) => handleFirestoreError(e, OperationType.LIST, "service_orders")
    );

    const unsubParts = onSnapshot(collection(db, "parts"), (s) => 
      setParts(s.docs.map(d => ({ id: d.id, ...d.data() } as Part))),
      (e) => handleFirestoreError(e, OperationType.LIST, "parts")
    );

    return () => { unsubOrders(); unsubParts(); };
  }, []);

  const [newOrder, setNewOrder] = useState({
    customerName: "",
    vehicle: "",
    plate: "",
    description: "",
    status: "open" as const,
    parts: [] as any[],
    totalCost: 0
  });

  const handleAddOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await addDoc(collection(db, "service_orders"), {
        ...newOrder,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
      setIsAdding(false);
      setNewOrder({ customerName: "", vehicle: "", plate: "", description: "", status: "open", parts: [], totalCost: 0 });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, "service_orders");
    }
  };

  const updateStatus = async (orderId: string, newStatus: string) => {
    try {
      await updateDoc(doc(db, "service_orders", orderId), {
        status: newStatus,
        updatedAt: serverTimestamp()
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `service_orders/${orderId}`);
    }
  };

  const filteredOrders = orders.filter(o => 
    o.customerName.toLowerCase().includes(search.toLowerCase()) ||
    o.plate.toLowerCase().includes(search.toLowerCase()) ||
    o.vehicle.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row md:items-end justify-between mb-2">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 uppercase">Ordens de Serviço</h1>
          <p className="text-sm text-slate-500 mt-1">Controle de fluxos, diagnósticos e manutenções.</p>
        </div>
        <button 
          onClick={() => setIsAdding(true)}
          className="flex items-center gap-2 bg-indigo-600 text-white px-5 py-2.5 rounded-xl font-semibold text-sm shadow-lg shadow-indigo-600/20 hover:bg-indigo-700 transition-all active:scale-95 mt-4 md:mt-0"
        >
          <Plus size={18} />
          <span>Nova Ordem</span>
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-slate-100 flex items-center gap-4 bg-white sticky top-0 z-10">
          <div className="relative flex-1 max-w-lg">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input 
              type="text" 
              placeholder="Pesquisar por cliente, placa ou modelo..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-slate-50 border-none rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 transition-all outline-none"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-50 text-slate-400 text-[10px] font-bold uppercase tracking-widest">
                <th className="px-6 py-4">Veículo / Cliente</th>
                <th className="px-6 py-4 text-center">Status</th>
                <th className="px-6 py-4">Entrada</th>
                <th className="px-6 py-4 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filteredOrders.map(order => (
                <tr 
                  key={order.id} 
                  className="hover:bg-slate-50 group cursor-pointer transition-colors"
                  onClick={() => setSelectedOrder(order)}
                >
                  <td className="px-6 py-4">
                    <div className="flex flex-col">
                      <span className="font-semibold text-slate-900">{order.vehicle} ({order.plate})</span>
                      <span className="text-xs text-slate-500">{order.customerName}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-center">
                    <StatusBadge status={order.status} />
                  </td>
                  <td className="px-6 py-4 text-slate-500 font-medium">
                    {order.createdAt ? new Date((order.createdAt as any).toDate()).toLocaleDateString('pt-BR') : '...'}
                  </td>
                  <td className="px-6 py-4 text-right transform group-hover:translate-x-2 transition-transform">
                    <ChevronRight size={18} className="text-slate-300 ml-auto" />
                  </td>
                </tr>
              ))}
              {filteredOrders.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-6 py-20 text-center text-slate-400 text-sm italic italic">
                    Nenhuma ordem de serviço registrada.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal: New Order */}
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
              className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl overflow-hidden"
            >
              <form onSubmit={handleAddOrder} className="flex flex-col h-full">
                <div className="p-8 border-b border-slate-100 flex items-center justify-between">
                  <div>
                    <h2 className="text-xl font-bold text-slate-900 tracking-tight">Registro de Ordem de Serviço</h2>
                    <p className="text-xs text-slate-500">Inicie um novo fluxo de manutenção na oficina.</p>
                  </div>
                  <button type="button" onClick={() => setIsAdding(false)} className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-slate-100"><X size={20} /></button>
                </div>

                <div className="p-8 grid grid-cols-2 gap-6 max-h-[60vh] overflow-y-auto">
                   <div className="col-span-2">
                     <InputField label="Nome do Cliente" value={newOrder.customerName} onChange={(v: string) => setNewOrder({...newOrder, customerName: v})} required />
                   </div>
                   <InputField label="Veículo (Modelo/Ano)" value={newOrder.vehicle} onChange={(v: string) => setNewOrder({...newOrder, vehicle: v})} required />
                   <InputField label="Placa" value={newOrder.plate} onChange={(v: string) => setNewOrder({...newOrder, plate: v})} required />
                   <div className="md:col-span-2">
                     <div className="space-y-1.5">
                       <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest ml-1">Descrição do Problema</label>
                       <textarea 
                          className="w-full bg-slate-50 border-none rounded-xl p-4 text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all h-32 resize-none"
                          value={newOrder.description}
                          onChange={e => setNewOrder({...newOrder, description: e.target.value})}
                          placeholder="Relate os sintomas ou serviços solicitados..."
                          required
                       />
                     </div>
                   </div>
                </div>

                <div className="p-8 bg-slate-50 border-t border-slate-100 flex justify-end gap-3">
                  <button type="button" onClick={() => setIsAdding(false)} className="px-6 py-2.5 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-100">Cancelar</button>
                  <button type="submit" className="px-8 py-2.5 bg-indigo-600 text-white rounded-xl text-sm font-semibold shadow-lg shadow-indigo-600/20 hover:bg-indigo-700 transition-all">Abrir Ordem de Serviço</button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Detail Slideover */}
      <AnimatePresence>
        {selectedOrder && (
          <div className="fixed inset-0 z-[60] flex items-center justify-end">
            <motion.div 
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }} 
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
              onClick={() => setSelectedOrder(null)}
            />
            
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", damping: 30, stiffness: 300 }}
              className="relative w-full max-w-xl h-full bg-white shadow-2xl flex flex-col"
            >
              <div className="p-8 border-b border-slate-100 flex items-center justify-between">
                <div>
                   <div className="flex items-center gap-2 mb-1">
                      <span className="text-[10px] font-bold text-indigo-600 uppercase tracking-widest">OS-{selectedOrder.id?.slice(-4).toUpperCase()}</span>
                      <StatusBadge status={selectedOrder.status} />
                   </div>
                   <h2 className="text-2xl font-bold text-slate-900 tracking-tight">{selectedOrder.customerName}</h2>
                </div>
                <button onClick={() => setSelectedOrder(null)} className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-slate-100 transition-colors">
                  <X size={20} />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-8 space-y-10">
                <section className="grid grid-cols-2 gap-4">
                  <div className="bg-slate-50 p-6 rounded-2xl border border-slate-100">
                     <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Veículo</p>
                     <p className="font-bold text-slate-900 capitalize">{selectedOrder.vehicle}</p>
                     <p className="text-xs text-slate-500 font-mono mt-1">{selectedOrder.plate}</p>
                  </div>
                  <div className="bg-slate-50 p-6 rounded-2xl border border-slate-100">
                     <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Data de Entrada</p>
                     <p className="font-bold text-slate-900">{selectedOrder.createdAt ? new Date(selectedOrder.createdAt instanceof Date ? selectedOrder.createdAt : (selectedOrder.createdAt as any).toDate()).toLocaleDateString('pt-BR') : '...'}</p>
                  </div>
                </section>

                <section>
                  <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-4">Relato Técnico</h3>
                  <div className="bg-slate-50 p-6 rounded-2xl border border-slate-100">
                     <p className="text-sm text-slate-600 leading-relaxed italic italic">"{selectedOrder.description}"</p>
                  </div>
                </section>

                <section>
                  <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-4">Fluxo de Trabalho</h3>
                  <div className="flex flex-wrap gap-2">
                    {['open', 'in_progress', 'completed', 'cancelled'].map((s) => (
                      <button 
                        key={s}
                        onClick={() => updateStatus(selectedOrder.id!, s)}
                        className={cn(
                          "px-4 py-2 rounded-xl text-xs font-bold border transition-all",
                          selectedOrder.status === s 
                            ? "bg-indigo-600 text-white border-indigo-600 shadow-lg shadow-indigo-200" 
                            : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                        )}
                      >
                        {s === 'open' ? 'Aberto' : s === 'in_progress' ? 'Execução' : s === 'completed' ? 'Finalizado' : 'Cancelado'}
                      </button>
                    ))}
                  </div>
                </section>
                
                <section className="bg-slate-900 rounded-3xl p-8 text-white shadow-xl">
                  <div className="flex items-center justify-between mb-8">
                     <h3 className="font-bold text-lg">Resumo de Itens</h3>
                     <DollarSign size={20} className="text-indigo-400" />
                  </div>
                  <div className="space-y-3 mb-8">
                    {selectedOrder.parts?.map((p, i) => (
                      <div key={i} className="flex justify-between items-center text-xs p-3 bg-white/5 rounded-xl border border-white/5">
                        <span className="font-bold">{p.name} (x{p.quantity})</span>
                        <span className="font-mono text-indigo-300">R$ {(p.price * p.quantity).toFixed(2)}</span>
                      </div>
                    ))}
                    {(!selectedOrder.parts || selectedOrder.parts.length === 0) && (
                      <div className="py-8 text-center text-[10px] text-slate-500 uppercase tracking-widest border border-dashed border-white/10 rounded-2xl">
                        Nenhuma peça vinculada
                      </div>
                    )}
                  </div>
                  <div className="flex justify-between items-end border-t border-white/10 pt-6">
                     <div>
                        <p className="text-[10px] text-indigo-300 uppercase tracking-widest font-bold mb-1">Total OS</p>
                        <p className="text-4xl font-bold tracking-tighter">R$ {selectedOrder.totalCost?.toFixed(2) || '0.00'}</p>
                     </div>
                     <button className="bg-white text-slate-900 px-4 py-2 rounded-xl text-xs font-bold hover:bg-slate-200 transition-all">
                        Adicionar
                     </button>
                  </div>
                </section>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const configs: Record<string, any> = {
    open: { label: "Aberto", classes: "bg-blue-50 text-blue-600" },
    in_progress: { label: "Execução", classes: "bg-amber-50 text-amber-600" },
    completed: { label: "Finalizado", classes: "bg-emerald-50 text-emerald-600" },
    cancelled: { label: "Cancelado", classes: "bg-rose-50 text-rose-600" },
  };

  const config = configs[status] || configs.open;

  return (
    <div className={cn("inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider", config.classes)}>
      {config.label}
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
