# Nexo — atualização incremental
Base: Trabalho-do-leo-main.zip. Referência: NetDoc-main.zip.
- Locais: cadastro, edição, busca e acesso à sala.
- Cabeamento: cadastro de cabos CAT 5e, extremidades, status, comprimento, edição, exclusão e filtro.
- Histórico: registro no Neon das alterações sincronizadas, consulta administrativa e filtros. Não inclui desfazer nem registros anteriores à atualização. Gravação e auditoria não são atômicas.
- Abas de pontos, switches e patch panels passam a usar formulários existentes completos; validação de portas e proteção contra exclusão de equipamentos vinculados.
- Mantidos ícone, título, cores, pesquisa / e recuperação de senha.
- pnpm 10.28.2 fixado; executar pnpm install --no-frozen-lockfile e pnpm build antes de publicar.
- Nenhuma dependência nova. DATABASE_URL existente; tabelas criadas automaticamente.
## Limitações
Não é paridade integral com NetDoc: faltam permissões granulares, edição completa de equipamentos, relatórios versionados, modelos de etiquetas e confirmação de email no cadastro/login. Autenticação legada usa ID como sessão e armazena senhas de forma insegura; não publicar para usuários reais sem revisão. Sincronização de listas inteiras pode perder alterações concorrentes. Não houve build completo nem teste de navegador/Neon. Não há topologia, racks ou gráfico de categorias novos.
