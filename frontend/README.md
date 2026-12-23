# Gerador de telas BPMS

Editor visual de formulários de processo em React, TypeScript e DaisyUI.

## Como executar

```bash
cd frontend
npm install
npm run dev
```

Abra `http://localhost:5173`.

## Build de produção

```bash
cd frontend
npm run build
npm run preview
```

## O que o editor faz

- Paleta à esquerda, canvas no centro, propriedades à direita
- Campos: texto, área de texto, número, lista, opção única, caixa de seleção, data, botão, grupo/seção e separador
- Pré-visualização da tela que o usuário do processo preenche
- Importação e exportação de JSON próximo ao form-js (`components` com `type`, `key` e `label`)
- Exemplos: aprovação de solicitação e cadastro de cliente

O backend em `backend/` permanece no repositório e não é usado por este gerador. O frontend Vue anterior foi preservado em `legacy/frontend-vue/`.
