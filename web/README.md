# RoomPlannerVR · Escritório 2027

Planejador 3D independente, em português, feito com Vite, React, TypeScript, Three.js, React Three Fiber, Drei, Tailwind e WebXR. Use Node 22.12+ (Node 24 recomendado).

```bash
cd web
npm install
npm run dev
```

```bash
npm run build
npm test
```

## Navegação

- Órbita livre, planta ortográfica superior, vistas norte/sul/oeste/leste e primeira pessoa.
- Primeira pessoa: clique em **Clique para caminhar**, use WASD e mouse; Esc libera o mouse.
- Cutaway automático esconde paredes próximas da câmera, ou escolha mostrar/ocultar manualmente. Na planta, as paredes permanecem no perímetro e não há teto.
- O painel lateral permite alternar paleta, horário de iluminação, cotas, tomadas e interagir com mesa, portas e persiana.
- Para editar, ative **Mover e girar móveis**, selecione na cena ou no seletor, arraste sobre o piso (snap 5 cm), ou use os botões direcionais/setas. R/Shift+R giram em incrementos de 90° ou 15°. Próximo aos limites, o móvel é encaixado exatamente à parede mesmo quando a geometria não é múltipla de 5 cm.
- As distâncias são estimativas conservadoras da caixa de contorno horizontal rotacionada, não medidas de colisão física. O editor respeita o contorno em L; móveis podem se sobrepor para permitir experimentar layouts. Confira as folgas visualmente com portas abertas.
- Layout salvo em localStorage; importação e exportação JSON não precisam de servidor. O padrão atual é o layout exportado e enviado pelo proprietário em 25/12/2026, com a estante dos dois PCs adicionada. Layouts v1 permanecem importáveis, com a posição padrão da estante preenchida quando ausente.

## Meta Quest / WebXR

O botão **Entrar em VR** solicita uma sessão `immersive-vr` nos navegadores compatíveis. O ponto inicial fica junto à região sul da sala, com piso na altura real e escala 1 unidade = 1 metro. Use o movimento físico ou o joystick esquerdo para caminhar e o direito para girar em passos de 30°. Use um espaço físico livre e respeite o Guardian do headset. Os controles de layout continuam na interface web convencional.

No Quest, abra o endereço **HTTPS confiável** no Meta Quest Browser. `localhost` é seguro no próprio dispositivo, mas o endereço HTTP de um PC na rede não é um contexto WebXR seguro. Sirva `dist/` num host HTTPS de sua escolha, ou use um servidor local com certificado TLS confiável no headset. Não há publicação automática deste projeto. O botão informa quando o navegador não oferece WebXR. Sessão real requer validação no headset.

## Geometria e fontes

Sistema métrico: origem na quina superior esquerda interna (Noroeste), +X para Leste, +Z para Sul, +Y para cima. A geometria paramétrica usa as cotas explicitadas no projeto (incluindo o desnível de 5 cm). Os arquivos originais foram inspecionados em modo somente leitura com Blender: os dois contêm piso 3,30 × 5,42 m, espessura de parede 0,25 m, paredes interna oeste 4,92 m e leste 4,32 m, janela 1,55 × 1,40 m e porta 0,95 × 2,15 m. As cotas fornecidas de teto (2,586 / 2,536 m) e recorte (0,627 × 0,60 m) são usadas em vez de arredondamentos das caixas dos objetos do FBX.

- `src/geometry.ts`: dimensões, posições precisas T1–T7, posições editáveis, validação e cálculo de distâncias.
- `src/Room.tsx`: estrutura, câmeras, estrutura elétrica, luzes e interação.
- `src/Furniture.tsx`: mobiliário paramétrico leve, sem carregar modelos da Unreal. A estante usa a largura e profundidade de 0,60 × 0,52 m da estante modular do arquivo original, mas foi reduzida para 0,72 m de altura por pedido do proprietário, com estrutura aberta e dois gabinetes lado a lado (aproximados pelas dimensões 0,192 × 0,352 × 0,463 m do modelo PC).
- `public/textures/marble-tile-texture.jpg`: cópia byte a byte do JPEG em `Assets3D/structure-office/textures/`, a imagem tem 4 × 4 lajotas de 60 cm; repetição calculada pela dimensão física de 2,40 m de cada lado, sem tintura.

