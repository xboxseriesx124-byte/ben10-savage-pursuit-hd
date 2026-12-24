# Ben 10 · Savage Pursuit HD 4.0

> **Versão experimental para testes** · Windows 10 e 11 de 64 bits  
> Este projeto de fã pode apresentar falhas de animação, colisão, desempenho ou salvamento. Se você já joga a V2 ou a V3, faça uma cópia do seu progresso antes de testar.

**[Baixar o EXE experimental](https://github.com/xboxseriesx124-byte/ben10-savage-pursuit-hd/releases/download/v4.0.0-experimental.1/Ben10-HD-v4-Experimental.exe)** · [Notas da versão](https://github.com/xboxseriesx124-byte/ben10-savage-pursuit-hd/releases/tag/v4.0.0-experimental.1) · [Relatar uma falha](https://github.com/xboxseriesx124-byte/ben10-savage-pursuit-hd/issues/new?template=falha.md)

![Vale Selvagem, Mega-Hamster, Ruínas Inundadas e Morcego Mutante na V4](docs/campanha-v4.jpg)

## O que mudou na V4

- **Cenários e plataformas.** O Vale Selvagem, as Ruínas Inundadas e as arenas ganharam arte vetorial, fundos em camadas e plataformas com o traço de Ben e dos 12 aliens. Os elevadores carregam o personagem e as plataformas frágeis começam a ceder quando ele pousa.
- **Movimentação.** A campanha e a Operação Mutante agora usam o mesmo código para correr, pular, voar, mirar e atacar. A altura dos saltos foi ajustada aos desníveis dos mapas antigos. Você pode atacar enquanto corre, recua ou salta e trocar de forma no ar.
- **Mira automática.** A marca verde identifica o alvo de Chama, Diamante, Massa Cinzenta, Insectoide e Ultra T. A mira prioriza quem está à frente e acompanha a altura dos inimigos. Na campanha, se você recuar atirando e ficar sem alvo à frente, o personagem pode virar para disparar para trás.
- **Pisada.** Caia sobre um inimigo comum para causar dano e quicar. Segure o botão de pulo para ganhar mais altura. Evite cair nas minas ou nos chefes.
- **Chefes em três etapas.** O Mega-Hamster alterna investidas, ácido e ninhadas. O Morcego Mutante combina disparos em leque, voos rasantes e mergulhos. Observe as linhas de perigo, desvie e aproveite o aviso **ATAQUE!** para contra-atacar.

O jogo inclui as seis etapas da campanha e as três missões da **Operação Mutante**. Há três amostras de DNA para coletar na Costa de Âmbar, mais três no Bosque de Esporos e outras três no Núcleo do Laboratório.

## Como testar

1. Baixe e abra `Ben10-HD-v4-Experimental.exe`. O jogo é portátil e funciona offline. O EXE não tem assinatura digital e o Windows pode exibir um alerta de editor desconhecido.
2. Em **Opções → Gráficos**, escolha **Remasterizados** para ver a arte nova. A opção **Clássicos** está disponível para a campanha original.
3. Selecione **Jogar** ou **Continuar**. Pressione **Z** ou **Tab** para escolher uma das 12 transformações. A troca fica bloqueada durante algumas sequências da história.

O jogo usa a mesma pasta da V2 e da V3 em `%APPDATA%\Ben10-SavagePursuit-Remaster`. Para fazer uma cópia, feche o jogo e copie essa pasta inteira para outro local.

Para conferir a integridade do download, compare o resultado deste comando do PowerShell com [SHA256SUMS.txt](SHA256SUMS.txt).

```powershell
Get-FileHash .\Ben10-HD-v4-Experimental.exe -Algorithm SHA256
```

## Controles

| Ação | Teclado |
| --- | --- |
| Andar | A / D ou ← / → |
| Pular | W, K ou ↑ |
| Voar com Insectoide ou planar com Fantasmático | Segurar o botão de pulo |
| Atacar | J ou Espaço. Segure para repetir |
| Abrir o Omnitrix | Z ou Tab |
| Voltar ao Ben | 0 |
| Pausa · Som · Tela cheia | Esc · M · F11 |

| Tecla | Alien | Tecla | Alien | Tecla | Alien |
| --- | --- | --- | --- | --- | --- |
| 1 | Chama | 5 | Diamante | 9 | Insectoide |
| 2 | Bala de Canhão | 6 | XLR8 | Q | Aquático |
| 3 | Besta | 7 | Quatro Braços | E | Ultra T |
| 4 | Cipó Selvagem | 8 | Massa Cinzenta | R | Fantasmático |

Com um controle no padrão Xbox, use o direcional ou analógico para se mover, A para pular, X para atacar, Y para acessar o Omnitrix e Start para pausar.

## Executar pelo código

Na raiz do projeto, inicie o servidor local e abra [127.0.0.1:8765](http://127.0.0.1:8765/).

```sh
python3 -m http.server 8765 --bind 127.0.0.1 --directory game
```

### Gerar o EXE

O empacotamento usa Linux x86-64 com Bash, Node.js 22.12 ou superior, npm, curl, unzip, dpkg-deb, binutils, diffutils e coreutils. A primeira compilação precisa de internet para baixar as dependências. O processo verifica os arquivos empacotados e gera o EXE na raiz do projeto.

```sh
bash pack/build.sh
```

### Testes

Os testes usam Python 3.9 ou superior, Playwright e Chromium. Para usar outro executável do Chromium, defina a variável de ambiente `CHROMIUM`.

```sh
python3 -m pip install playwright
python3 -m playwright install chromium
python3 tests/campaign.py
python3 tests/combat.py
python3 tests/mutantes.py
```

O primeiro teste acelera deslocamentos e aplica dano programado aos chefes para verificar as transições até a vitória. O segundo verifica o seletor no ar, as 12 transformações, a pisada e a mira em movimento. O terceiro simula comandos, coleta as nove amostras de DNA e verifica as três etapas de cada chefe extra. Uma partida manual completa ainda é importante para avaliar a dificuldade.

Após a compilação, `bash pack/wine-test.sh` testa o EXE no Wine com tela virtual. Requer Pillow, ImageMagick 7, X11, XTest, xwininfo, xvfb-run e xauth. As capturas ficam em `pack/vendor/`.

## Histórico

[Notas da V4](docs/notas-v4.md) · [Notas da V3](docs/notas-v3.md) · [Elenco da campanha](docs/elenco.png)

## Créditos

Projeto experimental de fã, sem vínculo oficial com Cartoon Network ou seus parceiros. Ben 10, Savage Pursuit, personagens, marcas e materiais originais pertencem aos respectivos titulares. O jogo utiliza Phaser, PIXI, DragonBones e Electron. As licenças das fontes estão em [game/assets/fonts](game/assets/fonts).
