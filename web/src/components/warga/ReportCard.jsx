import React from 'react';
import { StatusBadge, PriorityBadge, CategoryBadge } from '../common/Badge';
import { formatDateTime, calculateSLA } from '../../utils/storage';
import { MapPin, Clock, ArrowRight, Star, ShieldCheck, Sparkles } from 'lucide-react';

export default function ReportCard({ report, onClick, onOpenRating }) {
  const slaInfo = calculateSLA(report);

  return (
    <div 
      onClick={onClick}
      className="bg-white rounded-2xl border border-slate-200 hover:border-blue-400 hover:shadow-md transition-all p-4 sm:p-5 flex flex-col justify-between cursor-pointer group"
    >
      <div>
        {/* Top meta */}
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="font-mono text-[11px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
              {report.id}
            </span>
            <CategoryBadge categoryId={report.category} />
            <PriorityBadge priority={report.priority} />
          </div>
          <StatusBadge status={report.status} size="sm" />
        </div>

        {/* Title */}
        <h3 className="font-bold text-sm sm:text-base text-slate-900 group-hover:text-blue-600 transition-colors line-clamp-2">
          {report.title}
        </h3>

        {/* Description snippet */}
        <p className="text-xs text-slate-500 mt-1 line-clamp-2 leading-relaxed">
          {report.description}
        </p>

        {/* Photo thumbnail */}
        {report.photos?.before && (
          <div className="mt-3 relative h-28 rounded-xl overflow-hidden bg-slate-100">
            <img 
              src={report.photos.before} 
              alt={report.title} 
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            />
            {report.status === 'selesai' && (
              <span className="absolute bottom-2 right-2 bg-emerald-600/90 text-white text-[10px] font-bold px-2 py-0.5 rounded backdrop-blur-xs flex items-center gap-1">
                <Sparkles className="w-3 h-3" />
                Selesai Diperbaiki
              </span>
            )}
          </div>
        )}
      </div>

      {/* Footer Info */}
      <div className="mt-4 pt-3 border-t border-slate-100 space-y-2">
        <div className="flex items-center justify-between text-[11px] text-slate-500">
          <span className="flex items-center gap-1 truncate max-w-[180px]">
            <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span className="truncate">{report.location?.address}</span>
          </span>
          <span className="font-mono shrink-0">{formatDateTime(report.createdAt)}</span>
        </div>

        {/* SLA & Rating Row */}
        <div className="flex items-center justify-between pt-1">
          {report.disposition ? (
            <span className="text-[10px] text-slate-500 truncate max-w-[200px]">
              Dinas: <strong>{report.disposition.departmentName.split('(')[1]?.replace(')', '') || report.disposition.departmentName}</strong>
            </span>
          ) : (
            <span className="text-[10px] text-amber-600 font-medium">
              Menunggu Triase Admin
            </span>
          )}

          {report.status === 'selesai' && !report.rating && onOpenRating ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onOpenRating(report);
              }}
              className="text-[11px] font-bold text-amber-700 bg-amber-50 hover:bg-amber-100 px-2 py-0.5 rounded border border-amber-200 flex items-center gap-1"
            >
              <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
              Beri Ulasan
            </button>
          ) : report.rating ? (
            <span className="text-[11px] font-bold text-amber-600 flex items-center gap-1">
              <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
              {report.rating.stars}.0
            </span>
          ) : (
            <span className="text-blue-600 text-[11px] font-semibold flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
              Detail <ArrowRight className="w-3 h-3" />
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
