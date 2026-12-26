# Mapa da Guerra Galáctica (Helldivers 2)

App de desktop com o mapa da Guerra Galáctica em tempo real: planetas por facção, frentes ativas com % de libertação animada, ritmo (%/h) e previsão de conclusão, defesas com contagem regressiva, Ordem Principal, despachos, rotas de suprimento, ataques em andamento e estatísticas da guerra.

## Como rodar

Precisa do [Node.js](https://nodejs.org) 20 ou mais novo.

**No Windows:** dê dois cliques em `Abrir mapa.bat`. Na primeira vez ele instala o app (leva 1 a 2 minutos) e depois abre a janela do mapa.

Abrir o `renderer/index.html` direto no navegador não funciona: a API do jogo só responde para o app ou para o `server.js`.

Pelo terminal:

```bash
npm install
npm start          # abre o app (Electron)
```

Sem instalar o Electron, dá para usar no navegador:

```bash
node server.js     # depois abra http://localhost:5173
```

## Instalador e atualização automática

- `npm run dist` gera o instalador `Mapa-Guerra-Galactica-Setup-<versão>.exe` na pasta `dist/` (precisa ser rodado no Windows).
- No GitHub, o workflow `.github/workflows/release.yml` gera o instalador e publica a Release `v<versão>` sempre que a versão do `package.json` muda na branch `main`.
- O app instalado procura versões novas nessas Releases ao abrir, a cada 10 minutos e ao voltar para a janela, baixa em segundo plano e mostra um botão “Reiniciar e atualizar”. Se você só fechar o app, a versão nova é instalada sozinha.
- Antes de publicar, o GitHub roda `npm test`: abre o app sem mostrar a janela, com dados falsos, e espera o mapa carregar.
- Para lançar uma versão: aumente `version` no `package.json` e envie o commit para a `main`.

## De onde vêm os dados

- **API oficial do jogo** (`api.live.prod.thehelldiversgame.com`), a mesma que o jogo usa, em português (pt-BR). É a fonte principal.
- **API comunitária** (`api.helldivers2.dev`), usada automaticamente se a oficial falhar.
- **Contorno dos setores**: mapa de setores de TauCetiV (helldivers.wiki.gg), licença GPL, publicado em [helldivers-2/companion](https://github.com/helldivers-2/companion). O app baixa esse arquivo ao abrir (não vem embutido) e guarda uma cópia; se não conseguir, calcula os setores a partir dos planetas.
- **MP4**: [Mediabunny](https://github.com/Vanilagy/mediabunny) (MPL-2.0), em `renderer/mediabunny.min.js`, sem alterações; licença em `renderer/mediabunny.LICENSE`.
- **Fontes**: Chakra Petch (SIL Open Font License), embutidas em `renderer/fonts`. Se a fonte FS Sinclair estiver instalada no Windows, o app usa ela no lugar.
- **Símbolos das facções**: os do jogo, baixados ao abrir do repositório [helldivers-2/companion](https://github.com/helldivers-2/companion) (não vêm dentro do app). Sem internet, o app usa desenhos próprios.
- **Fundos dos cartões** (paisagens dos biomas e a DSS em órbita): capturas do jogo (propriedade da Arrowhead), baixadas ao usar da [Helldivers Wiki.gg](https://helldivers.wiki.gg). Paisagens enviadas por Tech Support Squid, TauCetiV, SoundwaveAeron e Takapy; DSS por Amazushi. Sem internet, o cartão fica sem imagem.
- **Texturas dos planetas**: ícones feitos por artistas da comunidade (helldivers.wiki.gg, licença CC-BY-SA), baixados ao abrir do repositório [helldivers-2/companion](https://github.com/helldivers-2/companion). Sem internet, o app usa a cor do bioma.
- **Ícones das subfacções**: os do jogo, baixados ao abrir (não vêm dentro do app). Nove vêm do repositório [parion/griffdive](https://github.com/parion/griffdive), traçados por fãs. Os outros vêm da [Helldivers Wiki.gg](https://helldivers.wiki.gg): Esquadrão Botnet (extraído do jogo, enviado por PLord), Cepa Cáustica (AkuBC), Cepa Nociva e Senhores da Colmeia (Dogo314) e Frota de Invasão (gideontov18, enviado por YourOnlyNavigator, CC-BY-NC-SA). Os autores permitem o uso só em conteúdo gratuito e público. Sem internet na primeira vez, o app usa o símbolo da facção.
- **Caveira dos Helldivers** (selo dos saltos em massa), **DSS e suas ações** e **presença da SEAF**: traçados por Dogo314, da Helldivers Wiki.gg, nas mesmas condições. Os Super Destroyers são desenho do próprio app, com as proporções do modelo do jogo.
- **Nomes, setores e biomas** dos planetas, e nomes das **cidades e megafábricas**: [helldivers-2/json](https://github.com/helldivers-2/json), gerados em `renderer/planets.js`.
- **Ícones de cidade, megafábrica, campanhas e condições do planeta**: os do jogo (propriedade da Arrowhead), baixados ao abrir da [Helldivers Wiki.gg](https://helldivers.wiki.gg). Cidade e megafábrica enviados por Tech Support Squid; libertação, defesa e condições traçados por Dogo314, nas mesmas condições de uso dos outros ícones dele. Sem internet, o app usa desenhos próprios.

A API oficial não libera acesso direto do navegador (sem CORS), por isso as buscas passam pelo processo principal do Electron (`upstream.js`) ou pelo `server.js` no modo navegador.

Intervalos de atualização: situação dos planetas a cada 20 s, Ordem Principal e despachos a cada 60 s, estatísticas a cada 2 min.

## Como os números são calculados

- **Libertação**: `1 − vida / vida máxima` do planeta. Em defesas, usa a vida do evento de defesa.
- **Ritmo (%/h)**: variação da libertação nos últimos ~30 min, medida pelo próprio app. Aparece depois de ~2 min aberto e fica salvo entre aberturas.
- **Previsão**: tempo até 100% no ritmo atual. Em defesas, compara com o prazo do evento.
- **Tarefas da Ordem Principal**: os tipos conhecidos (libertar, manter, defender, eliminar, coletar) são traduzidos; tipos novos aparecem como “Objetivo (tipo N)”.

## Controles do mapa

Arrastar move, roda do mouse dá zoom, clique abre o planeta, duplo clique centraliza, `Esc` fecha o painel, `+`/`−` dão zoom.

## Estrutura

```
main.js        janela do Electron e ponte de dados
preload.js     expõe window.hd para a interface
estudio.js     narração, exportação do vídeo em MP4 e capa
upstream.js    busca na API oficial com reserva na comunitária
server.js      modo navegador (proxy local, sem dependências)
renderer/      interface: index.html, style.css, app.js, planets.js
```

## Histórico e modo vídeo

- **H** abre o histórico: o mapa volta a qualquer dia desde 08/02/2024. Use a barra embaixo para escolher a data, **espaço** para reproduzir, **←/→** para andar um dia (**Shift** anda uma semana) e escolha a velocidade (1 hora a 1 semana por segundo). Os acontecimentos aparecem como legendas no canto.
- **V** liga o modo vídeo: esconde os painéis e deixa só o mapa, a data e as legendas, pronto para gravar com o OBS. **V** ou **Esc** sai.
- **LIBERTADO, PERDIDO ou DEFENDIDO** aparece por alguns segundos em cima do planeta, ao vivo e na reprodução do histórico.
- **Vídeo em pé** (`Shift+V` ou o botão **Em pé** no Histórico): tela 9:16 com o dia e a legenda das facções em letras grandes.
- **Roteiro** (`R`): no vídeo em pé, um editor ao lado da moldura define título, fase, cartão (despacho, êxito, falha, alerta, opções, planeta, Ordem Principal, DSS ou Onde estão os Helldivers), o painel com os dois primeiros alvos e a posição das caixas. **Salvar como nova cena** guarda tudo isso, com o enquadramento e a data. Cada cena tem a sua duração: `T` toca o roteiro inteiro e `N`/`B` passam as cenas.
- **Movimentos** (no editor do roteiro): arraste o selo de uma subfacção, da DSS ou da SEAF até o destino, ou ponha os Helldivers no mapa, e defina em que segundo cada um sai e quanto tempo leva. A etiqueta **Especulação** é opcional.
- **Setas de ataque e cerco** (no editor do roteiro): clique no planeta de origem, em **Seta daqui…** e no destino, ou em **Cerco aqui**. `Esc` cancela e o botão direito na seta apaga.
- **Drama** (no editor do roteiro): clique num planeta e escolha **Ataque aqui** (setas inimigas e a plaquinha SOB ATAQUE) ou **Mobilizar para cá** (Super Destroyers chegam em warp e a plaquinha conta os Helldivers no planeta).
- **Sons**: em **Escolher pasta dos sons**, aponte uma pasta sua com `zoom-in`, `zoom-out`, `clique`, `cartao` e `conquista` (wav ou mp3). Eles tocam no app e saem no vídeo exportado. O app não traz áudio do jogo.
- **Montar roteiro do dia**: cria as cenas com a situação atual (resumo, Ordem Principal, batalhas e DSS). As suas cenas voltam com **Voltar às cenas anteriores**. A cena de planetas perdidos ou libertados usa o arquivo da comunidade, que pode estar alguns dias atrasado, e mostra a data.
- **Narração**: escolha um áudio e use **Marcar as cenas no ritmo** (`Espaço` encerra cada cena, `Esc` para).
- **Exportar vídeo (MP4)**: grava o roteiro em 1080×1920 a 60 fps, com som, sem OBS. O vídeo é montado quadro a quadro, então leva de 4 a 5 minutos por minuto de vídeo (varia com o computador); há **Cancelar**, e o mapa fica parado até terminar. **Rascunho rápido (30 fps)** grava em tempo real. Só no app instalado ou no Electron, não no modo navegador.
- **Salvar capa**: imagem 1080×1920 com o planeta selecionado e o título.
- **Guia do Shorts**: mostra por cima, de forma aproximada, o que os botões e a legenda do Shorts cobrem. Não aparece no vídeo.
- **Barra do planeta**: azul é o nosso avanço, a cor listrada é o inimigo (na defesa, o tempo já gasto) e os ícones marcam onde cada cidade abre. O ritmo por hora aparece depois de alguns minutos com o mapa aberto. Ao vivo, **Precisa ~X%** é a parte de todos os Helldivers necessária para vencer uma defesa a tempo (ou, numa libertação, só para parar de perder terreno) e **Previsão** é o prazo de uma libertação que está avançando; são estimativas lineares pelos últimos 30 minutos.
- **Nomes em português**: os biomas são traduzidos pelo app, porque a API só os fornece em inglês; podem diferir do jogo. Os nomes das cidades ficam como no original.
- **Enquanto esteve fora**: ao abrir o app depois de 6 horas ou mais, a gaveta mostra a Ordem Principal que terminou, os planetas que mudaram, as defesas em andamento e os despachos novos. Sem novidade, não abre.
- **Histórico do planeta**: no fim do painel do planeta, quantas vezes ele foi libertado, defendido e perdido, quem o controlou desde 2024 e a maior presença registrada (o arquivo grava a cada poucas horas, então o pico real pode ter sido maior).
- **Ordens Principais desde 2024**: botão em **Estatísticas** (`E`), com o resultado de cada uma; clicar numa ordem abre o histórico no dia em que ela começou. Nomes e objetivos só existem em inglês.
- **Marcar alvos**: o botão direito num planeta põe ou tira um círculo amarelo; `X` apaga todos.
- **Saltos em massa**: quando um planeta recebe de uma vez uma fatia grande dos Helldivers, sete Super Destroyers chegam em warp em volta dele, com o selo da caveira. Com a reprodução a 1 dia/s ou mais, só os maiores saltos aparecem. Ao vivo, o app compara com a situação de até 10 minutos atrás. Ao vivo, os três planetas com mais Helldivers ficam sempre com quatro destróieres menores, sem som. Na chegada e na saída de um salto toca um estrondo gerado pelo próprio app (sem arquivo de áudio); o botão **Som**, no canto superior direito, desliga.
- Dados do histórico: projeto comunitário [crosswaveomega/helldiversplanettable](https://github.com/crosswaveomega/helldiversplanettable), que registra a API do jogo a cada poucas horas. O app baixa cerca de 7 MB na primeira vez e guarda em cache por 6 horas. Desde 15/12/2026 o app completa com o gravador próprio (pasta `gravador/`, Cloudflare Workers + D1), que guarda a API do jogo a cada 5 minutos.