As dimensões dos itens e os acabamentos seguem o briefing. A aparência do panorama e do quadro é uma ilustração procedural; as demais peças são aproximações paramétricas, não reproduções de modelos comerciais. Nada em `Content/`, `Config/`, `RoomPlannerVR.uproject` ou `Assets3D/` precisa ser alterado.

Interface inspirada nos tokens de superfície escura e botões neutros da TUFFUI; ícones Lucide.

Madeira usa fotografia e mapa normal de carvalho; tecido, pintura e metal usam mapas procedurais de cor e relevo. Plantas têm folhas modeladas e instanciadas com textura fotográfica e recorte. Monitores com dimensões aproximadas de AW2523HF e RL2460HT, riser, Key Light e microfone com braço articulado. Referências dos monitores: Dell AW2523HF e ficha técnica BenQ RL2460HT.

**Imagens de referência:** fotografia de Moraine Lake, Banff, [Calm waters between mountains](https://commons.wikimedia.org/wiki/File:Calm_waters_between_mountains_(Unsplash).jpg), CC0, recortada para o quadro e fundo de tela. Interface macOS: imagens ilustrativas de suporte Apple ([desktop](https://support.apple.com/en-euro/guide/mac-help/mh40612/27/mac/27) e [Finder](https://support.apple.com/guide/mac-help/organize-your-files-in-the-finder-mchle9f0a1b2/mac)), reduzidas e compostas para os monitores; não são capturas de tela do proprietário. Apple e macOS são marcas de seus titulares. Os screenshots são usados como referências visuais, não como conteúdo do próprio software.

Texturas CC0: [Oak Veneer 05](https://polyhaven.com/a/oak_veneer_05), Jenelle van Heerden (difusa e normal); [Potted Plant 02](https://polyhaven.com/a/potted_plant_02), Rico Cilliers (folha recortada da textura original).

### Comparação e câmeras
- **Antes** usa como base os atores de `Content/VRTemplate/Maps/NewRoom2.umap`, com o conjunto da mesa na parede leste conforme correção do proprietário, com geometria dos FBX originais da estante, painel de TV e suporte de monitor; os móveis sem malha web são aproximados. **Depois** conserva o layout editável salvo separadamente.
- **Webcam** simula a câmera 3D no centro superior do Alienware, acompanhando a altura da mesa. Não acessa a webcam real.
- **Sentado** permite orbitar a partir da altura dos olhos da cadeira.
- Na primeira pessoa, WASD/setas e arrastar para olhar funcionam sem Pointer Lock; use o clique no canvas para ativar o mouse/trackpad.
- A porta gira para dentro junto à parede oeste. Quando aberta, o dachshund arlequim isabela visita a sala, passeia, pula no sofá e se deita no canto olhando para o computador; só sai quando solicitado. Um pedido de fechamento mantém a porta aberta até ele cruzar a saída.
- Tela cheia afeta apenas a vista 3D, com alternativa CSS para navegadores sem Fullscreen API. A primeira pessoa solicita Pointer Lock depois do clique; Escape libera o cursor. Sem a API, a câmera pode girar pelo mouse e nas bordas do canvas, mas o cursor do sistema não pode ser preso. A vista Sentado gira a cadeira junto da câmera sem alterar a pose salva.
- Dispositivos do setup: iPad Pro 11" (2018), MacBook Air M5 13" e MacBook Pro 13" Mid 2012, com medidas de referência Apple. Dock vertical duplo grafite; telas ilustrativas do X e Cursor, e foto sem janelas no BenQ. As telas não exibem dados de contas reais.

- A cadeira na vista Sentado se move por WASD/setas e bloqueia deslocamentos e giros que invadiriam mobiliário ou paredes. F alterna a tela cheia. A Key Light possui intensidade, temperatura e interruptor; a janela usa a foto original aproximada e três tratamentos de luz. O sofá-cama Anitta fechado tem 188 × 92 × 90 cm, conforme ficha Mobly.
- Poco: modelo paramétrico baseado nas referências visuais do proprietário, com pelagem arlequim isabela em tons creme/taupe, olhos azul-acinzentados, focinho marrom rosado, orelhas caídas e coleira. As fotografias pessoais não são incorporadas ao site.
- A colisão da cadeira é volumétrica: cinco pés/rodízios, coluna, assento, braços, encosto e apoio de cabeça separados. O tampo, travessa e pés da mesa têm volumes próprios e acompanham a altura elétrica. Isso permite encaixar a parte inferior da cadeira sob o tampo e impede atravessar a mesa com o encosto durante o giro.
- A postura de descanso do Poco usa uma curva de comprimento preservado da coluna, calculada na geometria para se enrolar, recolher as patas, manter a cabeça naturalmente apoiada e as patas recolhidas; ele se espreguiça antes de sair. O stand grafite dos monitores e as respectivas câmeras foram elevados em 3 cm.
- A estante aberta dos PCs inclui um roteador Huawei Wi-Fi 6 preto inspirado no AX3 (quatro antenas). A mesa inclui uma Echo Dot cinza de 3ª geração, no canto traseiro direito.
- iPad Pro a 75° do tampo, com suporte independente apoiado na mesa.
- Gabinete esquerdo com vidro temperado lateral translúcido, placa RTX 3060 Ti de referência, dois pentes Fury, placa-mãe e cooler líquido AIO com mangueiras/radiador.
- Antes: sofá em L próximo do rack com TV, sem caixas temporárias junto à janela. A mesa elétrica, todos os acessórios no tampo e a cadeira são os mesmos componentes do Depois, relocados para a parede leste.
- Ao trocar Antes/Depois, Poco recalcula instantaneamente seu percurso e ponto de descanso no sofá correspondente, inclusive quando já está deitado.
- Quadro (reprodução monocromática, proporção original): Vassily Kandinsky, *Triangle noir sur fond blanc*, 1922–1933, gouache sobre papel. Domaine public, Centre Pompidou, MNAM-CCI/Audrey Laurans/Dist. GrandPalaisRmn, ref. 4Y03469. [Ficha da obra](https://www.centrepompidou.fr/en/ressources/oeuvre/cpbd5zn). A fotografia original é preservada no asset; a aplicação exibe em escala de cinza.
- Animação do Poco: pausa de preparação, impulso agachado, arco que eleva as patas antes de cruzar a borda, duas voltas completas no assento e repouso. A descida avança para fora antes de perder altura. O Antes tem sofá em L marrom, chaise alongada junto à parede e próximo da mesa, e luminária original no canto da janela.
- Moldura do Kandinsky: 1,60 × 0,80 m, textura em toda a área útil, sem distorcer o triângulo e com folga abaixo da tomada alta do ar-condicionado.
- Em iPad e outros dispositivos touch, tela cheia usa um viewport fixo dentro do app, sem a interface nativa do Safari que pode fechar com gesto descendente. O botão e a tecla F alternam a vista; barras do navegador podem continuar visíveis.

### Interações e toque
- Clique/toque na porta da sala, em qualquer porta do armário, na Key Light, lâmpadas, TV ou monitor para alternar o estado. Os controles da UI compartilham o mesmo estado; em modo de edição o clique seleciona o móvel em vez de acioná-lo.
- A persiana sobe acumulando lâminas junto ao trilho inferior, abre a inclinação antes de subir e gira para fechar somente ao terminar a descida. A luz natural acompanha a abertura real animada. As lâmpadas têm controles independentes.
- Em telas touch e telas estreitas as vistas ficam em um menu e o painel abre como bottom sheet.
- Poco: trajetória circular de 10,5 cm de raio com curvatura corporal durante as duas voltas; olhos incorporados, sobrancelhas na pigmentação do rosto, pernas em malha contínua e pés marrons. A interface X mostra a foto pública fornecida pelo perfil @cesaroeduardo apenas na área da conta e no compositor; o feed continua ilustrativo.
- No modo Depois, a textura artesanal de cimento queimado é limitada à parede oeste. As demais usam pintura fosca lisa.
- Em telas móveis, a seleção de câmera fica no painel inferior; a primeira pessoa possui ativação explícita dos sensores de orientação quando o navegador permite. O mouse e o toque continuam disponíveis com o sensor desligado.
- A iluminação usa mapa de ambiente pré-filtrado (PMREM), luzes retangulares de janela e painel LED, além de sombras direcionais. A intensidade da janela acompanha a persiana; não há ray tracing nem captura de reflexos a cada quadro.
- A barra de carregamento acompanha os recursos solicitados por Three.js e mantém a tela de progresso até o primeiro quadro WebGL ter sido apresentado.
- Em celulares e tablets, o canvas ocupa a tela disponível, sem cabeçalho nem botão fullscreen; uma engrenagem flutuante no canto inferior direito abre o painel inferior. Navegadores com suporte a realidade virtual imersiva mantêm o acesso ao VR.
- O painel inferior abre ocupando 50% da altura e compartilha o espaço com o canvas, sem sobreposição. Arraste a alça entre 20% e 80% para redimensionar; arrastar abaixo de 15% fecha o painel. As duas áreas se redimensionam juntas com transição suave, e os controles continuam visíveis ao trocar de vista.
- Toda a superfície da janela, incluindo vidro e caixilhos, alterna a persiana quando clicada, desde que o modo de edição esteja desligado.
- A Alexa toca/pausa um reggae instrumental original de demonstração dentro do ambiente, sem Spotify. O painel permite substituí-lo por um arquivo de áudio do usuário, sem upload ou redistribuição. O navegador guarda o arquivo neste aparelho. O áudio usa posicionamento HRTF, atenuação por distância e uma curta reverberação de sala; em primeira pessoa e VR o ouvinte acompanha a câmera.
- A barra de carregamento avança gradualmente de acordo com os recursos concluídos e mantém um brilho contínuo enquanto a primeira renderização está pendente.
- Todas as vistas são disponibilizadas em Antes e Depois. Webcam e cadeira acompanham a posição original do setup, incluindo movimento e colisões com o sofá em L no Antes.

- Capa de *Criando um Segundo Cérebro* (Tiago Forte, Editora Sextante, ISBN 9786555646610), [imagem de divulgação da editora](https://sextante.com.br/products/criando-um-segundo-cerebro). Livro modelado em 16 × 23 cm.

- Vista externa: a fotografia original fica projetada sobre um plano virtual além da janela. A amostragem muda conforme a posição da câmera (paralaxe horizontal e vertical e escala com a distância), preservando a moldura, o clique na persiana e os tratamentos de dia, fim de tarde e noite. Não há reconstrução 3D dos prédios a partir de uma única foto.

- Iluminação natural revisada: a foto voltada ao norte e o relato do proprietário indicam sol a leste no exterior, com incidência direta rara no escritório. Os três presets simulam claridade difusa pela abertura medida, sem feixe solar artificial, com intensidade e reflexos vinculados à persiana.

- Cadeira: aproximação paramétrica da Frisokar Addit Presidente com encosto de cabeça, tela mesh perfurada no encosto e apoio de cabeça, assento estofado, estrutura traseira em Y, braços em T e base de cinco rodízios. Referência visual: https://www.ftmoveis.com.br/produto/cadeira-addit-presdcom-encosto-frisokar e medidas de referência: https://metromoveis.com.br/produtos/cadeira-addit-1275.htm.
