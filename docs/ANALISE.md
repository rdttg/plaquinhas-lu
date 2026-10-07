# Análise do projeto existente

Expo 55, React 19.2, React Native 0.83.2, TypeScript estrito, Expo Router e AsyncStorage 2.2. Expo Image Picker seleciona fotos por URI local. Web estática configurada em app.json; sem vercel.json ou banco online. Não há AGENTS.md nos diretórios consultados.

## Inventário

- app/index e app/(tabs)/index: lista, busca por nome, edição, exclusão, alternância Pendente/Entregue.
- app/cadastro e app/(tabs)/cadastro: cadastro/edição, valor, descrição, datas, seleção de foto.
- app/(tabs)/_layout: abas Home/Explore; app/_layout: Stack index/cadastro.
- explore e modal: exemplos do template. Componentes de tema, parallax, collapsible, links, ícones e feedback háptico; hooks de tema. Assets do template e script reset-project.

## Armazenamento e riscos

@pedidos contém array JSON: id, nome, valor string, descricao, dataEntrega/dataCadastro DD/MM/AAAA, status Pendente/Entregue, imagem URI ou null. Não há clientes separados. Rotas e tipos duplicados, window.confirm incompatível com mobile, sucesso antes de salvar, datas sem validação, fotos temporárias e ausência de tratamento consistente de erros. Dependências de ícones, expo-image e lint referenciadas sem declaração direta.

## Arquitetura proposta e plano

1. Tipos compartilhados, utilitários de moeda/data, cliente Supabase, contextos de sessão/dados e serviços.
2. Auth persistente com proteção de rotas. Cinco abas; formulários/detalhes no Stack. Componentes acessíveis em rosa queimado, creme e branco.
3. auth.users como identidade; clientes e pedidos com owner_id, UUID, timestamps e RLS. FK composta impede pedidos vinculados a clientes de outro usuário. Bucket privado pedido-imagens e URLs assinadas.
4. Migração manual explícita: backup imutável, validação de todo lote, IDs de origem únicos por dono, retomada, upload antes de gravar e verificação remota antes de concluir. Originais nunca apagados.
5. Exportação web, Vercel, configuração manual documentada e testes de regras, TypeScript, lint e build.

Sem variáveis Supabase o modo local continua disponível; com banco configurado, telas internas exigem sessão e não usam dados locais como fallback de erros online.
