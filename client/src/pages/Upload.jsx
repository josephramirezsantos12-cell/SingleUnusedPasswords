import { useState, useRef, useCallback, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Upload as UploadIcon, FileText, Download, XCircle,
  Mail, Phone, ShoppingCart, MapPin, Play, RefreshCw, Search, Trash2, Users,
  Image as ImageIcon, Check, X
} from 'lucide-react'
import { apiFetch } from '../utils/api'

const CSV_COLUMNS = [
  { name: 'product_name', desc: 'Product name or message content' },
  { name: 'sku',          desc: 'Product SKU identifier' },
  { name: 'price',        desc: 'Product price (number)' },
  { name: 'quantity',     desc: 'Order quantity (number)' },
  { name: 'first_name',   desc: 'Customer first name (supports tags)' },
  { name: 'last_name',    desc: 'Customer last name' },
  { name: 'email',        desc: 'Customer email address' },
  { name: 'phone',        desc: 'Customer phone number' },
]

const SAMPLE_CSV = `product_name,sku,price,quantity,first_name,last_name,email,phone
Your 2 Years subscription is set to renew today | Support: +1 805-843-0490,SKU01,999,1,John,Doe,john@example.com,9876543210
Your 2 Years subscription is set to renew today | Support: +1 805-843-0490,SKU01,999,1,Jane,Smith,jane@example.com,9876543211`

const STATUS_STYLE = {
  Pending: { bg: 'rgba(245,158,11,0.18)', color: '#f59e0b', border: 'rgba(245,158,11,0.35)' },
  Sent:    { bg: 'rgba(34,197,94,0.14)',  color: '#22c55e', border: 'rgba(34,197,94,0.35)'  },
  Failed:  { bg: 'rgba(239,68,68,0.14)',  color: '#ef4444', border: 'rgba(239,68,68,0.35)'  },
}

