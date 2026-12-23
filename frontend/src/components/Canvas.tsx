import type { DragEvent } from 'react'
import { formatPercent, groupIntoRows, MAX_COLUMNS } from '../lib/layout'
import type { FormComponent } from '../types/schema'

type DropTarget = {
  parentId: string | null
  index: number
  joinId?: string
  joinSide?: 'left' | 'right'
}

type CanvasProps = {
  components: FormComponent[]
  selectedId: string | null
  onSelect: (id: string | null) => void
  onDropAt: (target: DropTarget, payload: { paletteType?: string; componentId?: string }) => void
  onMove: (id: string, direction: -1 | 1) => void
  onDelete: (id: string) => void
}

function typeLabel(type: string): string {
  const labels: Record<string, string> = {
    textfield: 'Texto',
    textarea: 'Área de texto',
    number: 'Número',
    select: 'Lista',
    radio: 'Opção única',
    checkbox: 'Caixa de seleção',
    datetime: 'Data',
    button: 'Botão',
    group: 'Grupo',
    separator: 'Separador',
    text: 'Texto estático',
  }
  return labels[type] ?? type
}

function readPayload(event: DragEvent): { paletteType?: string; componentId?: string } {
  const paletteType = event.dataTransfer.getData('application/x-palette-type')
  const componentId = event.dataTransfer.getData('application/x-component-id')
  return {
    paletteType: paletteType || undefined,
    componentId: componentId || undefined,
  }
}

function DropSlot({
  parentId,
  index,
  onDropAt,
}: {
  parentId: string | null
  index: number
  onDropAt: CanvasProps['onDropAt']
}) {
  return (
    <div
      className="h-3 rounded hover:bg-primary/20"
      onDragOver={(event) => {
        event.preventDefault()
        event.dataTransfer.dropEffect = 'copy'
      }}
      onDrop={(event) => {
        event.preventDefault()
        event.stopPropagation()
        onDropAt({ parentId, index }, readPayload(event))
      }}
    />
  )
}

