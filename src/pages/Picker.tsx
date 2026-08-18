import React from 'react';
import { PickerTerminal } from '../components/Picker/PickerTerminal';
import { Smartphone, ShieldCheck, Zap, Info } from 'lucide-react';

export const Picker: React.FC = () => {
  return (
    <div className="space-y-4 pb-8">
      {/* Header */}
      <div className="text-center sm:text-left pb-1">
        <h1 className="text-xl sm:text-2xl font-black text-[#F5F7FA] tracking-tight font-mono">
          PICKER <span className="text-cyan-400">TERMINAL</span>
        </h1>
        <p className="text-xs text-[#8B96A7] mt-0.5">
          Zero-training mobile fulfillment interface with FEFO barcode verification & autonomous exception handling.
        </p>
      </div>

      {/* Terminal View */}
      <PickerTerminal />
    </div>
  );
};
