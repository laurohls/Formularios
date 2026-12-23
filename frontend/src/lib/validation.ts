import type { FormComponent } from '../types/schema'

export type FormValues = Record<string, string | number | boolean>

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PHONE_PATTERN = /^[+0-9()\s-]{8,20}$/

export function initialValues(components: FormComponent[]): FormValues {
  const values: FormValues = {}

  const visit = (items: FormComponent[]) => {
    for (const component of items) {
      if (component.components) visit(component.components)
      if (!component.key || component.type === 'button' || component.type === 'group') continue
      if (component.defaultValue !== undefined) {
        values[component.key] = component.defaultValue
      } else if (component.type === 'checkbox') {
        values[component.key] = false
      } else {
        values[component.key] = ''
      }
    }
  }

  visit(components)
  return values
}

export function validateForm(components: FormComponent[], values: FormValues): Record<string, string> {
  const errors: Record<string, string> = {}

  const visit = (items: FormComponent[]) => {
    for (const component of items) {
      if (component.components) visit(component.components)
      if (!component.key || component.type === 'button' || component.type === 'group') continue

      const raw = values[component.key]
      const text = raw === undefined || raw === null ? '' : String(raw)
      const rules = component.validate ?? {}
      const empty = component.type === 'checkbox' ? raw !== true : text.trim() === ''

      if (rules.required && empty) {
        errors[component.key] = 'Campo obrigatório.'
        continue
      }

      if (empty) continue

      if (rules.minLength !== undefined && text.length < rules.minLength) {
        errors[component.key] = `Mínimo de ${rules.minLength} caracteres.`
      }
      if (rules.maxLength !== undefined && text.length > rules.maxLength) {
        errors[component.key] = `Máximo de ${rules.maxLength} caracteres.`
      }
      if (component.type === 'number') {
        const numeric = Number(raw)
        if (Number.isNaN(numeric)) {
          errors[component.key] = 'Informe um número válido.'
        } else {
          if (rules.min !== undefined && numeric < rules.min) {
            errors[component.key] = `Valor mínimo: ${rules.min}.`
          }
          if (rules.max !== undefined && numeric > rules.max) {
            errors[component.key] = `Valor máximo: ${rules.max}.`
          }
        }
      }
      if (rules.pattern) {
        try {
          if (!new RegExp(rules.pattern).test(text)) {
            errors[component.key] = 'Formato inválido.'
          }
        } catch {
          errors[component.key] = 'Padrão de validação inválido no schema.'
        }
      }
      if (rules.validationType === 'email' && !EMAIL_PATTERN.test(text)) {
        errors[component.key] = 'Informe um e-mail válido.'
      }
      if (rules.validationType === 'phone' && !PHONE_PATTERN.test(text)) {
        errors[component.key] = 'Informe um telefone válido.'
      }
    }
  }

  visit(components)
  return errors
}
