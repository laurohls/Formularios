import type { FormComponent, LayoutConfig } from '../types/schema'
import { createId } from './ids'

export const MAX_COLUMNS = 16
export const MIN_COLUMNS = 2
export const MAX_FIELDS_PER_ROW = 4

export type LayoutRow = {
  rowId: string
  items: { component: FormComponent; index: number; span: number }[]
}

export function createRowId(): string {
  return createId('Row')
}

export function clampColumns(value: number): number {
  return Math.max(MIN_COLUMNS, Math.min(MAX_COLUMNS, Math.round(value)))
}

export function formatPercent(columns: number): string {
  const percent = (columns / MAX_COLUMNS) * 100
  return Number.isInteger(percent) ? `${percent}%` : `${percent.toFixed(1).replace('.', ',')}%`
}

export function defaultLayout(): LayoutConfig {
  return { row: createRowId(), columns: null }
}

function rowKey(component: FormComponent, index: number): string {
  return component.layout?.row || `solo_${component.id}_${index}`
}

export function explicitColumns(component: FormComponent): number | null {
  const columns = component.layout?.columns
  if (typeof columns !== 'number' || !Number.isFinite(columns)) return null
  return clampColumns(columns)
}

export function computeSpans(components: FormComponent[]): number[] {
  if (components.length === 0) return []
  if (components.length === 1 && explicitColumns(components[0]) === null) {
    return [MAX_COLUMNS]
  }

  const explicit = components.map(explicitColumns)
  const used = explicit.reduce<number>((sum, value) => sum + (value ?? 0), 0)
  const autoCount = explicit.filter((value) => value === null).length
  const remaining = Math.max(0, MAX_COLUMNS - used)
  const autoSpan =
    autoCount > 0 ? Math.max(MIN_COLUMNS, Math.floor(remaining / autoCount) || MIN_COLUMNS) : 0

  return explicit.map((value) => value ?? autoSpan)
}

export function groupIntoRows(components: FormComponent[]): LayoutRow[] {
  const rows: LayoutRow[] = []

  components.forEach((component, index) => {
    const key = rowKey(component, index)
    const last = rows[rows.length - 1]
    if (last && last.rowId === key) {
      last.items.push({ component, index, span: MAX_COLUMNS })
      return
    }
    rows.push({
      rowId: key,
      items: [{ component, index, span: MAX_COLUMNS }],
    })
  })

  return rows.map((row) => {
    const spans = computeSpans(row.items.map((item) => item.component))
    return {
      ...row,
      items: row.items.map((item, itemIndex) => ({
        ...item,
        span: spans[itemIndex] ?? MAX_COLUMNS,
      })),
    }
  })
}

export function rowUsage(components: FormComponent[]): { used: number; fields: number } {
  const spans = computeSpans(components)
  return {
    used: Math.min(MAX_COLUMNS, spans.reduce((sum, span) => sum + span, 0)),
    fields: components.length,
  }
}

export function siblingsOnRow(components: FormComponent[], id: string): FormComponent[] {
  const index = components.findIndex((component) => component.id === id)
  if (index < 0) return []
  const key = rowKey(components[index], index)
  return components.filter((component, componentIndex) => rowKey(component, componentIndex) === key)
}

export function ensureLayouts(components: FormComponent[]): FormComponent[] {
  const prepared = components.map((component) => {
    const incomingRow = component.layout?.row
    const incomingColumns = component.layout?.columns
    const columns =
      typeof incomingColumns === 'number' && Number.isFinite(incomingColumns)
        ? clampColumns(incomingColumns)
        : null
    const next: FormComponent = {
      ...component,
      layout: {
        row: typeof incomingRow === 'string' && incomingRow ? incomingRow : createRowId(),
        columns,
      },
    }
    if (next.components) next.components = ensureLayouts(next.components)
    return next
  })

  const counts = new Map<string, number>()
  return prepared.map((component) => {
    const row = component.layout?.row || createRowId()
    const count = (counts.get(row) ?? 0) + 1
    counts.set(row, count)
    if (count > MAX_FIELDS_PER_ROW) {
      return { ...component, layout: { ...component.layout, row: createRowId() } }
    }
    return component
  })
}

export function canJoinRow(rowMembers: FormComponent[]): string | null {
  if (rowMembers.length >= MAX_FIELDS_PER_ROW) {
    return `Cada linha aceita no máximo ${MAX_FIELDS_PER_ROW} componentes.`
  }
  const usage = rowUsage(rowMembers)
  if (usage.used > MAX_COLUMNS - MIN_COLUMNS && rowMembers.every((item) => explicitColumns(item) !== null)) {
    return 'Esta linha já usa as 16 colunas.'
  }
  return null
}

