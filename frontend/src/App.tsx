import { useMemo, useState } from 'react'
import { Canvas } from './components/Canvas'
import { JsonDialog } from './components/JsonDialog'
import { Palette } from './components/Palette'
import { PreviewForm } from './components/PreviewForm'
import { PropertiesPanel } from './components/PropertiesPanel'
import { Toolbar } from './components/Toolbar'
import { SAMPLES } from './lib/samples'
import {
  ensureLayouts,
  joinWithSibling,
  placeOnOwnRow,
  setColumns,
  updateTreeLayout,
} from './lib/layout'
import {
  collectKeys,
  createComponent,
  emptySchema,
  findComponent,
  insertComponent,
  moveComponent,
  parseSchemaText,
  removeComponent,
  reorderSibling,
  schemaToJson,
  updateComponent,
} from './lib/schema'
import type { ComponentType, FormComponent, FormSchema } from './types/schema'

function App() {
  const [schema, setSchema] = useState<FormSchema>(emptySchema)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [mode, setMode] = useState<'edit' | 'preview'>('edit')
  const [dialog, setDialog] = useState<'import' | 'export' | null>(null)
  const [dialogError, setDialogError] = useState<string | null>(null)
  const [layoutError, setLayoutError] = useState<string | null>(null)

  const selectedMatch = useMemo(() => {
    if (!selectedId) return null
    return findComponent(schema.components, selectedId)
  }, [schema.components, selectedId])
  const selected = selectedMatch?.component ?? null
  const selectedSiblings = selectedMatch?.parent ?? schema.components

  const replaceSchema = (next: FormSchema) => {
    setSchema(next)
    setSelectedId(null)
    setMode('edit')
    setLayoutError(null)
  }

  const addComponent = (type: ComponentType, parentId: string | null = null, index?: number) => {
    const used = collectKeys(schema.components)
    const created = createComponent(type, used)
    const parentList = parentId
      ? findComponent(schema.components, parentId)?.component.components ?? []
      : schema.components
    const targetIndex = index ?? parentList.length
    setSchema({
      ...schema,
      components: insertComponent(schema.components, parentId, targetIndex, created),
    })
    setSelectedId(created.id)
  }

  const applyJoin = (components: FormComponent[], id: string, targetId: string, side: 'left' | 'right') => {
    let next = components
    const target = findComponent(next, targetId)
    const moving = findComponent(next, id)
    if (!target || !moving || id === targetId) return next

    const targetIndex = target.parent.findIndex((item) => item.id === targetId)
    const desiredIndex = side === 'left' ? targetIndex : targetIndex + 1
    const currentIndex = moving.parent.findIndex((item) => item.id === id)
    const sameParent = moving.parent === target.parent
    const alreadyBeside =
      sameParent && (side === 'left' ? currentIndex === targetIndex - 1 : currentIndex === targetIndex + 1)

    if (!alreadyBeside) {
      next = moveComponent(next, id, findParentIdSafe(next, targetId), desiredIndex)
    }

    return updateTreeLayout(next, id, (siblings) => {
      const result = joinWithSibling(siblings, id, side === 'left' ? 1 : -1)
      return result.error ? siblings : result.components
    })
  }

  const handleDrop = (
    target: { parentId: string | null; index: number; joinId?: string; joinSide?: 'left' | 'right' },
    payload: { paletteType?: string; componentId?: string },
  ) => {
    if (payload.paletteType) {
      const used = collectKeys(schema.components)
      const created = createComponent(payload.paletteType as ComponentType, used)
      let next = insertComponent(schema.components, target.parentId, target.index, created)
      if (target.joinId && target.joinSide) {
        next = applyJoin(next, created.id, target.joinId, target.joinSide)
      }
      setSchema({ ...schema, components: next })
      setSelectedId(created.id)
      setLayoutError(null)
      return
    }
    if (payload.componentId) {
      let next = moveComponent(schema.components, payload.componentId, target.parentId, target.index)
      if (target.joinId && target.joinSide && payload.componentId !== target.joinId) {
        next = applyJoin(next, payload.componentId, target.joinId, target.joinSide)
      }
      setSchema({ ...schema, components: next })
      setSelectedId(payload.componentId)
      setLayoutError(null)
    }
  }

  const handleMove = (id: string, direction: -1 | 1) => {
    setSchema({
      ...schema,
      components: reorderSibling(schema.components, id, direction),
    })
  }

  const handleDelete = (id: string) => {
    setSchema({ ...schema, components: removeComponent(schema.components, id) })
    if (selectedId === id) setSelectedId(null)
  }

  const handlePropertyChange = (next: FormComponent) => {
    setSchema({
      ...schema,
      components: updateComponent(schema.components, next.id, () => next),
    })
  }

  const applySiblingLayout = (
    updater: (siblings: FormComponent[]) => { components: FormComponent[]; error: string | null } | FormComponent[],
  ) => {
    if (!selectedId) return
    const match = findComponent(schema.components, selectedId)
    if (!match) return
    const result = updater(match.parent)
    if (Array.isArray(result)) {
      setLayoutError(null)
      setSchema({
        ...schema,
        components: updateTreeLayout(schema.components, selectedId, () => result),
      })
      return
    }
    setLayoutError(result.error)
    if (!result.error) {
      setSchema({
        ...schema,
        components: updateTreeLayout(schema.components, selectedId, () => result.components),
      })
    }
  }

  return (
    <div className="flex h-full flex-col bg-base-200">
      <Toolbar
        mode={mode}
        onModeChange={setMode}
        onNew={() => {
          if (schema.components.length > 0 && !window.confirm('Criar um formulário novo? O canvas atual será limpo.')) {
            return
          }
          replaceSchema(emptySchema())
        }}
        onLoadSample={(id) => {
          const sample = SAMPLES.find((item) => item.id === id)
          if (sample) {
            const cloned = structuredClone(sample.schema)
            replaceSchema({ ...cloned, components: ensureLayouts(cloned.components) })
          }
        }}
        onOpenJson={() => {
          setDialogError(null)
          setDialog('import')
        }}
        onExport={() => {
          setDialogError(null)
          setDialog('export')
        }}
      />

      {mode === 'edit' ? (
        <div className="flex min-h-0 flex-1 flex-col overflow-auto lg:flex-row lg:overflow-hidden">
          <Palette onAdd={(type) => addComponent(type)} />
          <Canvas
            components={schema.components}
            selectedId={selectedId}
            onSelect={(id) => {
              setSelectedId(id)
              setLayoutError(null)
            }}
            onDropAt={handleDrop}
            onMove={handleMove}
            onDelete={handleDelete}
          />
          <PropertiesPanel
            component={selected}
            siblings={selectedSiblings}
            layoutError={layoutError}
            onChange={handlePropertyChange}
            onColumnsChange={(columns) => {
              if (!selectedId) return
              applySiblingLayout((siblings) => setColumns(siblings, selectedId, columns))
            }}
            onJoinPrevious={() => {
              if (!selectedId) return
              applySiblingLayout((siblings) => joinWithSibling(siblings, selectedId, -1))
            }}
            onJoinNext={() => {
              if (!selectedId) return
              applySiblingLayout((siblings) => joinWithSibling(siblings, selectedId, 1))
            }}
            onOwnRow={() => {
              if (!selectedId) return
              applySiblingLayout((siblings) => placeOnOwnRow(siblings, selectedId))
            }}
          />
        </div>
      ) : (
        <main className="flex-1 overflow-y-auto p-6">
          <div className="mx-auto mb-4 max-w-5xl">
            <h1 className="text-xl font-semibold">Pré-visualização</h1>
            <p className="text-sm text-base-content/60">
              Assim a tela aparece para quem executa a tarefa no BPMS.
            </p>
          </div>
          <PreviewForm key={schemaToJson(schema)} components={schema.components} />
        </main>
      )}

      <JsonDialog
        open={dialog !== null}
        mode={dialog ?? 'export'}
        json={schemaToJson(schema)}
        error={dialogError}
        onClose={() => setDialog(null)}
        onImport={(text) => {
          try {
            replaceSchema(parseSchemaText(text))
            setDialog(null)
            setDialogError(null)
          } catch (error) {
            setDialogError(error instanceof Error ? error.message : 'Não foi possível importar o JSON.')
          }
        }}
      />
    </div>
  )
}

function findParentIdSafe(components: FormComponent[], id: string): string | null {
  const match = findComponent(components, id)
  if (!match || match.parent === components) return null
  const walk = (items: FormComponent[]): string | null => {
    for (const item of items) {
      if (item.components === match.parent) return item.id
      if (item.components) {
        const nested = walk(item.components)
        if (nested) return nested
      }
    }
    return null
  }
  return walk(components)
}

export default App
