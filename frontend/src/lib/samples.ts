import type { FormSchema } from '../types/schema'
import { EXPORTER } from './schema'

export type SampleForm = {
  id: string
  name: string
  description: string
  schema: FormSchema
}

export const SAMPLES: SampleForm[] = [
  {
    id: 'aprovacao',
    name: 'Aprovação de solicitação',
    description: 'Tela de decisão usada em um fluxo de aprovação.',
    schema: {
      type: 'default',
      id: 'Form_aprovacao_solicitacao',
      schemaVersion: 12,
      exporter: EXPORTER,
      components: [
        {
          id: 'Text_titulo_aprovacao',
          type: 'text',
          text: '# Aprovação de solicitação\nRevise os dados e registre a decisão do processo.',
          layout: { row: 'Row_aprov_titulo', columns: null },
        },
        {
          id: 'Group_dados_solicitacao',
          type: 'group',
          label: 'Dados da solicitação',
          layout: { row: 'Row_aprov_dados', columns: null },
          components: [
            {
              id: 'Field_solicitante',
              type: 'textfield',
              key: 'solicitante',
              label: 'Solicitante',
              validate: { required: true, minLength: 3 },
              layout: { row: 'Row_aprov_id', columns: 8 },
            },
            {
              id: 'Field_numero',
              type: 'textfield',
              key: 'numeroSolicitacao',
              label: 'Número da solicitação',
              description: 'Use o padrão SOL-0000.',
              validate: { required: true, pattern: '^SOL-[0-9]{4}$' },
              layout: { row: 'Row_aprov_id', columns: 8 },
            },
            {
              id: 'Field_valor',
              type: 'number',
              key: 'valor',
              label: 'Valor (R$)',
              validate: { required: true, min: 0 },
              layout: { row: 'Row_aprov_valor', columns: 8 },
            },
            {
              id: 'Field_data',
              type: 'datetime',
              subtype: 'date',
              key: 'dataSolicitacao',
              label: 'Data da solicitação',
              dateLabel: 'Data da solicitação',
              validate: { required: true },
              layout: { row: 'Row_aprov_valor', columns: 8 },
            },
          ],
        },
        { id: 'Sep_decisao', type: 'separator' },
        {
          id: 'Group_decisao',
          type: 'group',
          label: 'Decisão',
          components: [
            {
              id: 'Field_decisao',
              type: 'radio',
              key: 'decisao',
              label: 'Decisão',
              values: [
                { label: 'Aprovar', value: 'aprovar' },
                { label: 'Rejeitar', value: 'rejeitar' },
                { label: 'Devolver para ajuste', value: 'devolver' },
              ],
              validate: { required: true },
            },
            {
              id: 'Field_parecer',
              type: 'textarea',
              key: 'parecer',
              label: 'Parecer',
              description: 'Justifique a decisão para o histórico do processo.',
              validate: { required: true, minLength: 10 },
            },
            {
              id: 'Field_urgente',
              type: 'checkbox',
              key: 'urgente',
              label: 'Tratar como urgente',
              defaultValue: false,
            },
          ],
        },
        {
          id: 'Button_enviar_decisao',
          type: 'button',
          key: 'enviarDecisao',
          label: 'Enviar decisão',
          action: 'submit',
          layout: { row: 'Row_aprov_acoes', columns: 8 },
        },
        {
          id: 'Button_limpar_decisao',
          type: 'button',
          key: 'limparDecisao',
          label: 'Limpar',
          action: 'reset',
          layout: { row: 'Row_aprov_acoes', columns: 8 },
        },
      ],
    },
  },
  {
    id: 'cadastro',
    name: 'Cadastro de cliente',
    description: 'Tela inicial de um processo de onboarding.',
    schema: {
      type: 'default',
      id: 'Form_cadastro_cliente',
      schemaVersion: 12,
      exporter: EXPORTER,
      components: [
        {
          id: 'Text_titulo_cadastro',
          type: 'text',
          text: '# Cadastro de cliente\nPreencha os dados para abrir o processo de relacionamento.',
        },
        {
          id: 'Group_identificacao',
          type: 'group',
          label: 'Identificação',
          components: [
            {
              id: 'Field_nome',
              type: 'textfield',
              key: 'nome',
              label: 'Nome completo',
              validate: { required: true, minLength: 3 },
              layout: { row: 'Row_cli_nome', columns: 10 },
            },
            {
              id: 'Field_documento',
              type: 'textfield',
              key: 'documento',
              label: 'CPF ou CNPJ',
              validate: { required: true },
              layout: { row: 'Row_cli_nome', columns: 6 },
            },
            {
              id: 'Field_nascimento',
              type: 'datetime',
              subtype: 'date',
              key: 'dataNascimento',
              label: 'Data de nascimento',
              dateLabel: 'Data de nascimento',
              layout: { row: 'Row_cli_tipo', columns: 8 },
            },
            {
              id: 'Field_tipo',
              type: 'select',
              key: 'tipoPessoa',
              label: 'Tipo de pessoa',
              values: [
                { label: 'Pessoa física', value: 'pf' },
                { label: 'Pessoa jurídica', value: 'pj' },
              ],
              validate: { required: true },
              layout: { row: 'Row_cli_tipo', columns: 8 },
            },
          ],
        },
        { id: 'Sep_contato', type: 'separator' },
        {
          id: 'Group_contato',
          type: 'group',
          label: 'Contato',
          components: [
            {
              id: 'Field_email',
              type: 'textfield',
              key: 'email',
              label: 'E-mail',
              validate: { required: true, validationType: 'email' },
              layout: { row: 'Row_cli_contato', columns: 10 },
            },
            {
              id: 'Field_telefone',
              type: 'textfield',
              key: 'telefone',
              label: 'Telefone',
              validate: { validationType: 'phone' },
              layout: { row: 'Row_cli_contato', columns: 6 },
            },
            {
              id: 'Field_endereco',
              type: 'textarea',
              key: 'endereco',
              label: 'Endereço',
            },
          ],
        },
        {
          id: 'Group_preferencias',
          type: 'group',
          label: 'Preferências',
          components: [
            {
              id: 'Field_canal',
              type: 'radio',
              key: 'canalPreferido',
              label: 'Canal preferido',
              values: [
                { label: 'E-mail', value: 'email' },
                { label: 'Telefone', value: 'telefone' },
                { label: 'WhatsApp', value: 'whatsapp' },
              ],
            },
            {
              id: 'Field_newsletter',
              type: 'checkbox',
              key: 'aceitaComunicados',
              label: 'Aceito receber comunicados',
              defaultValue: true,
            },
          ],
        },
        {
          id: 'Button_cadastrar',
          type: 'button',
          key: 'cadastrar',
          label: 'Cadastrar cliente',
          action: 'submit',
        },
      ],
    },
  },
]
