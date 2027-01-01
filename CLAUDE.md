# Prancheta Design TAE

Site de estudo para o concurso UFPE TAE, cargo Desenhista de Artes Gráficas. Prova em 24/01/2027. Escreva sempre em português do Brasil.

No ar: https://thiagoliberdade.github.io/ufpe-2027/ (GitHub Pages, branch `main`, raiz). Todo push na `main` atualiza o site.

## Regras que não podem quebrar

- HTML, CSS e JS puros, sem build e sem dependências. O `index.html` precisa funcionar aberto direto do disco.
- **Só acrescente questões e cartões no fim da lista de cada matéria.** O progresso salvo usa a posição de cada item. Reordenar ou apagar embaralha o histórico de quem estuda.
- Não mude a ordem de `PROVAS`: o `PLANO` aponta para a posição. Prova nova vai no fim.
- Em `dados.js`, a primeira alternativa é sempre a correta. O site embaralha na tela.
- Não mude a chave `ufpe2027` do localStorage nem o formato do estado: `l` aulas concluídas, `d` tarefas por data, `r` respostas, `c` cartões, `s` simulado aberto (`s.k` é o cronômetro), `h` histórico.
- Tudo precisa caber em tela de 340 px, sem rolagem lateral, nos temas claro e escuro.
- As quatro matérias têm o mesmo destaque na navegação.

## Visual

Estética suíça, pedida por Thiago com referências em dezembro de 2026: letra grande e justa (Inter Tight, títulos em peso 700), fios de 1 px, listas numeradas, blocos de cor chapada e sinais geométricos. Sem cantos arredondados, sombra ou degradê.

- O site, com Desempenho e a barra do Login, abre sempre no modo escuro (`data-theme="dark"` no `<html>`), a pedido de Thiago. Sem o atributo, ele segue o aparelho: os dois temas continuam funcionando.
- Exceção pedida por Thiago em 01/01/2027: a página `#simulado` inteira (simulados, provas, resultado e correção) fica sempre no claro, pela regra `:root:has(#v-simulado:not([hidden]))`. A alternativa marcada (`.ops .sel`) é um bloco cheio na cor do texto, para se destacar bem.
- No Dia a dia, a lista de dias com o dia atual aberto (ou o próximo pendente, se o de hoje já estiver pronto) e as tarefas vem logo depois da capa. Não esconda nem encurte.
- A capa tem duas contagens. A grande são os dias até a prova, pelo calendário. `#restam` são os dias de estudo que faltam, e cai quando todas as tarefas de um dia são marcadas (`pintaPlano`). Ela sai de `E.d`, sem campo novo no estado.
- Cor por matéria, sempre com texto `#111` em cima: `--m` rosa Específicos, `--c` azul Português, `--o` laranja Legislação, `--y` amarelo Lógica. `--lil` é o destaque neutro (simulados, exemplos). `--certo` e `--erro` só para correção. Exceção pedida por Thiago: `#ritmo`, o alerta no topo do Dia a dia, usa `--alerta` (tijolo) no atraso e `--adiante` (verde claro) no adiantado. Thiago pediu tons próximos da paleta, nada vibrante. O texto sempre diz o estado.
- `ICO`, em `app.js`, tem o sinal de cada matéria. A faixa `#regua` do Dia a dia mostra o plano, uma coluna por dia.
- As dicas do prof. Sormany ficam em bloco amarelo com etiqueta preta: é o maior destaque das aulas de Lógica.
- Cores de tinta de verdade (ciano, magenta) só nos infográficos que ensinam cor e impressão.

## Arquivos

- `index.html`: página, estilos e infográficos (cada um tem `data-v` com o nome)
- `celular.css`: ajustes só para telas de até 640 px e celular deitado, sempre dentro de `@media`. Mudança visual do celular vai aqui; o que está no `index.html` vale para o computador. No celular, as quatro matérias ficam na barra de baixo e as outras páginas no topo
- `app.js`: rotas, aulas, treino, cartões, simulado e "Dia a dia"
  - Cronômetro (`#crono`): sinal no canto dos simulados e provas, escondido até o clique, com pausa, a pedido de Thiago. Regressivo quando há limite, progressivo nas provas sem limite. O formato de `s.k` está no comentário de `app.js`
