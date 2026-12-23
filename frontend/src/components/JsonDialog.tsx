import { useEffect, useState } from 'react'

type JsonDialogProps = {
  open: boolean
  mode: 'import' | 'export'
  json: string
  error: string | null
  onClose: () => void
  onImport: (text: string) => void
}

export function JsonDialog({ open, mode, json, error, onClose, onImport }: JsonDialogProps) {
  const [text, setText] = useState(json)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (open) {
      setText(json)
      setCopied(false)
    }
  }, [open, json])

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  return (
    <dialog className="modal modal-open">
      <div className="modal-box max-w-3xl">
        <h3 className="text-lg font-semibold">
          {mode === 'import' ? 'Importar schema JSON' : 'Exportar schema JSON'}
        </h3>
        <p className="mt-1 text-sm text-base-content/60">
          Formato próximo ao form-js: objeto com <code>type</code>, <code>components</code>,{' '}
          <code>key</code> e <code>label</code>.
        </p>
        <textarea
          className="textarea mt-4 min-h-80 w-full font-mono text-xs"
          value={text}
          readOnly={mode === 'export'}
          onChange={(event) => setText(event.target.value)}
        />
        {error && <p className="mt-2 text-sm text-error">{error}</p>}
        <div className="modal-action">
          {mode === 'export' && (
            <>
              <button
                type="button"
                className="btn"
                onClick={async () => {
                  await navigator.clipboard.writeText(text)
                  setCopied(true)
                }}
              >
                {copied ? 'Copiado' : 'Copiar'}
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  const blob = new Blob([text], { type: 'application/json' })
                  const url = URL.createObjectURL(blob)
                  const link = document.createElement('a')
                  link.href = url
                  link.download = 'formulario-bpms.json'
                  link.click()
                  URL.revokeObjectURL(url)
                }}
              >
                Baixar arquivo
              </button>
            </>
          )}
          {mode === 'import' && (
            <button type="button" className="btn btn-primary" onClick={() => onImport(text)}>
              Importar
            </button>
          )}
          <button type="button" className="btn" onClick={onClose}>
            Fechar
          </button>
        </div>
      </div>
      <form method="dialog" className="modal-backdrop">
        <button type="button" onClick={onClose}>
          fechar
        </button>
      </form>
    </dialog>
  )
}
