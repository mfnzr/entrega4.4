/* Dados do cenário: constantes, posições e os passos (STEPS) de cada ato. */
/* ================= DADOS DO CENÁRIO ================= */
const ACTS = [
  "Visualizar",
  "Associar",
  "Duplicada",
  "Remover",
  "Excluir evento",
];
const ACTLONG = [
  "Visualizar o evento",
  "Associar com Ajax",
  "Associação duplicada",
  "Remover associação",
  "Excluir evento com palestrantes",
];
const ND = {
  router: {
    y: 60,
    h: 50,
    name: "Router",
    ac: "#7aa2ff",
    sub: "config/routes.php",
  },
  mw: {
    y: 128,
    h: 50,
    name: "Middleware",
    ac: "#ffb454",
    sub: "Authenticate (alias auth)",
  },
  ctrl: { y: 196, h: 50, name: "Controller", ac: "#4fd1c5", sub: "" },
  model: { y: 264, h: 50, name: "Model", ac: "#b18cff", sub: "" },
  db: {
    y: 340,
    h: 58,
    name: "Banco de dados",
    ac: "#3ddc97",
    sub: "tabela pivô: event_speaker",
  },
};
const CX = 435;
const REST = {
  router: [CX, 119],
  mw: [CX, 187],
  ctrl: [CX, 255],
  model: [CX, 323],
  db: [CX, 408],
};
const BRX = 318,
  BRY = 300;
const ACC = {
  router: "#7aa2ff",
  mw: "#ffb454",
  ctrl: "#4fd1c5",
  model: "#b18cff",
  db: "#3ddc97",
};

const POS = {
  // alvos do cursor (coordenadas do palco)
  sel: [118, 305],
  add: [252, 305],
  x0: [274, 180],
  del: [88, 405],
  idle: [236, 240],
};

const FETCH_POST = `form.addEventListener('submit', async (e) => {
  e.preventDefault();      // sem recarregar
  const res = await fetch(form.action, {
    method: 'POST',
    headers: { Accept: 'application/json' },
    body: new FormData(form),  // speaker_id
  });
});`;

/* ================= PASSOS ================= */
const STEPS = [];
function add(o) {
  STEPS.push(o);
}

/* ---------- ATO 1 · VISUALIZAR ---------- */
add({
  act: 0,
  dur: 2200,
  path: ["browser", "router"],
  kind: "req",
  label: "GET /events/1",
  title: "Navegador pede a página do evento",
  desc: "O nginx envia toda requisição para <code>public/index.php</code>, que carrega o bootstrap e chama <code>Router::init()</code>. O <code>Router</code> compara método e URI de cada rota.",
  file: "config/bootstrap.php",
  code: `<?php
session_start();
ErrorsHandler::init();
EnvLoader::init();
Router::init();  // carrega config/routes.php
                 // e chama Router::dispatch()

// Route::match()
//  GET === GET           ✓
//  /events/1 ~ /events/{id}  ✓
//  addParams(['id' => '1'])`,
  hl: [4, 8, 9, 10],
  badges: [{ node: "router", text: "match · id=1", kind: "ok", at: 0.8 }],
  cursor: [{ x: POS.idle[0], y: POS.idle[1], at: 0.1 }],
  ev: [
    [
      0,
      (S, t) => {
        S.ui.msg = null;
      },
    ],
  ],
});

add({
  act: 0,
  dur: 1900,
  path: ["router", "mw"],
  kind: "req",
  label: "runMiddlewares()",
  title: "Middleware de autenticação",
  desc: "Rotas declaradas em <code>Route::middleware('auth')->group()</code> passam por <code>Authenticate::handle()</code> antes do controller. Sem login, a requisição é desviada para o login.",
  file: "app/Middleware/Authenticate.php",
  code: `public function handle(Request $request): void
{
  if (!Auth::check()) {
    FlashMessage::danger('Faça login');
    redirect → users.login   // exit
  }
  // usuário logado ✓ → segue o fluxo
}`,
  hl: [2, 6],
  badges: [{ node: "mw", text: "Auth::check() ✓", kind: "ok", at: 0.55 }],
  validation: "Autenticação",
});

