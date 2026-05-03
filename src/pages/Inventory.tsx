import { useState, useEffect, useRef } from "react";
import { 
  collection, 
  query, 
  orderBy, 
  onSnapshot, 
  addDoc, 
  updateDoc, 
  doc, 
  serverTimestamp,
  getDoc
} from "firebase/firestore";
import { db, auth, handleFirestoreError, OperationType } from "../lib/firebase";
import { Part, InventoryLog } from "../types";
import { identifyPartFromImage, searchMarketPrices, MarketComparison, IdentifiedPart } from "../lib/gemini";
import { 
  Plus, 
  Camera, 
  Search, 
  Package, 
  ArrowRight, 
  AlertTriangle, 
  History, 
  DollarSign,
  ChevronRight,
  TrendingDown,
  TrendingUp,
  X,
  Loader2,
  ExternalLink
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export default function Inventory() {
  const [parts, setParts] = useState<Part[]>([]);
  const [search, setSearch] = useState("");
  const [isAddingPart, setIsAddingPart] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [selectedPart, setSelectedPart] = useState<Part | null>(null);
  const [marketInfo, setMarketInfo] = useState<MarketComparison | null>(null);
  const [isLoadingMarket, setIsLoadingMarket] = useState(false);
  const [isIdentifying, setIsIdentifying] = useState(false);

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const q = query(collection(db, "parts"), orderBy("name", "asc"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const partsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Part));
      setParts(partsData);
    }, (error) => handleFirestoreError(error, OperationType.LIST, "parts"));

    return unsubscribe;
  }, []);

  const filteredParts = parts.filter(p => 
    p.name.toLowerCase().includes(search.toLowerCase()) || 
    p.sku.toLowerCase().includes(search.toLowerCase()) ||
    p.brand.toLowerCase().includes(search.toLowerCase())
  );

  const startCamera = async () => {
    setIsScanning(true);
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
        stopCamera();
        setIsAddingPart(true);
        setNewPartData({
          sku: result.sku || `SKU-${Date.now()}`,
          name: result.name,
          category: result.category,
          brand: result.brand,
          compatibility: result.compatibility,
          quantity: 1,
          minStock: 5,
          price: result.estimatedPrice || 0
        });
      } else {
        alert("Não foi possível identificar a peça. Tente novamente.");
      }
    }
    setIsIdentifying(false);
  };

  const [newPartData, setNewPartData] = useState({
    sku: "",
    name: "",
    category: "",
    brand: "",
    compatibility: "",
    quantity: 1,
    minStock: 2,
    price: 0
  });

  const handleAddPart = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const partToAdd = {
        ...newPartData,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      };
      const docRef = await addDoc(collection(db, "parts"), partToAdd);
      
      // Log movement
      await addDoc(collection(db, "inventory_logs"), {
        partId: docRef.id,
        partName: partToAdd.name,
        userId: auth.currentUser?.uid,
        userName: auth.currentUser?.displayName,
        type: "adjustment",
        quantity: partToAdd.quantity,
        timestamp: serverTimestamp()
      });

      setIsAddingPart(false);
      setNewPartData({ sku: "", name: "", category: "", brand: "", compatibility: "", quantity: 1, minStock: 2, price: 0 });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, "parts");
    }
  };

  const fetchMarketPrices = async (part: Part) => {
    setIsLoadingMarket(true);
    const info = await searchMarketPrices(part.name, part.brand);
    setMarketInfo(info);
    setIsLoadingMarket(false);
  };

  const updateQuantity = async (part: Part, delta: number) => {
    const newQty = part.quantity + delta;
    if (newQty < 0) return;

    try {
      await updateDoc(doc(db, "parts", part.id!), {
        quantity: newQty,
        updatedAt: serverTimestamp()
      });

      await addDoc(collection(db, "inventory_logs"), {
        partId: part.id,
        partName: part.name,
        userId: auth.currentUser?.uid,
        userName: auth.currentUser?.displayName,
        type: delta > 0 ? "entry" : "exit",
        quantity: Math.abs(delta),
        timestamp: serverTimestamp()
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `parts/${part.id}`);
    }
  };

  return (
    <div className="space-y-8">
      {/* Header section */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-2">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 uppercase">Estoque Técnico</h1>
          <p className="text-sm text-slate-500 mt-1">Gerenciamento inteligente de ativos e suprimentos.</p>
        </div>
        
        <div className="flex gap-3">
          <button 
            onClick={startCamera}
            className="flex items-center gap-2 bg-indigo-900 text-white px-5 py-2.5 rounded-xl font-semibold text-sm shadow-lg shadow-indigo-900/10 hover:bg-black transition-all active:scale-95"
          >
            <Camera size={18} />
            Scan via IA
          </button>
          <button 
            onClick={() => setIsAddingPart(true)}
            className="flex items-center gap-2 bg-indigo-600 text-white px-5 py-2.5 rounded-xl font-semibold text-sm shadow-lg shadow-indigo-600/20 hover:bg-indigo-700 transition-all active:scale-95"
          >
            <Plus size={18} />
            Nova Peça
          </button>
        </div>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <StatCard label="Total em Itens" value={parts.length} trend="Ativos cadastrados" />
        <StatCard 
          label="Estoque Crítico" 
          value={parts.filter(p => p.quantity <= p.minStock).length} 
          trend="Ação imediata"
          valueColor="text-rose-500" 
        />
        <StatCard label="Movimentações" value={0} trend="Últimas 24h" />
        <StatCard label="Valor Total" value={`R$ ${(parts.reduce((acc, p) => acc + (p.price * p.quantity), 0) / 1000).toFixed(1)}k`} trend="Ajustado ao mercado" />
      </div>

      {/* Search & List */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden min-h-[400px]">
        <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-white sticky top-0 z-10">
          <div className="relative flex-1 max-w-lg">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input 
              type="text" 
              placeholder="Pesquisar por nome, SKU ou marca..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-slate-50 border-none rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 transition-all outline-none"
            />
          </div>
          <div className="flex gap-2">
            <button className="p-2 text-slate-400 hover:text-slate-600 transition-colors"><History size={20} /></button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-50 text-slate-400 text-[10px] font-bold uppercase tracking-widest">
                <th className="px-6 py-4">Peça / SKU</th>
                <th className="px-6 py-4">Especificação</th>
                <th className="px-6 py-4">Quantidade</th>
                <th className="px-6 py-4">Custo Unit.</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filteredParts.map(part => (
                <tr 
                  key={part.id} 
                  className="hover:bg-slate-50 group cursor-pointer transition-colors"
                  onClick={() => {
                    setSelectedPart(part);
                    setMarketInfo(null);
                  }}
                >
                  <td className="px-6 py-4">
                    <div className="flex flex-col">
                      <span className="font-semibold text-slate-900">{part.name}</span>
                      <span className="text-[10px] font-mono text-slate-400 uppercase tracking-tighter mt-0.5">{part.sku}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-slate-600">
                    <div className="flex flex-col">
                      <span className="text-xs font-semibold uppercase">{part.brand}</span>
                      <span className="text-[10px] text-slate-400 truncate max-w-[150px]">{part.compatibility}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className={cn("font-bold", part.quantity <= part.minStock ? "text-rose-500" : "text-slate-600")}>
                      {part.quantity.toString().padStart(2, '0')}
                    </span>
                  </td>
                  <td className="px-6 py-4 font-medium text-slate-500">
                    R$ {part.price.toFixed(2)}
                  </td>
                  <td className="px-6 py-4">
                    {part.quantity <= part.minStock ? (
                      <span className="bg-rose-50 text-rose-600 text-[10px] font-bold px-2.5 py-1 rounded-full uppercase tracking-wider">Crítico</span>
                    ) : (
                      <span className="bg-emerald-50 text-emerald-600 text-[10px] font-bold px-2.5 py-1 rounded-full uppercase tracking-wider">OK</span>
                    )}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex justify-end items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button 
                        onClick={(e) => { e.stopPropagation(); updateQuantity(part, 1); }}
                        className="p-1.5 bg-white border border-slate-200 rounded-lg text-slate-400 hover:text-indigo-600 hover:border-indigo-200 transition-all"
                      >
                        <TrendingUp size={14} />
                      </button>
                      <button 
                        onClick={(e) => { e.stopPropagation(); updateQuantity(part, -1); }}
                        className="p-1.5 bg-white border border-slate-200 rounded-lg text-slate-400 hover:text-rose-600 hover:border-rose-200 transition-all"
                      >
                        <TrendingDown size={14} />
                      </button>
                      <ChevronRight size={16} className="text-slate-300 ml-2" />
                    </div>
                  </td>
                </tr>
              ))}
              {filteredParts.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-6 py-20 text-center text-slate-400 text-sm italic">
                    Nenhum item encontrado no estoque.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal: New Part / IA Scanner */}
      <AnimatePresence>
        {(isAddingPart || isScanning) && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-6">
            <motion.div 
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }} 
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-md"
              onClick={isScanning ? stopCamera : () => setIsAddingPart(false)}
            />
            
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 30 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 30 }}
              className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl overflow-hidden border border-white/20"
            >
              {isScanning ? (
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
                           <p className="text-[10px] font-bold uppercase tracking-widest text-indigo-400 mb-0.5">Identificador IA</p>
                           <p className="text-sm font-semibold">{isIdentifying ? "Processando imagem..." : "Aponte para a peça"}</p>
                         </div>
                         <button onClick={captureAndIdentify} disabled={isIdentifying} className="bg-white text-slate-900 p-2.5 rounded-xl font-bold transition-all active:scale-95 shadow-lg">
                           <Camera size={20} />
                         </button>
                      </div>
                    </div>
                  </div>
                  <div className="p-4 bg-white border-t border-slate-100 flex justify-center">
                    <button onClick={stopCamera} className="text-slate-400 text-xs font-semibold hover:text-slate-600">Sair do Scanner</button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleAddPart} className="flex flex-col h-full">
                  <div className="p-8 border-b border-slate-100 flex items-center justify-between">
                    <div>
                      <h2 className="text-xl font-bold text-slate-900 tracking-tight">Novo Ativo Técnico</h2>
                      <p className="text-xs text-slate-500">Preencha os dados do componente para o catálogo.</p>
                    </div>
                    <button type="button" onClick={() => setIsAddingPart(false)} className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-slate-100"><X size={20} /></button>
                  </div>

                  <div className="p-8 grid grid-cols-1 md:grid-cols-2 gap-6 max-h-[60vh] overflow-y-auto">
                    <InputField label="Nome da Peça" value={newPartData.name} onChange={v => setNewPartData({...newPartData, name: v})} required />
                    <InputField label="SKU / Código" value={newPartData.sku} onChange={v => setNewPartData({...newPartData, sku: v})} />
                    <InputField label="Marca" value={newPartData.brand} onChange={v => setNewPartData({...newPartData, brand: v})} />
                    <InputField label="Categoria" value={newPartData.category} onChange={v => setNewPartData({...newPartData, category: v})} />
                    <div className="md:col-span-2">
                      <InputField label="Compatibilidade" value={newPartData.compatibility} onChange={v => setNewPartData({...newPartData, compatibility: v})} />
                    </div>
                    <InputField label="Qtd Inicial" type="number" value={newPartData.quantity.toString()} onChange={v => setNewPartData({...newPartData, quantity: parseInt(v)})} />
                    <InputField label="Custo (R$)" type="number" value={newPartData.price.toString()} onChange={v => setNewPartData({...newPartData, price: parseFloat(v)})} />
                  </div>

                  <div className="p-8 bg-slate-50 border-t border-slate-100 flex justify-end gap-3 rounded-b-3xl">
                    <button type="button" onClick={() => setIsAddingPart(false)} className="px-6 py-2.5 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-100 transition-colors">Cancelar</button>
                    <button type="submit" className="px-8 py-2.5 bg-indigo-600 text-white rounded-xl text-sm font-semibold shadow-lg shadow-indigo-600/20 hover:bg-indigo-700 transition-all">Confirmar Registro</button>
                  </div>
                </form>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Detail Slideover: Part Market Search & Info */}
      <AnimatePresence>
        {selectedPart && (
          <div className="fixed inset-0 z-[60] flex items-center justify-end">
            <motion.div 
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }} 
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
              onClick={() => setSelectedPart(null)}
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
                  <span className="text-[10px] font-bold text-indigo-600 uppercase tracking-widest">{selectedPart.sku}</span>
                  <h2 className="text-2xl font-bold text-slate-900 tracking-tight mt-1">{selectedPart.name}</h2>
                </div>
                <button onClick={() => setSelectedPart(null)} className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-slate-100 transition-colors">
                  <X size={20} />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-8 space-y-12">
                {/* Internal Data Cards */}
                <section className="grid grid-cols-2 gap-4">
                  <div className="bg-slate-50 p-6 rounded-2xl border border-slate-100">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Em Estoque</p>
                    <p className={cn("text-3xl font-bold tracking-tight", selectedPart.quantity <= selectedPart.minStock ? "text-rose-500" : "text-slate-900")}>
                      {selectedPart.quantity} <span className="text-sm font-normal text-slate-400">UN</span>
                    </p>
                  </div>
                  <div className="bg-slate-50 p-6 rounded-2xl border border-slate-100">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Custo Unit.</p>
                    <p className="text-2xl font-bold text-slate-900 tracking-tight">R$ {selectedPart.price.toFixed(2)}</p>
                  </div>
                </section>

                {/* Market Intelligence - Indigo Theme */}
                <section className="bg-indigo-900 rounded-3xl p-8 shadow-xl shadow-indigo-900/10 text-white overflow-hidden relative">
                  <div className="absolute -top-10 -right-10 w-40 h-40 bg-white/5 rounded-full blur-3xl pointer-events-none" />
                  
                  <div className="flex items-center justify-between mb-8 relative z-10">
                    <div>
                      <h3 className="font-bold text-lg mb-1 leading-tight tracking-tight text-white">Cotação Real-time</h3>
                      <p className="text-[10px] text-indigo-300 uppercase tracking-widest">IA Market Analysis</p>
                    </div>
                    <button 
                      onClick={() => fetchMarketPrices(selectedPart)}
                      disabled={isLoadingMarket}
                      className="bg-white/10 hover:bg-white/20 text-white text-[10px] font-bold py-2 px-4 rounded-xl backdrop-blur-md border border-white/10 transition-all disabled:opacity-50"
                    >
                      {isLoadingMarket ? <Loader2 size={14} className="animate-spin" /> : "Sincronizar APIs"}
                    </button>
                  </div>

                  {marketInfo ? (
                    <div className="space-y-6 relative z-10">
                      <div className="flex justify-between items-end bg-white/5 p-5 rounded-2xl border border-white/5">
                        <div>
                          <p className="text-[10px] uppercase text-indigo-300 font-bold mb-1">Melhor Preço Identificado</p>
                          <p className="text-3xl font-bold">R$ {marketInfo.bestPrice.toFixed(2)}</p>
                        </div>
                        <div className="text-right">
                           <span className={cn(
                             "inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-bold uppercase",
                             marketInfo.bestPrice < selectedPart.price ? "bg-emerald-500/20 text-emerald-400" : "bg-rose-500/20 text-rose-400"
                           )}>
                             {marketInfo.bestPrice < selectedPart.price ? <TrendingDown size={10} /> : <TrendingUp size={10} />}
                             {Math.abs(((marketInfo.bestPrice / selectedPart.price - 1) * 100)).toFixed(1)}%
                           </span>
                        </div>
                      </div>

                      <div className="space-y-3">
                        <p className="text-[11px] font-bold text-indigo-300 uppercase tracking-widest">Onde Comprar</p>
                        {marketInfo.options.map((opt, i) => (
                           <a 
                             key={i} 
                             href={opt.url} 
                             target="_blank" 
                             rel="noreferrer" 
                             className="flex items-center justify-between bg-white/10 p-4 rounded-2xl hover:bg-white/20 transition-all group"
                           >
                              <div>
                                <p className="text-xs font-bold text-white mb-0.5">{opt.source}</p>
                                <p className="text-[10px] text-indigo-300">{opt.deliveryTime || "Tempo de entrega sob consulta"}</p>
                              </div>
                              <div className="flex items-center gap-3">
                                <span className="font-bold text-sm">R$ {opt.price.toFixed(2)}</span>
                                <ChevronRight size={14} className="text-indigo-400 group-hover:translate-x-1 transition-transform" />
                              </div>
                           </a>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="py-12 flex flex-col items-center opacity-40">
                       <Search size={32} className="mb-4" />
                       <p className="text-xs text-center font-medium leading-relaxed italic">
                         Inicie a pesquisa para encontrar os melhores<br />preços do mercado web automaticamente.
                       </p>
                    </div>
                  )}
                </section>

                <div className="pt-4">
                   <button className="w-full h-14 bg-indigo-600 text-white rounded-2xl font-bold flex items-center justify-center gap-3 shadow-xl shadow-indigo-600/20 hover:bg-indigo-700 transition-all active:scale-95">
                     Solicitar Cotação Direta
                     <ArrowRight size={18} />
                   </button>
                   <p className="text-center text-[10px] text-slate-400 mt-4 px-10 leading-relaxed uppercase tracking-widest">Esta ação enviará uma requisição formal aos seus fornecedores homologados.</p>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

function StatCard({ label, value, trend, valueColor = "text-slate-900" }: any) {
  return (
    <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm transition-all hover:shadow-md">
      <p className="text-slate-500 text-[10px] font-bold uppercase tracking-wider mb-2">{label}</p>
      <h3 className={cn("text-3xl font-bold tracking-tight", valueColor)}>{value}</h3>
      <p className="text-[10px] font-medium mt-2 text-slate-400 italic">{trend}</p>
    </div>
  );
}

function InputField({ label, value, onChange, type = "text", required = false }: any) {
  return (
    <div className="space-y-1.5">
      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest ml-1">{label}</label>
      <input 
        type={type}
        required={required}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full bg-slate-50 border-none rounded-xl p-3 text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all placeholder:text-slate-300"
      />
    </div>
  );
}
