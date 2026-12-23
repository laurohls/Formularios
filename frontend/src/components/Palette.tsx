import { PALETTE, PALETTE_GROUPS } from '../lib/palette'
import type { ComponentType } from '../types/schema'

type PaletteProps = {
  onAdd: (type: ComponentType) => void
}

export function Palette({ onAdd }: PaletteProps) {
  return (
    <aside className="flex max-h-64 w-full shrink-0 flex-col border-b border-base-300 bg-base-100 lg:max-h-none lg:h-full lg:w-64 lg:border-b-0 lg:border-r">
      <div className="border-b border-base-300 px-4 py-3">
        <h2 className="text-sm font-semibold">Paleta</h2>
        <p className="text-xs text-base-content/60">Clique ou arraste para o canvas.</p>
      </div>
      <div className="flex-1 space-y-4 overflow-y-auto p-3">
        {PALETTE_GROUPS.map((group) => (
          <section key={group.id}>
            <h3 className="mb-2 px-1 text-xs font-semibold uppercase tracking-wide text-base-content/50">
              {group.title}
            </h3>
            <div className="space-y-2">
              {PALETTE.filter((item) => item.group === group.id).map((item) => (
                <button
                  key={item.type}
                  type="button"
                  draggable
                  onDragStart={(event) => {
                    event.dataTransfer.setData('application/x-palette-type', item.type)
                    event.dataTransfer.effectAllowed = 'copy'
                  }}
                  onClick={() => onAdd(item.type)}
                  className="btn btn-ghost h-auto w-full justify-start border border-base-300 px-3 py-2 text-left"
                >
                  <span>
                    <span className="block text-sm font-medium">{item.label}</span>
                    <span className="block text-xs font-normal text-base-content/60">{item.hint}</span>
                  </span>
                </button>
              ))}
            </div>
          </section>
        ))}
      </div>
    </aside>
  )
}
