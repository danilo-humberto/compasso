# Compasso

**Controle de batidas de ponto, jornadas e pontualidade em um só lugar.**

O Compasso é um projeto freelancer de aplicação web para acompanhar registros de ponto importados de planilhas Excel. A ferramenta organiza as batidas por colaborador e contrato, compara os horários com as jornadas cadastradas e apresenta indicadores para apoiar a conferência da operação.

O sistema analisa os registros enviados na planilha. Não cria dias ausentes, não presume faltas e não realiza marcação de ponto em tempo real.

## Funcionalidades

- **Importação de Excel e CSV:** leitura de `.xlsx` e `.csv`, validação e atualização incremental da base, com feedback de sucesso ou erro.
- **Visão geral:** horas registradas, horas previstas comparáveis, saldo informativo e registros que precisam de conferência.
- **Filtros:** consulta por mês, contrato/localização e colaborador.
- **Pontualidade por contrato:** gráficos de pizza com percentuais de entradas e retornos no horário ou em atraso, até quatro contratos por página.
- **Ranking de colaboradores:** classificação pela proximidade das batidas ao horário previsto, com ordenação pelos cabeçalhos da tabela.
- **Registros de ponto:** tabela detalhada com batidas, horas, saldo, situação e comparação dos horários de entrada e retorno.
- **Jornadas:** configuração semanal por contrato e exceções individuais, com folgas e até dois períodos por dia.
- **Histórico de importações:** data, autor e contagens das alterações realizadas na base.
- **Acesso autenticado:** login, convite e recuperação de senha pelo Supabase.
- **Interface responsiva:** adaptação para desktop e celular, com explicações dos indicadores nos ícones de informação.

## Tecnologias

| Camada | Tecnologias |
| --- | --- |
| Interface | React, TypeScript e CSS |
| Desenvolvimento e build | Vite |
| Gráficos | Chart.js |
| Leitura de planilhas | SheetJS |
| Banco e autenticação | Supabase, PostgreSQL e Supabase Auth |
| Testes | Vitest, Testing Library e Playwright |
| Qualidade | TypeScript estrito, ESLint e Prettier |

A interface acessa os dados por uma camada de serviços. As operações de gravação passam por funções PostgreSQL chamadas via RPC, com validação no servidor. O build da interface é estático e pode ser hospedado separadamente do Supabase.

## Executar localmente

### Pré-requisitos

- Node.js 22.14 ou superior e npm.
- Um projeto Supabase configurado para o ambiente utilizado.
- Um usuário convidado para acessar a aplicação.

### Instalação

```sh
npm ci --legacy-peer-deps
```

O parâmetro `--legacy-peer-deps` contorna uma falha conhecida do resolvedor npm com dependências opcionais do Vitest neste projeto. Use o arquivo de lock para manter as versões reproduzíveis.

Copie `.env.example` para `.env.local` e configure:

```dotenv
VITE_SUPABASE_URL=https://SEU-PROJETO.supabase.co
VITE_SUPABASE_ANON_KEY=SUA_CHAVE_PUBLICA_ANON
```

Use somente a chave pública destinada ao cliente. Nunca coloque a chave `service_role`, senhas do banco ou outros segredos em variáveis `VITE_*`, pois seus valores são incorporados à aplicação entregue ao navegador.

Inicie o servidor:

```sh
npm run dev
```

