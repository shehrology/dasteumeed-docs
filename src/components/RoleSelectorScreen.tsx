import React from "react";
import { ShieldCheck, FileText, ChevronRight } from "lucide-react";
import { ROLE_CONFIGS, TEMPLATE_LABELS, type UserRole } from "../config/roles";

interface RoleSelectorScreenProps {
  onSelectRole: (role: UserRole) => void;
}

export const RoleSelectorScreen: React.FC<RoleSelectorScreenProps> = ({ onSelectRole }) => {
  return (
    <div className="min-h-screen bg-slate-100 flex flex-col">
      <header className="bg-[#065F46] text-white px-6 py-4 shadow-sm">
        <div className="max-w-5xl mx-auto flex items-center gap-3">
          <img
            src="/assets/logo.png"
            alt="Dast-e-Umeed Welfare Logo"
            className="w-10 h-10 rounded bg-white p-0.5 object-contain"
          />
          <div>
            <h1 className="text-base font-bold leading-tight">Dast-e-Umeed Welfare — PDF Studio</h1>
            <p className="text-xs text-emerald-100">Standalone Document Generator (Urdu RTL &amp; English LTR)</p>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 py-8 sm:py-12">
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 text-[#065F46] text-xs font-bold mb-3">
            <ShieldCheck className="w-4 h-4" />
            Role-Based Document Workspace
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">Select Your Role</h2>
          <p className="text-sm text-slate-600 mt-1.5">
            Apna role select karein taake sirf aap ke mutaliqa official templates aur digital signature workspace open ho.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {ROLE_CONFIGS.map((role) => (
            <button
              key={role.id}
              type="button"
              onClick={() => onSelectRole(role.id)}
              className="group text-left bg-white rounded-xl border border-slate-200 hover:border-[#065F46] hover:shadow-md transition p-5 flex flex-col justify-between cursor-pointer"
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div>
                    <h3 className="text-base font-bold text-slate-900 group-hover:text-[#065F46]">
                      {role.label}
                    </h3>
                    <span className="urdu-text text-sm font-bold text-emerald-800 block mt-0.5" dir="rtl">
                      {role.urduLabel}
                    </span>
                  </div>
                  <span className="shrink-0 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-[#065F46] text-[11px] font-bold border border-emerald-200">
                    <FileText className="w-3 h-3" />
                    {role.templates.length} {role.templates.length === 1 ? "Template" : "Templates"}
                  </span>
                </div>

                <p className="text-xs text-slate-600 leading-relaxed mb-3">{role.description}</p>

                <ul className="space-y-1 border-t border-slate-100 pt-2.5">
                  {role.templates.slice(0, 6).map((tid) => (
                    <li key={tid} className="text-[11px] text-slate-700 flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#065F46] shrink-0" />
                      <span className="truncate">{TEMPLATE_LABELS[tid]}</span>
                    </li>
                  ))}
                  {role.templates.length > 6 && (
                    <li className="text-[11px] font-semibold text-[#065F46] pl-3">
                      + {role.templates.length - 6} more templates
                    </li>
                  )}
                  {role.canDownloadLetterhead && (
                    <li className="text-[11px] text-emerald-800 font-semibold flex items-center gap-1.5 pt-0.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0" />
                      <span>Official Blank Letterhead Download</span>
                    </li>
                  )}
                </ul>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-[#065F46]">
                <span>Open Workspace</span>
                <ChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
              </div>
            </button>
          ))}
        </div>
      </main>
    </div>
  );
};
