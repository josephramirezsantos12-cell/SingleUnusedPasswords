import { useState, useRef, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Upload as UploadIcon, FileText, Download, CheckCircle,
  XCircle, Mail, Phone, ShoppingCart, Play, RefreshCw, Users
} from 'lucide-react'

const API = '/api'

const CSV_COLUMNS = [
  { name: 'product_name', desc: 'Product name or message content' },
  { name: 'sku', desc: 'Product SKU identifier' },
  { name: 'price', desc: 'Product price (number)' },
  { name: 'quantity', desc: 'Order quantity (number)' },
  { name: 'first_name', desc: 'Customer first name (supports tags)' },
  { name: 'last_name', desc: 'Customer last name' },
  { name: 'email', desc: 'Customer email address' },
  { name: 'phone', desc: 'Customer phone number' },
]

const SAMPLE_CSV = `product_name,sku,price,quantity,first_name,last_name,email,phone
Your 2 Years subscription is set to renew today | Support: +1 805-843-0490,SKU01,999,1,John,Doe,john@example.com,9876543210
Your 2 Years subscription is set to renew today | Support: +1 805-843-0490,SKU01,999,1,Jane,Smith,jane@example.com,9876543211`

const STATUS_COLORS = {
  Pending: { bg: 'rgba(245,158,11,0.15)', color: '#f59e0b', border: 'rgba(245,158,11,0.3)' },
  Sent:    { bg: 'rgba(34,197,94,0.12)',  color: '#22c55e', border: 'rgba(34,197,94,0.3)'  },
  Failed:  { bg: 'rgba(239,68,68,0.12)',  color: '#ef4444', border: 'rgba(239,68,68,0.3)'  },
}