- `analise.js`: infográfico de cada prova ou simulado concluído e as páginas da aba Desempenho. Lê só `E.h`, gravado em `termina()`. Itens antigos do histórico não têm `mt`, `te`, `b` nem `u`
- `conta.js`: login por e-mail e cópia da evolução no Firebase (página `#conta`), por `fetch`, sem biblioteca. O navegador continua sendo gravado primeiro. A sessão fica em `ufpe2027-conta`. O nome da pessoa fica na conta do Firebase (`displayName`) e aparece no menu e no título de Desempenho. No celular, o Login fica em uma barra fixa no topo: o que gruda no topo usa `--topo`
  - Entrar com Google: a aba vai ao Google e volta com um código (`google()` e `voltaDoGoogle()`). Se o endereço do site mudar, atualize os domínios autorizados no Firebase e o URI de redirecionamento no cliente OAuth do Google Cloud. Não use o logo do Google fora desse botão
- `junta.js`: `JUNTA(a, b, base)`, que une o progresso de dois aparelhos sem perder nem contar em dobro. Mudou o formato do estado, mude aqui também
- `firebase.js`: chave pública e id do projeto. Vazios, o site fica sem login. Nunca coloque chave privada ou senha
- `acesso.js`: contagem de visitas sem nome, e-mail nem IP, gravada em `visitas` (tempo por página, origem, fuso horário, aparelho). Só funciona no endereço publicado. Mudou um campo, mude também `firestore.rules`, que recusa o que não conhece
- `painel.html` e `painel.js`: painel de acessos, só para o dono do site. Junta `visitas`, `pessoas` (ficha de cada conta, gravada por `conta.js`) e `progresso`. O único link fica na página `#conta` e só aparece para a conta dona (`veDono`, em `conta.js`). O dono é quem tem um documento em `donos`, com o código da conta como nome, criado à mão no console do Firebase. Os dados podem ter sido escritos por qualquer pessoa: use `esc()` e `int()`. Mudou o que é guardado ou visto, atualize os avisos no rodapé e na página da conta
- `firestore.rules`: regras de acesso do banco, cada conta só alcança os próprios documentos e o dono lê tudo. Mudar o arquivo não muda o banco: cole no console do Firebase, em Firestore > Regras, e publique
- `dados.js`: questões, cartões e lista de provas anteriores
- `provas.js`: `PROVA_Q`, as provas que se resolvem no site. Alternativas na ordem do PDF e a certa em `certa` (`"X"` se a banca anulou). `sec` é a parte da prova, `m` só entra se for uma das quatro matérias, `apoio` é o texto de leitura (`PROVA_TEXTO`), `fig` a tabela ou figura e `depois` o enunciado que vem após ela; `__trecho__` sai sublinhado e a alternativa `"img/arquivo|descrição"` vira imagem (com `|larga` no fim, ocupa a largura toda). `PROVA_NOSSA` lista as provas sem gabarito da banca, com respostas resolvidas para o site. `PROVA_FOLHA` são as que têm só a folha de respostas com gabarito oficial, para usar com o PDF
- `final.js`: `PROVA_Q.final`, o simulado final (17/01): 60 questões autorais, difíceis, com `m`, `tema` e `porque`. Português, Lógica e Legislação seguem os moldes da FADE; Específicos seguem o edital. Não é prova da banca e fica fora do treino. O relógio vem da entrada `prova-final` de `TIPOS`, em `app.js`. Não reordene as questões
- `porques.js`: `PROVA_PORQUE`, as explicações das provas, uma por questão e escritas para o site. `[texto, ressalva]` quando o gabarito é discutível: a ressalva aparece como “Atenção” e o gabarito não muda
- `img/`: imagens das provas anteriores
- `conteudo.js`: `TEMAS` (resumo por tema) e `PLANO` (calendário)
- `aulas-es.js`, `aulas-pt.js`, `aulas-lg.js`, `aulas-rl.js`: 12, 8, 8 e 4 aulas
- `mais-pt.js`, `mais-lg.js`, `mais-rl.js`, `mais-es.js`: o “Entender melhor” de cada bloco das aulas, pedido por Thiago em 01/01/2027. O resumo de `aulas-*.js` fica como está; a explicação longa, o exemplo e as fontes entram aqui. `mais-pt.js` vem primeiro, porque cria `MAIS` e `FONTES`
  - `MAIS.pt6.b["Título exato do bloco"] = ["chaves das fontes", ["Termo", "explicação", "exemplo opcional"], ...]`. Se o termo for igual à primeira coluna, ao cabeçalho da tabela, ao passo ou ao termo da lista, ele ganha a janela `#tm`, que abre ao passar o mouse ou tocar. Termo `""` é a abertura
  - `FONTES.chave = [nome, endereço https, o que tem de melhor e o que falta]`. Só cite o que foi lido. Escreva com palavras e exemplos próprios, sem copiar. Mudou o título de um bloco, mude aqui também: `testes/conferir.js` acusa

