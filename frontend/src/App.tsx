import { useMemo, useState } from 'react'
import { Canvas } from './components/Canvas'
import { JsonDialog } from './components/JsonDialog'
import { Palette } from './components/Palette'
import { PreviewForm } from './components/PreviewForm'
import { PropertiesPanel } from './components/PropertiesPanel'
import { Toolbar } from './components/Toolbar'
import { SAMPLES } from './lib/samples'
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

  const selected = useMemo(() => {
    if (!selectedId) return null
    return findComponent(schema.components, selectedId)?.component ?? null
  }, [schema.components, selectedId])

  const replaceSchema = (next: FormSchema) => {
    setSchema(next)
    setSelectedId(null)
    setMode('edit')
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

  const handleDrop = (
    target: { parentId: string | null; index: number },
    payload: { paletteType?: string; componentId?: string },
  ) => {
    if (payload.paletteType) {
      addComponent(payload.paletteType as ComponentType, target.parentId, target.index)
      return
    }
    if (payload.componentId) {
      setSchema({
        ...schema,
        components: moveComponent(schema.components, payload.componentId, target.parentId, target.index),
      })
      setSelectedId(payload.componentId)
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
          if (sample) replaceSchema(structuredClone(sample.schema))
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
            onSelect={setSelectedId}
            onDropAt={handleDrop}
            onMove={handleMove}
            onDelete={handleDelete}
          />
          <PropertiesPanel component={selected} onChange={handlePropertyChange} />
        </div>
      ) : (
        <main className="flex-1 overflow-y-auto p-6">
          <div className="mx-auto mb-4 max-w-3xl">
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

export default App