add({
  act: 0,
  dur: 2000,
  path: ["mw", "ctrl"],
  kind: "req",
  label: "new Controller()",
  title: "Router instancia o controller e chama a action",
  desc: "<code>Router::dispatch()</code> faz <code>new $class()</code> e executa <code>$controller->$action($request)</code>. Aqui: <code>EventsController::show</code>.",
  sub: { ctrl: "EventsController#show" },
  file: "core/Router/Router.php",
  code: `foreach ($this->routes as $route) {
  if ($route->match($request)) {
    $route->runMiddlewares($request);

    $class  = $route->getControllerName();
    $action = $route->getActionName();

    $controller = new $class();
    $controller->$action($request);
  }
}`,
  hl: [7, 8],
});

add({
  act: 0,
  dur: 2300,
  path: ["ctrl", "model", "db"],
  kind: "sql",
  label: "SELECT … FROM events",
  title: "Controller pede o evento ao Model",
  desc: "<code>Event::findById()</code> (ActiveRecord) monta o SELECT com prepared statement a partir de <code>$table</code> e <code>$columns</code> do Model.",
  sub: { model: "Event" },
  file: "app/Controllers/EventsController.php",
  code: `public function show(Request $request): void
{
  $id    = $request->getParam('id');
  $event = Event::findById($id);
  // SELECT id, name, date, description
  //   FROM events WHERE id = :id

  $title = $event->name;
  $this->render('events/show',
                compact('event', 'title'));
}`,
  hl: [3, 4, 5],
});

add({
  act: 0,
  dur: 1700,
  path: ["db", "model", "ctrl"],
  kind: "ret",
  label: "1 linha → Event",
  title: "A linha vira um objeto Event",
  desc: "O banco devolve o registro; <code>findById()</code> faz <code>new static($row)</code> e entrega o <code>Event</code> ao controller.",
  file: "core/Database/ActiveRecord/Model.php",
  code: `$stmt->execute();

if ($stmt->rowCount() == 0) {
  return null;
}

$row = $stmt->fetch(PDO::FETCH_ASSOC);

return new static($row);   // Event`,
  hl: [6, 7],
});

add({
  act: 0,
  dur: 2600,
  path: ["ctrl", "model"],
  kind: "req",
  label: "$event->speakers",
  title: "Visualizar: BelongsToMany declara a relação N:N",
  desc: "Na view, <code>$event->speakers</code> aciona <code>__get()</code>, que chama <code>speakers()</code> e executa <code>get()</code>. O framework recebe o Model relacionado, a tabela pivô e as duas FKs.",
  file: "app/Models/Event.php",
  code: `public function speakers(): BelongsToMany
{
  return $this->BelongsToMany(
    Speaker::class,   // Model relacionado
    'event_speaker',  // tabela intermediária
    'event_id',       // FK do Model atual
    'speaker_id'      // FK do relacionado
  );
}
// Speaker::events() faz o inverso:
//   Event::class, 'event_speaker',
//   'speaker_id', 'event_id'`,
  hl: [3, 4, 5, 6],
});

add({
  act: 0,
  dur: 2400,
  path: ["model", "db", "ctrl"],
  kind: "sql",
  label: "SELECT … JOIN pivô",
  title: "JOIN na tabela intermediária devolve os palestrantes",
  desc: "<code>BelongsToMany::get()</code> liga <code>events</code>, <code>speakers</code> e <code>event_speaker</code>. Cada linha vira um <code>Speaker</code> e a lista chega à view.",
  file: "SQL · BelongsToMany::get()",
  code: `SELECT speakers.id, speakers.name,
       speakers.email, speakers.biography
FROM events, speakers, event_speaker
WHERE speakers.id =
        event_speaker.speaker_id
  AND events.id =
        event_speaker.event_id
  AND events.id = :id        -- 1

-- 1 linha: Ana Souza
-- foreach → new Speaker($row)`,
  hl: [3, 4, 5, 6, 7],
});