function assignRow(component: FormComponent, row: string, columns: number | null | undefined): FormComponent {
  return {
    ...component,
    layout: {
      row,
      columns: columns === undefined ? (component.layout?.columns ?? null) : columns,
    },
  }
}

export function joinWithSibling(
  components: FormComponent[],
  id: string,
  direction: -1 | 1,
): { components: FormComponent[]; error: string | null } {
  const index = components.findIndex((component) => component.id === id)
  const siblingIndex = index + direction
  if (index < 0 || siblingIndex < 0 || siblingIndex >= components.length) {
    return { components, error: 'Não há componente ao lado para compartilhar a linha.' }
  }

  const current = components[index]
  const sibling = components[siblingIndex]
  if (rowKey(current, index) === rowKey(sibling, siblingIndex)) {
    return { components, error: null }
  }

  const targetMembers = siblingsOnRow(components, sibling.id)
  const error = canJoinRow(targetMembers)
  if (error) return { components, error }

  const targetRow = sibling.layout?.row || createRowId()
  const nextMembersCount = targetMembers.length + 1
  const even = Math.max(MIN_COLUMNS, Math.floor(MAX_COLUMNS / nextMembersCount))

  const next = components.map((component, componentIndex) => {
    if (component.id === id || rowKey(component, componentIndex) === rowKey(sibling, siblingIndex)) {
      return assignRow(component, targetRow, even)
    }
    return component
  })

  return { components: next, error: null }
}

export function placeOnOwnRow(components: FormComponent[], id: string): FormComponent[] {
  const previousMembers = siblingsOnRow(components, id).filter((component) => component.id !== id)
  return components.map((component) => {
    if (component.id === id) return assignRow(component, createRowId(), null)
    if (previousMembers.length === 1 && component.id === previousMembers[0].id) {
      return assignRow(component, component.layout?.row || createRowId(), null)
    }
    return component
  })
}

export function setColumns(
  components: FormComponent[],
  id: string,
  columns: number | null,
): { components: FormComponent[]; error: string | null } {
  const found = components.find((component) => component.id === id)
  if (!found) return { components, error: null }

  const nextColumns = columns === null ? null : clampColumns(columns)
  const rowMembers = siblingsOnRow(components, id)
  const others = rowMembers.filter((component) => component.id !== id)
  const reserved = others.length * MIN_COLUMNS
  if (nextColumns !== null && nextColumns + reserved > MAX_COLUMNS) {
    return { components, error: 'A soma das colunas desta linha não pode passar de 16.' }
  }

  let remaining = nextColumns === null ? null : MAX_COLUMNS - nextColumns
  const redistributed = new Map<string, number | null>()
  redistributed.set(id, nextColumns)

  if (remaining !== null && others.length > 0) {
    others.forEach((component, index) => {
      const leftoverSlots = others.length - index
      const share = index === others.length - 1 ? remaining! : Math.max(MIN_COLUMNS, Math.floor(remaining! / leftoverSlots))
      const width = Math.max(MIN_COLUMNS, Math.min(share, remaining! - MIN_COLUMNS * (leftoverSlots - 1)))
      redistributed.set(component.id, width)
      remaining! -= width
    })
  }

  const nextMembers = rowMembers.map((component) =>
    assignRow(
      component,
      component.layout?.row || createRowId(),
      redistributed.has(component.id) ? redistributed.get(component.id)! : component.layout?.columns ?? null,
    ),
  )
  if (computeSpans(nextMembers).reduce((sum, span) => sum + span, 0) > MAX_COLUMNS) {
    return { components, error: 'A soma das colunas desta linha não pode passar de 16.' }
  }

  return {
    components: components.map((component) => {
      if (!redistributed.has(component.id)) return component
      return assignRow(component, component.layout?.row || createRowId(), redistributed.get(component.id)!)
    }),
    error: null,
  }
}

export function updateTreeLayout(
  components: FormComponent[],
  id: string,
  updater: (siblings: FormComponent[]) => FormComponent[],
): FormComponent[] {
  if (components.some((component) => component.id === id)) {
    return updater(components)
  }

  return components.map((component) =>
    component.components
      ? { ...component, components: updateTreeLayout(component.components, id, updater) }
      : component,
  )
}

export function freshenRow(component: FormComponent): FormComponent {
  return {
    ...component,
    layout: {
      row: createRowId(),
      columns: component.layout?.columns ?? null,
    },
    components: component.components?.map(freshenRow),
  }
}
