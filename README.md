# Formularios

Gerador visual de telas e formulários para BPMS.

## Aplicação atual

O editor fica em `frontend/`:

```bash
cd frontend
npm install
npm run dev
```

A interface abre em `http://localhost:5173`.

## Pastas

- `frontend/`: gerador React + TypeScript + DaisyUI
- `backend/`: API Spring Boot original de processos. O gerador atual não consome essa API; o schema sai em JSON para o BPMS.
- `legacy/frontend-vue/`: frontend Vue 2 anterior, preservado.

## Schema

A exportação usa um JSON próximo ao form-js, com `type: "default"` e `components` contendo `type`, `key`, `label` e `layout` (`row` e `columns`). Cada linha usa até 16 colunas.
