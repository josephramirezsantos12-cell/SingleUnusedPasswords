import { useState, useEffect } from 'react'
import { useAuth } from '../context/AuthContext'
import {
  Shield, Plus, Trash2, Key, User, Crown, RefreshCw,
  Eye, EyeOff, Check, X
} from 'lucide-react'

const API = '/api'

function apiFetch(path, opts = {}, token) {
  return fetch(`${API}${path}`, {
    ...opts,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}`, ...(opts.headers || {}) },
  }).then(r => r.json())
}

export default function Admin() {
  const { user, token } = useAuth()
  const [users,   setUsers]   = useState([])
  const [loading, setLoading] = useState(true)
  const [error,   setError]   = useState(null)

  // Create form
  const [showCreate, setShowCreate] = useState(false)
  const [newUser,    setNewUser]    = useState({ username: '', password: '', role: 'user' })
  const [creating,   setCreating]   = useState(false)
  const [createErr,  setCreateErr]  = useState(null)
  const [showNewPwd, setShowNewPwd] = useState(false)

  // Change password modal
  const [pwdModal,   setPwdModal]   = useState(null)  // { id, username }
  const [newPwd,     setNewPwd]     = useState('')
  const [savingPwd,  setSavingPwd]  = useState(false)
  const [showChgPwd, setShowChgPwd] = useState(false)

  const loadUsers = async () => {
    setLoading(true)
    const d = await apiFetch('/admin/users', {}, token())
    if (d.users) setUsers(d.users); else setError(d.error)
    setLoading(false)
  }

  useEffect(() => { loadUsers() }, [])

  const createUser = async () => {
    if (!newUser.username || !newUser.password) { setCreateErr('Fill all fields'); return }
    setCreating(true); setCreateErr(null)
    const d = await apiFetch('/admin/users', {
      method: 'POST', body: JSON.stringify(newUser),
    }, token())
    if (d.user) {
      setUsers(u => [...u, d.user])
      setNewUser({ username: '', password: '', role: 'user' })
      setShowCreate(false)
    } else setCreateErr(d.error)
    setCreating(false)
  }

  const deleteUser = async (id) => {
    if (!window.confirm('Delete this user?')) return
    const d = await apiFetch(`/admin/users/${id}`, { method: 'DELETE' }, token())
    if (d.success) setUsers(u => u.filter(x => x.id !== id))
    else alert(d.error)
  }

  const changePassword = async () => {
    if (!newPwd) return
    setSavingPwd(true)
    const d = await apiFetch(`/admin/users/${pwdModal.id}`, {
      method: 'PATCH', body: JSON.stringify({ password: newPwd }),
    }, token())
    setSavingPwd(false)
    if (d.user) { setPwdModal(null); setNewPwd('') }
    else alert(d.error)
  }

  const toggleRole = async (u) => {
    const newRole = u.role === 'admin' ? 'user' : 'admin'
    const d = await apiFetch(`/admin/users/${u.id}`, {
      method: 'PATCH', body: JSON.stringify({ role: newRole }),
    }, token())
    if (d.user) setUsers(prev => prev.map(x => x.id === u.id ? { ...x, role: newRole } : x))
    else alert(d.error)
  }

  return (
    <div style={{ padding: 24, minHeight: '100vh' }}>
      {/* Header */}
      <div style={{ marginBottom: 26 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
          <Shield size={12} color="var(--purple-light)" />
          <span style={{ fontSize: 10, fontWeight: 600, color: 'var(--purple-light)', textTransform: 'uppercase', letterSpacing: '1px' }}>
            Admin Panel
          </span>
        </div>
        <h1 style={{ fontSize: 26, fontWeight: 700, letterSpacing: '-0.5px' }}>User Management</h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: 13, marginTop: 2 }}>
          Create and manage user accounts
        </p>
      </div>

      {/* Stat pills */}
      <div style={{ display: 'flex', gap: 12, marginBottom: 22 }}>
        {[
          { label: 'Total Users', value: users.length, color: 'var(--purple-light)', bg: 'rgba(124,90,243,0.12)' },
          { label: 'Admins', value: users.filter(u => u.role === 'admin').length, color: '#f59e0b', bg: 'rgba(245,158,11,0.12)' },
          { label: 'Regular Users', value: users.filter(u => u.role === 'user').length, color: '#22c55e', bg: 'rgba(34,197,94,0.12)' },
        ].map(s => (
          <div key={s.label} style={{
            padding: '10px 18px', borderRadius: 10,
            background: s.bg, border: `1px solid ${s.bg.replace('0.12', '0.25')}`,
            display: 'flex', alignItems: 'center', gap: 10,
          }}>
            <span style={{ fontSize: 22, fontWeight: 700, color: s.color }}>{s.value}</span>
            <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{s.label}</span>
          </div>
        ))}
      </div>

      {/* Users Table Card */}
      <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 14, overflow: 'hidden' }}>
        {/* Toolbar */}
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '13px 20px', borderBottom: '1px solid var(--border)',
        }}>
          <span style={{ fontWeight: 600, fontSize: 14 }}>All Users</span>
          <div style={{ display: 'flex', gap: 8 }}>
            <button onClick={loadUsers} style={{
              display: 'flex', alignItems: 'center', gap: 6, padding: '7px 12px',
              background: 'var(--bg-card2)', border: '1px solid var(--border-light)',
              borderRadius: 8, color: 'var(--text-secondary)', fontSize: 12,
            }}>
              <RefreshCw size={12} /> Refresh
            </button>
            <button onClick={() => setShowCreate(v => !v)} style={{
              display: 'flex', alignItems: 'center', gap: 6, padding: '7px 14px',
              background: showCreate ? 'rgba(239,68,68,0.1)' : 'linear-gradient(135deg,var(--purple),var(--purple-dark))',
              border: showCreate ? '1px solid rgba(239,68,68,0.3)' : 'none',
              borderRadius: 8, color: showCreate ? '#ef4444' : '#fff', fontSize: 12, fontWeight: 600,
            }}>
              {showCreate ? <><X size={12} /> Cancel</> : <><Plus size={12} /> Add User</>}
            </button>
          </div>
        </div>

        {/* Create User Form */}
        {showCreate && (
          <div style={{
            padding: '16px 20px', borderBottom: '1px solid var(--border)',
            background: 'rgba(124,90,243,0.04)',
            display: 'flex', alignItems: 'flex-end', gap: 12, flexWrap: 'wrap',
          }}>
            <div>
              <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', marginBottom: 5 }}>USERNAME</label>
              <input
                type="text" autoFocus placeholder="john_doe"
                value={newUser.username}
                onChange={e => setNewUser(u => ({ ...u, username: e.target.value }))}
                style={{ padding: '8px 12px', background: 'var(--bg-card2)', border: '1px solid var(--border-light)', borderRadius: 8, color: 'var(--text-primary)', fontSize: 13, width: 160 }}
              />
            </div>
            <div style={{ position: 'relative' }}>
              <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', marginBottom: 5 }}>PASSWORD</label>
              <input
                type={showNewPwd ? 'text' : 'password'} placeholder="••••••••"
                value={newUser.password}
                onChange={e => setNewUser(u => ({ ...u, password: e.target.value }))}
                style={{ padding: '8px 36px 8px 12px', background: 'var(--bg-card2)', border: '1px solid var(--border-light)', borderRadius: 8, color: 'var(--text-primary)', fontSize: 13, width: 160 }}
              />
              <button type="button" onClick={() => setShowNewPwd(v => !v)} style={{
                position: 'absolute', right: 10, bottom: 9, background: 'none', color: 'var(--text-muted)', padding: 0,
              }}>
                {showNewPwd ? <EyeOff size={13} /> : <Eye size={13} />}
              </button>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', marginBottom: 5 }}>ROLE</label>
              <select
                value={newUser.role}
                onChange={e => setNewUser(u => ({ ...u, role: e.target.value }))}
                style={{ padding: '8px 12px', background: 'var(--bg-card2)', border: '1px solid var(--border-light)', borderRadius: 8, color: 'var(--text-primary)', fontSize: 13 }}
              >
                <option value="user">User</option>
                <option value="admin">Admin</option>
              </select>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              {createErr && <span style={{ fontSize: 11, color: '#fca5a5' }}>{createErr}</span>}
              <button onClick={createUser} disabled={creating} style={{
                display: 'flex', alignItems: 'center', gap: 6, padding: '8px 16px',
                background: 'linear-gradient(135deg,var(--purple),var(--purple-dark))',
                borderRadius: 8, color: '#fff', fontSize: 12, fontWeight: 600,
              }}>
                {creating
                  ? <div style={{ width: 14, height: 14, border: '2px solid rgba(255,255,255,0.4)', borderTopColor: '#fff', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
                  : <><Check size={13} /> Create</>
                }
              </button>
            </div>
          </div>
        )}

        {/* Table */}
        {loading
          ? <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>Loading...</div>
          : (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ background: 'var(--bg-secondary)' }}>
                {['USERNAME', 'ROLE', 'CREATED', 'ACTIONS'].map(h => (
                  <th key={h} style={{
                    padding: '10px 20px', textAlign: 'left',
                    fontSize: 10, fontWeight: 600, letterSpacing: '0.8px',
                    color: 'var(--text-muted)', textTransform: 'uppercase',
                    borderBottom: '1px solid var(--border)',
                  }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {users.map(u => (
                <tr key={u.id}
                  style={{ borderBottom: '1px solid var(--border)', transition: 'background 0.1s' }}
                  onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.022)'}
                  onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                >
                  <td style={{ padding: '13px 20px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <div style={{
                        width: 32, height: 32, borderRadius: 8,
                        background: u.role === 'admin' ? 'rgba(245,158,11,0.15)' : 'rgba(124,90,243,0.12)',
                        border: `1px solid ${u.role === 'admin' ? 'rgba(245,158,11,0.3)' : 'rgba(124,90,243,0.25)'}`,
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                      }}>
                        {u.role === 'admin'
                          ? <Crown size={14} color="#f59e0b" />
                          : <User  size={14} color="var(--purple-light)" />
                        }
                      </div>
                      <div>
                        <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{u.username}</div>
                        {u.id === user?.id && (
                          <div style={{ fontSize: 10, color: 'var(--purple-light)', marginTop: 1 }}>You</div>
                        )}
                      </div>
                    </div>
                  </td>
                  <td style={{ padding: '13px 20px' }}>
                    <button
                      onClick={() => u.id !== user?.id && toggleRole(u)}
                      title={u.id === user?.id ? "Can't change your own role" : "Click to toggle role"}
                      style={{
                        display: 'inline-flex', alignItems: 'center', gap: 5,
                        fontSize: 11, fontWeight: 600,
                        color:   u.role === 'admin' ? '#f59e0b' : '#22c55e',
                        background: u.role === 'admin' ? 'rgba(245,158,11,0.12)' : 'rgba(34,197,94,0.10)',
                        border: `1px solid ${u.role === 'admin' ? 'rgba(245,158,11,0.3)' : 'rgba(34,197,94,0.3)'}`,
                        borderRadius: 20, padding: '3px 10px',
                        cursor: u.id === user?.id ? 'default' : 'pointer',
                      }}
                    >
                      {u.role === 'admin' ? <Crown size={10} /> : <User size={10} />}
                      {u.role}
                    </button>
                  </td>
                  <td style={{ padding: '13px 20px', color: 'var(--text-muted)', fontSize: 12 }}>
                    {new Date(u.createdAt).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' })}
                  </td>
                  <td style={{ padding: '13px 20px' }}>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button
                        onClick={() => { setPwdModal(u); setNewPwd(''); setShowChgPwd(false) }}
                        style={{
                          display: 'flex', alignItems: 'center', gap: 5, padding: '6px 11px',
                          background: 'rgba(124,90,243,0.1)', border: '1px solid rgba(124,90,243,0.25)',
                          borderRadius: 7, color: 'var(--purple-light)', fontSize: 12,
                        }}
                      >
                        <Key size={12} /> Password
                      </button>
                      {u.id !== user?.id && (
                        <button
                          onClick={() => deleteUser(u.id)}
                          style={{
                            display: 'flex', alignItems: 'center', gap: 5, padding: '6px 11px',
                            background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.25)',
                            borderRadius: 7, color: '#ef4444', fontSize: 12,
                          }}
                        >
                          <Trash2 size={12} /> Delete
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Change Password Modal */}
      {pwdModal && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000,
        }} onClick={e => { if (e.target === e.currentTarget) setPwdModal(null) }}>
          <div style={{
            background: 'var(--bg-card)', border: '1px solid var(--border)',
            borderRadius: 14, padding: 28, width: 340,
          }}>
            <h3 style={{ fontWeight: 600, fontSize: 15, marginBottom: 4 }}>Change Password</h3>
            <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 20 }}>
              User: <strong style={{ color: 'var(--text-primary)' }}>{pwdModal.username}</strong>
            </p>
            <div style={{ position: 'relative', marginBottom: 18 }}>
              <input
                type={showChgPwd ? 'text' : 'password'}
                autoFocus
                placeholder="New password"
                value={newPwd}
                onChange={e => setNewPwd(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && changePassword()}
                style={{
                  width: '100%', padding: '10px 40px 10px 14px', boxSizing: 'border-box',
                  background: 'var(--bg-card2)', border: '1px solid var(--border-light)',
                  borderRadius: 9, color: 'var(--text-primary)', fontSize: 14,
                }}
              />
              <button type="button" onClick={() => setShowChgPwd(v => !v)} style={{
                position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)',
                background: 'none', color: 'var(--text-muted)', padding: 0,
              }}>
                {showChgPwd ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button onClick={() => setPwdModal(null)} style={{
                flex: 1, padding: '9px', background: 'var(--bg-card2)',
                border: '1px solid var(--border-light)', borderRadius: 8,
                color: 'var(--text-secondary)', fontSize: 13,
              }}>Cancel</button>
              <button onClick={changePassword} disabled={savingPwd || !newPwd} style={{
                flex: 1, padding: '9px',
                background: 'linear-gradient(135deg,var(--purple),var(--purple-dark))',
                borderRadius: 8, color: '#fff', fontSize: 13, fontWeight: 600,
                opacity: savingPwd || !newPwd ? 0.6 : 1,
              }}>
                {savingPwd ? 'Saving...' : 'Save Password'}
              </button>
            </div>
          </div>
        </div>
      )}

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  )
}
