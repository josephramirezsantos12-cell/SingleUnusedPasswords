import { useState, useEffect } from 'react'
import { Settings as SettingsIcon, Key, Plus, Trash2, Eye, EyeOff, CheckCircle, AlertCircle, Wifi, WifiOff, Loader } from 'lucide-react'

const API = '/api'

export default function Settings() {
  const [keys, setKeys] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [saving, setSaving] = useState(false)
  const [result, setResult] = useState(null)
  const [form, setForm] = useState({ storeHash: '', accessToken: '', clientId: '', label: '' })
  const [revealed, setRevealed] = useState({})
  const [testResults, setTestResults] = useState({})

  const fetchKeys = async () => {
    setLoading(true)
    try {
      const res = await fetch(`${API}/settings`)
      const data = await res.json()
      setKeys(data.keys || [])
    } catch {}
    setLoading(false)
  }

  useEffect(() => { fetchKeys() }, [])

  const saveKey = async () => {
    if (!form.storeHash || !form.accessToken) {
      setResult({ type: 'error', message: 'Store Hash and Access Token are required' })
      return
    }
    setSaving(true)
    setResult(null)
    try {
      const res = await fetch(`${API}/settings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      const data = await res.json()
      if (res.ok) {
        setResult({ type: 'success', message: 'API credentials saved successfully' })
        setForm({ storeHash: '', accessToken: '', clientId: '', label: '' })
        setShowForm(false)
        fetchKeys()
      } else {
        setResult({ type: 'error', message: data.error || 'Failed to save credentials' })
      }
    } catch {
      setResult({ type: 'error', message: 'Server error — could not save' })
    }
    setSaving(false)
  }

  const testKey = async (id) => {
    setTestResults(r => ({ ...r, [id]: { state: 'testing' } }))
    try {
      const res = await fetch(`${API}/settings/${id}/test`, { method: 'POST' })
      const data = await res.json()
      setTestResults(r => ({ ...r, [id]: data.connected
        ? { state: 'connected', storeName: data.storeName, domain: data.domain }
        : { state: 'failed', error: data.error }
      }))
    } catch {
      setTestResults(r => ({ ...r, [id]: { state: 'failed', error: 'Network error' } }))
    }
  }

  const deleteKey = async (id) => {
    if (!window.confirm('Delete this API key?')) return
    try {
      await fetch(`${API}/settings/${id}`, { method: 'DELETE' })
      fetchKeys()
    } catch {}
  }

  const mask = (str) => str ? str.slice(0, 6) + '•'.repeat(Math.max(0, str.length - 6)) : ''

  return (
    <div style={{ padding: 24, minHeight: '100vh' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 28 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
            <Key size={12} color="var(--purple-light)" />
            <span style={{ fontSize: 10, fontWeight: 600, color: 'var(--purple-light)', textTransform: 'uppercase', letterSpacing: '1px' }}>
              API Credentials
            </span>
          </div>
          <h1 style={{ fontSize: 26, fontWeight: 700, letterSpacing: '-0.5px', color: 'var(--text-primary)' }}>
            Settings
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: 13, marginTop: 2 }}>
            Manage your BigCommerce API credentials and sending capacity
          </p>
        </div>
        <button
          onClick={() => { setShowForm(true); setResult(null) }}
          style={{
            display: 'flex', alignItems: 'center', gap: 7,
            padding: '9px 18px',
            background: 'linear-gradient(135deg, var(--purple), var(--purple-dark))',
            borderRadius: 9, color: '#fff', fontSize: 13, fontWeight: 600,
          }}
        >
          <Plus size={15} />
          Add API Key
        </button>
      </div>

      {/* Result Banner */}
      {result && (
        <div style={{
          display: 'flex', alignItems: 'center', gap: 10,
          padding: '11px 16px', borderRadius: 10, marginBottom: 16,
          background: result.type === 'success' ? 'rgba(34,197,94,0.08)' : 'rgba(239,68,68,0.08)',
          border: `1px solid ${result.type === 'success' ? 'rgba(34,197,94,0.3)' : 'rgba(239,68,68,0.3)'}`,
        }}>
          {result.type === 'success'
            ? <CheckCircle size={16} color="var(--green)" />
            : <AlertCircle size={16} color="var(--red)" />
          }
          <span style={{ fontSize: 13, color: result.type === 'success' ? '#4ade80' : '#fca5a5' }}>
            {result.message}
          </span>
        </div>
      )}

      {/* Add Key Form */}
      {showForm && (
        <div style={{
          background: 'var(--bg-card)',
          border: '1px solid var(--border)',
          borderRadius: 14, padding: 22, marginBottom: 18,
        }}>
          <div style={{ fontWeight: 600, fontSize: 15, marginBottom: 18, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Key size={14} color="var(--purple-light)" />
            Add BigCommerce API Credentials
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 14 }}>
            {[
              { field: 'label', label: 'Label (optional)', placeholder: 'e.g. My Store' },
              { field: 'storeHash', label: 'Store Hash *', placeholder: 'e.g. abc123def' },
              { field: 'accessToken', label: 'Access Token *', placeholder: 'Enter your X-Auth-Token', secret: true },
              { field: 'clientId', label: 'Client ID', placeholder: 'Enter your Client ID (optional)' },
            ].map(({ field, label, placeholder, secret }) => (
              <div key={field}>
                <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                  {label}
                </label>
                <div style={{ position: 'relative' }}>
                  <input
                    type={secret && !revealed[field] ? 'password' : 'text'}
                    placeholder={placeholder}
                    value={form[field]}
                    onChange={e => setForm(f => ({ ...f, [field]: e.target.value }))}
                    style={{
                      width: '100%', padding: '10px 14px',
                      paddingRight: secret ? 36 : 14,
                      background: 'var(--bg-card2)',
                      border: '1px solid var(--border-light)',
                      borderRadius: 8, color: 'var(--text-primary)', fontSize: 13,
                    }}
                  />
                  {secret && (
                    <button
                      onClick={() => setRevealed(r => ({ ...r, [field]: !r[field] }))}
                      style={{
                        position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)',
                        background: 'none', color: 'var(--text-muted)',
                      }}
                    >
                      {revealed[field] ? <EyeOff size={14} /> : <Eye size={14} />}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
            <button
              onClick={() => { setShowForm(false); setResult(null) }}
              style={{
                padding: '9px 18px',
                background: 'var(--bg-card2)',
                border: '1px solid var(--border-light)',
                borderRadius: 8, color: 'var(--text-secondary)', fontSize: 13,
              }}
            >
              Cancel
            </button>
            <button
              onClick={saveKey}
              disabled={saving}
              style={{
                display: 'flex', alignItems: 'center', gap: 7,
                padding: '9px 22px',
                background: saving ? 'var(--bg-card2)' : 'linear-gradient(135deg, var(--purple), var(--purple-dark))',
                borderRadius: 8, color: saving ? 'var(--text-muted)' : '#fff', fontSize: 13, fontWeight: 600,
              }}
            >
              {saving ? 'Saving...' : 'Save Credentials'}
            </button>
          </div>
        </div>
      )}

      {/* Keys List */}
      {loading ? (
        <div style={{ padding: 60, textAlign: 'center', color: 'var(--text-muted)' }}>Loading...</div>
      ) : keys.length === 0 ? (
        <div style={{
          background: 'var(--bg-card)',
          border: '1px solid var(--border)',
          borderRadius: 14, padding: '70px 20px',
          display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14,
        }}>
          <div style={{
            width: 56, height: 56, borderRadius: 14,
            background: 'rgba(124,90,243,0.1)',
            border: '1px solid rgba(124,90,243,0.2)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <Key size={22} color="var(--text-muted)" strokeWidth={1.5} />
          </div>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 16, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 4 }}>
              No API credentials yet
            </div>
            <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>
              Add your BigCommerce API key to start processing orders
            </div>
          </div>
          <button
            onClick={() => setShowForm(true)}
            style={{
              display: 'flex', alignItems: 'center', gap: 7,
              padding: '10px 22px',
              background: 'linear-gradient(135deg, var(--purple), var(--purple-dark))',
              borderRadius: 9, color: '#fff', fontSize: 13, fontWeight: 600,
            }}
          >
            <Plus size={15} />
            Add API Key
          </button>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {keys.map((key) => (
            <div key={key.id} style={{
              background: 'var(--bg-card)',
              border: '1px solid var(--border)',
              borderRadius: 14, padding: '18px 20px',
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              gap: 14,
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 14, flex: 1 }}>
                <div style={{
                  width: 40, height: 40, borderRadius: 10,
                  background: 'rgba(124,90,243,0.12)',
                  border: '1px solid rgba(124,90,243,0.25)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  flexShrink: 0,
                }}>
                  <Key size={16} color="var(--purple-light)" />
                </div>
                <div>
                  <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 4, color: 'var(--text-primary)' }}>
                    {key.label || 'BigCommerce Store'}
                    <span style={{
                      marginLeft: 8, fontSize: 10, fontWeight: 600,
                      color: 'var(--green)', background: 'rgba(34,197,94,0.12)',
                      border: '1px solid rgba(34,197,94,0.3)',
                      borderRadius: 20, padding: '2px 8px',
                    }}>
                      ACTIVE
                    </span>
                  </div>
                  <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap' }}>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                      <span style={{ color: 'var(--text-secondary)', fontWeight: 500 }}>Store Hash: </span>
                      <code style={{ fontFamily: 'monospace', color: 'var(--purple-light)' }}>{key.storeHash}</code>
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                      <span style={{ color: 'var(--text-secondary)', fontWeight: 500 }}>Token: </span>
                      <code style={{ fontFamily: 'monospace' }}>{mask(key.accessToken)}</code>
                    </div>
                    {key.clientId && (
                      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                        <span style={{ color: 'var(--text-secondary)', fontWeight: 500 }}>Client ID: </span>
                        <code style={{ fontFamily: 'monospace' }}>{mask(key.clientId)}</code>
                      </div>
                    )}
                  </div>
                </div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 8, flexShrink: 0 }}>
                <div style={{ display: 'flex', gap: 8 }}>
                  {/* Test Button */}
                  <button
                    onClick={() => testKey(key.id)}
                    disabled={testResults[key.id]?.state === 'testing'}
                    style={{
                      display: 'flex', alignItems: 'center', gap: 6,
                      padding: '7px 14px',
                      background: 'rgba(124,90,243,0.1)',
                      border: '1px solid rgba(124,90,243,0.3)',
                      borderRadius: 8, color: 'var(--purple-light)', fontSize: 12, fontWeight: 500,
                      opacity: testResults[key.id]?.state === 'testing' ? 0.7 : 1,
                    }}
                  >
                    {testResults[key.id]?.state === 'testing'
                      ? <><Loader size={12} style={{ animation: 'spin 0.8s linear infinite' }} /> Testing...</>
                      : <><Wifi size={12} /> Test</>
                    }
                  </button>
                  <button
                    onClick={() => deleteKey(key.id)}
                    style={{
                      display: 'flex', alignItems: 'center', gap: 6,
                      padding: '7px 14px',
                      background: 'rgba(239,68,68,0.08)',
                      border: '1px solid rgba(239,68,68,0.2)',
                      borderRadius: 8, color: '#ef4444', fontSize: 12,
                    }}
                  >
                    <Trash2 size={13} />
                    Delete
                  </button>
                </div>

                {/* Test Result Badge */}
                {testResults[key.id] && testResults[key.id].state !== 'testing' && (
                  <div style={{
                    display: 'flex', alignItems: 'center', gap: 6,
                    padding: '5px 12px',
                    borderRadius: 20,
                    fontSize: 11, fontWeight: 600,
                    ...(testResults[key.id].state === 'connected'
                      ? { background: 'rgba(34,197,94,0.12)', border: '1px solid rgba(34,197,94,0.35)', color: '#4ade80' }
                      : { background: 'rgba(239,68,68,0.12)', border: '1px solid rgba(239,68,68,0.35)', color: '#fca5a5' }
                    )
                  }}>
                    {testResults[key.id].state === 'connected'
                      ? <><CheckCircle size={11} /> Connected{testResults[key.id].storeName ? ` · ${testResults[key.id].storeName}` : ''}</>
                      : <><WifiOff size={11} /> Not Connected{testResults[key.id].error ? ` · ${testResults[key.id].error}` : ''}</>
                    }
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  )
}
