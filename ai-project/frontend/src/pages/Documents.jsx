
import { useEffect, useRef, useState } from 'react'
import {
  FileText,
  FileUp,
  File,
  FileType,
  FileImage,
  Search,
  RefreshCw,
  Eye,
  Trash2,
  Play,
  CheckCircle2,
  Clock3,
  AlertCircle,
  X,
  Database,
  LoaderCircle,
} from 'lucide-react'

import {
  getDocuments,
  getDocumentFile,
  uploadDocument,
  processDocument,
  deleteDocument,
} from '../services/api'

function getFileIcon(filename = '') {
  const extension = filename.split('.').pop()?.toLowerCase()

  if (extension === 'pdf') return FileType
  if (extension === 'docx' || extension === 'doc') return FileText
  if (extension === 'txt') return File

  return FileImage
}

function formatSize(bytes = 0) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

function formatDate(value) {
  if (!value) return 'Date unavailable'

  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? 'Date unavailable'
    : date.toLocaleDateString()
}

function getStatus(status = '') {
  const value = status.toLowerCase()

  if (value === 'processed' || value === 'completed') {
    return {
      label: 'Uploaded',
      className: 'document-status processed',
      icon: CheckCircle2,
    }
  }

  if (value === 'uploaded') {
    return {
      label: 'Uploaded',
      className: 'document-status pending',
      icon: FileUp,
    }
  }

  if (value === 'failed' || value === 'error') {
    return {
      label: 'Failed',
      className: 'document-status failed',
      icon: AlertCircle,
    }
  }

  if (value === 'processing') {
    return {
      label: 'Processing',
      className: 'document-status processing',
      icon: LoaderCircle,
    }
  }

  if (value === 'unsupported') {
    return {
      label: 'Stored - not searchable',
      className: 'document-status failed',
      icon: AlertCircle,
    }
  }

  return {
    label: 'Pending',
    className: 'document-status pending',
    icon: Clock3,
  }
}

