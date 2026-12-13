# Nexo — adaptação do Trabalho-do-leo
Base: ZIP original Trabalho-do-leo. Referência: NetDoc, módulos Manutencao, Relatorios e chartocupacaoportas. Mantidos Next.js, TypeScript, identidade Nexo, autenticação, Neon e Resend originais.

## Novidades
- Manutenção: ocorrências associadas a ativos existentes, prioridade, status e solução; usa armazenamento e sincronização já existentes.
- Relatórios: exportação CSV de pontos, equipamentos, testes e manutenção. Não inclui versionamento de documentos do NetDoc.
- Dashboard: ocupação de portas documentadas de patch panels, sem gráfico de categorias.
- Novos cadastros e testes usam CAT 5e. Categorias antigas permanecem no modelo para preservar registros históricos. Não há módulo de topologia.

## Execução
`corepack enable`, `pnpm install --frozen-lockfile`, `pnpm dev`. Para validar: `pnpm exec tsc --noEmit`, `pnpm build`. Copie `.env.example` para `.env.local` e configure DATABASE_URL, RESEND_API_KEY e EMAIL_FROM. Não publique credenciais. O Resend existente verifica códigos de recuperação, não comprova titularidade no cadastro. Envio a terceiros requer domínio verificado; planos gratuitos têm limites.

## Limitações
Análise sintática realizada, sem compilação completa ou testes de navegador/envio real. A arquitetura original usa localStorage e identificação por ID de usuário no cabeçalho; não é adequada para produção sem revisão de autenticação, autorização e armazenamento de senhas. Novos módulos herdam essas limitações. Não inserir dados pessoais reais antes de corrigir isso. Não houve migração de dados do NetDoc. Os limites de certificação originais são didáticos e não substituem laudo técnico.
