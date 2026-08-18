import React from 'react';
import { useWarehouse } from '../../context/WarehouseContext';
import { X, CheckCircle, AlertTriangle, AlertCircle, Info, Sparkles } from 'lucide-react';

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useWarehouse();

  if (toasts.length === 0) return null;

  return (
    <div className="fixed top-20 right-4 z-50 flex flex-col space-y-2 max-w-sm w-full pointer-events-none">
      {toasts.map((toast) => {
        let borderColor = 'border-cyan-500/40 bg-[#151B23] text-cyan-300';
        let Icon = Sparkles;

        if (toast.type === 'critical') {
          borderColor = 'border-rose-500/50 bg-[#1A1215] text-rose-300';
          Icon = AlertCircle;
        } else if (toast.type === 'warning') {
          borderColor = 'border-amber-500/50 bg-[#191612] text-amber-300';
          Icon = AlertTriangle;
        } else if (toast.type === 'success') {
          borderColor = 'border-emerald-500/50 bg-[#101815] text-emerald-300';
          Icon = CheckCircle;
        } else if (toast.type === 'info') {
          borderColor = 'border-slate-600 bg-[#151B23] text-slate-200';
          Icon = Info;
        }

        return (
          <div
            key={toast.id}
            className={`pointer-events-auto p-3.5 rounded-xl border shadow-2xl backdrop-blur-md flex items-start space-x-3 transition-all transform animate-in slide-in-from-top-2 duration-200 ${borderColor}`}
          >
            <Icon className="w-5 h-5 shrink-0 mt-0.5" />
            <div className="flex-1 pr-2">
              <div className="font-bold text-xs tracking-tight text-[#F5F7FA]">{toast.title}</div>
              <div className="text-[11px] text-[#8B96A7] mt-0.5 leading-snug">{toast.description}</div>
            </div>
            <button
              onClick={() => dismissToast(toast.id)}
              className="text-[#8B96A7] hover:text-white transition-colors p-1"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
