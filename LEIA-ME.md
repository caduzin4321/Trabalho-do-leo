# Nexo

Use Node.js 22 e pnpm 10.28.2. Na pasta que contém package.json, execute

```sh
pnpm install
pnpm dev
```

Abra http://localhost:3000. Para gerar a versão de produção, execute `pnpm build` e depois `pnpm start`.

## Configuração

Consulte .env.example para configurar o banco Neon e o envio de e-mails pelo Resend em .env.local. Use credenciais próprias. Sem a configuração remota, os dados locais ficam no navegador. Não use dados reais de alunos em testes.

## Novidades

- A tela inicial oferece acesso direto ao cadastro e ao tour manual.
- Em Inventário, selecione uma aba e pesquise por código, local ou outros dados da tabela. A busca ignora acentos e maiúsculas.
- Escolha a ordem por código ou local. Exportar CSV baixa os resultados visíveis, separados por ponto e vírgula e codificados em UTF-8.
- Limpar busca restaura a lista da aba atual.
