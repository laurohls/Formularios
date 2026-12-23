import { useMemo, useState, type FormEvent } from 'react'
import type { FormComponent } from '../types/schema'
import { initialValues, validateForm, type FormValues } from '../lib/validation'

type PreviewFormProps = {
  components: FormComponent[]
}

function FieldBlock({
  component,
  values,
  errors,
  onChange,
}: {
  component: FormComponent
  values: FormValues
  errors: Record<string, string>
  onChange: (key: string, value: string | number | boolean) => void
}) {
  if (component.type === 'text') {
    return (
      <div className="prose prose-sm max-w-none whitespace-pre-wrap">
        {(component.text ?? '').replace(/^#\s+/gm, '')}
      </div>
    )
  }

  if (component.type === 'separator') {
    return <div className="divider my-2" />
  }

  if (component.type === 'group') {
    return (
      <fieldset className="rounded-box border border-base-300 p-4">
        <legend className="px-1 text-sm font-semibold">{component.label ?? 'Seção'}</legend>
        <div className="space-y-4">
          {(component.components ?? []).map((child) => (
            <FieldBlock
              key={child.id}
              component={child}
              values={values}
              errors={errors}
              onChange={onChange}
            />
          ))}
        </div>
      </fieldset>
    )
  }

  if (component.type === 'button') {
    return (
      <button
        type={component.action === 'reset' ? 'reset' : 'submit'}
        className={`btn ${component.action === 'reset' ? 'btn-ghost' : 'btn-primary'}`}
      >
        {component.label ?? 'Botão'}
      </button>
    )
  }

  const key = component.key ?? component.id
  const error = errors[key]
  const value = values[key]
  const required = Boolean(component.validate?.required)

  return (
    <fieldset className="fieldset">
      {component.type !== 'checkbox' && (
        <legend className="fieldset-legend">
          {component.label ?? key}
          {required ? ' *' : ''}
        </legend>
      )}

      {component.type === 'textfield' && (
        <input
          className={`input w-full ${error ? 'input-error' : ''}`}
          value={String(value ?? '')}
          disabled={component.disabled}
          readOnly={component.readonly}
          onChange={(event) => onChange(key, event.target.value)}
        />
      )}

      {component.type === 'textarea' && (
        <textarea
          className={`textarea min-h-24 w-full ${error ? 'textarea-error' : ''}`}
          value={String(value ?? '')}
          disabled={component.disabled}
          readOnly={component.readonly}
          onChange={(event) => onChange(key, event.target.value)}
        />
      )}

      {component.type === 'number' && (
        <input
          type="number"
          className={`input w-full ${error ? 'input-error' : ''}`}
          value={value === '' || value === undefined ? '' : String(value)}
          disabled={component.disabled}
          readOnly={component.readonly}
          onChange={(event) =>
            onChange(key, event.target.value === '' ? '' : Number(event.target.value))
          }
        />
      )}

      {component.type === 'datetime' && (
        <input
          type={component.subtype === 'time' ? 'time' : component.subtype === 'datetime' ? 'datetime-local' : 'date'}
          className={`input w-full ${error ? 'input-error' : ''}`}
          value={String(value ?? '')}
          disabled={component.disabled}
          readOnly={component.readonly}
          onChange={(event) => onChange(key, event.target.value)}
        />
      )}

      {component.type === 'select' && (
        <select
          className={`select w-full ${error ? 'select-error' : ''}`}
          value={String(value ?? '')}
          disabled={component.disabled}
          onChange={(event) => onChange(key, event.target.value)}
        >
          <option value="">Selecione</option>
          {(component.values ?? []).map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      )}

      {component.type === 'radio' && (
        <div className="flex flex-col gap-2">
          {(component.values ?? []).map((option) => (
            <label key={option.value} className="label cursor-pointer justify-start gap-2">
              <input
                type="radio"
                className="radio radio-primary"
                name={key}
                checked={value === option.value}
                disabled={component.disabled}
                onChange={() => onChange(key, option.value)}
              />
              <span>{option.label}</span>
            </label>
          ))}
        </div>
      )}

      {component.type === 'checkbox' && (
        <label className="label cursor-pointer justify-start gap-2">
          <input
            type="checkbox"
            className={`checkbox checkbox-primary ${error ? 'checkbox-error' : ''}`}
            checked={Boolean(value)}
            disabled={component.disabled}
            onChange={(event) => onChange(key, event.target.checked)}
          />
          <span>
            {component.label ?? key}
            {required ? ' *' : ''}
          </span>
        </label>
      )}

      {component.description && <p className="label">{component.description}</p>}
      {error && <p className="text-sm text-error">{error}</p>}
    </fieldset>
  )
}

export function PreviewForm({ components }: PreviewFormProps) {
  const defaults = useMemo(() => initialValues(components), [components])
  const [values, setValues] = useState<FormValues>(defaults)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [submitted, setSubmitted] = useState<FormValues | null>(null)

  const handleChange = (key: string, value: string | number | boolean) => {
    setValues((current) => ({ ...current, [key]: value }))
    setSubmitted(null)
  }

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    const nextErrors = validateForm(components, values)
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length === 0) {
      setSubmitted(values)
    }
  }

  const handleReset = () => {
    setValues(defaults)
    setErrors({})
    setSubmitted(null)
  }

  return (
    <form className="mx-auto max-w-3xl space-y-4" onSubmit={handleSubmit} onReset={handleReset}>
      {components.length === 0 && (
        <div className="alert">Nenhum campo neste formulário. Volte ao editor para montar a tela.</div>
      )}
      {components.map((component) => (
        <FieldBlock
          key={component.id}
          component={component}
          values={values}
          errors={errors}
          onChange={handleChange}
        />
      ))}
      {submitted && (
        <div className="alert alert-success">
          <div>
            <p className="font-semibold">Formulário válido. Variáveis do processo:</p>
            <pre className="mt-2 overflow-x-auto text-xs">{JSON.stringify(submitted, null, 2)}</pre>
          </div>
        </div>
      )}
    </form>
  )
}
