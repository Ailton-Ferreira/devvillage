# DevVillage

Escritório virtual multiplayer em pixel art para programadores: trabalhe, colabore e socialize em uma vila 2D com chat em tempo real.

## Funcionalidades

- Vila em pixel art com Sala de Reunião, Sala de Estudos, Café Dev, Área de Jogos, Praça Central e Lago de Pesca
- Avatares animados (6 variações) com nome e cargo
- Multiplayer em tempo real (Socket.IO): movimento sincronizado, chat global e balões de fala
- NPCs que circulam pelas áreas e conversam (desative com `BOTS=off`)
- Interações com a tecla `E`: pescar no píer, tomar café, jogar fliperama e sinuca, abrir o quadro de projetos
- Conquistas com XP e nível, painel de membros online (com a área de cada um), projetos e tarefas, minimapa

## Controles

| Ação | Tecla |
| --- | --- |
| Andar | `WASD` / setas ou clique no mapa |
| Interagir | `E` / espaço |
| Conversar | `Enter` (Esc para sair do chat) |
| Zoom | roda do mouse |

## Tecnologias

React + TypeScript + Phaser 3 (cliente, Vite) · Node.js + Express + Socket.IO (servidor) · Docker

## Como executar

```bash
npm install
npm run dev        # cliente em http://localhost:5173, servidor em :3000
```

Produção:

```bash
npm run build
npm start          # http://localhost:3000
# ou
docker compose up -d
```

## Estrutura

```
client/   React + Phaser (src/game: cena, arte procedural; src/components: interface)
server/   Express + Socket.IO (estado dos jogadores, chat, NPCs)
shared/   tipos e mapa da vila usados pelo cliente e pelo servidor
tools/    sprites originais e script que gera as variações (make_sprites.py)
```