function CanvasNode({
  component,
  span,
  selectedId,
  onSelect,
  onDropAt,
  onMove,
  onDelete,
}: {
  component: FormComponent
  span: number
  selectedId: string | null
  onSelect: (id: string | null) => void
  onDropAt: CanvasProps['onDropAt']
  onMove: CanvasProps['onMove']
  onDelete: CanvasProps['onDelete']
}) {
  const selected = selectedId === component.id

  return (
    <div className="relative min-w-0" style={{ gridColumn: `span ${span} / span ${span}` }}>
      <article
        draggable
        onDragStart={(event) => {
          event.dataTransfer.setData('application/x-component-id', component.id)
          event.dataTransfer.effectAllowed = 'move'
        }}
        onClick={(event) => {
          event.stopPropagation()
          onSelect(component.id)
        }}
        className={`h-full rounded-box border bg-base-100 p-3 shadow-sm ${
          selected ? 'border-primary ring-2 ring-primary/30' : 'border-base-300'
        }`}
      >
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <span className="badge badge-ghost badge-sm">{typeLabel(component.type)}</span>
            {component.key && <span className="truncate text-xs text-base-content/50">{component.key}</span>}
            <span className="badge badge-outline badge-sm">
              {span}/{MAX_COLUMNS} · {formatPercent(span)}
            </span>
          </div>
          <div className="flex flex-wrap gap-1">
            <button type="button" className="btn btn-ghost btn-xs" onClick={() => onMove(component.id, -1)}>
              Subir
            </button>
            <button type="button" className="btn btn-ghost btn-xs" onClick={() => onMove(component.id, 1)}>
              Descer
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-xs text-error"
              onClick={() => onDelete(component.id)}
            >
              Excluir
            </button>
          </div>
        </div>

        {component.type === 'text' && (
          <p className="whitespace-pre-wrap text-sm">{(component.text ?? '').replace(/^#+\s+/gm, '')}</p>
        )}
        {component.type === 'separator' && <div className="divider my-1" />}
        {component.type === 'group' && (
          <div
            className="rounded-box border border-dashed border-base-300 bg-base-200/50 p-3"
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => {
              event.preventDefault()
              event.stopPropagation()
              onDropAt(
                { parentId: component.id, index: component.components?.length ?? 0 },
                readPayload(event),
              )
            }}
          >
            <p className="mb-2 text-sm font-semibold">{component.label ?? 'Seção'}</p>
            {(component.components ?? []).length === 0 && (
              <p className="text-xs text-base-content/50">Solte campos nesta seção.</p>
            )}
            <ComponentRows
              components={component.components ?? []}
              parentId={component.id}
              selectedId={selectedId}
              onSelect={onSelect}
              onDropAt={onDropAt}
              onMove={onMove}
              onDelete={onDelete}
            />
          </div>
        )}
        {component.type !== 'text' &&
          component.type !== 'separator' &&
          component.type !== 'group' &&
          component.type !== 'button' && (
            <div className="pointer-events-none opacity-80">
              <p className="text-sm font-medium">
                {component.label}
                {component.validate?.required ? ' *' : ''}
              </p>
              {component.description && (
                <p className="text-xs text-base-content/60">{component.description}</p>
              )}
              {(component.type === 'select' || component.type === 'radio') && (
                <ul className="mt-2 space-y-1 text-xs text-base-content/70">
                  {(component.values ?? []).map((option) => (
                    <li key={option.value}>{option.label}</li>
                  ))}
                </ul>
              )}
              {component.type !== 'select' && component.type !== 'radio' && (
                <div className="mt-2 h-9 rounded border border-base-300 bg-base-200" />
              )}
            </div>
          )}
        {component.type === 'button' && (
          <button type="button" className="btn btn-primary btn-sm pointer-events-none">
            {component.label ?? 'Botão'}
          </button>
        )}
      </article>
    </div>
  )
}

function ComponentRows({
  components,
  parentId,
  selectedId,
  onSelect,
  onDropAt,
  onMove,
  onDelete,
}: {
  components: FormComponent[]
  parentId: string | null
  selectedId: string | null
  onSelect: (id: string | null) => void
  onDropAt: CanvasProps['onDropAt']
  onMove: CanvasProps['onMove']
  onDelete: CanvasProps['onDelete']
}) {
  const rows = groupIntoRows(components)

  return (
    <>
      {rows.map((row) => (
        <div key={row.rowId}>
          <DropSlot parentId={parentId} index={row.items[0]?.index ?? 0} onDropAt={onDropAt} />
          <div className="grid grid-cols-1 gap-3 md:grid-cols-[repeat(16,minmax(0,1fr))]">
            {row.items.map((item) => (
              <CanvasNode
                key={item.component.id}
                component={item.component}
                span={item.span}
                selectedId={selectedId}
                onSelect={onSelect}
                onDropAt={onDropAt}
                onMove={onMove}
                onDelete={onDelete}
              />
            ))}
          </div>
        </div>
      ))}
      <DropSlot parentId={parentId} index={components.length} onDropAt={onDropAt} />
    </>
  )
}

export function Canvas({
  components,
  selectedId,
  onSelect,
  onDropAt,
  onMove,
  onDelete,
}: CanvasProps) {
  return (
    <section
      className="flex min-h-80 min-w-0 flex-1 flex-col bg-base-200"
      onClick={() => onSelect(null)}
      onDragOver={(event) => event.preventDefault()}
      onDrop={(event) => {
        event.preventDefault()
        onDropAt({ parentId: null, index: components.length }, readPayload(event))
      }}
    >
      <div className="border-b border-base-300 bg-base-100 px-4 py-3">
        <h2 className="text-sm font-semibold">Canvas</h2>
        <p className="text-xs text-base-content/60">
          Cada linha tem 16 colunas. Use as propriedades para colocar campos lado a lado.
        </p>
      </div>
      <div className="flex-1 overflow-y-auto p-4">
        <div className="mx-auto min-h-full max-w-5xl rounded-box bg-base-100 p-4 shadow">
          {components.length === 0 && (
            <div className="rounded-box border border-dashed border-base-300 p-10 text-center text-sm text-base-content/60">
              Arraste um componente da paleta ou carregue uma tela de exemplo.
            </div>
          )}
          <ComponentRows
            components={components}
            parentId={null}
            selectedId={selectedId}
            onSelect={onSelect}
            onDropAt={onDropAt}
            onMove={onMove}
            onDelete={onDelete}
          />
        </div>
      </div>
    </section>
  )
}
