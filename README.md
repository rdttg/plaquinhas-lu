# Plaquinhas Lu

Aplicativo existente evoluído em Expo 55, React Native, TypeScript e Expo Router. Android, iOS e web.

Dashboard, pedidos com fotos e pagamentos, clientes com histórico, calendário de entregas e configurações. Persistência local preservada; integração Supabase opcional via ambiente, Auth persistente, RLS e fotos privadas.

- [Análise da base e plano](docs/ANALISE.md)
- [Configuração Supabase, migração e Vercel](docs/CONFIGURACAO.md)
- SQL: supabase/migrations/001_initial.sql
- Ambiente: .env.example

Execute npm install e npm run start. Para web: npm run web. Verificação: npm run typecheck, npm run lint, npm test, npm run build:web.

## Organização

app contém rotas; components contém interface; contexts gerencia sessão e estado; services encapsula banco, migração, backup e fotos; types define entidades; utils valida datas e valores; lib inicializa Supabase.

Não execute reset-project: é um utilitário do template que apaga/reorganiza o aplicativo. Dados antigos em @pedidos nunca são removidos pela migração.
