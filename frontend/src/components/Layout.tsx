import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const NAV = [
  { to: '/dashboard',    label: 'Dashboard'     },
  { to: '/investments',  label: 'Investments'   },
  { to: '/income',       label: 'Income'        },
  { to: '/expenditures', label: 'Expenditures' },
  { to: '/retirement',   label: 'Retirement'    },
]

export default function Layout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  async function handleLogout() {
    await logout()
    navigate('/login')
  }

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden">
      {/* ── Sidebar ────────────────────────────────────────────────────────── */}
      <aside className="w-56 bg-slate-900 flex flex-col shrink-0">
        <div className="px-6 py-5 border-b border-slate-700">
          <p className="text-white font-bold text-base tracking-tight">PFIMS</p>
          <p className="text-slate-400 text-xs mt-0.5">Finance Manager</p>
        </div>

        <nav className="flex-1 p-3 space-y-0.5">
          {NAV.map(({ to, label }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `block px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`
              }
            >
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="p-4 border-t border-slate-700">
          <p className="text-slate-200 text-sm font-medium truncate">
            {user?.first_name} {user?.last_name}
          </p>
          <p className="text-slate-500 text-xs truncate mt-0.5">{user?.email}</p>
          <button
            onClick={handleLogout}
            className="mt-3 text-slate-400 hover:text-white text-xs transition-colors"
          >
            Sign out →
          </button>
        </div>
      </aside>

      {/* ── Main ───────────────────────────────────────────────────────────── */}
      <main className="flex-1 overflow-auto">
        <div className="max-w-6xl mx-auto p-8">
          <Outlet />
        </div>
      </main>
    </div>
  )
}
