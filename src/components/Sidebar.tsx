import React from 'react';
import {
  LayoutGrid,
  FlaskConical,
  Atom,
  BookOpen,
  Boxes,
  Activity,
  ShieldCheck,
  PanelLeftClose,
  PanelLeftOpen,
  X,
} from 'lucide-react';
import { LabView } from '../types/lab';

interface SidebarProps {
  activeView: LabView;
  onSelect: (view: LabView) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  formulaCount: number;
  lowStockCount: number;
}

interface NavGroup {
  label: string;
  items: Array<{
    id: LabView;
    title: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: string;
    isAlert?: boolean;
  }>;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeView,
  onSelect,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  formulaCount,
  lowStockCount,
}) => {
  const groups: NavGroup[] = [
    {
      label: 'Operación',
      items: [
        { id: 'panel', title: 'Panel de Control', icon: LayoutGrid },
        { id: 'formulador', title: 'Formulador', icon: FlaskConical },
        { id: 'sintesis', title: 'Reactor de Síntesis', icon: Atom },
      ],
    },
    {
      label: 'Registro',
      items: [
        {
          id: 'biblioteca',
          title: 'Fórmulas',
          icon: BookOpen,
          badge: String(formulaCount).padStart(2, '0'),
        },
        {
          id: 'reactivos',
          title: 'Reactivos',
          icon: Boxes,
          badge: lowStockCount > 0 ? String(lowStockCount).padStart(2, '0') : undefined,
          isAlert: lowStockCount > 0,
        },
        { id: 'ensayos', title: 'Ensayos In-Vitro', icon: Activity },
      ],
    },
    {
      label: 'Calidad',
      items: [{ id: 'estabilidad', title: 'Estabilidad y pH', icon: ShieldCheck }],
    },
  ];

  const handleNav = (id: LabView) => {
    onSelect(id);
    onCloseMobile();
  };

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-[#0f1f33]/50 backdrop-blur-[1px] lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex flex-col border-r border-[#1e334d] bg-[#0f1f33] text-slate-200 transition-all duration-200 lg:sticky lg:top-0 lg:h-screen lg:shrink-0 ${
          collapsed ? 'lg:w-[68px]' : 'lg:w-[244px]'
        } ${mobileOpen ? 'w-[256px] translate-x-0' : 'w-[256px] -translate-x-full lg:translate-x-0'}`}
      >
        {/* Brand header */}
        <div className="flex h-[58px] items-center justify-between border-b border-[#1e334d] px-4">
          <button
            type="button"
            onClick={() => handleNav('panel')}
            className="flex items-center gap-2.5 overflow-hidden text-left focus-visible:outline-none"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded border border-[#0284c7]/50 bg-[#0284c7]/15 text-[#38bdf8]">
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
                <polygon points="12,2 20.5,7 20.5,17 12,22 3.5,17 3.5,7" strokeLinejoin="round" />
                <circle cx="12" cy="12" r="3" />
              </svg>
            </span>
            {!collapsed && (
              <span className="truncate font-sans text-[16px] font-semibold tracking-tight text-white">
                FarmaLab
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={collapsed ? 'Expandir panel lateral' : 'Contraer panel lateral'}
            className="hidden h-7 w-7 items-center justify-center rounded border border-transparent text-slate-400 transition-colors hover:border-[#2a4463] hover:bg-white/5 hover:text-white lg:flex"
          >
            {collapsed ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <PanelLeftClose className="h-4 w-4" />
            )}
          </button>

          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Cerrar menú"
            className="rounded p-1.5 text-slate-400 hover:bg-white/10 lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Navigation sections */}
        <nav className="flex-1 overflow-y-auto px-2.5 py-4">
          <div className="flex flex-col gap-5">
            {groups.map((group) => (
              <div key={group.label}>
                {!collapsed && (
                  <div className="mb-1.5 px-2.5 font-mono text-[10px] font-medium tracking-widest text-slate-400 uppercase">
                    {group.label}
                  </div>
                )}
                <div className="flex flex-col gap-0.5">
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const active = activeView === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleNav(item.id)}
                        title={collapsed ? item.title : undefined}
                        className={`group flex w-full items-center rounded border px-2.5 py-2 text-[13px] font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#38bdf8] ${
                          collapsed ? 'justify-center' : 'justify-between gap-2'
                        } ${
                          active
                            ? 'border-[#0284c7]/50 bg-[#0284c7]/20 text-white'
                            : 'border-transparent text-slate-300 hover:bg-white/5 hover:text-white'
                        }`}
                      >
                        <span className="flex items-center gap-2.5 overflow-hidden">
                          <Icon
                            className={`h-4 w-4 shrink-0 ${
                              active ? 'text-[#38bdf8]' : 'text-slate-400 group-hover:text-slate-200'
                            }`}
                          />
                          {!collapsed && <span className="truncate">{item.title}</span>}
                        </span>
                        {!collapsed && item.badge && (
                          <span
                            className={`font-mono text-[11px] tabular-nums ${
                              item.isAlert
                                ? 'text-amber-400'
                                : active
                                ? 'text-[#38bdf8]'
                                : 'text-slate-400'
                            }`}
                          >
                            {item.badge}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </nav>

        {!collapsed && (
          <div className="border-t border-[#1e334d] px-4 py-3 font-mono text-[10px] text-slate-400">
            Registro local · {formulaCount} fórmulas activas
          </div>
        )}
      </aside>
    </>
  );
};