add({
  act: 0,
  dur: 2400,
  path: ["ctrl", "browser"],
  kind: "ok",
  label: "200 · HTML",
  view: true,
  title: "View renderiza a página completa",
  desc: "<code>render('events/show')</code> inclui o layout <code>application.phtml</code> e a view. Este é o <b>único</b> carregamento de página do fluxo — o resto será Ajax.",
  file: "core/Http/Controllers/Controller.php",
  code: `protected function render(string $view,
                          array $d = []): void
{
  extract($d);      // $event, $title

  $view = Constants::rootPath()
    ->join('app/views/' . $view . '.phtml');
  require Constants::rootPath()
    ->join('app/views/layouts/'
           . $this->layout . '.phtml');
}`,
  hl: [3, 5, 6, 7],
  ev: [
    [
      0.8,
      (S, t) => {
        S.ui.visible = true;
        S.ui.loads = 1;
        S.ui.loadsT = t;
      },
    ],
  ],
});

/* ---------- ATO 2 · ASSOCIAR (AJAX) ---------- */
add({
  act: 1,
  dur: 3000,
  path: ["browser", "router"],
  pw: [0.55, 0.96],
  kind: "req",
  label: "POST /events/1/speakers",
  title: "Usuário escolhe o palestrante e envia o formulário",
  desc: "O JavaScript intercepta o <code>submit</code> com <code>preventDefault()</code> e envia por <code>fetch()</code> o <code>speaker_id</code>. A página não recarrega.",
  file: "public/assets/js/application.js",
  code: FETCH_POST,
  hl: [1, 2, 5],
  sub: { ctrl: "EventSpeakersController#store", model: "Event · EventSpeaker" },
  cursor: [
    { x: POS.sel[0], y: POS.sel[1], at: 0.2 },
    { x: POS.add[0], y: POS.add[1], at: 0.5, click: true },
  ],
  ev: [
    [
      0,
      (S, t) => {
        S.ui.msg = null;
        S.db.note = null;
      },
    ],
    [
      0.26,
      (S, t) => {
        S.ui.selected = "Bruno Lima";
      },
    ],
    [
      0.52,
      (S, t) => {
        S.ui.btn = "loading";
      },
    ],
  ],
  badges: [{ node: "router", text: "POST ✓ id=1", kind: "ok", at: 0.95 }],
});

add({
  act: 1,
  dur: 2100,
  path: ["router", "mw", "ctrl"],
  kind: "req",
  label: "POST speaker_id=2",
  title: "Router casa a rota; middleware autentica",
  desc: "<code>Route::post()</code> só casa com POST em <code>/events/{id}/speakers</code>. O grupo <code>auth</code> executa o middleware e então o <code>EventSpeakersController::store</code> é chamado.",
  file: "config/routes.php",
  code: `Route::middleware('auth')->group(function () {

  Route::post('/events/{id}/speakers',
    [EventSpeakersController::class, 'store'])
    ->name('events.speakers.store');

});`,
  hl: [2, 3],
  badges: [{ node: "mw", text: "Auth ✓", kind: "ok", at: 0.4 }],
});

add({
  act: 1,
  dur: 2300,
  path: ["ctrl", "model"],
  kind: "req",
  label: "addSpeaker($speaker)",
  title: "Controller delega a regra de negócio ao Model",
  desc: "O controller só orquestra: busca <code>Event</code> e <code>Speaker</code> e chama <code>Event::addSpeaker()</code>, que cria um <code>EventSpeaker</code> e chama <code>save()</code>.",
  file: "app/Models/Event.php",
  code: `public function addSpeaker(Speaker $s)
  : EventSpeaker
{
  $link = new EventSpeaker([
    'event_id'   => $this->id,
    'speaker_id' => $s->id,
  ]);

  $link->save();   // isValid() → INSERT
  return $link;
}`,
  hl: [3, 4, 5, 6, 8],
});

