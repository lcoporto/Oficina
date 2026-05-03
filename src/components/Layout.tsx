import { Link, useLocation, useNavigate } from "react-router-dom";
import { User, signOut } from "firebase/auth";
import { auth } from "../lib/firebase";
import { 
  LayoutDashboard, 
  Package, 
  ClipboardList, 
  Calendar, 
  LogOut, 
  Menu, 
  X,
  Search,
  Plus
} from "lucide-react";
import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";

interface LayoutProps {
  children: React.ReactNode;
  user: User;
}

export default function Layout({ children, user }: LayoutProps) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = () => signOut(auth);

  const navItems = [
    { label: "Painel Principal", path: "/", icon: LayoutDashboard },
    { label: "Estoque e Peças", path: "/inventory", icon: Package },
    { label: "Ordens de Serviço", path: "/service-orders", icon: ClipboardList },
    { label: "Agendamentos", path: "/appointments", icon: Calendar },
  ];

  return (
    <div className="flex h-screen bg-slate-50 text-slate-800 overflow-hidden font-sans">
      {/* Sidebar Desktop */}
      <aside className="hidden md:flex flex-col w-64 bg-slate-900 shadow-xl z-20">
        <div className="p-8">
          <div className="flex items-center gap-3 mb-10">
            <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white font-bold text-xl shadow-lg shadow-indigo-500/20">
              A
            </div>
            <span className="text-white font-bold text-xl tracking-tight">AutoStock</span>
          </div>

          <nav className="space-y-1">
            {navItems.map((item) => {
              const isActive = location.pathname === item.path;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl font-medium text-sm transition-all ${
                    isActive
                      ? "bg-indigo-600/20 text-indigo-400 border border-indigo-500/30"
                      : "text-slate-400 hover:text-white hover:bg-white/5"
                  }`}
                >
                  <item.icon size={18} />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="mt-auto p-6 border-t border-slate-800">
          <div className="flex items-center gap-3 mb-4">
            <img 
              src={user.photoURL || ""} 
              alt="" 
              className="w-10 h-10 rounded-full border border-slate-700 bg-slate-800 object-cover" 
              referrerPolicy="no-referrer" 
            />
            <div className="flex flex-col overflow-hidden">
              <span className="text-sm text-white font-medium truncate">{user.displayName}</span>
              <span className="text-xs text-slate-500">Operador</span>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-400 hover:text-white transition-colors"
          >
            <LogOut size={16} />
            Sair do Sistema
          </button>
        </div>
      </aside>

      {/* Main Content Side */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Mobile Header */}
        <header className="md:hidden h-16 flex items-center justify-between px-6 bg-white border-b border-slate-200">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center text-white font-bold text-sm">A</div>
            <span className="font-bold tracking-tight">AutoStock</span>
          </div>
          <button onClick={() => setIsSidebarOpen(true)} className="p-2 text-slate-600">
            <Menu size={24} />
          </button>
        </header>

        {/* Global Header Desktop */}
        <header className="hidden md:flex h-20 bg-white border-b border-slate-200 px-8 items-center justify-between sticky top-0 z-10">
          <div className="relative w-96">
            <div className="absolute inset-y-0 left-3 flex items-center text-slate-400">
              <Search size={18} />
            </div>
            <input 
              type="text" 
              placeholder="Pesquisar peças, OS ou clientes..." 
              className="w-full pl-10 pr-4 py-2 bg-slate-100 border-none rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 transition-all outline-none"
            />
          </div>
          <div className="flex items-center gap-4">
            <button 
              onClick={() => navigate('/service-orders')}
              className="flex items-center gap-2 bg-indigo-600 text-white px-5 py-2.5 rounded-xl font-semibold text-sm shadow-lg shadow-indigo-200 hover:bg-indigo-700 transition-all active:scale-95"
            >
              <Plus size={18} />
              <span>Nova Ordem</span>
            </button>
            <div className="w-px h-6 bg-slate-200 mx-2" />
            <button className="w-10 h-10 flex items-center justify-center bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors relative">
              <span className="relative flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-indigo-500"></span>
              </span>
            </button>
          </div>
        </header>

        {/* Mobile Nav Overlay */}
        <AnimatePresence>
          {isSidebarOpen && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 bg-slate-900/95 backdrop-blur-sm flex flex-col p-8"
            >
              <div className="flex justify-end mb-8">
                <button onClick={() => setIsSidebarOpen(false)} className="text-white p-2 border border-slate-700 rounded-xl">
                  <X size={24} />
                </button>
              </div>
              <nav className="flex-1 flex flex-col gap-8 items-center justify-center">
                {navItems.map((item) => (
                  <Link
                    key={item.path}
                    to={item.path}
                    onClick={() => setIsSidebarOpen(false)}
                    className="text-white text-2xl font-semibold tracking-tight"
                  >
                    {item.label}
                  </Link>
                ))}
              </nav>
              <button
                onClick={handleLogout}
                className="text-rose-400 text-sm font-medium mt-8 border border-rose-500/30 p-4 rounded-xl w-full"
              >
                Encerrar Sessão
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        <main className="flex-1 overflow-y-auto">
          <div className="p-6 md:p-8 max-w-7xl mx-auto">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
