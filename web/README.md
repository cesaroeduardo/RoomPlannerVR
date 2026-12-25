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
- `src/Furniture.tsx`: mobiliário paramétrico leve, sem carregar modelos da Unreal. A estante usa as dimensões 0,60 × 0,52 × 2,25 m observadas na estante modular do arquivo original, com dois gabinetes aproximados pelas dimensões 0,192 × 0,352 × 0,463 m do modelo PC.
- `public/textures/marble-tile-texture.jpg`: cópia byte a byte do JPEG em `Assets3D/structure-office/textures/`, repetição 7.7 × 7.7, material branco sem tintura.

As dimensões dos itens e os acabamentos seguem o briefing. A aparência do panorama e do quadro é uma ilustração procedural; as demais peças são aproximações paramétricas, não reproduções de modelos comerciais. Nada em `Content/`, `Config/`, `RoomPlannerVR.uproject` ou `Assets3D/` precisa ser alterado.

Interface inspirada nos tokens de superfície escura e botões neutros da TUFFUI; ícones Lucide.