Rotas: `#dia`, `#conta` (só com o Firebase configurado), `#simulado`, `#desempenho` (com `-especificos`, `-portugues`, `-legislacao`, `-logica` ou a data de um resultado), `#especificos`, `#portugues`, `#legislacao`, `#logica`, com os sufixos `-visuais`, `-treinar`, `-cartoes` ou `-aula-<id>` (ex.: `#portugues-aula-pt6`). `#logica-dicas` é a página de dicas. `-treinar-erros` e `-treinar-<id>` abrem o treino já filtrado. `#simulado-prova-<chave>` abre uma prova de `provas.js`.

Tarefas do `PLANO` com link: `["texto", "destinos"]`. Os destinos aceitos estão no comentário acima de `PLANO`. Não mude a ordem das tarefas de um dia: as marcações usam a posição. O último campo de cada dia é a chave das marcações em `E.d`: parece uma data antiga, e é de propósito. Para mudar um dia de lugar, troque só a data (primeiro campo).

Contador numérico: use `cinco` (listas longas) ou `numeros` (poucas etapas), em `app.js`. O número traz `data-i` e volta à etapa sem apagar nem recontar respostas. Páginas fora do `#dia` mostram os links `data-volta`.

## Formato das aulas

`AULAS.id = {ed: "item do edital", b: [blocos]}`. O primeiro campo de cada bloco é o tipo:

- `s` texto, `l` lista (`Termo:: definição` põe o termo em negrito), `c` cartões de memória
- `p` passo a passo, `t` tabela, `o` jogo de classificar, `r` exercício resolvido por etapas
- `v` infográfico, pelo nome em `data-v`; `e` exemplo
- `d` dica do prof. Sormany: título, como fazer, exemplo, id do vídeo e segundo em que começa (0 se não souber), com `1` no fim se for aproximado. Reescreva com palavras e exemplo próprios e confira a conta: não copie a fala do vídeo. Só Lógica usa; `#logica-dicas` junta todas
- `a` vídeos de apoio: `[[assunto, id do vídeo]]` e uma observação opcional

Copie a estrutura de um bloco que já existe.

## Prova

60 questões: Específicos 25, Português 20, Legislação 10, Raciocínio Lógico 5. Cinco alternativas. O programa de Português foi trocado por uma retificação: vale a versão retificada, com leitura em cinco esferas.

Calendário: estudo de 01/01 a 20/01, sem folga. Revisão de 21 a 23/01. Era de 28/12 a 18/01 até Thiago pedir o começo em 1º de janeiro.

## Conteúdo: o que está conferido

- Legislação: conferida em textos de agosto de 2026. Confirme no Planalto antes de mudar prazos ou penas.
- SIPAC: baseado em manuais de outras instituições federais. As telas da UFPE podem diferir.
- Específicos: o edital só traz os nomes dos temas; o detalhamento é um recorte.
- Não invente questão de prova anterior. As questões de `dados.js` são autorais e não são da FADE. As de `provas.js` com `sec` são das bancas, transcritas dos PDFs originais: não mude o texto delas nem o gabarito.

## Antes de publicar

Some 1 ao `?v=` de todos os arquivos no `index.html` e no `painel.html` (o mesmo número em todos). Sem isso, quem já abriu o site continua vendo a versão antiga por algum tempo.

```
node --check app.js
node --check analise.js
node --check conta.js
node --check acesso.js
node --check painel.js
node --check mais-pt.js
node --check mais-lg.js
node --check mais-rl.js
node --check mais-es.js
node testes/juntar.js
node testes/conferir.js
```

O último comando deve mostrar `[] 32` e `visuais sem aula: []`, sem linhas de erro. Depois abra o site em largura de celular.
