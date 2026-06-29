import { NavLink, useNavigate } from 'react-router-dom'
import { LayoutDashboard, Upload, Users, Settings, Zap, Shield, LogOut, Crown, User } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

const navItems = [
  { to: '/dashboard',  icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/upload',     icon: Upload,           label: 'Upload CSV' },
  { to: '/recipients', icon: Users,            label: 'Recipients' },
  { to: '/settings',   icon: Settings,         label: 'Settings' },
]

export default function Sidebar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/login', { replace: true })
  }

  return (
    <aside style={{
      width: 220, minWidth: 220,
      background: 'var(--bg-secondary)',
      borderRight: '1px solid var(--border)',
      display: 'flex', flexDirection: 'column',
      height: '100vh', position: 'sticky', top: 0,
    }}>
      {/* Logo */}
      <div style={{
        padding: '20px 20px 16px', borderBottom: '1px solid var(--border)',
        display: 'flex', alignItems: 'center', gap: 10,
      }}>
        <div style={{
          width: 32, height: 32, borderRadius: 8,
          background: 'linear-gradient(135deg, var(--purple), var(--purple-dark))',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <Zap size={16} color="#fff" fill="#fff" />
        </div>
        <div>
          <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)', letterSpacing: '-0.3px' }}>
            CampaignPro
          </div>
          <div style={{ fontSize: 10, color: 'var(--text-muted)', letterSpacing: '0.5px', textTransform: 'uppercase' }}>
            BigCommerce
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav style={{ flex: 1, padding: '12px 10px', overflowY: 'auto' }}>
        {navItems.map(({ to, icon: Icon, label }) => (
          <NavLink key={to} to={to} style={({ isActive }) => ({
            display: 'flex', alignItems: 'center', gap: 10,
            padding: '9px 12px', borderRadius: 8, marginBottom: 2,
            textDecoration: 'none', fontSize: 13.5,
            fontWeight: isActive ? 600 : 400,
            color: isActive ? '#fff' : 'var(--text-secondary)',
            background: isActive ? 'rgba(124,90,243,0.18)' : 'transparent',
            transition: 'all 0.15s',
          })}>
            {({ isActive }) => (
              <>
                <Icon size={16} color={isActive ? 'var(--purple-light)' : 'var(--text-muted)'} strokeWidth={isActive ? 2.5 : 2} />
                {label}
              </>
            )}
          </NavLink>
        ))}

        {/* Admin link — only for admins */}
        {user?.role === 'admin' && (
          <>
            <div style={{ height: 1, background: 'var(--border)', margin: '10px 4px' }} />
            <NavLink to="/admin" style={({ isActive }) => ({
              display: 'flex', alignItems: 'center', gap: 10,
              padding: '9px 12px', borderRadius: 8, marginBottom: 2,
              textDecoration: 'none', fontSize: 13.5,
              fontWeight: isActive ? 600 : 400,
              color: isActive ? '#fff' : 'var(--text-secondary)',
              background: isActive ? 'rgba(245,158,11,0.18)' : 'transparent',
              transition: 'all 0.15s',
            })}>
              {({ isActive }) => (
                <>
                  <Shield size={16} color={isActive ? '#f59e0b' : 'var(--text-muted)'} strokeWidth={isActive ? 2.5 : 2} />
                  Admin Panel
                </>
              )}
            </NavLink>
          </>
        )}
      </nav>

      {/* User info + logout */}
      <div style={{ borderTop: '1px solid var(--border)' }}>
        {/* User card */}
        <div style={{
          display: 'flex', alignItems: 'center', gap: 10,
          padding: '12px 16px', borderBottom: '1px solid var(--border)',
        }}>
          <div style={{
            width: 30, height: 30, borderRadius: 8, flexShrink: 0,
            background: user?.role === 'admin' ? 'rgba(245,158,11,0.15)' : 'rgba(124,90,243,0.15)',
            border: `1px solid ${user?.role === 'admin' ? 'rgba(245,158,11,0.3)' : 'rgba(124,90,243,0.3)'}`,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            {user?.role === 'admin'
              ? <Crown size={13} color="#f59e0b" />
              : <User  size={13} color="var(--purple-light)" />
            }
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {user?.username}
            </div>
            <div style={{ fontSize: 10, color: user?.role === 'admin' ? '#f59e0b' : 'var(--text-muted)', textTransform: 'capitalize' }}>
              {user?.role}
            </div>
          </div>
        </div>

        {/* Bottom: status + logout */}
        <div style={{ padding: '10px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, color: 'var(--text-muted)' }}>
            <div style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--green)', boxShadow: '0 0 6px var(--green)' }} />
            API Server Online
          </div>
          <button
            onClick={handleLogout}
            title="Logout"
            style={{
              display: 'flex', alignItems: 'center', gap: 5,
              padding: '5px 9px', borderRadius: 7,
              background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)',
              color: '#ef4444', fontSize: 11, fontWeight: 500,
            }}
          >
            <LogOut size={11} /> Logout
          </button>
        </div>
      </div>
    </aside>
  )
}
