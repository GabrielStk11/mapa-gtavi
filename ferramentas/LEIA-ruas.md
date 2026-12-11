# ruas.png e bairros.json

- `bairros.json`: divisas dos bairros e condados (as mesmas regiões do mapa base), coordenadas lat/lng com 4 casas.
- `ruas.png`: grade preto e branco das ruas (branco = rua), tirada das cores dos tiles do mapa base no zoom 13.
  Cada célula = 1 pixel do zoom 11 (4x4 px do zoom 13). Canto de cima/esquerda = tile x 4073, y 4070 do zoom 13.
  Usada pelo app para traçar o caminho pelas ruas (A*) entre duas paradas de uma rota.