add({
  act: 1,
  dur: 2400,
  path: ["model", "db"],
  kind: "sql",
  label: "SELECT … unicidade",
  title: "Validação no Model: esse par já existe?",
  desc: "<code>save()</code> chama <code>isValid()</code> → <code>validates()</code>. <code>Validations::uniqueness()</code> consulta o banco usando os <b>dois</b> campos da pivô.",
  file: "app/Models/EventSpeaker.php",
  code: `public function validates(): void
{
  Validations::uniqueness(
    ['event_id', 'speaker_id'], $this
  );
}

// SELECT id FROM event_speaker
//  WHERE event_id = 1 AND speaker_id = 2`,
  hl: [2, 3, 4, 7, 8],
  validation: "Validação no Model",
});

add({
  act: 1,
  dur: 2100,
  path: ["db", "model"],
  kind: "ret",
  label: "0 linhas",
  title: "Par ainda não existe → Model válido",
  desc: "<code>rowCount() === 0</code>: a validação passa e <code>save()</code> segue para o INSERT.",
  file: "lib/Validations.php",
  code: `$stmt->execute();

if ($stmt->rowCount() !== 0) {
  foreach ($fields as $field) {
    $object->addError($field,
      'já existe um registro com esse dado');
  }
  return false;
}

return true;     // 0 linhas ✓`,
  hl: [9],
  badges: [{ node: "model", text: "único ✓", kind: "ok", at: 0.6 }],
  validation: "Validação no Model",
});

add({
  act: 1,
  dur: 2200,
  path: ["model", "db"],
  kind: "sql",
  label: "INSERT INTO event_speaker",
  title: "Model grava só na tabela intermediária",
  desc: "<code>save()</code> executa o INSERT na pivô. As tabelas <code>events</code> e <code>speakers</code> não são alteradas.",
  file: "core/Database/ActiveRecord/Model.php",
  code: `INSERT INTO event_speaker
  (event_id, speaker_id)
VALUES (:event_id, :speaker_id);

$stmt->execute();

$this->id = (int) $pdo->lastInsertId();`,
  hl: [0, 1, 2, 6],
  ev: [
    [
      0.8,
      (S, t) => {
        S.db.rows.push({ id: 2, e: 1, s: 2, n: "Bruno", t0: t, rem: null });
      },
    ],
  ],
});

add({
  act: 1,
  dur: 2100,
  path: ["db", "model", "ctrl"],
  kind: "ok",
  label: "save() ok · sem erros",
  title: "Sucesso sobe até o controller, que escolhe a resposta",
  desc: "<code>$link->hasErrors()</code> é falso: o controller define <code>201 Created</code> e responde em JSON usando <code>renderJson()</code>.",
  file: "app/Controllers/EventSpeakersController.php",
  code: `$link = $event->addSpeaker($speaker);

if (!$link->hasErrors()) {
  http_response_code(201);
  $this->renderJson(
    'event_speakers/store',
    compact('speaker')
  );
  return;
}`,
  hl: [2, 3, 4, 5, 6],
});

add({
  act: 1,
  dur: 2700,
  path: ["ctrl", "browser"],
  kind: "ok",
  label: "201 · JSON",
  view: true,
  title: "JSON volta e o JavaScript atualiza a tela — sem recarregar",
  desc: "<code>renderJson()</code> devolve <code>{speaker:{id,name}}</code>. O JS insere o item na lista e remove a opção do <code>&lt;select&gt;</code>. “Carregamentos de página” continua em 1.",
  file: "public/assets/js/application.js",
  code: `if (res.ok) {
  const { speaker } = await res.json();

  list.append(buildItem(speaker));   // lista
  select.selectedOptions[0].remove();

  showAlert('success', 'Associado');
}`,
  hl: [3, 4, 6],
  ev: [
    [
      0.78,
      (S, t) => {
        S.ui.list.push({ n: "Bruno Lima", t0: t, rem: null });
        S.ui.options = S.ui.options.filter((o) => o !== "Bruno Lima");
        S.ui.selected = null;
        S.ui.btn = "idle";
        S.ui.msg = {
          k: "success",
          tx: "Bruno Lima foi associado ao evento.",
          t0: t,
        };
      },
    ],
  ],
});

