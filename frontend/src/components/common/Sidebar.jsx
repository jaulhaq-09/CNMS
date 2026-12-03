import React, { useState } from 'react'
import { NavLink } from 'react-router-dom'
import { useSelector } from 'react-redux'
import {
  LayoutDashboard,
  FileText,
  ClipboardList,
  CalendarPlus,
  CheckSquare,
  Newspaper,
  Building2,
  Users,
  BookOpen,
  GraduationCap,
} from 'lucide-react'
import usePermissions from '../../hooks/usePermissions'
import { PERMISSIONS } from '../../config/permissions'
import { BMS_LOGO_DATA_URL } from '../../assets/coverAssets'

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, end: true, permission: PERMISSIONS.DASHBOARD_VIEW },
  { to: '/templates', label: 'Templates', icon: FileText, permission: PERMISSIONS.TEMPLATES_VIEW },
  { to: '/reports', label: 'Reports', icon: ClipboardList, permission: PERMISSIONS.REPORTS_VIEW },
  { to: '/post', label: 'Monthly Report', icon: CalendarPlus, permission: PERMISSIONS.MONTHLY_REPORT_CREATE },
  { to: '/approvals', label: 'Approvals', icon: CheckSquare, permission: PERMISSIONS.EVENTS_APPROVE },
  { to: '/newsletters', label: 'Newsletters', icon: Newspaper, permission: PERMISSIONS.NEWSLETTER_GENERATE },
  { to: '/admin/departments', label: 'Departments', icon: Building2, permission: PERMISSIONS.DEPARTMENTS_MANAGE },
  { to: '/admin/users', label: 'Users', icon: Users, permission: PERMISSIONS.USERS_MANAGE },
  { to: '/post-publication', label: 'Publication', icon: BookOpen, permission: PERMISSIONS.EVENTS_CREATE },
  { to: '/nptel-courses', label: 'NPTEL Courses', icon: GraduationCap, permission: PERMISSIONS.EVENTS_CREATE },
]

export default function Sidebar() {
  const [collapsed, setCollapsed] = useState(false)
  const { can } = usePermissions()
  const currentUser = useSelector((state) => state.auth?.user)
  const isAdmin = currentUser?.role === 'SUPER_ADMIN'
  const isCoordinator = currentUser?.role === 'COORDINATOR'
  const isFaculty = currentUser?.role === 'FACULTY'
  const usesGoldAccent = isAdmin || isCoordinator || isFaculty

  const ADMIN_HIDDEN_PATHS = ['/post', '/approvals', '/post-publication', '/nptel-courses', '/templates']
  const COORDINATOR_HIDDEN_PATHS = ['/newsletters', '/templates']

  const visibleItems = NAV_ITEMS.filter((item) => {
    if (!can(item.permission)) return false
    if (isAdmin && ADMIN_HIDDEN_PATHS.includes(item.to)) return false
    if (isCoordinator && COORDINATOR_HIDDEN_PATHS.includes(item.to)) return false
    return true
  })

  return (
    <>
      <style>{`
        .sidebar-nav-scroll {
          scrollbar-width: thin;
          scrollbar-color: rgba(212, 160, 55, 0.35) transparent;
        }
        .sidebar-nav-scroll::-webkit-scrollbar {
          width: 5px;
        }
        .sidebar-nav-scroll::-webkit-scrollbar-track {
          background: transparent;
        }
        .sidebar-nav-scroll::-webkit-scrollbar-thumb {
          background-color: rgba(212, 160, 55, 0.35);
          border-radius: 999px;
        }
        .sidebar-nav-scroll::-webkit-scrollbar-thumb:hover {
          background-color: rgba(212, 160, 55, 0.6);
        }
      `}</style>
      <aside
        className={`shrink-0 relative overflow-hidden bg-gradient-to-b from-[#0B152B] via-[#101F42] to-[#132651] text-white h-screen flex flex-col border-r border-white/10 transition-[width] duration-200 ${
          collapsed ? 'w-[76px]' : 'w-64'
        }`}
      >
        {/* Subtle champagne & sapphire radial ambient highlights */}
        <div
          className="absolute -top-20 -left-20 w-64 h-64 rounded-full blur-3xl pointer-events-none"
          style={{ backgroundColor: usesGoldAccent ? 'rgba(212, 160, 55, 0.12)' : 'rgba(37, 99, 235, 0.14)' }}
        />
        <div
          className="absolute bottom-0 -right-16 w-56 h-56 rounded-full blur-3xl pointer-events-none"
          style={{ backgroundColor: 'rgba(13, 148, 136, 0.08)' }}
        />

        {/* Brand */}
        <div className={`relative z-10 flex items-center gap-2.5 h-16 border-b border-white/10 ${collapsed ? 'justify-center px-0' : 'px-4'}`}>
          <img
            src={BMS_LOGO_DATA_URL}
            alt="BMS Crest"
            className="h-8 w-8 rounded-full bg-white p-0.5 object-contain shrink-0 ring-1 ring-[#D4A037]/60"
          />
          {!collapsed && (
            <div className="min-w-0 flex items-center gap-2">
              <span className="font-serif font-semibold text-lg tracking-wide text-white">
                CNMS
              </span>
              <span className="text-[9.5px] uppercase tracking-[0.14em] border-l border-white/20 pl-2 text-[#FDE68A] font-semibold">
                BMSIT&amp;M
              </span>
            </div>
          )}
        </div>

        {/* Nav */}
        <div className="relative flex-1 min-h-0">
          <div className="pointer-events-none absolute top-0 left-0 right-0 h-5 bg-gradient-to-b from-[#0B152B] to-transparent z-20" />
          <nav className="sidebar-nav-scroll relative z-10 h-full overflow-y-auto px-3 py-4 space-y-1">
            {visibleItems.map((item) => {
              const label =
                isFaculty && item.to === '/post-publication'
                  ? 'Publications'
                  : isFaculty && item.to === '/nptel-courses'
                  ? 'Courses & Certifications'
                  : isCoordinator && item.to === '/reports'
                  ? 'Cluster Report'
                  : item.label
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  title={collapsed ? label : undefined}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium border-l-[3px] transition-all duration-200 ${
                      collapsed ? 'justify-center' : ''
                    } ${
                      isActive
                        ? 'border-[#D4A037] bg-white/10 text-[#FDE68A] shadow-sm'
                        : 'border-transparent text-slate-300 hover:text-white hover:bg-white/5 hover:translate-x-0.5'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <span
                        className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-all duration-200 ${
                          isActive
                            ? 'bg-gradient-to-br from-[#C9962C] to-[#FDE68A] text-[#0B152B] shadow-xs'
                            : 'bg-white/10 text-slate-200'
                        }`}
                      >
                        <item.icon size={15} strokeWidth={2} />
                      </span>
                      {!collapsed && <span className="truncate">{label}</span>}
                    </>
                  )}
                </NavLink>
              )
            })}
          </nav>
          <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-5 bg-gradient-to-t from-[#132651] to-transparent z-20" />
        </div>

        {/* Collapse toggle */}
        <div className="relative z-10 px-3 py-3.5 border-t border-white/10">
          <button
            type="button"
            onClick={() => setCollapsed((v) => !v)}
            className="w-full flex items-center justify-center gap-2 py-2 rounded-xl text-xs text-slate-300 border border-white/15 hover:bg-white/10 hover:text-white hover:border-[#D4A037]/50 transition-all cursor-pointer"
          >
            <span className="text-sm leading-none">{collapsed ? '»' : '«'}</span>
            {!collapsed && <span>Collapse</span>}
          </button>
        </div>
      </aside>
    </>
  )
}
