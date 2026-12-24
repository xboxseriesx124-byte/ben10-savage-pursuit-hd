# Ben 10 · Savage Pursuit HD 3.0

> **Versão experimental para testes** · Windows 10 e 11 de 64 bits  
> Este projeto de fã pode apresentar falhas de animação, colisão, desempenho ou salvamento. Se você já joga a V2, faça uma cópia do seu progresso antes de testar.

**[Baixar o EXE experimental](https://github.com/xboxseriesx124-byte/ben10-savage-pursuit-hd/releases/download/v3.0.0-experimental.1/Ben10-HD-v3-Experimental.exe)** · [Notas da versão](https://github.com/xboxseriesx124-byte/ben10-savage-pursuit-hd/releases/tag/v3.0.0-experimental.1) · [Relatar uma falha](https://github.com/xboxseriesx124-byte/ben10-savage-pursuit-hd/issues/new?template=falha.md)

![Ben, Mega-Hamster, Morcego Mutante e as oito variantes de inimigos da campanha](docs/elenco.png)

## O que mudou na V3

Ben agora corre, pula, ataca e usa o Transmodulador com o mesmo traço vetorial dos aliens. A campanha clássica ganhou oito variantes de inimigos redesenhadas, incluindo os hamsters convocados pelo chefe. O Mega-Hamster e o Morcego Mutante têm novas animações de ataque, mutação e recuperação.

A campanha mantém as seis etapas de exploração, combate e perseguição. No menu **Operação Mutante**, explore a Costa de Âmbar, o Bosque de Esporos e o Núcleo do Laboratório. Há três amostras de DNA para coletar em cada fase.

## Como testar

1. Baixe e abra `Ben10-HD-v3-Experimental.exe`. O jogo é portátil e funciona offline. O EXE não tem assinatura digital e o Windows pode exibir um alerta de editor desconhecido.
2. Em **Opções → Gráficos**, escolha **Remasterizados** para ver a arte nova. A opção **Clássicos** está disponível para a campanha original.
3. Selecione **Jogar** ou **Continuar**. No chão, com o Omnitrix carregado, pressione **Tab** para escolher uma das 12 transformações.

O jogo usa a mesma pasta da V2 em `%APPDATA%\Ben10-SavagePursuit-Remaster`. Para fazer uma cópia, feche o jogo e copie essa pasta inteira para outro local.

Para conferir a integridade do download, compare o resultado deste comando do PowerShell com [SHA256SUMS.txt](SHA256SUMS.txt).

```powershell
Get-FileHash .\Ben10-HD-v3-Experimental.exe -Algorithm SHA256
```

## Controles

| Ação | Teclado |
| --- | --- |
| Andar | A / D ou ← / → |
| Pular | W ou ↑ |
| Atacar | Espaço ou J |
| Abrir o Omnitrix | Tab |
| Troca rápida na campanha | Segure Z e escolha uma direção |
| Seletor na Operação Mutante | Z ou Tab |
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
python3 tests/mutantes.py
```

O primeiro teste acelera deslocamentos e aplica dano programado aos chefes para verificar as transições até a vitória. O segundo simula comandos, coleta as nove amostras de DNA e verifica as três etapas de cada chefe extra. Uma partida manual completa ainda é importante para avaliar a dificuldade.

Após a compilação, `bash pack/wine-test.sh` testa o EXE no Wine com tela virtual. Requer Pillow, ImageMagick 7, X11, XTest, xwininfo, xvfb-run e xauth. As capturas ficam em `pack/vendor/`.

## Créditos

Projeto experimental de fã, sem vínculo oficial com Cartoon Network ou seus parceiros. Ben 10, Savage Pursuit, personagens, marcas e materiais originais pertencem aos respectivos titulares. O jogo utiliza Phaser, PIXI, DragonBones e Electron. As licenças das fontes estão em [game/assets/fonts](game/assets/fonts).
