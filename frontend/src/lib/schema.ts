import type { ComponentType, FormComponent, FormSchema, LayoutConfig, OptionValue } from '../types/schema'
import { createId, slugify } from './ids'
import { clampColumns, defaultLayout, ensureLayouts, freshenRow } from './layout'

export const EXPORTER = {
  name: 'gerador-telas-bpms',
  version: '1.0.0',
}

const TYPE_ALIASES: Record<string, ComponentType> = {
  text: 'text',
  textfield: 'textfield',
  input: 'textfield',
  textarea: 'textarea',
  number: 'number',
  select: 'select',
  radio: 'radio',
  checkbox: 'checkbox',
  checklist: 'checkbox',
  date: 'datetime',
  datetime: 'datetime',
  button: 'button',
  group: 'group',
  section: 'group',
  separator: 'separator',
  spacer: 'separator',
}

export function emptySchema(): FormSchema {
  return {
    type: 'default',
    id: createId('Form'),
    schemaVersion: 12,
    exporter: EXPORTER,
    components: [],
  }
}

export function collectKeys(components: FormComponent[], into = new Set<string>()): Set<string> {
  for (const component of components) {
    if (component.key) into.add(component.key)
    if (component.components) collectKeys(component.components, into)
  }
  return into
}

export function uniqueKey(base: string, used: Set<string>): string {
  const root = slugify(base) || 'campo'
  if (!used.has(root)) return root
  let index = 2
  while (used.has(`${root}_${index}`)) index += 1
  return `${root}_${index}`
}

function defaultOptions(): OptionValue[] {
  return [
    { label: 'Opção 1', value: 'opcao_1' },
    { label: 'Opção 2', value: 'opcao_2' },
  ]
}

export function createComponent(type: ComponentType, usedKeys: Set<string>): FormComponent {
  const id = createId(type === 'group' ? 'Group' : type === 'button' ? 'Button' : 'Field')

  if (type === 'separator') {
    return { id, type, layout: defaultLayout() }
  }

  if (type === 'text') {
    return { id, type, text: '## Nova seção\nInstrução para quem preenche o formulário.', layout: defaultLayout() }
  }

  if (type === 'group') {
    return {
      id,
      type,
      label: 'Nova seção',
      components: [],
      layout: defaultLayout(),
    }
  }

  if (type === 'button') {
    const key = uniqueKey('enviar', usedKeys)
    usedKeys.add(key)
    return { id, type, key, label: 'Enviar', action: 'submit', layout: defaultLayout() }
  }

  const labels: Record<string, string> = {
    textfield: 'Campo de texto',
    textarea: 'Área de texto',
    number: 'Número',
    select: 'Lista',
    radio: 'Opção única',
    checkbox: 'Confirmação',
    datetime: 'Data',
  }

  const label = labels[type] ?? 'Campo'
  const key = uniqueKey(label, usedKeys)
  usedKeys.add(key)

  const component: FormComponent = {
    id,
    type,
    key,
    label,
    layout: defaultLayout(),
  }

  if (type === 'select' || type === 'radio') {
    component.values = defaultOptions()
  }

  if (type === 'datetime') {
    component.subtype = 'date'
    component.dateLabel = label
  }

  if (type === 'checkbox') {
    component.defaultValue = false
  }

  return component
}

function asString(value: unknown): string | undefined {
  return typeof value === 'string' ? value : undefined
}

function asNumber(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined
}

function normalizeOptions(raw: unknown): OptionValue[] | undefined {
  if (!Array.isArray(raw)) return undefined
  return raw
    .map((item) => {
      if (!item || typeof item !== 'object') return null
      const record = item as Record<string, unknown>
      const label = asString(record.label) ?? asString(record.value) ?? ''
      const value = asString(record.value) ?? slugify(label)
      if (!label && !value) return null
      return { label: label || value, value: value || slugify(label) }
    })
    .filter((item): item is OptionValue => item !== null)
}

function normalizeLayout(raw: unknown): LayoutConfig | undefined {
  if (!raw || typeof raw !== 'object') return undefined
  const record = raw as Record<string, unknown>
  const layout: LayoutConfig = {}
  if (typeof record.row === 'string' || record.row === null) layout.row = record.row
  if (record.columns === null) layout.columns = null
  const columns = asNumber(record.columns)
  if (columns !== undefined) layout.columns = clampColumns(columns)
  return layout
}

