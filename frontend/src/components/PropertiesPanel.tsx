import { useEffect, useState } from 'react'
import {
  formatPercent,
  MAX_COLUMNS,
  MIN_COLUMNS,
  rowUsage,
  siblingsOnRow,
} from '../lib/layout'
import type { FormComponent, OptionValue } from '../types/schema'

type PropertiesPanelProps = {
  component: FormComponent | null
  siblings: FormComponent[]
  layoutError: string | null
  onChange: (next: FormComponent) => void
  onColumnsChange: (columns: number | null) => void
  onJoinPrevious: () => void
  onJoinNext: () => void
  onOwnRow: () => void
}

const TYPE_LABELS: Record<string, string> = {
  textfield: 'Texto',
  textarea: 'Área de texto',
  number: 'Número',
  select: 'Lista',
  radio: 'Opção única',
  checkbox: 'Caixa de seleção',
  datetime: 'Data',
  button: 'Botão',
  group: 'Grupo / seção',
  separator: 'Separador',
  text: 'Texto estático',
}

function optionsToText(values: OptionValue[] | undefined): string {
  return (values ?? []).map((item) => `${item.label}|${item.value}`).join('\n')
}

function textToOptions(text: string): OptionValue[] {
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const separator = line.indexOf('|')
      const label = (separator >= 0 ? line.slice(0, separator) : line).trim()
      const value = (separator >= 0 ? line.slice(separator + 1) : label).trim()
      return { label: label || value, value: value || label }
    })
    .filter((item) => item.label || item.value)
}

