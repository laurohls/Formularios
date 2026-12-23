import type { PaletteItem } from '../types/schema'

export const PALETTE: PaletteItem[] = [
  { type: 'textfield', label: 'Texto', hint: 'Campo de uma linha', group: 'entrada' },
  { type: 'textarea', label: 'Área de texto', hint: 'Texto longo', group: 'entrada' },
  { type: 'number', label: 'Número', hint: 'Valor numérico', group: 'entrada' },
  { type: 'datetime', label: 'Data', hint: 'Seleção de data', group: 'entrada' },
  { type: 'select', label: 'Lista', hint: 'Seleção em lista', group: 'selecao' },
  { type: 'radio', label: 'Opção única', hint: 'Escolha exclusiva', group: 'selecao' },
  { type: 'checkbox', label: 'Caixa de seleção', hint: 'Sim ou não', group: 'selecao' },
  { type: 'group', label: 'Grupo / seção', hint: 'Agrupa campos', group: 'apresentacao' },
  { type: 'separator', label: 'Separador', hint: 'Linha divisória', group: 'apresentacao' },
  { type: 'text', label: 'Texto estático', hint: 'Título ou instrução', group: 'apresentacao' },
  { type: 'button', label: 'Botão', hint: 'Enviar ou limpar', group: 'acao' },
]

export const PALETTE_GROUPS: { id: PaletteItem['group']; title: string }[] = [
  { id: 'entrada', title: 'Entrada' },
  { id: 'selecao', title: 'Seleção' },
  { id: 'apresentacao', title: 'Apresentação' },
  { id: 'acao', title: 'Ação' },
]
