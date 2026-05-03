import { signInWithPopup, GoogleAuthProvider } from "firebase/auth";
import { auth } from "../lib/firebase";
import { motion } from "motion/react";
import { LogIn, Wrench } from "lucide-react";

export default function Login() {
  const handleLogin = async () => {
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
    } catch (error) {
      console.error("Login failed:", error);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-slate-50 p-4 relative overflow-hidden">
      {/* Background Refinements */}
      <div className="absolute top-0 right-0 w-96 h-96 bg-indigo-500/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-96 h-96 bg-indigo-500/5 rounded-full blur-3xl translate-y-1/2 -translate-x-1/2 pointer-events-none" />

      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="w-full max-w-md bg-white rounded-3xl shadow-[0_32px_64px_-12px_rgba(0,0,0,0.08)] border border-slate-100 p-10 relative z-10"
      >
        <div className="flex items-center gap-4 mb-10">
          <div className="w-12 h-12 bg-indigo-900 rounded-2xl flex items-center justify-center text-white shadow-xl shadow-indigo-900/10">
            <Wrench size={24} />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 leading-none">AUTOSTOCK</h1>
            <p className="text-[10px] font-bold text-indigo-500 uppercase tracking-[0.3em] mt-1.5 ml-0.5">Workshop Intelligence</p>
          </div>
        </div>

        <h2 className="text-xl font-semibold text-slate-900 tracking-tight mb-4">Bem-vindo à sua Oficina Digital.</h2>

        <p className="text-sm text-slate-500 mb-8 leading-relaxed">
          Otimize seu fluxo de trabalho com IA, gerencie inventários e agilize atendimentos em uma única plataforma técnica de alto desempenho.
        </p>

        <button
          onClick={handleLogin}
          className="w-full flex items-center justify-center gap-3 bg-indigo-600 text-white py-4 px-6 rounded-2xl font-bold text-sm shadow-xl shadow-indigo-600/20 hover:bg-indigo-700 transition-all active:scale-95 group"
        >
          <LogIn size={18} className="group-hover:translate-x-1 transition-transform" />
          <span>Acessar Dashboard Interno</span>
        </button>

        <div className="mt-12 pt-8 border-t border-slate-100 text-[10px] font-bold text-slate-400 text-center uppercase tracking-[0.15em] leading-loose">
          Ambiente restrito • Uso Profissional<br />
          <span className="opacity-60 italic mt-2 block">© 2026 AutoStock Solutions</span>
        </div>
      </motion.div>
    </div>
  );
}
