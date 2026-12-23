import { SAMPLES } from '../lib/samples'

type ToolbarProps = {
  mode: 'edit' | 'preview'
  onModeChange: (mode: 'edit' | 'preview') => void
  onNew: () => void
  onLoadSample: (id: string) => void
  onOpenJson: () => void
  onExport: () => void
}

export function Toolbar({
  mode,
  onModeChange,
  onNew,
  onLoadSample,
  onOpenJson,
  onExport,
}: ToolbarProps) {
  return (
    <header className="border-b border-base-300 bg-base-100 px-4 py-3">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <p className="text-sm font-semibold">Gerador de telas BPMS</p>
          <p className="text-xs text-base-content/60">Editor visual de formulários de processo</p>
        </div>
        <div className="join">
          <button
            type="button"
            className={`btn join-item btn-sm ${mode === 'edit' ? 'btn-primary' : 'btn-ghost'}`}
            onClick={() => onModeChange('edit')}
          >
            Editor
          </button>
          <button
            type="button"
            className={`btn join-item btn-sm ${mode === 'preview' ? 'btn-primary' : 'btn-ghost'}`}
            onClick={() => onModeChange('preview')}
          >
            Pré-visualizar
          </button>
        </div>
        <div className="flex flex-wrap gap-2">
          <div className="dropdown dropdown-end">
            <button type="button" tabIndex={0} className="btn btn-sm">
              Exemplos
            </button>
            <ul tabIndex={0} className="menu dropdown-content z-20 mt-2 w-64 rounded-box bg-base-100 p-2 shadow">
              {SAMPLES.map((sample) => (
                <li key={sample.id}>
                  <button
                    type="button"
                    onClick={() => {
                      onLoadSample(sample.id)
                      if (document.activeElement instanceof HTMLElement) {
                        document.activeElement.blur()
                      }
                    }}
                  >
                    <span>
                      <span className="block font-medium">{sample.name}</span>
                      <span className="block text-xs text-base-content/60">{sample.description}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
          <button type="button" className="btn btn-sm" onClick={onNew}>
            Novo
          </button>
          <button type="button" className="btn btn-sm" onClick={onOpenJson}>
            Importar JSON
          </button>
          <button type="button" className="btn btn-primary btn-sm" onClick={onExport}>
            Exportar JSON
          </button>
        </div>
      </div>
    </header>
  )
}
