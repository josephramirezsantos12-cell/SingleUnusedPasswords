import { useState, useEffect, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { Users, Search, RefreshCw, Trash2, Play, Mail, Phone, ShoppingCart, MapPin } from 'lucide-react'
import { apiFetch } from '../utils/api'

const STATUS_COLORS = {
  Pending: { bg: 'rgba(245,158,11,0.15)', color: '#f59e0b', border: 'rgba(245,158,11,0.3)' },
  Sent: { bg: 'rgba(34,197,94,0.12)', color: '#22c55e', border: 'rgba(34,197,94,0.3)' },
  Failed: { bg: 'rgba(239,68,68,0.12)', color: '#ef4444', border: 'rgba(239,68,68,0.3)' },
}

export default function Recipients() {
  const navigate = useNavigate()
  const [recipients, setRecipients] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [clearing, setClearing] = useState(false)

  const fetchRecipients = async () => {
    setLoading(true)
    try {
      const res = await apiFetch('/recipients')
      const data = await res.json()
      setRecipients(data.recipients || [])
    } catch {}
    setLoading(false)
  }

  useEffect(() => { fetchRecipients() }, [])

  const filtered = useMemo(() => {
    if (!search.trim()) return recipients
    const q = search.toLowerCase()
    return recipients.filter(r =>
      r.email?.toLowerCase().includes(q) ||
      r.first_name?.toLowerCase().includes(q) ||
      r.last_name?.toLowerCase().includes(q) ||
      r.phone?.includes(q)
    )
  }, [recipients, search])

  const total = recipients.length
  const pending = recipients.filter(r => !r._status || r._status === 'Pending').length
  const sent = recipients.filter(r => r._status === 'Sent').length
  const failed = recipients.filter(r => r._status === 'Failed').length

  const clearAll = async () => {
    if (!window.confirm('Clear all recipients?')) return
    setClearing(true)
    try {
      await apiFetch('/recipients/clear', { method: 'POST' })
      setRecipients([])
    } catch {}
    setClearing(false)
  }

  return (
    <div style={{ padding: 24, minHeight: '100vh' }}>
      {/* Header */}
      <div style={{ marginBottom: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
          <Users size={12} color="var(--purple-light)" />
          <span style={{ fontSize: 10, fontWeight: 600, color: 'var(--purple-light)', textTransform: 'uppercase', letterSpacing: '1px' }}>
            Customer List
          </span>
        </div>
        <h1 style={{ fontSize: 26, fontWeight: 700, letterSpacing: '-0.5px', color: 'var(--text-primary)' }}>
          Recipients
        </h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: 13, marginTop: 2 }}>
          Manage and view your uploaded customer data
        </p>
      </div>

      {/* Mini Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, marginBottom: 20 }}>
        {[
          { label: 'TOTAL', value: total, color: '#7c5af3' },
          { label: 'PENDING', value: pending, color: '#f59e0b' },
          { label: 'SENT', value: sent, color: '#22c55e' },
          { label: 'FAILED', value: failed, color: '#ef4444' },
        ].map(({ label, value, color }) => (
          <div key={label} style={{
            background: 'var(--bg-card)',
            border: '1px solid var(--border)',
            borderRadius: 12, padding: '14px 18px',
          }}>
            <div style={{ fontSize: 9, fontWeight: 700, letterSpacing: '1px', color, textTransform: 'uppercase', marginBottom: 4 }}>{label}</div>
            <div style={{ fontSize: 28, fontWeight: 700, color }}>{value}</div>
          </div>
        ))}
      </div>

      {/* Table Card */}
      <div style={{
        background: 'var(--bg-card)',
        border: '1px solid var(--border)',
        borderRadius: 14,
        overflow: 'hidden',
      }}>
        {/* Toolbar */}
        <div style={{
          display: 'flex', alignItems: 'center', gap: 12,
          padding: '14px 20px',
          borderBottom: '1px solid var(--border)',
          flexWrap: 'wrap',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Users size={15} color="var(--purple-light)" />
            <span style={{ fontWeight: 600, fontSize: 14 }}>Recipients</span>
            <span style={{
              fontSize: 11, color: 'var(--text-muted)',
              background: 'var(--bg-card2)', borderRadius: 20,
              padding: '2px 8px', border: '1px solid var(--border)',
            }}>
              {filtered.length} shown
            </span>
          </div>

          {/* Search */}
          <div style={{ flex: 1, position: 'relative', maxWidth: 320, marginLeft: 'auto' }}>
            <Search size={13} color="var(--text-muted)" style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)' }} />
            <input
              type="text"
              placeholder="Search name, email, phone..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              style={{
                width: '100%', padding: '7px 12px 7px 30px',
                background: 'var(--bg-card2)',
                border: '1px solid var(--border-light)',
                borderRadius: 8, color: 'var(--text-primary)', fontSize: 12.5,
              }}
            />
          </div>

          <button
            onClick={() => navigate('/upload')}
            style={{
              display: 'flex', alignItems: 'center', gap: 6,
              padding: '7px 14px',
              background: 'var(--bg-card2)',
              border: '1px solid var(--border-light)',
              borderRadius: 8, color: 'var(--text-secondary)', fontSize: 12, fontWeight: 500,
            }}
          >
            <RefreshCw size={12} />
            Replace CSV
          </button>

          <button
            onClick={clearAll}
            disabled={clearing}
            style={{
              display: 'flex', alignItems: 'center', gap: 6,
              padding: '7px 14px',
              background: 'rgba(239,68,68,0.1)',
              border: '1px solid rgba(239,68,68,0.25)',
              borderRadius: 8, color: '#ef4444', fontSize: 12, fontWeight: 500,
            }}
          >
            <Trash2 size={12} />
            Clear All
          </button>

          <button
            onClick={() => navigate('/dashboard')}
            style={{
              display: 'flex', alignItems: 'center', gap: 6,
              padding: '7px 16px',
              background: 'linear-gradient(135deg, var(--purple), var(--purple-dark))',
              borderRadius: 8, color: '#fff', fontSize: 12, fontWeight: 600,
            }}
          >
            <Play size={12} fill="#fff" />
            Start Campaign →
          </button>
        </div>

        {/* Table */}
        {loading ? (
          <div style={{ padding: '60px', textAlign: 'center', color: 'var(--text-muted)', fontSize: 13 }}>
            Loading recipients...
          </div>
        ) : filtered.length === 0 ? (
          <div style={{ padding: '60px', textAlign: 'center' }}>
            <Users size={32} color="var(--border-light)" style={{ margin: '0 auto 12px' }} />
            <div style={{ color: 'var(--text-secondary)', fontSize: 14, fontWeight: 500, marginBottom: 6 }}>
              {search ? 'No results found' : 'No recipients yet'}
            </div>
            <div style={{ color: 'var(--text-muted)', fontSize: 12 }}>
              {search ? 'Try a different search term' : 'Upload a CSV file to get started'}
            </div>
            {!search && (
              <button
                onClick={() => navigate('/upload')}
                style={{
                  marginTop: 16, padding: '8px 20px',
                  background: 'linear-gradient(135deg, var(--purple), var(--purple-dark))',
                  borderRadius: 8, color: '#fff', fontSize: 13, fontWeight: 600,
                }}
              >
                Upload CSV →
              </button>
            )}
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
              <thead>
                <tr style={{ background: 'rgba(255,255,255,0.025)' }}>
                  {['#', 'EMAIL', 'NAME', 'PHONE', 'PRODUCT ID', 'LOCATION', 'STATUS'].map(h => (
                    <th key={h} style={{
                      padding: '10px 16px', textAlign: 'left',
                      fontSize: 10, fontWeight: 600, letterSpacing: '0.8px',
                      color: 'var(--text-muted)', textTransform: 'uppercase',
                      borderBottom: '1px solid var(--border)',
                      whiteSpace: 'nowrap',
                    }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map((r, i) => {
                  const status = r._status || 'Pending'
                  const sc = STATUS_COLORS[status] || STATUS_COLORS.Pending
                  return (
                    <tr key={i} style={{ borderBottom: '1px solid var(--border)' }}
                      onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.02)'}
                      onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                    >
                      <td style={{ padding: '11px 16px', color: 'var(--text-muted)', fontWeight: 500 }}>{i + 1}</td>
                      <td style={{ padding: '11px 16px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <Mail size={11} color="var(--text-muted)" />
                          <span style={{ color: 'var(--text-primary)' }}>{r.email || '—'}</span>
                        </div>
                      </td>
                      <td style={{ padding: '11px 16px', color: 'var(--text-secondary)', maxWidth: 200 }}>
                        <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {[r.first_name, r.last_name].filter(Boolean).join(' ') || '—'}
                        </div>
                      </td>
                      <td style={{ padding: '11px 16px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--text-muted)' }}>
                          <Phone size={11} color="var(--text-muted)" />
                          {r.phone || '—'}
                        </div>
                      </td>
                      <td style={{ padding: '11px 16px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--text-muted)' }}>
                          <ShoppingCart size={11} color="var(--text-muted)" />
                          {r.sku || r._productId || '—'}
                        </div>
                      </td>
                      <td style={{ padding: '11px 16px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--text-muted)' }}>
                          <MapPin size={11} color="var(--text-muted)" />
                          —
                        </div>
                      </td>
                      <td style={{ padding: '11px 16px' }}>
                        <span style={{
                          fontSize: 11, fontWeight: 600,
                          color: sc.color, background: sc.bg,
                          border: `1px solid ${sc.border}`,
                          borderRadius: 20, padding: '3px 10px',
                          display: 'flex', alignItems: 'center', gap: 5,
                          width: 'fit-content',
                        }}>
                          <div style={{ width: 5, height: 5, borderRadius: '50%', background: sc.color }} />
                          {status}
                        </span>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