Acesse [http://127.0.0.1:5178](http://127.0.0.1:5178). A porta é fixa. Reinicie o servidor depois de alterar as variáveis de ambiente.

### Configuração do Supabase

1. Aplique os arquivos de `supabase/migrations/` em ordem de nome no ambiente autorizado. Em instalações existentes, aplique apenas os arquivos ainda pendentes.
2. Desative o cadastro público no Supabase Auth. Após configurar a gestão de usuários descrita abaixo, os convites podem ser enviados pela conta responsável na aplicação.
3. Configure a URL da aplicação em **Site URL** e nas URLs de redirecionamento permitidas.
4. Configure o envio de e-mails para convites e recuperação de senha.

Os usuários com perfil atribuído consultam a mesma base e os contratos disponíveis. A aplicação não possui segregação de dados entre empresas ou contratos. O perfil **Administrador** pode importar e limpar a base e gerenciar jornadas; **Somente leitura** acessa apenas Visão geral e Registros de ponto, com filtros, sem modificar os dados. A definição e recuperação da própria senha continuam disponíveis para ambos.

### Gestão de usuários e permissões

A migration `202611060001_user_access.sql` mantém todos os usuários existentes como administradores e concede exclusivamente à conta `danilohumberto@cifraengenharia.com.br` a gestão de usuários. A conta deve existir antes da aplicação: se não existir exatamente uma correspondência, a migration aborta integralmente. A permissão fica vinculada ao UUID da conta, não ao e-mail informado no navegador. Não exclua e recrie essa conta para trocar seu e-mail.

Somente o responsável vê **Usuários**. Nessa tela, pode convidar por e-mail com perfil Administrador ou Somente leitura e alterar os perfis de outras contas. O próprio perfil do responsável não pode ser rebaixado pela aplicação. Administradores comuns não gerenciam usuários. Novas contas sem perfil ficam sem acesso à base, mesmo que tenham sido criadas diretamente no painel do Supabase.

As permissões são verificadas no banco em cada operação. O perfil não é obtido de metadados editáveis pelo usuário. Leitores recebem os registros e as jornadas necessárias ao cálculo, mas não o histórico administrativo de importações. A interface revalida permissões ao recuperar o foco e a cada minuto; falhas nessa consulta bloqueiam a aplicação, sem assumir acesso administrativo. Alterações de perfil valem na próxima chamada ao banco, inclusive em sessões já abertas.

A migration `202611060002_revoke_user_access.sql` fornece a revogação de permissões, protegendo a conta responsável. A ação **Excluir usuário** usa a Edge Function `supabase/functions/delete-user`: valida a sessão e a gestão, revoga o perfil pelo banco e exclui permanentemente a conta por `auth.admin.deleteUser(id, false)`. A chave administrativa permanece no servidor. A conta desaparece da listagem e, para retornar, precisa de um novo convite. Registros de ponto, jornadas e histórico de importações são preservados; o UUID do autor permanece no histórico, cujo nome passa a ser “Usuário indisponível”. Ações sobre contas já sem acesso também são permitidas, para concluir exclusões pendentes.

Se a remoção no Auth falhar, o acesso já estará revogado: a interface informa a falha e mantém a conta visível para nova tentativa. Objetos eventualmente pertencentes à conta no Storage podem impedir a exclusão; não são apagados automaticamente. O Compasso não utiliza Storage para as planilhas importadas. Tokens já emitidos não são apagados remotamente, mas a ausência do perfil bloqueia novas operações; a interface revalida ao recuperar foco e a cada minuto.

Antes de publicar a interface, publique `delete-user` no projeto autorizado, mantendo a verificação JWT e as variáveis padrão `SUPABASE_URL`, `SUPABASE_ANON_KEY` e `SUPABASE_SERVICE_ROLE_KEY`. Esta mudança não exige nova migration além da revogação existente. Não executa exclusão retroativa: contas anteriormente revogadas devem ser selecionadas e confirmadas individualmente.

O convite usa a Edge Function `supabase/functions/invite-user`, que verifica a sessão e a permissão de gestão antes de usar a API administrativa. A chave administrativa fica exclusivamente no servidor. Configure `APP_URL` na função com a URL pública aprovada da aplicação, também autorizada nos redirecionamentos do Supabase Auth. A função usa as variáveis de servidor `SUPABASE_URL`, `SUPABASE_ANON_KEY` e `SUPABASE_SERVICE_ROLE_KEY`; nunca coloque a chave administrativa em `VITE_*`.

Ordem de publicação, somente após autorização específica para o ambiente:

1. Confirme a conta responsável e os usuários existentes, preserve um backup recuperável e aplique as migrations pendentes em ordem. A migration de permissões é transacional.
2. Configure `APP_URL`, o envio de e-mails e publique `invite-user` no projeto correto, mantendo a verificação JWT habilitada: `supabase functions deploy invite-user --project-ref <projeto-autorizado>`.
3. Publique a interface e confira os acessos abaixo. A interface nova bloqueia o acesso se a migration de permissões ainda não estiver aplicada.

Convite e atribuição de perfil envolvem serviços distintos. Se o convite for enviado e a atribuição falhar, a conta permanece sem acesso; o responsável deve atualizar a lista e atribuir o perfil indicado como **Acesso pendente**. Uma nova tentativa de convite não altera o perfil de contas existentes.

Validação manual em ambiente de teste: entre como responsável, convide uma conta de cada perfil e conclua a definição da senha; confirme que administrador importa/gerencia jornadas e leitor só consulta as duas telas; altere um administrador de teste para leitura e confirme a remoção das ações ao voltar à janela. A entrega real do e-mail depende da configuração do provedor e deve ser conferida nesse ambiente.

## Como usar

1. Entre com seu e-mail e senha.
2. Acesse **Importar base** e selecione a planilha de ponto.
3. Aguarde a validação e o feedback da importação.
4. Cadastre as jornadas por contrato e, quando necessário, as exceções individuais.
5. Consulte os indicadores na **Visão geral** e os detalhes em **Registros de ponto**.

### Formato da planilha

O arquivo deve ser `.xlsx` (uma única aba) ou `.csv` (separado por vírgula ou ponto e vírgula, em UTF-8 ou Windows-1252). Cada importação aceita até **20 MB** e **50 mil registros**.

São necessários os campos de matrícula, nome, localização, data da batida e os quatro campos de data/hora das batidas. Quando a coluna data lógica estiver ausente, será usada a data da batida de cada linha. Se a coluna data lógica existir, seus valores serão preservados e deverão conter datas válidas. A descrição da escala é opcional. CPF é ignorado e não é enviado ao banco.

- A importação começa ao selecionar o arquivo, sem prévia ou confirmação adicional.
- **Cada arquivo incrementa a base de ponto**: registros novos são adicionados; registros da mesma matrícula e data lógica são atualizados sem duplicação. Meses e linhas ausentes do arquivo permanecem na base, inclusive em reenvios parciais de um mês.
- Jornadas, usuários e histórico de importações são preservados.
- Arquivos inválidos ou com duplicidades conflitantes são rejeitados integralmente.
- Linhas enviadas com batidas vazias permanecem como pendências; datas sem linha na planilha não são acrescentadas.
- Os sufixos `D` e `*` são tratados durante a leitura, preservando data e horário. O arquivo original não é modificado.
- Fórmulas do Excel não são executadas; a leitura utiliza os resultados disponíveis no arquivo.

A importação ocorre em uma transação: o servidor valida todo o arquivo e confere a gravação dos registros enviados, sem excluir os anteriores. Um erro desfaz toda a operação. Reenviar o mesmo arquivo não duplica registros; reenviar uma linha corrigida atualiza seu conteúdo. O aplicativo não armazena o arquivo enviado nem versões anteriores das linhas atualizadas; conserve os arquivos de origem e os backups necessários.

### Limpar toda a base

Na tela **Importar base**, clique em **Limpar toda a base** e confirme no modal. Não é necessário digitar uma frase. A limpeza apaga registros de ponto, colaboradores, contratos e todo o histórico de importações, para todos os usuários. Jornadas cadastradas (inclusive exceções individuais), usuários e acessos são preservados. Qualquer usuário autenticado pode executar a operação, conforme o modelo de base compartilhada do aplicativo.

A exclusão ocorre em uma única transação e não pode ser desfeita pela interface. Uma revisão desatualizada é recusada; atualize e confirme novamente. A revisão é incrementada, nunca zerada, para impedir gravações de clientes desatualizados. Depois da limpeza, selecione uma nova planilha normalmente. A limpeza e a nova importação são operações separadas: se o novo arquivo for inválido, os registros continuarão vazios, com as jornadas preservadas.

Não há anexos Excel no Storage gerenciados por este aplicativo: o arquivo é lido no navegador e somente seus dados são enviados ao banco. A limpeza não acessa buckets externos.

Antes de disponibilizar o botão, o responsável deve aplicar `supabase/migrations/202611040001_reset_base.sql` no ambiente autorizado, com backup recuperável verificado, e publicar a interface. A migration apenas instala a RPC; não executa a limpeza. Para recuperar uma exclusão, use o backup do banco; reimportar planilhas não recupera o histórico apagado.

Validação manual em ambiente de teste: importe uma planilha e cadastre uma jornada; abra o modal e cancele (inclusive com Escape); confira que os dados permanecem; confirme a limpeza; verifique registros e histórico vazios e jornadas intactas; importe uma nova planilha. Teste também uma confirmação após outro usuário alterar a base: a operação deve ser recusada.

## Regras de cálculo

### Horas e saldo

- Quatro batidas válidas permitem somar dois períodos de trabalho.
- Duas batidas permitem cálculo quando a jornada admite um período.
- No sábado sem períodos configurados (inclusive sem jornada cadastrada), a diferença entre as batidas 1 e 2 conta integralmente como hora extra no saldo informativo, com previsto zero e sem avaliação de atraso. Nesse caso, batidas 3 e 4 não entram no cálculo. Entrada e saída ausentes, inválidas ou fora de ordem continuam pendentes. Se houver períodos configurados no sábado, prevalecem as regras da jornada, respeitando a prioridade da exceção individual.
- Batidas incompletas ou fora de ordem ficam pendentes; o sistema não reorganiza horários automaticamente.
- Datas completas permitem calcular períodos que atravessam a meia-noite. As datas são tratadas sem conversão pelo fuso do navegador.
- Sem jornada, as horas calculáveis são mostradas, mas não há saldo, salvo a regra de sábado descrita acima.
- O saldo compara horas realizadas e previstas nos mesmos dias válidos. Por isso, o total de horas registradas pode diferir do total realizado comparável.
- Uma exceção individual tem prioridade sobre a jornada do contrato.
- Há uma jornada por contrato ou colaborador, sem datas de vigência. Alterações recalculam todos os registros aplicáveis da base.

O saldo é informativo. A ferramenta não aplica regras legais de horas extras, tolerâncias, férias, feriados ou adicionais e não substitui a apuração da folha de pagamento.

### Atrasos e gráficos

A avaliação compara entradas e retornos com os inícios dos períodos da jornada. Saídas posteriores não compensam atrasos. Nos gráficos de pizza, marcações antecipadas entram na categoria **No horário**; saídas não compõem os percentuais.

Dias sem jornada, com batidas inválidas ou incompatíveis com os períodos não são tratados como pontuais: ficam sem avaliação. Os indicadores utilizam somente os registros enviados e respeitam os filtros selecionados.

### Ranking de pontualidade

O ranking agrupa os registros por matrícula e usa o **desvio absoluto médio em minutos** entre entradas/retornos registrados e previstos. Quanto menor o desvio, maior a proximidade do horário correto. Antecipações e atrasos não se compensam.

A tabela mostra batidas exatas, antecipadas, atrasadas e dias sem avaliação. Sem batidas avaliáveis, o colaborador fica sem posição. Os cabeçalhos alternam a ordenação; a posição por proximidade é preservada. Empates são apresentados por nome e matrícula.

## Estrutura do projeto

```text
src/
  app/                  Sessão de trabalho, navegação e filtros
  features/
    auth/               Login e recuperação de acesso
    dashboard/          Indicadores, gráficos e ranking
    imports/            Importação e histórico
    records/            Consulta detalhada das batidas
    schedules/          Gerenciamento de jornadas
    shared/             Componentes e notificações compartilhados
  domain/               Tipos e regras de cálculo
  importing/            Leitura e normalização das planilhas
  data/                 Cliente, contratos e serviços Supabase
supabase/migrations/    Estrutura do banco e operações transacionais
tests/
  e2e/                  Fluxos de navegador
  integration/          Validação do banco PostgreSQL
```

## Verificações de qualidade

```sh
npm test
npm run typecheck
npm run lint
npm run build
```

Para executar os testes de navegador:

```sh
npx playwright install chromium
npm run test:e2e
```

Os testes E2E utilizam a porta **5179**, dados sintéticos e API Supabase simulada, em desktop e celular. Eles não validam o envio real de e-mails ou o serviço de autenticação hospedado.

### Integração com PostgreSQL local

Com Docker disponível, use exclusivamente um ambiente descartável. A senha abaixo é sintética e destinada apenas ao teste local:

```sh
docker run --detach --rm --name compasso-test-20261023 --publish 127.0.0.1:55439:5432 --env POSTGRES_PASSWORD=synthetic-test-only postgres:17-alpine
node tests/integration/database.mjs
node tests/integration/access.mjs
```

O primeiro script recria o banco local `compasso_test` e verifica permissões, atomicidade, concorrência, importação e jornadas. O segundo recria `compasso_access_test` no mesmo servidor descartável, aplica as migrations e testa os perfis, a preservação dos administradores existentes, a gestão exclusiva e as tentativas de escrita negadas. A identidade de autenticação é simulada; esses testes não substituem a validação com Supabase Auth real. Não execute os testes contra produção.

Ao terminar:

```sh
docker stop compasso-test-20261023
```

## Publicação

Gere o build com as variáveis do ambiente de destino:

```sh
npm run build
```

Publique a pasta `dist/` em uma hospedagem estática. O banco e a autenticação permanecem no Supabase. As variáveis `VITE_*` são incorporadas no build; alterações exigem uma nova geração e publicação.

Configure HTTPS, a URL pública e os redirecionamentos de autenticação. Valide login, convite, recuperação de senha e importação no ambiente publicado. A publicação da interface e a aplicação das migrations são operações separadas.

## Manutenção e limites

- A consulta carrega a base em uma RPC para manter uma visão consistente. Volumes maiores exigem avaliar paginação e agregação no servidor.
- Uma gravação com revisão desatualizada é rejeitada para evitar sobrescrever alterações concorrentes.
- Excluir uma jornada exige confirmação e preserva as batidas, recalculando os resultados. Não há desfazer na interface.
- Jornadas, contratos e colaboradores de meses anteriores continuam disponíveis após novas importações. Para editar uma jornada legada cujo destino não esteja na base acumulada, selecione um destino existente.
- Não há edição manual de batidas, justificativas de pendências ou restauração automática de importações anteriores.
- Mantenha os tipos de `src/data/database.types.ts` compatíveis com o schema após alterações no banco.

### Atualização de instalações existentes

A migration `202610230002_replace_only.sql` substitui a assinatura antiga da RPC de importação; coordene sua aplicação com a atualização da interface. As migrations seguintes incluem exclusão de jornadas e identificação do autor no histórico.

A migration `202610260003_schedules_without_validity.sql` remove as datas de vigência das jornadas. Faça backup recuperável antes de aplicá-la. Se houver múltiplas jornadas para o mesmo destino, ela aborta: escolha qual manter e remova as duplicadas antes de tentar novamente. Durante essa transição, a interface permite gerenciar jornadas e suspende os cálculos até resolver o conflito.

A migration `202610260004_incremental_import.sql` muda a importação para incremental, preservando os dados existentes e as permissões da função. A RPC passa de `import_records` para `import_records_incremental`; a antiga deixa de existir para impedir substituições por clientes desatualizados. Aplique a migration no ambiente autorizado e publique a interface correspondente. A interface nova recusa importar em um banco antigo, sem tentar a função de substituição. Clientes antigos precisam ser atualizados antes de voltar a importar. As novas entradas do histórico usam `merge` e zero exclusões; entradas antigas são preservadas. A mudança não recupera dados excluídos por importações anteriores.