export function PropertiesPanel({
  component,
  siblings,
  layoutError,
  onChange,
  onColumnsChange,
  onJoinPrevious,
  onJoinNext,
  onOwnRow,
}: PropertiesPanelProps) {
  const [optionsDraft, setOptionsDraft] = useState('')

  useEffect(() => {
    setOptionsDraft(optionsToText(component?.values))
  }, [component?.id])

  if (!component) {
    return (
      <aside className="flex h-full w-full shrink-0 flex-col border-t border-base-300 bg-base-100 lg:w-80 lg:border-l lg:border-t-0">
        <div className="border-b border-base-300 px-4 py-3">
          <h2 className="text-sm font-semibold">Propriedades</h2>
        </div>
        <p className="p-4 text-sm text-base-content/60">Selecione um componente no canvas.</p>
      </aside>
    )
  }

  const validate = component.validate ?? {}
  const showKey = !['group', 'separator', 'text'].includes(component.type)
  const showLabel = !['separator', 'text'].includes(component.type)
  const showOptions = component.type === 'select' || component.type === 'radio'
  const showValidation = !['group', 'separator', 'text', 'button'].includes(component.type)
  const showDefault = ['textfield', 'textarea', 'number', 'datetime', 'select', 'radio', 'checkbox'].includes(
    component.type,
  )

  return (
    <aside className="flex h-full w-full shrink-0 flex-col border-t border-base-300 bg-base-100 lg:w-80 lg:border-l lg:border-t-0">
      <div className="border-b border-base-300 px-4 py-3">
        <h2 className="text-sm font-semibold">Propriedades</h2>
        <p className="text-xs text-base-content/60">{TYPE_LABELS[component.type] ?? component.type}</p>
      </div>
      <div className="flex-1 space-y-3 overflow-y-auto p-4">
        <div className="rounded-box border border-base-300 p-3">
          <p className="mb-2 text-sm font-semibold">Layout da linha</p>
          <p className="mb-2 text-xs text-base-content/60">
            Grade de {MAX_COLUMNS} colunas. Largura em porcentagem da tela.
          </p>
          <label className="fieldset">
            <span className="fieldset-legend">Colunas</span>
            <select
              className="select w-full"
              value={component.layout?.columns ?? ''}
              onChange={(event) =>
                onColumnsChange(event.target.value === '' ? null : Number(event.target.value))
              }
            >
              <option value="">Automática</option>
              {Array.from({ length: MAX_COLUMNS - MIN_COLUMNS + 1 }, (_, index) => {
                const columns = index + MIN_COLUMNS
                return (
                  <option key={columns} value={columns}>
                    {columns} / {MAX_COLUMNS} · {formatPercent(columns)}
                  </option>
                )
              })}
            </select>
          </label>
          <p className="mt-2 text-xs text-base-content/60">
            Esta linha usa {rowUsage(siblingsOnRow(siblings, component.id)).used} de {MAX_COLUMNS} colunas
            e {siblingsOnRow(siblings, component.id).length} componente(s).
          </p>
          <div className="mt-2 flex flex-wrap gap-1">
            <button type="button" className="btn btn-xs" onClick={onJoinPrevious}>
              Ao lado do anterior
            </button>
            <button type="button" className="btn btn-xs" onClick={onJoinNext}>
              Ao lado do próximo
            </button>
            <button type="button" className="btn btn-ghost btn-xs" onClick={onOwnRow}>
              Linha própria
            </button>
          </div>
          {layoutError && <p className="mt-2 text-sm text-error">{layoutError}</p>}
        </div>

        {component.type === 'text' && (
          <label className="fieldset">
            <span className="fieldset-legend">Conteúdo</span>
            <textarea
              className="textarea min-h-28 w-full"
              value={component.text ?? ''}
              onChange={(event) => onChange({ ...component, text: event.target.value })}
            />
          </label>
        )}

        {showLabel && (
          <label className="fieldset">
            <span className="fieldset-legend">Rótulo</span>
            <input
              className="input w-full"
              value={component.label ?? ''}
              onChange={(event) =>
                onChange({
                  ...component,
                  label: event.target.value,
                  dateLabel: component.type === 'datetime' ? event.target.value : component.dateLabel,
                })
              }
            />
          </label>
        )}

        {showKey && (
          <label className="fieldset">
            <span className="fieldset-legend">Chave</span>
            <input
              className="input w-full"
              value={component.key ?? ''}
              onChange={(event) => onChange({ ...component, key: event.target.value })}
            />
          </label>
        )}

        {showValidation && (
          <label className="fieldset">
            <span className="fieldset-legend">Descrição</span>
            <textarea
              className="textarea w-full"
              value={component.description ?? ''}
              onChange={(event) => onChange({ ...component, description: event.target.value })}
            />
          </label>
        )}

        {component.type === 'button' && (
          <label className="fieldset">
            <span className="fieldset-legend">Ação</span>
            <select
              className="select w-full"
              value={component.action ?? 'submit'}
              onChange={(event) =>
                onChange({ ...component, action: event.target.value as 'submit' | 'reset' })
              }
            >
              <option value="submit">Enviar</option>
              <option value="reset">Limpar</option>
            </select>
          </label>
        )}

        {showDefault && component.type !== 'checkbox' && (
          <label className="fieldset">
            <span className="fieldset-legend">Valor padrão</span>
            <input
              className="input w-full"
              value={component.defaultValue === undefined ? '' : String(component.defaultValue)}
              onChange={(event) =>
                onChange({
                  ...component,
                  defaultValue:
                    component.type === 'number'
                      ? event.target.value === ''
                        ? undefined
                        : Number(event.target.value)
                      : event.target.value,
                })
              }
            />
          </label>
        )}

        {component.type === 'checkbox' && (
          <label className="label cursor-pointer justify-start gap-2">
            <input
              type="checkbox"
              className="checkbox"
              checked={Boolean(component.defaultValue)}
              onChange={(event) => onChange({ ...component, defaultValue: event.target.checked })}
            />
            <span>Marcado por padrão</span>
          </label>
        )}

        {showOptions && (
          <label className="fieldset">
            <span className="fieldset-legend">Opções (rótulo|valor)</span>
            <textarea
              className="textarea min-h-28 w-full font-mono text-xs"
              value={optionsDraft}
              onChange={(event) => {
                const next = event.target.value
                setOptionsDraft(next)
                onChange({ ...component, values: textToOptions(next) })
              }}
            />
          </label>
        )}

        {showValidation && (
          <>
            <label className="label cursor-pointer justify-start gap-2">
              <input
                type="checkbox"
                className="checkbox"
                checked={Boolean(validate.required)}
                onChange={(event) =>
                  onChange({
                    ...component,
                    validate: { ...validate, required: event.target.checked },
                  })
                }
              />
              <span>Obrigatório</span>
            </label>

            {(component.type === 'textfield' || component.type === 'textarea') && (
              <div className="grid grid-cols-2 gap-2">
                <label className="fieldset">
                  <span className="fieldset-legend">Mín. caracteres</span>
                  <input
                    type="number"
                    className="input w-full"
                    value={validate.minLength ?? ''}
                    onChange={(event) =>
                      onChange({
                        ...component,
                        validate: {
                          ...validate,
                          minLength: event.target.value === '' ? undefined : Number(event.target.value),
                        },
                      })
                    }
                  />
                </label>
                <label className="fieldset">
                  <span className="fieldset-legend">Máx. caracteres</span>
                  <input
                    type="number"
                    className="input w-full"
                    value={validate.maxLength ?? ''}
                    onChange={(event) =>
                      onChange({
                        ...component,
                        validate: {
                          ...validate,
                          maxLength: event.target.value === '' ? undefined : Number(event.target.value),
                        },
                      })
                    }
                  />
                </label>
              </div>
            )}

            {component.type === 'number' && (
              <div className="grid grid-cols-2 gap-2">
                <label className="fieldset">
                  <span className="fieldset-legend">Mínimo</span>
                  <input
                    type="number"
                    className="input w-full"
                    value={validate.min ?? ''}
                    onChange={(event) =>
                      onChange({
                        ...component,
                        validate: {
                          ...validate,
                          min: event.target.value === '' ? undefined : Number(event.target.value),
                        },
                      })
                    }
                  />
                </label>
                <label className="fieldset">
                  <span className="fieldset-legend">Máximo</span>
                  <input
                    type="number"
                    className="input w-full"
                    value={validate.max ?? ''}
                    onChange={(event) =>
                      onChange({
                        ...component,
                        validate: {
                          ...validate,
                          max: event.target.value === '' ? undefined : Number(event.target.value),
                        },
                      })
                    }
                  />
                </label>
              </div>
            )}

            {(component.type === 'textfield' || component.type === 'textarea') && (
              <>
                <label className="fieldset">
                  <span className="fieldset-legend">Padrão (regex)</span>
                  <input
                    className="input w-full font-mono text-xs"
                    value={validate.pattern ?? ''}
                    onChange={(event) =>
                      onChange({
                        ...component,
                        validate: { ...validate, pattern: event.target.value || undefined },
                      })
                    }
                  />
                </label>
                <label className="fieldset">
                  <span className="fieldset-legend">Tipo de validação</span>
                  <select
                    className="select w-full"
                    value={validate.validationType ?? ''}
                    onChange={(event) =>
                      onChange({
                        ...component,
                        validate: {
                          ...validate,
                          validationType: event.target.value || undefined,
                        },
                      })
                    }
                  >
                    <option value="">Nenhum</option>
                    <option value="email">E-mail</option>
                    <option value="phone">Telefone</option>
                  </select>
                </label>
              </>
            )}
          </>
        )}
      </div>
    </aside>
  )
}
