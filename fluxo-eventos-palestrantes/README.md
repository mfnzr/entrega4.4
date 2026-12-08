# Fluxo N:N — Eventos × Palestrantes (MVC + Ajax)

Animação do fluxo completo da Atividade de Validação – Entrega 4.4, usando o framework `tsi34d-framework-template` (PHP: Router, Middleware, Controller, Model ActiveRecord, View).

![Fluxo completo](fluxo-eventos-palestrantes.gif)

# Estrutura do banco, desenhado no excalidraw

![Estrutura do banco, desenhado no excalidraw](excalidraw.png)

## Estrutura
```
index.html            página da animação (controles de pausa, passo a passo, velocidade)
css/style.css         estilos
js/steps.js           dados: cenário e os passos de cada ato
js/app.js             motor: linha do tempo, render(t) e controles
tools/capture_gif.py  gera o GIF (Playwright + ffmpeg)
```

## Atos
1. Visualizar o evento (`BelongsToMany`)
2. Associar palestrante com Ajax
3. Associação duplicada (`Validations::uniqueness` + `UNIQUE KEY`)
4. Remover associação (só a tabela pivô)
5. Excluir evento bloqueado (`speakers()->count()` + `ON DELETE RESTRICT`)

Para ver: abra `index.html` no navegador.
