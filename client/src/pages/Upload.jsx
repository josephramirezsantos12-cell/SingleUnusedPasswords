import { useState, useRef, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { Upload as UploadIcon, FileText, Download, CheckCircle, XCircle, AlertCircle } from 'lucide-react'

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

export default function Upload() {
  const navigate = useNavigate()
  const fileInputRef = useRef(null)
  const [dragging, setDragging] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [result, setResult] = useState(null)

  const handleFile = async (file) => {
    if (!file || !file.name.endsWith('.csv')) {
      setResult({ type: 'error', message: 'Please upload a .csv file only.' })
      return
    }
    setUploading(true)
    setResult(null)
    try {
      const formData = new FormData()
      formData.append('csv', file)
      const res = await fetch(`${API}/upload-csv`, { method: 'POST', body: formData })
      const data = await res.json()
      if (res.ok) {
        setResult({ type: 'success', message: `Uploaded ${data.rows} rows from "${file.name}"`, rows: data.rows })
      } else {
        setResult({ type: 'error', message: data.error || 'Upload failed' })
      }
    } catch (e) {
      setResult({ type: 'error', message: 'Upload failed — server error' })
    }
    setUploading(false)
  }

  const onDrop = useCallback((e) => {
    e.preventDefault()
    setDragging(false)
    const file = e.dataTransfer.files[0]
    if (file) handleFile(file)
  }, [])

  const onDragOver = (e) => { e.preventDefault(); setDragging(true) }
  const onDragLeave = () => setDragging(false)

  const downloadSample = () => {
    const blob = new Blob([SAMPLE_CSV], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'sample.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div style={{ padding: 24, minHeight: '100vh' }}>
      {/* Header */}
      <div style={{ marginBottom: 28 }}>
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

      {/* Drop Zone */}
      <div
        onDrop={onDrop}
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onClick={() => !uploading && fileInputRef.current?.click()}
        style={{
          border: `2px dashed ${dragging ? 'var(--purple)' : 'var(--border-light)'}`,
          borderRadius: 16,
          padding: '60px 40px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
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

      {/* Result Banner */}
      {result && (
        <div style={{
          display: 'flex', alignItems: 'center', gap: 12,
          padding: '12px 18px',
          borderRadius: 10,
          marginBottom: 16,
          background: result.type === 'success' ? 'rgba(34,197,94,0.08)' : 'rgba(239,68,68,0.08)',
          border: `1px solid ${result.type === 'success' ? 'rgba(34,197,94,0.3)' : 'rgba(239,68,68,0.3)'}`,
        }}>
          {result.type === 'success'
            ? <CheckCircle size={18} color="var(--green)" />
            : <XCircle size={18} color="var(--red)" />
          }
          <div>
            <div style={{ fontSize: 13, fontWeight: 500, color: result.type === 'success' ? '#4ade80' : '#fca5a5' }}>
              {result.message}
            </div>
          </div>
          {result.type === 'success' && (
            <button
              onClick={() => navigate('/recipients')}
              style={{
                marginLeft: 'auto',
                padding: '6px 14px',
                background: 'rgba(34,197,94,0.15)',
                border: '1px solid rgba(34,197,94,0.4)',
                borderRadius: 7, color: '#4ade80', fontSize: 12, fontWeight: 600,
              }}
            >
              View Recipients →
            </button>
          )}
        </div>
      )}

      {/* CSV Format Reference */}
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

        {/* Tags reference */}
        <div style={{
          padding: '14px 20px',
          background: 'rgba(124,90,243,0.05)',
          borderTop: '1px solid var(--border)',
        }}>
          <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--purple-light)', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
            Supported Tags (use in any column)
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {['{email}', '{firstname}', '{lastname}', '{fullname}', '{phone}', '{product}', '{sku}', '{price}', '{quantity}'].map(tag => (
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
      `}</style>
    </div>
  )
}