/* ---------- ATO 3 · DUPLICADA ---------- */
add({
  act: 2,
  dur: 3100,
  kind: "req",
  active: "db",
  title: "Cenário: a página ficou desatualizada",
  desc: "Em <b>outra aba</b> (ou outro usuário), Carla Dias já foi associada ao evento. Esta aba ainda oferece Carla no <code>&lt;select&gt;</code> — o servidor não pode confiar só na interface.",
  file: "(outra aba do navegador)",
  code: `// aba B envia a mesma rota:
POST /events/1/speakers
     speaker_id=3

→ validação ok → INSERT event_speaker  ✓

// aba A continua exibindo Carla
// como opção disponível…`,
  hl: [1, 2, 4],
  tag: "outra aba",
  ev: [
    [
      0,
      (S, t) => {
        S.ui.msg = null;
      },
    ],
    [
      0.45,
      (S, t) => {
        S.db.rows.push({ id: 3, e: 1, s: 3, n: "Carla", t0: t, rem: null });
      },
    ],
  ],
});

add({
  act: 2,
  dur: 3000,
  path: ["browser", "router"],
  pw: [0.55, 0.96],
  kind: "req",
  label: "POST speaker_id=3",
  title: "Usuário tenta associar Carla na aba desatualizada",
  desc: "O formulário ainda oferece Carla. O usuário seleciona e envia: mesma requisição Ajax do ato anterior.",
  file: "public/assets/js/application.js",
  code: FETCH_POST,
  hl: [2, 3, 5],
  cursor: [
    { x: POS.sel[0], y: POS.sel[1], at: 0.2 },
    { x: POS.add[0], y: POS.add[1], at: 0.5, click: true },
  ],
  ev: [
    [
      0.26,
      (S, t) => {
        S.ui.selected = "Carla Dias";
      },
    ],
    [
      0.52,
      (S, t) => {
        S.ui.btn = "loading";
      },
    ],
  ],
});

add({
  act: 2,
  dur: 2400,
  path: ["router", "mw", "ctrl", "model"],
  kind: "req",
  label: "addSpeaker($speaker)",
  title: "Mesmo caminho até o Model",
  desc: "Router, middleware e controller agem exatamente como no sucesso. A diferença aparece na validação dentro de <code>save()</code>.",
  file: "app/Models/Event.php",
  code: `public function addSpeaker(Speaker $s)
  : EventSpeaker
{
  $link = new EventSpeaker([
    'event_id'   => $this->id,   // 1
    'speaker_id' => $s->id,      // 3
  ]);

  $link->save();   // isValid() → ?
  return $link;
}`,
  hl: [4, 5, 8],
  badges: [
    { node: "router", text: "POST ✓", kind: "ok", at: 0.2 },
    { node: "mw", text: "Auth ✓", kind: "ok", at: 0.5 },
  ],
});

add({
  act: 2,
  dur: 2000,
  path: ["model", "db"],
  kind: "sql",
  label: "SELECT … unicidade",
  title: "Model valida: o par já existe?",
  desc: "<code>Validations::uniqueness()</code> consulta <code>event_speaker</code> com <code>event_id = 1</code> e <code>speaker_id = 3</code>.",
  file: "SQL · Validations::uniqueness()",
  code: `SELECT id FROM event_speaker
 WHERE event_id = 1
   AND speaker_id = 3;`,
  hl: [0, 1, 2],
  validation: "Validação no Model",
});

add({
  act: 2,
  dur: 3400,
  path: ["db", "model"],
  kind: "err",
  label: "1 linha ✗ duplicada",
  title: "Duplicidade detectada — nada é gravado",
  desc: "<code>rowCount() !== 0</code>: <code>addError()</code> e <code>return false</code>. <code>save()</code> falha e o INSERT nem é executado. Última barreira: a <code>UNIQUE KEY</code> do banco.",
  file: "lib/Validations.php",
  code: `$stmt->execute();

if ($stmt->rowCount() !== 0) {
  foreach ($fields as $field) {
    $object->addError($field,
      'já existe um registro com esse dado');
  }
  return false;     // ✗ invalida o Model
}

return true;`,
  hl: [2, 3, 4, 5, 6, 7],
  badges: [{ node: "model", text: "duplicada ✗", kind: "err", at: 0.35 }],
  validation: "Validação no Model",
  ev: [
    [
      0.4,
      (S, t) => {
        S.db.note = "✗ INSERT não executado — sem duplicata";
      },
    ],
  ],
});