function normalizeValidate(raw: unknown): FormComponent['validate'] {
  if (!raw || typeof raw !== 'object') return undefined
  const record = raw as Record<string, unknown>
  const validate: NonNullable<FormComponent['validate']> = {}
  if (typeof record.required === 'boolean') validate.required = record.required
  const minLength = asNumber(record.minLength)
  const maxLength = asNumber(record.maxLength)
  const min = asNumber(record.min)
  const max = asNumber(record.max)
  if (minLength !== undefined) validate.minLength = minLength
  if (maxLength !== undefined) validate.maxLength = maxLength
  if (min !== undefined) validate.min = min
  if (max !== undefined) validate.max = max
  if (typeof record.pattern === 'string') validate.pattern = record.pattern
  if (typeof record.validationType === 'string') validate.validationType = record.validationType
  return Object.keys(validate).length > 0 ? validate : undefined
}

export function normalizeComponent(raw: unknown, usedKeys: Set<string>): FormComponent | null {
  if (!raw || typeof raw !== 'object') return null
  const record = raw as Record<string, unknown>
  const incomingType = asString(record.type)
  if (!incomingType) return null

  const mapped = TYPE_ALIASES[incomingType]
  if (!mapped) return null
  const id = asString(record.id) || createId('Field')
  const component: FormComponent = { id, type: mapped }
  const layout = normalizeLayout(record.layout)
  if (layout) component.layout = layout

  if (mapped === 'group') {
    component.label = asString(record.label) ?? 'Seção'
    const children = Array.isArray(record.components) ? record.components : []
    component.components = children
      .map((child) => normalizeComponent(child, usedKeys))
      .filter((child): child is FormComponent => child !== null)
    return component
  }

  if (mapped === 'separator') {
    return component
  }

  if (mapped === 'text') {
    component.text = asString(record.text) ?? asString(record.label) ?? ''
    return component
  }

  const label = asString(record.label) ?? asString(record.dateLabel)
  if (label) component.label = label

  const description = asString(record.description)
  if (description) component.description = description

  let key = asString(record.key)
  if (!key && mapped !== 'button') {
    key = uniqueKey(label || mapped, usedKeys)
  }
  if (key) {
    component.key = usedKeys.has(key) ? uniqueKey(key, usedKeys) : key
    usedKeys.add(component.key)
  }

  if (record.defaultValue !== undefined) {
    if (
      typeof record.defaultValue === 'string' ||
      typeof record.defaultValue === 'number' ||
      typeof record.defaultValue === 'boolean'
    ) {
      component.defaultValue = record.defaultValue
    }
  }

  const values = normalizeOptions(record.values)
  if (values) component.values = values

  const validate = normalizeValidate(record.validate)
  if (validate) component.validate = validate

  if (record.action === 'submit' || record.action === 'reset') {
    component.action = record.action
  } else if (mapped === 'button') {
    component.action = 'submit'
  }

  if (mapped === 'datetime') {
    const subtype = asString(record.subtype)
    component.subtype = subtype === 'time' || subtype === 'datetime' ? subtype : 'date'
    component.dateLabel = asString(record.dateLabel) ?? label
  }

  if (typeof record.disabled === 'boolean') component.disabled = record.disabled
  if (typeof record.readonly === 'boolean') component.readonly = record.readonly

  return component
}

export function parseSchema(input: unknown): FormSchema {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new Error('O JSON precisa ser um objeto de formulário.')
  }

  const record = input as Record<string, unknown>
  const rawComponents = Array.isArray(record.components) ? record.components : null

  if (!rawComponents) {
    throw new Error('O JSON precisa ter a lista "components".')
  }

  const usedKeys = new Set<string>()
  const components = rawComponents
    .map((item) => normalizeComponent(item, usedKeys))
    .filter((item): item is FormComponent => item !== null)

  if (rawComponents.length > 0 && components.length === 0) {
    throw new Error('Nenhum componente reconhecido foi encontrado no JSON.')
  }
  if (components.length < rawComponents.length) {
    throw new Error('O JSON contém componentes com tipo não suportado.')
  }

  return {
    type: 'default',
    id: asString(record.id) || createId('Form'),
    schemaVersion: asNumber(record.schemaVersion) ?? 12,
    exporter: EXPORTER,
    components: ensureLayouts(components),
  }
}

export function parseSchemaText(text: string): FormSchema {
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch {
    throw new Error('JSON inválido. Verifique vírgulas, aspas e chaves.')
  }
  return parseSchema(parsed)
}

function exportComponent(component: FormComponent): Record<string, unknown> {
  const output: Record<string, unknown> = {
    id: component.id,
    type: component.type,
    layout: {
      row: component.layout?.row ?? null,
      columns: component.layout?.columns ?? null,
    },
  }

  if (component.type === 'group') {
    if (component.label) output.label = component.label
    output.components = (component.components ?? []).map(exportComponent)
    return output
  }

  if (component.type === 'separator') {
    return output
  }

  if (component.type === 'text') {
    output.text = component.text ?? ''
    return output
  }

  if (component.key) output.key = component.key
  if (component.label) output.label = component.label
  if (component.description) output.description = component.description
  if (component.defaultValue !== undefined) output.defaultValue = component.defaultValue
  if (component.values) output.values = component.values
  if (component.validate && Object.keys(component.validate).length > 0) {
    output.validate = component.validate
  }
  if (component.action) output.action = component.action
  if (component.type === 'datetime') {
    output.subtype = component.subtype ?? 'date'
    if (component.dateLabel || component.label) {
      output.dateLabel = component.dateLabel ?? component.label
    }
  }
  if (component.disabled) output.disabled = true
  if (component.readonly) output.readonly = true
  return output
}

