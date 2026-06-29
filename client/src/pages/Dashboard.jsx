import { useState, useEffect, useRef, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Play, Pause, Square, RotateCcw,
  Upload, Activity, Check, X, Clock,
  AlertCircle, ChevronRight, Zap
} from 'lucide-react'

const API = '/api'

export default function Dashboard() {
  const navigate = useNavigate()
  const [status, setStatus] = useState(null)
  const [feed, setFeed] = useState([])
  const [delay, setDelay] = useState(0)
  const [randomDelay, setRandomDelay] = useState(false)
  const [loading, setLoading] = useState(false)
  const feedRef = useRef(null)
  const pollRef = useRef(null)

  const fetchStatus = useCallback(async () => {
    try {
      const res = await fetch(`${API}/campaign/status`)
      const data = await res.json()
      setStatus(data)
      if (data.feed) setFeed(data.feed)
    } catch {}
  }, [])

  useEffect(() => {
    fetchStatus()

    // Poll every 1.5s normally
    pollRef.current = setInterval(fetchStatus, 1500)

    // Page Visibility API — fetch immediately when tab becomes active again
    // (browsers throttle setInterval in background tabs, but the server keeps running)
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        fetchStatus()
      }
    }
    document.addEventListener('visibilitychange', onVisibilityChange)

    return () => {
      clearInterval(pollRef.current)
      document.removeEventListener('visibilitychange', onVisibilityChange)
    }
  }, [fetchStatus])

  useEffect(() => {
    if (feedRef.current) {
      feedRef.current.scrollTop = feedRef.current.scrollHeight
    }
  }, [feed])

  const action = async (type) => {
    setLoading(true)
    try {
      await fetch(`${API}/campaign/${type}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ delay, randomDelay })
      })
      await fetchStatus()
    } catch (e) {
      console.error(e)
    }
    setLoading(false)
  }

  const stats = status || { uploaded: 0, delivered: 0, failed: 0, remaining: 0, state: 'idle' }

  const statCards = [
    { label: 'UPLOADED', value: stats.uploaded, icon: Upload, color: '#7c5af3', bg: 'rgba(124,90,243,0.15)' },
    { label: 'DELIVERED', value: stats.delivered, icon: Check, color: '#22c55e', bg: 'rgba(34,197,94,0.15)' },
    { label: 'FAILED', value: stats.failed, icon: X, color: '#ef4444', bg: 'rgba(239,68,68,0.15)' },
    { label: 'REMAINING', value: stats.remaining, icon: Clock, color: '#f59e0b', bg: 'rgba(245,158,11,0.15)' },
  ]

  const stateLabel = {
    idle: 'READY',
    running: 'RUNNING',
    paused: 'PAUSED',
    stopped: 'STOPPED',
    done: 'DONE',
  }

  const stateColor = {
    idle: '#22c55e',
    running: '#7c5af3',
    paused: '#f59e0b',
    stopped: '#ef4444',
    done: '#22c55e',
  }

  const actualDelay = randomDelay
    ? delay === 0 ? '±1s random' : `${delay}s ±1s random`
    : delay === 0 ? 'No delay (maximum speed)' : `${delay}s between orders`

  return (
    <div style={{ padding: 24, minHeight: '100vh' }}>
      {/* Header */}
      <div style={{ marginBottom: 24 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
          <Play size={12} color="var(--purple-light)" />
          <span style={{ fontSize: 10, fontWeight: 600, color: 'var(--purple-light)', textTransform: 'uppercase', letterSpacing: '1px' }}>
            Campaign Control
          </span>
        </div>
        <h1 style={{ fontSize: 26, fontWeight: 700, letterSpacing: '-0.5px', color: 'var(--text-primary)' }}>
          Dashboard
        </h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: 13, marginTop: 2 }}>
          Real-time order tracking and campaign controls
        </p>
      </div>

      {/* Stat Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 14, marginBottom: 22 }}>
        {statCards.map(({ label, value, icon: Icon, color, bg }) => (
          <div key={label} style={{
            background: bg,
            border: `1px solid ${color}30`,
            borderRadius: 14,
            padding: '18px 20px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            position: 'relative',
            overflow: 'hidden',
          }}>
            <div>
              <div style={{ fontSize: 10, fontWeight: 600, color, letterSpacing: '1px', marginBottom: 8, textTransform: 'uppercase' }}>
                {label}
              </div>
              <div style={{ fontSize: 36, fontWeight: 700, color, lineHeight: 1 }}>
                {value ?? 0}
              </div>
            </div>
            <div style={{
              width: 44, height: 44, borderRadius: 12,
              background: `${color}25`,
              display: 'flex', alignItems: 'center', justifyContent: 'center'
            }}>
              <Icon size={22} color={color} strokeWidth={2} />
            </div>
            {/* decorative circle */}
            <div style={{
              position: 'absolute', right: -16, top: -16,
              width: 80, height: 80, borderRadius: '50%',
              background: `${color}10`,
            }} />
          </div>
        ))}
      </div>

      {/* Main two-col */}
      <div style={{ display: 'grid', gridTemplateColumns: '380px 1fr', gap: 14 }}>

        {/* Campaign Controls */}
        <div style={{
          background: 'var(--bg-card)',
          border: '1px solid var(--border)',
          borderRadius: 14,
          padding: 20,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Play size={14} color="var(--purple-light)" />
              <span style={{ fontWeight: 600, fontSize: 15 }}>Campaign Controls</span>
            </div>
            <span style={{
              fontSize: 10, fontWeight: 700, letterSpacing: '1px',
              color: stateColor[stats.state] || '#22c55e',
              background: `${stateColor[stats.state] || '#22c55e'}18`,
              border: `1px solid ${stateColor[stats.state] || '#22c55e'}40`,
              borderRadius: 20, padding: '3px 10px',
            }}>
              {stateLabel[stats.state] || 'READY'}
            </span>
          </div>

          {/* CSV File */}
          <div style={{ marginBottom: 16 }}>
            <div style={{ fontSize: 10, fontWeight: 600, color: 'var(--text-muted)', letterSpacing: '1px', marginBottom: 6, textTransform: 'uppercase' }}>
              CSV File
            </div>
            <div
              onClick={() => navigate('/upload')}
              style={{
                border: '1px dashed var(--border-light)',
                borderRadius: 8,
                padding: '10px 14px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                cursor: 'pointer',
                transition: 'border-color 0.15s',
              }}
              onMouseEnter={e => e.currentTarget.style.borderColor = 'var(--purple)'}
              onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--border-light)'}
            >
              <span style={{ fontSize: 13, color: stats.csvFile ? 'var(--text-primary)' : 'var(--text-muted)' }}>
                {stats.csvFile || 'No file · Upload CSV'}
              </span>
              <ChevronRight size={14} color="var(--purple-light)" />
            </div>
          </div>

          {/* Delay Slider */}
          <div style={{ marginBottom: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
              <span style={{ fontSize: 10, fontWeight: 600, color: 'var(--text-muted)', letterSpacing: '1px', textTransform: 'uppercase' }}>
                Delay Between Orders
              </span>
              <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--purple-light)' }}>{delay}s</span>
            </div>
            <input
              type="range"
              min={0} max={10} value={delay}
              onChange={e => setDelay(Number(e.target.value))}
              style={{ width: '100%', accentColor: 'var(--purple)', cursor: 'pointer' }}
            />
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, color: 'var(--text-muted)', marginTop: 4 }}>
              <span>0s</span><span>10s</span>
            </div>
          </div>

          {/* Randomize Toggle */}
          <div style={{
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            marginBottom: 14, padding: '10px 0',
            borderTop: '1px solid var(--border)', borderBottom: '1px solid var(--border)',
          }}>
            <div>
              <div style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-primary)' }}>Randomize delay</div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>±1s variation to mimic humans</div>
            </div>
            <div
              onClick={() => setRandomDelay(r => !r)}
              style={{
                width: 40, height: 22, borderRadius: 11,
                background: randomDelay ? 'var(--purple)' : 'var(--border-light)',
                position: 'relative', cursor: 'pointer', transition: 'background 0.2s',
                flexShrink: 0,
              }}
            >
              <div style={{
                position: 'absolute',
                width: 16, height: 16, borderRadius: '50%',
                background: '#fff',
                top: 3,
                left: randomDelay ? 20 : 4,
                transition: 'left 0.2s',
                boxShadow: '0 1px 4px rgba(0,0,0,0.3)',
              }} />
            </div>
          </div>

          {/* Actual Delay Info */}
          <div style={{
            background: 'rgba(124,90,243,0.08)',
            border: '1px solid rgba(124,90,243,0.2)',
            borderRadius: 8, padding: '8px 12px', marginBottom: 14,
          }}>
            <div style={{ fontSize: 9, fontWeight: 700, letterSpacing: '1px', color: 'var(--purple-light)', textTransform: 'uppercase', marginBottom: 2 }}>
              Actual Delay
            </div>
            <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>{actualDelay}</div>
          </div>

          {/* API warning */}
          {!stats.hasApiKey && (
            <div style={{
              display: 'flex', alignItems: 'center', gap: 8,
              background: 'rgba(239,68,68,0.08)',
              border: '1px solid rgba(239,68,68,0.25)',
              borderRadius: 8, padding: '8px 12px', marginBottom: 14,
              cursor: 'pointer',
            }}
            onClick={() => navigate('/settings')}
            >
              <AlertCircle size={13} color="var(--red)" />
              <span style={{ fontSize: 12, color: '#ff9090' }}>No API configured — Add in Settings</span>
            </div>
          )}

          {/* Control Buttons */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {/* Start */}
            {(stats.state === 'idle' || stats.state === 'stopped' || stats.state === 'done') && (
              <button
                onClick={() => action('start')}
                disabled={loading || !stats.hasApiKey}
                style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                  width: '100%', padding: '12px',
                  background: loading || !stats.hasApiKey ? 'var(--bg-card2)' : 'linear-gradient(135deg, var(--purple), var(--purple-dark))',
                  color: loading || !stats.hasApiKey ? 'var(--text-muted)' : '#fff',
                  borderRadius: 9, fontSize: 14, fontWeight: 600,
                  cursor: loading || !stats.hasApiKey ? 'not-allowed' : 'pointer',
                  transition: 'opacity 0.15s',
                }}
              >
                <Play size={15} fill={loading || !stats.hasApiKey ? 'none' : '#fff'} />
                Start Campaign
              </button>
            )}

            {/* Running state: Pause + Stop */}
            {stats.state === 'running' && (
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  onClick={() => action('pause')}
                  disabled={loading}
                  style={{
                    flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                    padding: '11px',
                    background: 'rgba(245,158,11,0.15)',
                    border: '1px solid rgba(245,158,11,0.4)',
                    color: '#f59e0b', borderRadius: 9, fontSize: 13, fontWeight: 600,
                  }}
                >
                  <Pause size={14} />
                  Pause
                </button>
                <button
                  onClick={() => action('stop')}
                  disabled={loading}
                  style={{
                    flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                    padding: '11px',
                    background: 'rgba(239,68,68,0.12)',
                    border: '1px solid rgba(239,68,68,0.35)',
                    color: '#ef4444', borderRadius: 9, fontSize: 13, fontWeight: 600,
                  }}
                >
                  <Square size={13} fill="#ef4444" />
                  Stop
                </button>
              </div>
            )}

            {/* Paused state: Resume + Stop */}
            {stats.state === 'paused' && (
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  onClick={() => action('resume')}
                  disabled={loading}
                  style={{
                    flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                    padding: '11px',
                    background: 'linear-gradient(135deg, var(--purple), var(--purple-dark))',
                    color: '#fff', borderRadius: 9, fontSize: 13, fontWeight: 600,
                  }}
                >
                  <RotateCcw size={14} />
                  Resume
                </button>
                <button
                  onClick={() => action('stop')}
                  disabled={loading}
                  style={{
                    flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                    padding: '11px',
                    background: 'rgba(239,68,68,0.12)',
                    border: '1px solid rgba(239,68,68,0.35)',
                    color: '#ef4444', borderRadius: 9, fontSize: 13, fontWeight: 600,
                  }}
                >
                  <Square size={13} fill="#ef4444" />
                  Stop
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Live Feed */}
        <div style={{
          background: 'var(--bg-card)',
          border: '1px solid var(--border)',
          borderRadius: 14,
          padding: 20,
          display: 'flex',
          flexDirection: 'column',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
            <Activity size={14} color="var(--purple-light)" />
            <span style={{ fontWeight: 600, fontSize: 15 }}>Live Feed</span>
            {stats.state === 'running' && (
              <div style={{
                width: 6, height: 6, borderRadius: '50%',
                background: 'var(--green)',
                boxShadow: '0 0 8px var(--green)',
                marginLeft: 4,
                animation: 'pulse 1.5s infinite',
              }} />
            )}
          </div>

          <div
            ref={feedRef}
            style={{
              flex: 1,
              minHeight: 320,
              maxHeight: 420,
              overflowY: 'auto',
              display: 'flex',
              flexDirection: 'column',
              gap: 6,
            }}
          >
            {feed.length === 0 ? (
              <div style={{
                flex: 1, display: 'flex', flexDirection: 'column',
                alignItems: 'center', justifyContent: 'center',
                color: 'var(--text-muted)', gap: 10,
                padding: '60px 20px',
              }}>
                <Activity size={28} color="var(--border-light)" />
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: 14, fontWeight: 500, color: 'var(--text-secondary)', marginBottom: 4 }}>
                    No activity yet
                  </div>
                  <div style={{ fontSize: 12 }}>Start a campaign to see real-time order results.</div>
                </div>
                <button
                  onClick={() => navigate('/upload')}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 6,
                    padding: '8px 16px',
                    background: 'var(--bg-card2)',
                    border: '1px solid var(--border-light)',
                    borderRadius: 8, color: 'var(--text-secondary)', fontSize: 12,
                    marginTop: 4,
                  }}
                >
                  Upload CSV first <ChevronRight size={12} />
                </button>
              </div>
            ) : (
              feed.map((entry, i) => (
                <FeedEntry key={i} entry={entry} />
              ))
            )}
          </div>
        </div>
      </div>

      <style>{`
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.3; }
        }
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(4px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  )
}

function FeedEntry({ entry }) {
  const isSuccess = entry.type === 'success'
  const isError = entry.type === 'error'
  const isInfo = entry.type === 'info'

  const color = isSuccess ? '#22c55e' : isError ? '#ef4444' : '#7c5af3'
  const bg = isSuccess ? 'rgba(34,197,94,0.06)' : isError ? 'rgba(239,68,68,0.06)' : 'rgba(124,90,243,0.06)'
  const Icon = isSuccess ? Check : isError ? X : Zap

  return (
    <div style={{
      display: 'flex', alignItems: 'flex-start', gap: 10,
      padding: '9px 12px',
      background: bg,
      border: `1px solid ${color}20`,
      borderRadius: 8,
      animation: 'fadeIn 0.2s ease',
    }}>
      <div style={{
        width: 20, height: 20, borderRadius: '50%',
        background: `${color}20`,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        flexShrink: 0, marginTop: 1,
      }}>
        <Icon size={11} color={color} strokeWidth={2.5} />
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 12.5, color: 'var(--text-primary)', wordBreak: 'break-all' }}>
          {entry.message}
        </div>
        <div style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 2 }}>
          {new Date(entry.time).toLocaleTimeString()}
        </div>
      </div>
    </div>
  )
}