add({
  act: 2,
  dur: 2300,
  path: ["model", "ctrl"],
  kind: "err",
  label: "hasErrors() = true",
  title: "Controller transforma o erro em resposta 422",
  desc: "O <code>EventSpeaker</code> volta com erros. O controller responde <code>422 Unprocessable Entity</code> com a mensagem em JSON.",
  file: "app/Controllers/EventSpeakersController.php",
  code: `$link = $event->addSpeaker($speaker);

if ($link->hasErrors()) {
  http_response_code(422);
  $this->renderJson(
    'event_speakers/error',
    ['error' => $link->errors('speaker_id')]
  );
  return;
}`,
  hl: [2, 3, 4, 5, 6],
  view: true,
});

add({
  act: 2,
  dur: 3300,
  path: ["ctrl", "browser"],
  kind: "err",
  label: "422 · JSON",
  view: true,
  title: "JS mostra o erro e reconcilia a tela com o banco",
  desc: "Com <code>res.ok</code> falso, o JS exibe a mensagem e sincroniza lista e opções com o que está persistido: Carla aparece uma única vez, sem duplicata.",
  file: "public/assets/js/application.js",
  code: `if (!res.ok) {
  const { error } = await res.json();

  showAlert('danger', error);   // mensagem
  await refreshSpeakers();      // sincroniza
}`,
  hl: [3, 4],
  ev: [
    [
      0.75,
      (S, t) => {
        S.ui.list.push({ n: "Carla Dias", t0: t, rem: null });
        S.ui.options = S.ui.options.filter((o) => o !== "Carla Dias");
        S.ui.selected = null;
        S.ui.btn = "idle";
        S.ui.msg = {
          k: "danger",
          tx: "Não foi possível associar: já existe um registro com esse dado.",
          t0: t,
        };
        S.db.note = null;
      },
    ],
  ],
});

/* ---------- ATO 4 · REMOVER ---------- */
add({
  act: 3,
  dur: 3000,
  path: ["browser", "router"],
  pw: [0.55, 0.96],
  kind: "req",
  label: "DELETE /events/1/speakers/1",
  title: "Usuário clica em “×” ao lado de Ana",
  desc: "O clique dispara um <code>fetch()</code> com método <code>DELETE</code> para a URL da associação. Novamente, sem recarregar a página.",
  file: "public/assets/js/application.js",
  code: `btnRemove.onclick = async () => {
  const res = await fetch(btn.dataset.url, {
    method: 'DELETE',
    headers: { Accept: 'application/json' },
  });
  // btn.dataset.url =
  //   /events/1/speakers/1
};`,
  hl: [2, 5, 6],
  sub: {
    ctrl: "EventSpeakersController#destroy",
    model: "Event · EventSpeaker",
  },
  cursor: [{ x: POS.x0[0], y: POS.x0[1], at: 0.4, click: true }],
  ev: [
    [
      0,
      (S, t) => {
        S.ui.msg = null;
      },
    ],
  ],
  badges: [{ node: "router", text: "DELETE ✓", kind: "ok", at: 0.95 }],
});

add({
  act: 3,
  dur: 2200,
  path: ["router", "mw", "ctrl"],
  kind: "req",
  label: "id=1 · speaker_id=1",
  title: "Rota DELETE com dois parâmetros",
  desc: "<code>{id}</code> e <code>{speaker_id}</code> viram parâmetros via <code>Request::addParams()</code>. O controller <code>destroy</code> busca os dois registros.",
  file: "config/routes.php",
  code: `Route::delete(
  '/events/{id}/speakers/{speaker_id}',
  [EventSpeakersController::class, 'destroy']
)->name('events.speakers.destroy');

// params: id = 1, speaker_id = 1`,
  hl: [1, 5],
  badges: [{ node: "mw", text: "Auth ✓", kind: "ok", at: 0.4 }],
});