export default function Upload() {
  const navigate = useNavigate()
  const fileInputRef = useRef(null)
  const [dragging, setDragging] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState(null)
  const [recipients, setRecipients] = useState(null)   // null = not uploaded yet
  const [fileName, setFileName] = useState('')

  const handleFile = async (file) => {
    if (!file || !file.name.endsWith('.csv')) {
      setError('Please upload a .csv file only.')
      return
    }
    setUploading(true)
    setError(null)
    setRecipients(null)
    try {
      const formData = new FormData()
      formData.append('csv', file)
      const res = await fetch(`${API}/upload-csv`, { method: 'POST', body: formData })
      const data = await res.json()
      if (res.ok) {
        setFileName(file.name)
        // Fetch the actual rows to show inline
        const rRes = await fetch(`${API}/recipients`)
        const rData = await rRes.json()
        setRecipients(rData.recipients || [])
      } else {
        setError(data.error || 'Upload failed')
      }
    } catch {
      setError('Upload failed — server error')
    }
    setUploading(false)
  }

  const onDrop = useCallback((e) => {
    e.preventDefault()
    setDragging(false)
    const file = e.dataTransfer.files[0]
    if (file) handleFile(file)
  }, [])

  const onDragOver  = (e) => { e.preventDefault(); setDragging(true) }
  const onDragLeave = () => setDragging(false)

  const downloadSample = () => {
    const blob = new Blob([SAMPLE_CSV], { type: 'text/csv' })
    const url  = URL.createObjectURL(blob)
    const a    = document.createElement('a')
    a.href = url; a.download = 'sample.csv'; a.click()
    URL.revokeObjectURL(url)
  }

  const replaceCSV = () => {
    setRecipients(null)
    setFileName('')
    setError(null)
    setTimeout(() => fileInputRef.current?.click(), 50)
  }

  return (
    <div style={{ padding: 24, minHeight: '100vh' }}>
      {/* Header */}
      <div style={{ marginBottom: 22 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
          <UploadIcon size={12} color="var(--purple-light)" />
          <span style={{ fontSize: 10, fontWeight: 600, color: 'var(--purple-light)', textTransform: 'uppercase', letterSpacing: '1px' }}>
            CSV Import
          </span>
        </div>
        <h1 style={{ fontSize: 26, fontWeight: 700, letterSpacing: '-0.5px', color: 'var(--text-primary)' }}>
          Upload CSV
        </h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: 13, marginTop: 2 }}>
          Upload your customer list to start processing orders
        </p>
      </div>

      {/* Drop Zone — hide after successful upload */}
      {!recipients && (
        <div
          onDrop={onDrop}
          onDragOver={onDragOver}
          onDragLeave={onDragLeave}
          onClick={() => !uploading && fileInputRef.current?.click()}
          style={{
            border: `2px dashed ${dragging ? 'var(--purple)' : 'var(--border-light)'}`,
            borderRadius: 16,
            padding: '60px 40px',
            display: 'flex', flexDirection: 'column',
            alignItems: 'center', justifyContent: 'center',
            cursor: uploading ? 'wait' : 'pointer',
            background: dragging ? 'rgba(124,90,243,0.06)' : 'var(--bg-card)',
            transition: 'all 0.2s',
            marginBottom: 16,
            gap: 12,
          }}
        >
          <div style={{
            width: 64, height: 64, borderRadius: 16,
            background: dragging ? 'rgba(124,90,243,0.25)' : 'rgba(124,90,243,0.12)',
            border: '1px solid rgba(124,90,243,0.3)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            transition: 'all 0.2s',
          }}>
            {uploading
              ? <div style={{ width: 24, height: 24, border: '2px solid var(--purple)', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
              : <UploadIcon size={26} color="var(--purple-light)" strokeWidth={1.5} />
            }
          </div>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 16, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 4 }}>
              {uploading ? 'Uploading...' : 'Drop your CSV file here'}
            </div>
            <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
              {uploading ? 'Please wait' : 'or click to browse'}
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 6 }}>
              .csv only · saved to server
            </div>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv"
            onChange={e => { const f = e.target.files[0]; if (f) handleFile(f); e.target.value = '' }}
            style={{ display: 'none' }}
          />
        </div>
      )}

      {/* Hidden input for replace (when table is visible) */}
      {recipients && (
        <input
          ref={fileInputRef}
          type="file"
          accept=".csv"
          onChange={e => { const f = e.target.files[0]; if (f) handleFile(f); e.target.value = '' }}
          style={{ display: 'none' }}
        />
      )}

      {/* Error */}
      {error && (
        <div style={{
          display: 'flex', alignItems: 'center', gap: 10,
          padding: '11px 16px', borderRadius: 10, marginBottom: 14,
          background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.3)',
        }}>
          <XCircle size={16} color="var(--red)" />
          <span style={{ fontSize: 13, color: '#fca5a5' }}>{error}</span>
        </div>
      )}

      {/* ── Recipients Table (shown right after upload) ── */}
      {recipients && (
        <div style={{
          background: 'var(--bg-card)',
          border: '1px solid var(--border)',
          borderRadius: 14,
          overflow: 'hidden',
          marginBottom: 16,
          animation: 'fadeIn 0.25s ease',
        }}>
          {/* Table header bar */}
          <div style={{
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            padding: '14px 20px',
            borderBottom: '1px solid var(--border)',
            flexWrap: 'wrap', gap: 10,
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <CheckCircle size={16} color="var(--green)" />
              <div>
                <span style={{ fontWeight: 600, fontSize: 14, color: 'var(--text-primary)' }}>
                  {recipients.length} recipients loaded
                </span>
                <span style={{ fontSize: 12, color: 'var(--text-muted)', marginLeft: 8 }}>
                  from "{fileName}"
                </span>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                onClick={replaceCSV}
                style={{
                  display: 'flex', alignItems: 'center', gap: 6,
                  padding: '7px 14px',
                  background: 'var(--bg-card2)',
                  border: '1px solid var(--border-light)',
                  borderRadius: 8, color: 'var(--text-secondary)', fontSize: 12, fontWeight: 500,
                }}
              >
                <RefreshCw size={12} /> Replace CSV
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
                <Play size={12} fill="#fff" /> Start Campaign →
              </button>
            </div>
          </div>

          {/* Table */}
          <div style={{ overflowX: 'auto', maxHeight: 400, overflowY: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
              <thead style={{ position: 'sticky', top: 0, zIndex: 1 }}>
                <tr style={{ background: 'var(--bg-card2)' }}>
                  {['#', 'EMAIL', 'NAME', 'PHONE', 'SKU', 'STATUS'].map(h => (
                    <th key={h} style={{
                      padding: '9px 16px', textAlign: 'left',
                      fontSize: 10, fontWeight: 600, letterSpacing: '0.8px',
                      color: 'var(--text-muted)', textTransform: 'uppercase',
                      borderBottom: '1px solid var(--border)',
                      whiteSpace: 'nowrap',
                    }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {recipients.map((r, i) => {
                  const status = r._status || 'Pending'
                  const sc = STATUS_COLORS[status] || STATUS_COLORS.Pending
                  return (
                    <tr
                      key={i}
                      style={{ borderBottom: '1px solid var(--border)', transition: 'background 0.1s' }}
                      onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.025)'}
                      onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                    >
                      <td style={{ padding: '10px 16px', color: 'var(--text-muted)', fontWeight: 500, width: 40 }}>{i + 1}</td>
                      <td style={{ padding: '10px 16px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <Mail size={11} color="var(--text-muted)" />
                          <span style={{ color: 'var(--text-primary)' }}>{r.email || '—'}</span>
                        </div>
                      </td>
                      <td style={{ padding: '10px 16px', color: 'var(--text-secondary)', maxWidth: 180 }}>
                        <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {[r.first_name, r.last_name].filter(Boolean).join(' ') || '—'}
                        </div>
                      </td>
                      <td style={{ padding: '10px 16px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--text-muted)' }}>
                          <Phone size={11} color="var(--text-muted)" />
                          {r.phone || '—'}
                        </div>
                      </td>
                      <td style={{ padding: '10px 16px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--text-muted)' }}>
                          <ShoppingCart size={11} color="var(--text-muted)" />
                          {r.sku || '—'}
                        </div>
                      </td>
                      <td style={{ padding: '10px 16px' }}>
                        <span style={{
                          fontSize: 11, fontWeight: 600,
                          color: sc.color, background: sc.bg,
                          border: `1px solid ${sc.border}`,
                          borderRadius: 20, padding: '3px 10px',
                          display: 'inline-flex', alignItems: 'center', gap: 5,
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
        </div>
      )}

      {/* ── CSV Format Reference (always visible) ── */}
      <div style={{
        background: 'var(--bg-card)',
        border: '1px solid var(--border)',
        borderRadius: 14,
        overflow: 'hidden',
      }}>
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '14px 20px',
          borderBottom: '1px solid var(--border)',
        }}>
          <div>
            <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 2 }}>CSV Format Reference</div>
            <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>Your CSV file must have these exact column headers</div>
          </div>
          <button
            onClick={downloadSample}
            style={{
              display: 'flex', alignItems: 'center', gap: 7,
              padding: '8px 16px',
              background: 'var(--bg-card2)',
              border: '1px solid var(--border-light)',
              borderRadius: 8, color: 'var(--text-primary)', fontSize: 12, fontWeight: 500,
            }}
          >
            <Download size={14} />
            Download Sample CSV
          </button>
        </div>

        <div style={{ padding: '8px 0' }}>
          {CSV_COLUMNS.map((col, i) => (
            <div key={col.name} style={{
              display: 'flex', alignItems: 'center', gap: 14,
              padding: '10px 20px',
              background: i % 2 === 0 ? 'transparent' : 'rgba(255,255,255,0.015)',
              borderBottom: i < CSV_COLUMNS.length - 1 ? '1px solid var(--border)' : 'none',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, width: 160 }}>
                <FileText size={12} color="var(--purple-light)" />
                <code style={{
                  fontSize: 12.5, fontFamily: 'monospace',
                  color: 'var(--purple-light)',
                  background: 'rgba(124,90,243,0.1)',
                  padding: '2px 7px', borderRadius: 5,
                }}>
                  {col.name}
                </code>
              </div>
              <span style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>{col.desc}</span>
            </div>
          ))}
        </div>

        <div style={{
          padding: '14px 20px',
          background: 'rgba(124,90,243,0.05)',
          borderTop: '1px solid var(--border)',
        }}>
          <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--purple-light)', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
            Supported Tags (use in any column)
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {['{email}','{firstname}','{lastname}','{fullname}','{phone}','{product}','{sku}','{price}','{quantity}'].map(tag => (
              <code key={tag} style={{
                fontSize: 11, fontFamily: 'monospace',
                color: '#a07ef8',
                background: 'rgba(124,90,243,0.12)',
                border: '1px solid rgba(124,90,243,0.2)',
                padding: '2px 8px', borderRadius: 5,
              }}>
                {tag}
              </code>
            ))}
          </div>
        </div>
      </div>

      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes fadeIn { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
      `}</style>
    </div>
  )
}