export default function Upload() {
  const navigate  = useNavigate()
  const fileRef   = useRef(null)
  const imgRef    = useRef(null)
  const [dragging,    setDragging]    = useState(false)
  const [uploading,   setUploading]   = useState(false)
  const [error,       setError]       = useState(null)
  const [recipients,  setRecipients]  = useState(null)
  const [fileName,    setFileName]    = useState('')
  const [search,      setSearch]      = useState('')
  // image
  const [imgDragging,  setImgDragging]  = useState(false)
  const [imgUploading, setImgUploading] = useState(false)
  const [imgPreview,   setImgPreview]   = useState(null)   // { url, filename, size }
  const [imgError,     setImgError]     = useState(null)

  // Load existing product image on mount
  useEffect(() => {
    apiFetch('/product-image')
      .then(r => r.json())
      .then(d => { if (d.url) setImgPreview({ url: d.url }) })
      .catch(() => {})
  }, [])

  const handleImageFile = async (file) => {
    if (!file || !file.type.startsWith('image/')) { setImgError('Only image files (JPG, PNG, GIF, WebP) allowed.'); return }
    if (file.size > 10 * 1024 * 1024) { setImgError('Image must be under 10 MB.'); return }
    setImgUploading(true); setImgError(null)
    try {
      const fd = new FormData()
      fd.append('image', file)
      const res  = await apiFetch('/upload-image', { method: 'POST', body: fd })
      const data = await res.json()
      if (res.ok) setImgPreview({ url: data.url, filename: file.name, size: file.size })
      else setImgError(data.error || 'Upload failed')
    } catch { setImgError('Upload failed — server error') }
    setImgUploading(false)
  }

  const removeImage = async () => {
    await apiFetch('/product-image', { method: 'DELETE' })
    setImgPreview(null)
  }

  const onImgDrop     = (e) => { e.preventDefault(); setImgDragging(false); const f = e.dataTransfer.files[0]; if (f) handleImageFile(f) }
  const onImgDragOver = (e) => { e.preventDefault(); setImgDragging(true) }
  const onImgDragLeave = () => setImgDragging(false)

  const fmtSize = (bytes) => bytes > 1024*1024 ? `${(bytes/1024/1024).toFixed(1)} MB` : `${Math.round(bytes/1024)} KB`

  /* ── upload ── */
  const handleFile = async (file) => {
    if (!file || !file.name.endsWith('.csv')) { setError('Only .csv files are allowed.'); return }
    setUploading(true); setError(null); setRecipients(null); setSearch('')
    try {
      const fd = new FormData()
      fd.append('csv', file)
      const res  = await apiFetch('/upload-csv', { method: 'POST', body: fd })
      const data = await res.json()
      if (res.ok) {
        setFileName(file.name)
        const rRes  = await apiFetch('/recipients')
        const rData = await rRes.json()
        setRecipients(rData.recipients || [])
      } else {
        setError(data.error || 'Upload failed')
      }
    } catch { setError('Upload failed — server error') }
    setUploading(false)
  }

  const onDrop     = useCallback((e) => { e.preventDefault(); setDragging(false); const f = e.dataTransfer.files[0]; if (f) handleFile(f) }, [])
  const onDragOver = (e)  => { e.preventDefault(); setDragging(true)  }
  const onDragLeave = ()  => setDragging(false)

  const downloadSample = () => {
    const blob = new Blob([SAMPLE_CSV], { type: 'text/csv' })
    const url  = URL.createObjectURL(blob)
    const a    = document.createElement('a')
    a.href = url; a.download = 'sample.csv'; a.click()
    URL.revokeObjectURL(url)
  }

  const replaceCSV = () => { setRecipients(null); setFileName(''); setError(null); setSearch(''); setTimeout(() => fileRef.current?.click(), 50) }

  const clearAll = async () => {
    if (!window.confirm('Clear all recipients?')) return
    await apiFetch('/recipients/clear', { method: 'POST' })
    setRecipients(null); setFileName(''); setSearch('')
  }

  /* ── derived stats ── */
  const total   = recipients?.length ?? 0
  const pending = recipients?.filter(r => !r._status || r._status === 'Pending').length ?? 0
  const sent    = recipients?.filter(r => r._status === 'Sent').length    ?? 0
  const failed  = recipients?.filter(r => r._status === 'Failed').length  ?? 0

  const filtered = recipients
    ? (search.trim()
        ? recipients.filter(r =>
            r.email?.toLowerCase().includes(search.toLowerCase()) ||
            [r.first_name, r.last_name].join(' ').toLowerCase().includes(search.toLowerCase()) ||
            r.phone?.includes(search)
          )
        : recipients)
    : []

  /* ── stat card data ── */
  const statCards = [
    { label: 'TOTAL',   value: total,   grad: 'linear-gradient(135deg,#7c5af3,#5b3fd4)' },
    { label: 'PENDING', value: pending, grad: 'linear-gradient(135deg,#f59e0b,#d97706)'  },
    { label: 'SENT',    value: sent,    grad: 'linear-gradient(135deg,#22c55e,#16a34a)'  },
    { label: 'FAILED',  value: failed,  grad: 'linear-gradient(135deg,#ef4444,#dc2626)'  },
  ]

  return (
    <div style={{ padding: 24, minHeight: '100vh' }}>

      {/* ── Header ── */}
      <div style={{ marginBottom: 22 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
          <UploadIcon size={12} color="var(--purple-light)" />
          <span style={{ fontSize: 10, fontWeight: 600, color: 'var(--purple-light)', textTransform: 'uppercase', letterSpacing: '1px' }}>
            CSV Import
          </span>
        </div>
        <h1 style={{ fontSize: 26, fontWeight: 700, letterSpacing: '-0.5px' }}>Upload CSV</h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: 13, marginTop: 2 }}>
          Upload your customer list to start processing orders
        </p>
      </div>

      {/* ── Drop Zone (hidden after upload) ── */}
      {!recipients && (
        <div
          onDrop={onDrop} onDragOver={onDragOver} onDragLeave={onDragLeave}
          onClick={() => !uploading && fileRef.current?.click()}
          style={{
            border: `2px dashed ${dragging ? 'var(--purple)' : 'var(--border-light)'}`,
            borderRadius: 16, padding: '60px 40px',
            display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
            cursor: uploading ? 'wait' : 'pointer',
            background: dragging ? 'rgba(124,90,243,0.07)' : 'var(--bg-card)',
            transition: 'all 0.2s', marginBottom: 16, gap: 12,
          }}
        >
          <div style={{
            width: 64, height: 64, borderRadius: 16,
            background: dragging ? 'rgba(124,90,243,0.25)' : 'rgba(124,90,243,0.12)',
            border: '1px solid rgba(124,90,243,0.3)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all 0.2s',
          }}>
            {uploading
              ? <div style={{ width: 24, height: 24, border: '2px solid var(--purple)', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
              : <UploadIcon size={26} color="var(--purple-light)" strokeWidth={1.5} />
            }
          </div>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 16, fontWeight: 600, marginBottom: 4 }}>
              {uploading ? 'Uploading...' : 'Drop your CSV file here'}
            </div>
            <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
              {uploading ? 'Please wait' : 'or click to browse'}
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 6 }}>.csv only · saved to server</div>
          </div>
        </div>
      )}

      {/* hidden input always mounted */}
      <input
        ref={fileRef} type="file" accept=".csv" style={{ display: 'none' }}
        onChange={e => { const f = e.target.files[0]; if (f) handleFile(f); e.target.value = '' }}
      />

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

      {/* ── After Upload: Stat Cards + Table ── */}
      {recipients && (
        <div style={{ animation: 'fadeIn 0.25s ease' }}>

          {/* Stat Cards */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 14, marginBottom: 18 }}>
            {statCards.map(({ label, value, grad }) => (
              <div key={label} style={{
                background: grad, borderRadius: 14, padding: '18px 22px',
                position: 'relative', overflow: 'hidden',
              }}>
                <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: '1px', color: 'rgba(255,255,255,0.75)', marginBottom: 8 }}>
                  {label}
                </div>
                <div style={{ fontSize: 38, fontWeight: 700, color: '#fff', lineHeight: 1 }}>{value}</div>
                {/* decorative circle */}
                <div style={{
                  position: 'absolute', right: -20, top: -20,
                  width: 90, height: 90, borderRadius: '50%',
                  background: 'rgba(255,255,255,0.12)',
                }} />
              </div>
            ))}
          </div>

          {/* Recipients Table Card */}
          <div style={{
            background: 'var(--bg-card)',
            border: '1px solid var(--border)',
            borderRadius: 14, overflow: 'hidden',
            marginBottom: 16,
          }}>
            {/* Toolbar */}
            <div style={{
              display: 'flex', alignItems: 'center', gap: 10,
              padding: '13px 20px',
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
              <div style={{ flex: 1, position: 'relative', maxWidth: 280, marginLeft: 'auto' }}>
                <Search size={12} color="var(--text-muted)" style={{ position: 'absolute', left: 9, top: '50%', transform: 'translateY(-50%)' }} />
                <input
                  type="text" placeholder="Search name, email, city..."
                  value={search} onChange={e => setSearch(e.target.value)}
                  style={{
                    width: '100%', padding: '7px 12px 7px 28px',
                    background: 'var(--bg-card2)', border: '1px solid var(--border-light)',
                    borderRadius: 8, color: 'var(--text-primary)', fontSize: 12.5,
                  }}
                />
              </div>

              <button onClick={replaceCSV} style={{
                display: 'flex', alignItems: 'center', gap: 6,
                padding: '7px 13px',
                background: 'var(--bg-card2)', border: '1px solid var(--border-light)',
                borderRadius: 8, color: 'var(--text-secondary)', fontSize: 12, fontWeight: 500,
              }}>
                <RefreshCw size={12} /> Replace CSV
              </button>

              <button onClick={clearAll} style={{
                display: 'flex', alignItems: 'center', gap: 6,
                padding: '7px 13px',
                background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.28)',
                borderRadius: 8, color: '#ef4444', fontSize: 12, fontWeight: 500,
              }}>
                <Trash2 size={12} /> Clear All
              </button>

              <button onClick={() => navigate('/dashboard')} style={{
                display: 'flex', alignItems: 'center', gap: 6,
                padding: '7px 16px',
                background: 'linear-gradient(135deg,var(--purple),var(--purple-dark))',
                borderRadius: 8, color: '#fff', fontSize: 12, fontWeight: 600,
              }}>
                <Play size={12} fill="#fff" /> Start Campaign →
              </button>
            </div>

            {/* Table */}
            <div style={{ overflowX: 'auto', maxHeight: 440, overflowY: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
                <thead style={{ position: 'sticky', top: 0, zIndex: 2 }}>
                  <tr style={{ background: 'var(--bg-secondary)' }}>
                    {['#','EMAIL','NAME','PHONE','PRODUCT ID','LOCATION','STATUS'].map(h => (
                      <th key={h} style={{
                        padding: '10px 16px', textAlign: 'left',
                        fontSize: 10, fontWeight: 600, letterSpacing: '0.8px',
                        color: 'var(--text-muted)', textTransform: 'uppercase',
                        borderBottom: '1px solid var(--border)', whiteSpace: 'nowrap',
                      }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filtered.length === 0
                    ? (
                      <tr>
                        <td colSpan={7} style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)', fontSize: 13 }}>
                          No results match your search
                        </td>
                      </tr>
                    )
                    : filtered.map((r, i) => {
                      const status = r._status || 'Pending'
                      const sc     = STATUS_STYLE[status] || STATUS_STYLE.Pending
                      return (
                        <tr key={i}
                          style={{ borderBottom: '1px solid var(--border)', transition: 'background 0.1s' }}
                          onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.022)'}
                          onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                        >
                          <td style={{ padding: '11px 16px', color: 'var(--text-muted)', fontWeight: 500, width: 40 }}>{i + 1}</td>
                          <td style={{ padding: '11px 16px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                              <Mail size={11} color="var(--text-muted)" />
                              <span style={{ color: 'var(--text-primary)' }}>{r.email || '—'}</span>
                            </div>
                          </td>
                          <td style={{ padding: '11px 16px', color: 'var(--text-secondary)', maxWidth: 220 }}>
                            <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {[r.first_name, r.last_name].filter(Boolean).join(' ') ||
                               (r.product_name ? r.product_name.slice(0, 60) + (r.product_name.length > 60 ? '…' : '') : '—')}
                            </div>
                          </td>
                          <td style={{ padding: '11px 16px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 5, color: 'var(--text-muted)' }}>
                              <Phone size={11} color="var(--text-muted)" />
                              {r.phone || '—'}
                            </div>
                          </td>
                          <td style={{ padding: '11px 16px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 5, color: 'var(--text-muted)' }}>
                              <ShoppingCart size={11} color="var(--text-muted)" />
                              {r.sku || r._productId || '—'}
                            </div>
                          </td>
                          <td style={{ padding: '11px 16px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 5, color: 'var(--text-muted)' }}>
                              <MapPin size={11} color="var(--text-muted)" />
                              —
                            </div>
                          </td>
                          <td style={{ padding: '11px 16px' }}>
                            <span style={{
                              display: 'inline-flex', alignItems: 'center', gap: 5,
                              fontSize: 11, fontWeight: 600,
                              color: sc.color, background: sc.bg, border: `1px solid ${sc.border}`,
                              borderRadius: 20, padding: '3px 11px',
                            }}>
                              <div style={{ width: 5, height: 5, borderRadius: '50%', background: sc.color }} />
                              {status}
                            </span>
                          </td>
                        </tr>
                      )
                    })
                  }
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ── Product Image Upload Section ── */}
      <div style={{
        background: 'var(--bg-card)', border: '1px solid var(--border)',
        borderRadius: 14, overflow: 'hidden', marginBottom: 16,
      }}>
        {/* Section header */}
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '14px 20px', borderBottom: '1px solid var(--border)',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{
              width: 32, height: 32, borderRadius: 8,
              background: 'rgba(124,90,243,0.15)', border: '1px solid rgba(124,90,243,0.3)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <ImageIcon size={15} color="var(--purple-light)" />
            </div>
            <div>
              <div style={{ fontWeight: 600, fontSize: 14 }}>Product Image</div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 1 }}>
                Upload an image to attach with orders (JPG, PNG, GIF, WebP · max 10 MB)
              </div>
            </div>
          </div>
          {imgPreview && (
            <span style={{
              fontSize: 11, fontWeight: 600, color: '#22c55e',
              background: 'rgba(34,197,94,0.12)', border: '1px solid rgba(34,197,94,0.3)',
              borderRadius: 20, padding: '3px 10px',
              display: 'flex', alignItems: 'center', gap: 5,
            }}>
              <Check size={11} /> Uploaded
            </span>
          )}
        </div>

        <div style={{ padding: 20 }}>
          {/* Error */}
          {imgError && (
            <div style={{
              display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14,
              padding: '9px 14px', borderRadius: 8,
              background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.3)',
            }}>
              <XCircle size={14} color="var(--red)" />
              <span style={{ fontSize: 12.5, color: '#fca5a5' }}>{imgError}</span>
            </div>
          )}

          {imgPreview ? (
            /* Preview */
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 20 }}>
              <div style={{
                width: 140, height: 140, borderRadius: 12, overflow: 'hidden',
                border: '1px solid var(--border)', flexShrink: 0,
                background: 'var(--bg-card2)',
              }}>
                <img
                  src={imgPreview.url}
                  alt="Product"
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              </div>
              <div style={{ flex: 1 }}>
                {imgPreview.filename && (
                  <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 4 }}>
                    {imgPreview.filename}
                  </div>
                )}
                {imgPreview.size && (
                  <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 16 }}>
                    {fmtSize(imgPreview.size)}
                  </div>
                )}
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button
                    onClick={() => imgRef.current?.click()}
                    style={{
                      display: 'flex', alignItems: 'center', gap: 6,
                      padding: '7px 14px',
                      background: 'rgba(124,90,243,0.12)', border: '1px solid rgba(124,90,243,0.3)',
                      borderRadius: 8, color: 'var(--purple-light)', fontSize: 12, fontWeight: 500,
                    }}
                  >
                    <RefreshCw size={12} /> Replace Image
                  </button>
                  <button
                    onClick={removeImage}
                    style={{
                      display: 'flex', alignItems: 'center', gap: 6,
                      padding: '7px 14px',
                      background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.28)',
                      borderRadius: 8, color: '#ef4444', fontSize: 12, fontWeight: 500,
                    }}
                  >
                    <X size={12} /> Remove
                  </button>
                </div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 12 }}>
                  This image will be used for all orders in the campaign.
                </div>
              </div>
            </div>
          ) : (
            /* Drop Zone */
            <div
              onDrop={onImgDrop} onDragOver={onImgDragOver} onDragLeave={onImgDragLeave}
              onClick={() => !imgUploading && imgRef.current?.click()}
              style={{
                border: `2px dashed ${imgDragging ? 'var(--purple)' : 'var(--border-light)'}`,
                borderRadius: 12, padding: '36px 24px',
                display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                cursor: imgUploading ? 'wait' : 'pointer',
                background: imgDragging ? 'rgba(124,90,243,0.06)' : 'rgba(255,255,255,0.02)',
                transition: 'all 0.2s', gap: 10, textAlign: 'center',
              }}
            >
              <div style={{
                width: 52, height: 52, borderRadius: 12,
                background: imgDragging ? 'rgba(124,90,243,0.22)' : 'rgba(124,90,243,0.1)',
                border: '1px solid rgba(124,90,243,0.28)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                transition: 'all 0.2s',
              }}>
                {imgUploading
                  ? <div style={{ width: 20, height: 20, border: '2px solid var(--purple)', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
                  : <ImageIcon size={22} color="var(--purple-light)" strokeWidth={1.5} />
                }
              </div>
              <div>
                <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 3 }}>
                  {imgUploading ? 'Uploading image...' : 'Drop product image here'}
                </div>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                  {imgUploading ? 'Please wait' : 'or click to browse'}
                </div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 5 }}>
                  JPG · PNG · GIF · WebP · max 10 MB
                </div>
              </div>
            </div>
          )}

          {/* Hidden image input */}
          <input
            ref={imgRef} type="file" accept="image/*" style={{ display: 'none' }}
            onChange={e => { const f = e.target.files[0]; if (f) handleImageFile(f); e.target.value = '' }}
          />
        </div>
      </div>

      {/* ── CSV Format Reference (always visible) ── */}
      <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 14, overflow: 'hidden' }}>
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '14px 20px', borderBottom: '1px solid var(--border)',
        }}>
          <div>
            <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 2 }}>CSV Format Reference</div>
            <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>Your CSV file must have these exact column headers</div>
          </div>
          <button onClick={downloadSample} style={{
            display: 'flex', alignItems: 'center', gap: 7, padding: '8px 16px',
            background: 'var(--bg-card2)', border: '1px solid var(--border-light)',
            borderRadius: 8, color: 'var(--text-primary)', fontSize: 12, fontWeight: 500,
          }}>
            <Download size={14} /> Download Sample CSV
          </button>
        </div>

        <div style={{ padding: '8px 0' }}>
          {CSV_COLUMNS.map((col, i) => (
            <div key={col.name} style={{
              display: 'flex', alignItems: 'center', gap: 14, padding: '10px 20px',
              background: i % 2 === 0 ? 'transparent' : 'rgba(255,255,255,0.015)',
              borderBottom: i < CSV_COLUMNS.length - 1 ? '1px solid var(--border)' : 'none',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, width: 160 }}>
                <FileText size={12} color="var(--purple-light)" />
                <code style={{ fontSize: 12.5, fontFamily: 'monospace', color: 'var(--purple-light)', background: 'rgba(124,90,243,0.1)', padding: '2px 7px', borderRadius: 5 }}>
                  {col.name}
                </code>
              </div>
              <span style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>{col.desc}</span>
            </div>
          ))}
        </div>

        <div style={{ padding: '14px 20px', background: 'rgba(124,90,243,0.05)', borderTop: '1px solid var(--border)' }}>
          <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--purple-light)', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
            Supported Tags (use in any column)
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {['{email}','{firstname}','{lastname}','{fullname}','{phone}','{product}','{sku}','{price}','{quantity}'].map(tag => (
              <code key={tag} style={{
                fontSize: 11, fontFamily: 'monospace', color: '#a07ef8',
                background: 'rgba(124,90,243,0.12)', border: '1px solid rgba(124,90,243,0.2)',
                padding: '2px 8px', borderRadius: 5,
              }}>{tag}</code>
            ))}
          </div>
        </div>
      </div>

      <style>{`
        @keyframes spin    { to { transform: rotate(360deg); } }
        @keyframes fadeIn  { from { opacity:0; transform:translateY(8px); } to { opacity:1; transform:translateY(0); } }
      `}</style>
    </div>
  )
}
