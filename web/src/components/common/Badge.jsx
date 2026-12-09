import React from 'react';
import { STATUS_LIST, CATEGORIES } from '../../data/mockData';
import { AlertTriangle, Clock, CheckCircle, ShieldAlert, Sparkles, XCircle, Flame } from 'lucide-react';

export function StatusBadge({ status, size = 'md' }) {
  const item = STATUS_LIST.find(s => s.id === status) || { label: status, color: 'bg-slate-100 text-slate-700 border-slate-300' };
  
  const sizeClasses = size === 'sm' 
    ? 'text-[11px] px-2 py-0.5' 
    : 'text-xs px-2.5 py-1 font-semibold';

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border ${item.color} ${sizeClasses} shadow-2xs`}>
      <span className="w-1.5 h-1.5 rounded-full bg-current opacity-80" />
      {item.label}
    </span>
  );
}

export function PriorityBadge({ priority }) {
  switch (priority) {
    case 'Darurat':
      return (
        <span className="inline-flex items-center gap-1 rounded-md bg-red-100 text-red-800 border border-red-300 text-xs px-2 py-0.5 font-bold">
          <Flame className="w-3 h-3 text-red-600 fill-red-500" />
          Darurat
        </span>
      );
    case 'Tinggi':
      return (
        <span className="inline-flex items-center gap-1 rounded-md bg-orange-100 text-orange-800 border border-orange-300 text-xs px-2 py-0.5 font-semibold">
          <AlertTriangle className="w-3 h-3 text-orange-600" />
          Tinggi
        </span>
      );
    case 'Sedang':
      return (
        <span className="inline-flex items-center gap-1 rounded-md bg-blue-100 text-blue-800 border border-blue-300 text-xs px-2 py-0.5 font-medium">
          Sedang
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 text-slate-700 border border-slate-300 text-xs px-2 py-0.5 font-medium">
          Rendah
        </span>
      );
  }
}

export function CategoryBadge({ categoryId }) {
  const cat = CATEGORIES.find(c => c.id === categoryId) || { name: categoryId, color: 'slate' };
  
  const colorMap = {
    blue: 'bg-blue-50 text-blue-700 border-blue-200',
    emerald: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    amber: 'bg-amber-50 text-amber-700 border-amber-200',
    cyan: 'bg-cyan-50 text-cyan-700 border-cyan-200',
    red: 'bg-red-50 text-red-700 border-red-200',
    purple: 'bg-purple-50 text-purple-700 border-purple-200',
    slate: 'bg-slate-50 text-slate-700 border-slate-200',
  };

  return (
    <span className={`inline-flex items-center gap-1 rounded-md border text-xs px-2 py-0.5 font-medium ${colorMap[cat.color] || colorMap.slate}`}>
      {cat.name}
    </span>
  );
}