add({
  act: 3,
  dur: 2300,
  path: ["ctrl", "model"],
  kind: "req",
  label: "removeSpeaker($speaker)",
  title: "Controller delega a remoção ao Model",
  desc: "<code>Event::removeSpeaker()</code> localiza a associação na pivô com <code>EventSpeaker::findBy()</code> e chama <code>destroy()</code> nela.",
  file: "app/Models/Event.php",
  code: `public function removeSpeaker(Speaker $s)
  : bool
{
  $link = EventSpeaker::findBy([
    'event_id'   => $this->id,
    'speaker_id' => $s->id,
  ]);

  return $link ? $link->destroy() : false;
}`,
  hl: [3, 4, 5, 6, 8],
});

add({
  act: 3,
  dur: 2600,
  path: ["model", "db"],
  kind: "sql",
  label: "DELETE FROM event_speaker",
  title: "Só a linha da tabela pivô é removida",
  desc: "<code>destroy()</code> executa DELETE pelo id da associação. Evento e palestrante continuam existindo.",
  file: "core/Database/ActiveRecord/Model.php",
  code: `SELECT id, event_id, speaker_id
  FROM event_speaker
 WHERE event_id = 1 AND speaker_id = 1;

DELETE FROM event_speaker WHERE id = 1;

-- events e speakers: intactos`,
  hl: [4, 6],
  ev: [
    [
      0.78,
      (S, t) => {
        const r = S.db.rows.find((x) => x.id === 1);
        if (r) r.rem = t;
      },
    ],
  ],
});

add({
  act: 3,
  dur: 2000,
  path: ["db", "model", "ctrl"],
  kind: "ok",
  label: "rowCount = 1 → true",
  title: "Remoção confirmada",
  desc: "<code>destroy()</code> retorna <code>true</code>. O controller responde <code>200 OK</code> com JSON, sem renderizar layout.",
  file: "app/Controllers/EventSpeakersController.php",
  code: `if ($event->removeSpeaker($speaker)) {
  http_response_code(200);
  $this->renderJson(
    'event_speakers/destroy',
    ['speaker_id' => $speaker->id]
  );
}`,
  hl: [0, 1, 2, 3, 4],
  view: true,
});

add({
  act: 3,
  dur: 2900,
  path: ["ctrl", "browser"],
  kind: "ok",
  label: "200 · JSON",
  view: true,
  title: "JavaScript remove o item e devolve Ana às opções",
  desc: "Com <code>res.ok</code>, o JS retira o item da lista e recoloca Ana no <code>&lt;select&gt;</code>, já que ela voltou a estar disponível.",
  file: "public/assets/js/application.js",
  code: `if (res.ok) {
  li.remove();                // sai da lista
  select.add(new Option(n, id)); // volta
  showAlert('success', 'Associação removida');
}`,
  hl: [1, 2, 3],
  ev: [
    [
      0.76,
      (S, t) => {
        const it = S.ui.list.find((x) => x.n === "Ana Souza" && !x.rem);
        if (it) it.rem = t;
        S.ui.options.push("Ana Souza");
        S.ui.msg = {
          k: "success",
          tx: "Associação removida. Evento e palestrante foram preservados.",
          t0: t,
        };
      },
    ],
  ],
});