export function exportSchema(schema: FormSchema): FormSchema {
  return {
    type: 'default',
    id: schema.id,
    schemaVersion: schema.schemaVersion ?? 12,
    exporter: EXPORTER,
    components: schema.components.map((component) => exportComponent(component) as unknown as FormComponent),
  }
}

export function schemaToJson(schema: FormSchema): string {
  return JSON.stringify(exportSchema(schema), null, 2)
}

export function findComponent(
  components: FormComponent[],
  id: string,
): { component: FormComponent; parent: FormComponent[] } | null {
  for (const component of components) {
    if (component.id === id) return { component, parent: components }
    if (component.components) {
      const nested = findComponent(component.components, id)
      if (nested) return nested
    }
  }
  return null
}

export function updateComponent(
  components: FormComponent[],
  id: string,
  updater: (component: FormComponent) => FormComponent,
): FormComponent[] {
  return components.map((component) => {
    if (component.id === id) return updater(component)
    if (component.components) {
      return { ...component, components: updateComponent(component.components, id, updater) }
    }
    return component
  })
}

export function removeComponent(components: FormComponent[], id: string): FormComponent[] {
  return components
    .filter((component) => component.id !== id)
    .map((component) =>
      component.components
        ? { ...component, components: removeComponent(component.components, id) }
        : component,
    )
}

export function insertComponent(
  components: FormComponent[],
  parentId: string | null,
  index: number,
  next: FormComponent,
): FormComponent[] {
  if (!parentId) {
    const copy = [...components]
    copy.splice(Math.max(0, Math.min(index, copy.length)), 0, next)
    return copy
  }

  return components.map((component) => {
    if (component.id === parentId && component.type === 'group') {
      const children = [...(component.components ?? [])]
      children.splice(Math.max(0, Math.min(index, children.length)), 0, next)
      return { ...component, components: children }
    }
    if (component.components) {
      return {
        ...component,
        components: insertComponent(component.components, parentId, index, next),
      }
    }
    return component
  })
}

export function containsId(component: FormComponent, id: string): boolean {
  if (component.id === id) return true
  return (component.components ?? []).some((child) => containsId(child, id))
}

export function moveComponent(
  components: FormComponent[],
  id: string,
  targetParentId: string | null,
  targetIndex: number,
): FormComponent[] {
  const found = findComponent(components, id)
  if (!found) return components
  if (targetParentId && containsId(found.component, targetParentId)) return components

  const without = removeComponent(components, id)

  const currentIndex = found.parent.findIndex((item) => item.id === id)
  const sameParent =
    (!targetParentId && found.parent === components) ||
    (targetParentId !== null && found.parent !== components && findComponent(components, targetParentId)?.component.components === found.parent)

  let index = targetIndex
  if (sameParent && currentIndex >= 0 && currentIndex < targetIndex) {
    index -= 1
  }

  return insertComponent(without, targetParentId, index, freshenRow(found.component))
}

export function findParentId(
  components: FormComponent[],
  id: string,
  parentId: string | null = null,
): string | null | undefined {
  for (const component of components) {
    if (component.id === id) return parentId
    if (component.components) {
      const nested = findParentId(component.components, id, component.id)
      if (nested !== undefined) return nested
    }
  }
  return undefined
}

export function reorderSibling(components: FormComponent[], id: string, direction: -1 | 1): FormComponent[] {
  const found = findComponent(components, id)
  if (!found) return components
  const currentIndex = found.parent.findIndex((item) => item.id === id)
  const nextIndex = currentIndex + direction
  if (currentIndex < 0 || nextIndex < 0 || nextIndex >= found.parent.length) return components

  const parentId = findParentId(components, id) ?? null
  const siblings = [...found.parent]
  const [moved] = siblings.splice(currentIndex, 1)
  siblings.splice(nextIndex, 0, moved)

  if (!parentId) return siblings
  return updateComponent(components, parentId, (group) => ({ ...group, components: siblings }))
}

export function flattenComponents(components: FormComponent[]): FormComponent[] {
  const list: FormComponent[] = []
  for (const component of components) {
    list.push(component)
    if (component.components) list.push(...flattenComponents(component.components))
  }
  return list
}
