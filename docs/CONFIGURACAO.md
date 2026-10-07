# Configuração para uso real

## 1. Supabase

1. Crie um projeto Supabase na sua conta e guarde a senha do banco fora do aplicativo.
2. No SQL Editor execute supabase/migrations/001_initial.sql uma única vez. O script cria clientes, pedidos, índices, RLS e o bucket privado pedido-imagens (10 MB, JPG/PNG/WebP). Identidades são gerenciadas por auth.users; não há tabela de senhas no aplicativo.
3. Copie .env.example para .env.local e preencha EXPO_PUBLIC_SUPABASE_URL e EXPO_PUBLIC_SUPABASE_ANON_KEY com Project URL e chave pública publishable/anon. Nunca use service_role ou chave secreta. Estas variáveis são públicas no bundle; RLS é a barreira de segurança.
4. Em Authentication, habilite Email/Password. Para uma única usuária, crie sua conta e depois desabilite novos cadastros públicos se desejar. Confirmação de e-mail deve ser concluída antes do login; configure SMTP para entrega confiável em produção.
5. Cadastre o domínio real em Auth URL Configuration / Site URL e URLs de redirecionamento. Não invente URLs. Reinicie Expo após alterar as variáveis.

## 2. Executar

- npm install
- npm run start (Expo Go/dispositivo)
- npm run web
- npm run typecheck
- npm run lint
- npm test
- npm run build:web

No PowerShell, se npm.ps1 estiver bloqueado, use npm.cmd. Sem as duas variáveis, o modo local permanece disponível. Com ambas configuradas, o aplicativo exige login. Falhas online nunca mudam automaticamente para dados locais.

## 3. Migrar com segurança

Use o dispositivo ou navegador original, no mesmo domínio/origem usado anteriormente. O AsyncStorage do celular não aparece automaticamente no navegador nem em outro domínio.

1. Antes de trocar de dispositivo ou domínio, abra Configurações e exporte o backup local. Ele contém JSON e referências das fotos; fotos locais por URI também precisam continuar disponíveis no dispositivo original. Guarde cópias das fotos separadamente.
2. Configure Supabase, entre na conta correta e abra Configurações. Confira a quantidade local e importe. A confirmação informa a conta de destino.
3. A rotina cria um snapshot dos dados locais atuais v2, valida o lote e mantém @pedidos e @pedidos:backup:original. UUIDs locais e legacy_id/legacy_key únicos por usuário permitem retomar sem duplicar. Dados remotos já importados não são sobrescritos.
4. Fotos são enviadas antes do pedido. Uma foto indisponível interrompe o processo; o backup permanece e os pedidos já enviados podem ser retomados. Use a substituição de foto do backup em Configurações se necessário.
5. A conclusão só é registrada depois da leitura de todos os pedidos remotos e conferência de suas referências de imagem. Confira a lista e algumas fotos. Não desinstale antes disso. O snapshot fica vinculado à primeira conta utilizada, evitando importar silenciosamente em outra conta.

Backup não significa sincronização offline. Novas alterações online precisam de rede. Originais locais não são apagados. Após concluir a migração, trabalhe no modo online; mudanças posteriores no modo local não atualizam automaticamente pedidos já importados.

## 4. Web / Vercel

O projeto mantém exportação estática Expo Router. vercel.json executa npm run build:web e publica dist com URLs limpas. Importe este repositório na Vercel e configure as mesmas duas variáveis em Production e Preview antes do build. Faça redeploy após alterações. Vercel hospeda a interface web; Supabase hospeda Auth, Postgres e Storage. Mobile continua executando pelo Expo; Vercel não é necessária para o aplicativo nativo.

## 5. Validação externa obrigatória

Sem projeto/chaves reais, banco e Auth não podem ser verificados de ponta a ponta. Antes de uso em produção:

- Entre com duas contas distintas. Cada uma deve ver somente seus clientes, pedidos e fotos.
- Tente acessar um ID de outra conta via API usando o token da primeira: leitura vazia/negada e escrita negada. Tente relacionar um pedido a cliente da outra conta: deve falhar pela FK composta.
- Teste novo pedido, edição, status, exclusão confirmada, login após fechar/reabrir e logout.
- Envie uma foto JPG/PNG/WebP em Android/iOS e navegador; verifique URL privada e remoção/substituição.
- Importe dados antigos, interrompa a rede no meio, retome e confira que não duplicou e não perdeu fotos.
- Abra /pedido?id=... e /cadastro?id=... diretamente na Vercel.

A limpeza de fotos remove somente objetos sem referência com mais de 24h. Não a execute enquanto houver gravações/importações em outro dispositivo. Backups de dados e políticas de retenção do serviço devem ser definidos na conta Supabase.