/* ---------- ATO 5 · EXCLUIR EVENTO ---------- */
add({
  act: 4,
  dur: 3000,
  path: ["browser", "router"],
  pw: [0.55, 0.96],
  kind: "req",
  label: "DELETE /events/1",
  title: "Usuário tenta excluir o evento",
  desc: "O botão “Excluir evento” também usa <code>fetch()</code> com <code>DELETE</code>. O evento ainda tem Bruno e Carla associados.",
  file: "public/assets/js/application.js",
  code: `btnDelete.onclick = async () => {
  const res = await fetch('/events/1', {
    method: 'DELETE',
    headers: { Accept: 'application/json' },
  });
};`,
  hl: [1, 2],
  sub: { ctrl: "EventsController#destroy", model: "Event" },
  cursor: [{ x: POS.del[0], y: POS.del[1], at: 0.4, click: true }],
  ev: [
    [
      0,
      (S, t) => {
        S.ui.msg = null;
      },
    ],
  ],
  badges: [{ node: "router", text: "DELETE ✓", kind: "ok", at: 0.95 }],
});

add({
  act: 4,
  dur: 2000,
  path: ["router", "mw", "ctrl"],
  kind: "req",
  label: "DELETE id=1",
  title: "EventsController::destroy recebe a requisição",
  desc: "Mesmo percurso: rota casa, middleware autentica e o controller carrega o <code>Event</code> e pede ao Model para excluir.",
  file: "app/Controllers/EventsController.php",
  code: `public function destroy(Request $r): void
{
  $event = Event::findById($eventId);

  if ($event->destroy()) {
    // 200 + JSON
  } else {
    // 422 + $event->errors()
  }
}`,
  hl: [4, 5, 7],
  badges: [{ node: "mw", text: "Auth ✓", kind: "ok", at: 0.5 }],
});

add({
  act: 4,
  dur: 2800,
  path: ["ctrl", "model", "db"],
  kind: "sql",
  label: "SELECT count(…) JOIN",
  title: "Regra de negócio: há palestrantes associados?",
  desc: "<code>Event</code> sobrescreve <code>destroy()</code> e usa <code>speakers()->count()</code> (método de <code>BelongsToMany</code>) antes de executar o DELETE do evento.",
  file: "app/Models/Event.php",
  code: `public function destroy(): bool
{
  if ($this->speakers()->count() > 0) {
    $this->addError('base',
      'Evento possui palestrantes');
    return false;      // bloqueia
  }

  return parent::destroy();
}`,
  hl: [2, 3, 4, 5],
  validation: "Regra no Model",
});

add({
  act: 4,
  dur: 3500,
  path: ["db", "model"],
  kind: "err",
  label: "total = 2 ✗ bloqueado",
  title: "count() = 2 → exclusão bloqueada",
  desc: "Como <code>2 &gt; 0</code>, <code>destroy()</code> retorna <code>false</code> e o DELETE de <code>events</code> não roda. Última barreira: <code>FOREIGN KEY … ON DELETE RESTRICT</code>.",
  file: "core/Database/ActiveRecord/BelongsToMany.php",
  code: `SELECT count(speakers.id) as total
FROM events, speakers, event_speaker
WHERE … AND events.id = :id

return $rows[0]['total'];   // 2

// 2 > 0  →  return false
// DELETE FROM events  não é executado`,
  hl: [4, 6, 7],
  badges: [{ node: "model", text: "count = 2 ✗", kind: "err", at: 0.35 }],
  validation: "Regra no Model",
  ev: [
    [
      0.4,
      (S, t) => {
        S.db.note = "✗ DELETE bloqueado · FK ON DELETE RESTRICT";
      },
    ],
  ],
});

add({
  act: 4,
  dur: 3600,
  path: ["model", "ctrl", "browser"],
  kind: "err",
  label: "422 · JSON",
  view: true,
  title: "422 volta ao navegador; a interface explica o motivo",
  desc: "O controller responde <code>422</code> com a mensagem do Model. O JS exibe o alerta; evento e associações permanecem intactos.",
  file: "public/assets/js/application.js",
  code: `if (!res.ok) {
  const { error } = await res.json();

  showAlert('danger', error);
}

// o evento e as associações
// continuam no banco.`,
  hl: [3],
  ev: [
    [
      0.78,
      (S, t) => {
        S.ui.msg = {
          k: "danger",
          tx: "Não é possível excluir: o evento possui palestrantes associados.",
          t0: t,
        };
        S.db.note = null;
      },
    ],
  ],
});
