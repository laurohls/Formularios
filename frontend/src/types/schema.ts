export type ComponentType =
  | 'textfield'
  | 'textarea'
  | 'number'
  | 'select'
  | 'radio'
  | 'checkbox'
  | 'datetime'
  | 'button'
  | 'group'
  | 'separator'
  | 'text'

export type OptionValue = {
  label: string
  value: string
}

export type ValidateConfig = {
  required?: boolean
  minLength?: number
  maxLength?: number
  min?: number
  max?: number
  pattern?: string
  validationType?: string
}

export type FormComponent = {
  id: string
  type: ComponentType | string
  key?: string
  label?: string
  description?: string
  defaultValue?: string | number | boolean
  values?: OptionValue[]
  validate?: ValidateConfig
  action?: 'submit' | 'reset'
  subtype?: 'date' | 'time' | 'datetime'
  dateLabel?: string
  text?: string
  components?: FormComponent[]
  disabled?: boolean
  readonly?: boolean
}

export type FormSchema = {
  type: 'default'
  id: string
  schemaVersion?: number
  exporter?: {
    name: string
    version: string
  }
  components: FormComponent[]
}

export type PaletteItem = {
  type: ComponentType
  label: string
  hint: string
  group: 'entrada' | 'selecao' | 'apresentacao' | 'acao'
}
