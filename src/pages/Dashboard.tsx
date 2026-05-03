import { useState, useEffect } from "react";
import { collection, query, orderBy, limit, onSnapshot, where } from "firebase/firestore";
import { db, handleFirestoreError, OperationType } from "../lib/firebase";
import { Part, ServiceOrder, Appointment } from "../types";
import { 
  BarChart3, 
  Package, 
  ClipboardList, 
  Calendar, 
  AlertTriangle,
  ChevronRight,
  Plus,
  Activity,
  Camera,
  Loader2,
  X,
  CheckCircle2,
  ExternalLink
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { identifyPartFromImage, IdentifiedPart } from "../lib/gemini";
import { useRef } from "react";

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export default function Dashboard() {
  const [parts, setParts] = useState<Part[]>([]);
  const [orders, setOrders] = useState<ServiceOrder[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [isScanning, setIsScanning] = useState(false);
  const [isIdentifying, setIsIdentifying] = useState(false);
  const [scanResult, setScanResult] = useState<IdentifiedPart | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const startCamera = async () => {
    setIsScanning(true);
    setScanResult(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err) {
      console.error("Camera error:", err);
      setIsScanning(false);
    }
  };

  const stopCamera = () => {
    if (videoRef.current?.srcObject) {
      const tracks = (videoRef.current.srcObject as MediaStream).getTracks();
      tracks.forEach(track => track.stop());
    }
    setIsScanning(false);
    setIsIdentifying(false);
  };

  const captureAndIdentify = async () => {
    if (!videoRef.current || !canvasRef.current) return;
    
    setIsIdentifying(true);
    const context = canvasRef.current.getContext("2d");
    if (context) {
      canvasRef.current.width = videoRef.current.videoWidth;
      canvasRef.current.height = videoRef.current.videoHeight;
      context.drawImage(videoRef.current, 0, 0);
      const base64 = canvasRef.current.toDataURL("image/jpeg").split(",")[1];
      
      const result = await identifyPartFromImage(base64);
      if (result) {
        setScanResult(result);
      } else {
        alert("Não foi possível identificar a peça. Tente novamente.");
      }
    }
    setIsIdentifying(false);
  };

  useEffect(() => {
    const partsSub = onSnapshot(collection(db, "parts"), (s) => 
      setParts(s.docs.map(d => ({ id: d.id, ...d.data() } as Part))),
      (e) => handleFirestoreError(e, OperationType.LIST, "parts")
    );

    const ordersSub = onSnapshot(
      query(collection(db, "service_orders"), orderBy("updatedAt", "desc"), limit(5)), 
      (s) => setOrders(s.docs.map(d => ({ id: d.id, ...d.data() } as ServiceOrder))),
      (e) => handleFirestoreError(e, OperationType.LIST, "service_orders")
    );

    const appSub = onSnapshot(
      query(collection(db, "appointments"), where("status", "==", "pending"), limit(5)),
      (s) => setAppointments(s.docs.map(d => ({ id: d.id, ...d.data() } as Appointment))),
      (e) => handleFirestoreError(e, OperationType.LIST, "appointments")
    );

    return () => { partsSub(); ordersSub(); appSub(); };
  }, []);

  const lowStockItems = parts.filter(p => p.quantity <= p.minStock);
  
  const chartData = [
    { name: 'Motor', total: 45 },
    { name: 'Freio', total: 32 },
    { name: 'Suspensão', total: 28 },
    { name: 'Pneus', total: 15 },
    { name: 'Óleo', total: 54 },
  ];

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Welcome Header */}
      <div className="flex flex-col md:flex-row md:items-baseline justify-between mb-2">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">Painel Operacional</h1>
          <p className="text-sm text-slate-500 mt-1">Status em tempo real da sua oficina.</p>
        </div>
        <div className="text-xs font-medium text-slate-400 mt-2 md:mt-0 uppercase tracking-widest">
          {new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}
        </div>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <DashboardStat 
          label="OS Ativas" 
          value={orders.filter(o => o.status !== 'completed' && o.status !== 'cancelled').length} 
          trend="↑ 12% desde ontem"
          trendColor="text-emerald-500"
        />
        <DashboardStat 
          label="Estoque Baixo" 
          value={lowStockItems.length.toString().padStart(2, '0')} 
          trend="Ação imediata"
          trendColor="text-rose-500"
          valueColor="text-rose-500"
        />
        <DashboardStat 
          label="Agendamentos" 
          value={appointments.length} 
          trend={`Hoje: ${appointments.filter(a => a.status === 'confirmed').length} confirmados`}
        />
        <DashboardStat 
          label="Valor em Estoque" 
          value={`R$ ${(parts.reduce((acc, p) => acc + (p.price * p.quantity), 0) / 1000).toFixed(1)}k`} 
          trend="Ajustado ao mercado"
          valueColor="text-indigo-600"
        />
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-12 gap-8">
        {/* Active Orders List */}
        <div className="col-span-12 lg:col-span-8 bg-white rounded-2xl border border-slate-200 shadow-sm flex flex-col">
          <div className="p-6 border-b border-slate-100 flex items-center justify-between">
            <h2 className="font-bold text-lg text-slate-900">Ordens de Serviço Prioritárias</h2>
            <button className="text-indigo-600 text-sm font-semibold hover:underline">Ver todas</button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-slate-50 text-slate-400 text-[10px] uppercase font-bold tracking-widest">
                <tr>
                  <th className="px-6 py-4">Veículo / Cliente</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4 text-right">Valor</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {orders.map(order => (
                  <tr key={order.id} className="hover:bg-slate-50 transition-colors group cursor-pointer">
                    <td className="px-6 py-4">
                      <div className="flex flex-col">
                        <span className="font-semibold text-slate-800 text-sm">{order.vehicle} ({order.plate})</span>
                        <span className="text-xs text-slate-500">{order.customerName}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={cn(
                        "px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider",
                        order.status === 'open' ? "bg-blue-100 text-blue-700" :
                        order.status === 'in_progress' ? "bg-amber-100 text-amber-700" :
                        order.status === 'completed' ? "bg-emerald-100 text-emerald-700" : "bg-rose-100 text-rose-700"
                      )}>
                        {order.status === 'open' ? 'Aberto' : 
                         order.status === 'in_progress' ? 'Execução' :
                         order.status === 'completed' ? 'Finalizado' : 'Cancelado'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right text-sm font-mono font-medium text-slate-600">
                      R$ {order.totalCost?.toFixed(2) || '0.00'}
                    </td>
                  </tr>
                ))}
                {orders.length === 0 && (
                  <tr>
                    <td colSpan={3} className="px-6 py-12 text-center text-slate-400 text-sm italic">
                      Nenhuma ordem registrada recentemente.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right Column: Chart & Alerts */}
        <div className="col-span-12 lg:col-span-4 space-y-8">
          {/* Chart Area */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
            <h3 className="font-bold text-slate-900 mb-6 flex items-center gap-2">
              <span className="w-2 h-2 bg-indigo-500 rounded-full"></span>
              Giro por Categoria
            </h3>
            <div className="h-48 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <XAxis 
                    dataKey="name" 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fontSize: 10, fill: '#64748b' }}
                  />
                  <Tooltip 
                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)', fontSize: '10px' }}
                    cursor={{ fill: '#f8fafc' }}
                  />
                  <Bar dataKey="total" radius={[4, 4, 0, 0]}>
                    {chartData.map((_, index) => (
                      <Cell key={index} fill={index === 0 ? '#4f46e5' : '#e2e8f0'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Repostory Scanner (New Feature) */}
          <div className="bg-indigo-900 text-white rounded-2xl p-6 shadow-xl relative overflow-hidden group">
            <div className="absolute -top-10 -right-10 w-40 h-40 bg-white/5 rounded-full blur-3xl group-hover:bg-white/10 transition-all pointer-events-none" />
            <div className="flex items-center justify-between mb-4 relative z-10">
              <h3 className="font-bold">Identificação Visual</h3>
              <span className="text-[10px] bg-white/20 px-2 py-1 rounded-lg font-bold">BETA AI</span>
            </div>
            
            <button 
              onClick={startCamera}
              className="w-full border-2 border-dashed border-white/20 rounded-2xl h-32 flex flex-col items-center justify-center bg-white/5 hover:bg-white/10 hover:border-white/40 transition-all gap-2"
            >
              <Camera size={32} className="text-indigo-300" />
              <span className="text-xs font-semibold text-indigo-100">Escanear Peça / Componente</span>
            </button>

            <p className="mt-4 text-[10px] text-indigo-300 leading-relaxed italic">
              Aponte a câmera para identificar automaticamente no catálogo técnico e buscar preços.
            </p>
          </div>

          {/* Critical Alerts */}
          <div className="bg-slate-900 text-white rounded-2xl p-6 shadow-xl">
            <div className="flex items-center justify-between mb-6">
              <h3 className="font-bold">Alertas de Reposição</h3>
              <span className="text-[10px] bg-white/20 px-2 py-1 rounded-lg">IA ENGINE</span>
            </div>
            <div className="space-y-4">
              {lowStockItems.length > 0 ? lowStockItems.slice(0, 3).map(item => (
                <div key={item.id} className="flex items-start justify-between border-b border-white/10 pb-3 last:border-0 last:pb-0">
                  <div className="flex flex-col">
                    <span className="text-xs font-bold">{item.name}</span>
                    <span className="text-[10px] text-slate-400">Restante: {item.quantity} un</span>
                  </div>
                  <button className="text-[10px] bg-white text-slate-900 px-3 py-1 rounded-lg font-bold hover:bg-slate-200">PEDIR</button>
                </div>
              )) : (
                <p className="text-xs text-slate-400">Tudo em dia com o estoque.</p>
              )}
            </div>
            <p className="mt-6 text-[10px] text-indigo-300 leading-relaxed italic">
              Baseado no histórico, sugerimos reposição de {lowStockItems.length} itens para evitar interrupções.
            </p>
          </div>
        </div>
      </div>

      {/* AI Scanner Modal */}
      <AnimatePresence>
        {isScanning && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6">
            <motion.div 
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }} 
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-slate-900/80 backdrop-blur-md"
              onClick={stopCamera}
            />
            
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 30 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 30 }}
              className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl overflow-hidden border border-white/20"
            >
              {scanResult ? (
                <div className="flex flex-col">
                  <div className="p-8 border-b border-slate-100 bg-indigo-50 flex items-center justify-between">
                    <div>
                      <h2 className="text-xl font-bold text-slate-900 tracking-tight">Análise IA Concluída</h2>
                      <p className="text-xs text-slate-500 font-medium">{scanResult.category}</p>
                    </div>
                    <button onClick={stopCamera} className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-white transition-colors"><X size={20} /></button>
                  </div>
                  
                  <div className="p-8 space-y-6">
                    <div className="bg-slate-50 rounded-2xl p-6 border border-slate-100">
                      <div className="flex items-center gap-4 mb-4">
                        <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center shadow-sm">
                          <Package size={24} className="text-indigo-600" />
                        </div>
                        <div>
                          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{scanResult.brand}</p>
                          <h3 className="text-lg font-bold text-slate-900">{scanResult.name}</h3>
                        </div>
                      </div>
                      <p className="text-sm text-slate-600 leading-relaxed">{scanResult.description}</p>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="bg-slate-50 p-4 rounded-xl">
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Compatibilidade</p>
                        <p className="text-xs font-semibold text-slate-900">{scanResult.compatibility}</p>
                      </div>
                      <div className="bg-slate-50 p-4 rounded-xl">
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Preço Est. Mercado</p>
                        <p className="text-xs font-semibold text-slate-900">R$ {scanResult.estimatedPrice?.toFixed(2) || '---'}</p>
                      </div>
                    </div>
                  </div>

                  <div className="p-8 bg-slate-50 border-t border-slate-100 flex gap-3">
                    <button onClick={() => setScanResult(null)} className="flex-1 bg-white border border-slate-200 py-3 rounded-xl text-sm font-bold shadow-sm hover:bg-slate-50 transition-all">Scan Novamente</button>
                    <button onClick={stopCamera} className="flex-[2] bg-indigo-600 text-white py-3 rounded-xl text-sm font-bold shadow-lg shadow-indigo-600/20 hover:bg-indigo-700 transition-all">Fechar Identificador</button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col h-[70vh]">
                  <div className="flex-1 relative bg-black">
                    <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover" />
                    <canvas ref={canvasRef} className="hidden" />
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                      <div className="w-64 h-64 border-2 border-dashed border-white/50 rounded-3xl relative animate-pulse">
                        <div className="absolute inset-0 bg-indigo-500/10 rounded-3xl" />
                      </div>
                    </div>
                    <div className="absolute bottom-10 left-0 right-0 flex justify-center px-10">
                      <div className="bg-slate-900/90 backdrop-blur-md p-6 rounded-2xl w-full max-w-sm flex items-center gap-4 text-white shadow-2xl">
                         <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center">
                           <Loader2 className={cn("text-white", isIdentifying ? "animate-spin" : "")} size={20} />
                         </div>
                         <div className="flex-1">
                           <p className="text-[10px] font-bold uppercase tracking-widest text-indigo-400 mb-0.5">Visão Computacional</p>
                           <p className="text-sm font-semibold">{isIdentifying ? "Processando..." : "Alinhe a peça no centro"}</p>
                         </div>
                         <button onClick={captureAndIdentify} disabled={isIdentifying} className="bg-white text-slate-900 p-2.5 rounded-xl font-bold transition-all active:scale-95 shadow-lg">
                           <Camera size={20} />
                         </button>
                      </div>
                    </div>
                  </div>
                  <div className="p-4 bg-white border-t border-slate-100 flex justify-center">
                    <button onClick={stopCamera} className="text-slate-400 text-xs font-semibold hover:text-slate-600">Cancelar Digitalização</button>
                  </div>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

function DashboardStat({ label, value, trend, trendColor = "text-slate-400", valueColor = "text-slate-900" }: any) {
  return (
    <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm transition-all hover:shadow-md">
      <p className="text-slate-500 text-[10px] font-bold uppercase tracking-wider mb-2">{label}</p>
      <h3 className={cn("text-3xl font-bold tracking-tight", valueColor)}>{value}</h3>
      <p className={cn("text-[10px] font-medium mt-2", trendColor)}>{trend}</p>
    </div>
  );
}