export default function Documents() {
  const fileInputRef = useRef(null)

  const [documents, setDocuments] = useState([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [processingId, setProcessingId] = useState(null)
  const [viewingId, setViewingId] = useState(null)
  const [deletingId, setDeletingId] = useState(null)
  const [search, setSearch] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [uploadProgress, setUploadProgress] = useState(0)

  async function loadDocuments() {
    try {
      setError('')
      const response = await getDocuments()

      const data = response.data
      const items = Array.isArray(data)
        ? data
        : data.documents || []

      setDocuments(items)
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        'Unable to load documents. Please try again.'
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadDocuments()
  }, [])

  async function handleUpload(event) {
    const files = Array.from(event.target.files || [])

    if (!files.length) return

    setUploading(true)
    setUploadProgress(0)
    setError('')
    setSuccess('')

    const oversizedFile = files.find((file) => file.size > 30 * 1024 * 1024)
    if (oversizedFile) {
      setError(`${oversizedFile.name} exceeds the 30 MB upload limit.`)
      setUploading(false)
      event.target.value = ''
      return
    }

    try {
      for (const file of files) {
        await uploadDocument(file, (progressEvent) => {
          if (progressEvent.total) {
            setUploadProgress(
              Math.round((progressEvent.loaded * 100) / progressEvent.total)
            )
          }
        })
      }

      setSuccess(
        `${files.length} document(s) uploaded successfully.`
      )

      await loadDocuments()
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        'Document upload failed.'
      )
    } finally {
      setUploading(false)
      setUploadProgress(0)

      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
    }
  }

  async function handleProcess(documentId) {
    setProcessingId(documentId)
    setError('')
    setSuccess('')

    try {
      await processDocument(documentId)
      setSuccess('Document processing completed.')
      await loadDocuments()
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        'Document processing failed.'
      )
    } finally {
      setProcessingId(null)
    }
  }

  async function handleDelete(documentId) {
    const confirmed = window.confirm(
      'Are you sure you want to delete this document?'
    )

    if (!confirmed) return

    setDeletingId(documentId)
    setError('')
    setSuccess('')

    try {
      await deleteDocument(documentId)

      setDocuments((previous) =>
        previous.filter((doc) => doc.id !== documentId)
      )

      setSuccess('Document deleted successfully.')
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        'Unable to delete document.'
      )
    } finally {
      setDeletingId(null)
    }
  }

  async function handleView(documentId) {
    const previewWindow = window.open('about:blank', '_blank')

    if (!previewWindow) {
      setError('Allow pop-ups to view documents.')
      return
    }

    previewWindow.opener = null
    setViewingId(documentId)
    setError('')
    setSuccess('')

    try {
      const response = await getDocumentFile(documentId)
      const file = new Blob([response.data], {
        type: response.headers['content-type'] || 'application/octet-stream',
      })
      const fileUrl = URL.createObjectURL(file)

      previewWindow.location.href = fileUrl
      window.setTimeout(() => URL.revokeObjectURL(fileUrl), 60000)
    } catch {
      previewWindow.close()
      setError('Unable to open this document. Please try again.')
    } finally {
      setViewingId(null)
    }
  }

  const filteredDocuments = documents.filter((doc) =>
    (doc.original_filename || doc.filename || '')
      .toLowerCase()
      .includes(search.toLowerCase())
  )

  const processedCount = documents.filter((doc) =>
    ['processed', 'completed'].includes(
      (doc.status || '').toLowerCase()
    )
  ).length

  const pendingCount = documents.length - processedCount

  return (
    <div className="documents-page">
      <div className="documents-heading">
        <div>
          <div className="documents-eyebrow">
            KNOWLEDGE MANAGEMENT
          </div>

          <h1>Documents</h1>

          <p>
            Manage your organization's knowledge base and
            AI-ready documents.
          </p>
        </div>

        <button
          className="documents-upload-button"
          onClick={() => fileInputRef.current?.click()}
          disabled={uploading}
        >
          {uploading
            ? <LoaderCircle size={18} className="spin" />
            : <FileUp size={18} />}

          {uploading
            ? `Uploading${uploadProgress ? ` ${uploadProgress}%` : '...'}`
            : 'Upload Documents'}
        </button>

        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.doc,.docx,.txt,.csv,.xls,.xlsx,.ppt,.pptx,.json"
          multiple
          hidden
          onChange={handleUpload}
        />
      </div>

      <div className="documents-stats">
        <div className="document-stat-card">
          <div className="document-stat-icon blue">
            <Database size={21} />
          </div>
          <div>
            <span>Total Documents</span>
            <h2>{documents.length}</h2>
          </div>
        </div>

        <div className="document-stat-card">
          <div className="document-stat-icon green">
            <CheckCircle2 size={21} />
          </div>
          <div>
            <span>Processed</span>
            <h2>{processedCount}</h2>
          </div>
        </div>

        <div className="document-stat-card">
          <div className="document-stat-icon orange">
            <Clock3 size={21} />
          </div>
          <div>
            <span>Pending / Other</span>
            <h2>{pendingCount}</h2>
          </div>
        </div>
      </div>

      {error && (
        <div className="document-alert error">
          <AlertCircle size={18} />
          {String(error)}
          <button onClick={() => setError('')}>
            <X size={16} />
          </button>
        </div>
      )}

      {success && (
        <div className="document-alert success">
          <CheckCircle2 size={18} />
          {success}
          <button onClick={() => setSuccess('')}>
            <X size={16} />
          </button>
        </div>
      )}

      <div className="documents-toolbar">
        <div>
          <h2>Knowledge Library</h2>
          <p>Documents stored in your secure workspace</p>
        </div>

        <div className="documents-toolbar-actions">
          <div className="documents-search">
            <Search size={17} />
            <input
              type="text"
              placeholder="Search documents..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          <button
            className="documents-refresh"
            onClick={loadDocuments}
            title="Refresh documents"
          >
            <RefreshCw size={17} />
          </button>
        </div>
      </div>

      <div className="documents-table-card">
        {loading ? (
          <div className="documents-empty">
            <LoaderCircle size={30} className="spin" />
            <p>Loading your documents...</p>
          </div>
        ) : filteredDocuments.length === 0 ? (
          <div className="documents-empty">
            <div className="documents-empty-icon">
              <FileUp size={30} />
            </div>

            <h3>
              {search
                ? 'No matching documents'
                : 'Your knowledge library is empty'}
            </h3>

            <p>
              {search
                ? 'Try another document name.'
                : 'Upload your first PDF, DOCX, or TXT file to get started.'}
            </p>

            {!search && (
              <button
                className="documents-upload-button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
              >
                <FileUp size={17} />
                Upload your first document
              </button>
            )}
          </div>
        ) : (
          <div className="documents-table-scroll">
            <table className="documents-table">
              <thead>
                <tr>
                  <th>DOCUMENT</th>
                  <th>TYPE</th>
                  <th>SIZE</th>
                  <th>UPLOADED</th>
                  <th>STATUS</th>
                  <th>ACTIONS</th>
                </tr>
              </thead>

              <tbody>
                {filteredDocuments.map((doc) => {
                  const filename =
                    doc.original_filename ||
                    doc.filename ||
                    'Untitled document'

                  const Icon = getFileIcon(filename)
                  const status = getStatus(doc.status)
                  const StatusIcon = status.icon

                  return (
                    <tr key={doc.id}>
                      <td>
                        <div className="document-name-cell">
                          <div className="document-file-icon">
                            <Icon size={19} />
                          </div>

                          <div>
                            <strong>{filename}</strong>
                            <span>
                              {String(doc.id || '').slice(0, 8)}
                            </span>
                          </div>
                        </div>
                      </td>

                      <td>
                        <span className="document-type">
                          {(doc.file_type ||
                            filename.split('.').pop() ||
                            'FILE').toUpperCase()}
                        </span>
                      </td>

                      <td>{formatSize(doc.file_size || 0)}</td>

                      <td>
                        {formatDate(
                          doc.created_at || doc.uploaded_at
                        )}
                      </td>

                      <td>
                        <span className={status.className}>
                          <StatusIcon size={14} />
                          {status.label}
                        </span>
                      </td>

                      <td>
                        <div className="document-actions">
                          <button
                            className="document-action view"
                            title="View document"
                            aria-label={`View ${filename}`}
                            disabled={viewingId === doc.id}
                            onClick={() => handleView(doc.id)}
                          >
                            {viewingId === doc.id
                              ? <LoaderCircle size={16} className="spin" />
                              : <Eye size={16} />}
                          </button>

                          {!['processed', 'unsupported'].includes(doc.status?.toLowerCase()) && (
                            <button
                              className="document-action process"
                              title="Process document"
                              disabled={processingId === doc.id}
                              onClick={() => handleProcess(doc.id)}
                            >
                              {processingId === doc.id
                                ? <LoaderCircle size={16} className="spin" />
                                : <Play size={16} />}
                            </button>
                          )}

                          <button
                            className="document-action delete"
                            title="Delete document"
                            disabled={deletingId === doc.id}
                            onClick={() => handleDelete(doc.id)}
                          >
                            {deletingId === doc.id
                              ? <LoaderCircle size={16} className="spin" />
                              : <Trash2 size={16} />}
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="documents-info">
        <Database size={18} />
        <span>
          Documents are stored in your organization workspace.
          Processing creates searchable chunks and vector embeddings.
        </span>
      </div>
    </div>
  )
}
