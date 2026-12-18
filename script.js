const { useState, useEffect } = React;

// =========================================================================
// CONFIGURAÇÃO DO FIREBASE REALTIME DATABASE (Multi-Casal)
// =========================================================================
const firebaseConfig = {
  apiKey: "AIzaSyAJo2fb-pNMRSYNuEr3FgMBb8QRHG2_g38",
  authDomain: "planejador-casamento-persona.firebaseapp.com",
  databaseURL: "https://planejador-casamento-persona-default-rtdb.firebaseio.com",
  projectId: "planejador-casamento-persona",
  storageBucket: "planejador-casamento-persona.firebasestorage.app",
  messagingSenderId: "906535298221",
  appId: "1:906535298221:web:fb16dfe21064e91ac65224"
};

let db = null;
try {
  if (!firebase.apps.length) {
    firebase.initializeApp(firebaseConfig);
  }
  db = firebase.database();
} catch (e) {
  console.warn('Firebase indisponível, operando localmente:', e);
}

const slugify = str =>
  (str || '')
    .toString()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);

const getCoupleIdFromUrl = () => {
  try {
    const params = new URLSearchParams(window.location.search);
    return slugify(params.get('casal'));
  } catch (e) {
    return '';
  }
};

const setCoupleIdInUrl = id => {
  try {
    const url = new URL(window.location.href);
    if (id) url.searchParams.set('casal', id);
    else url.searchParams.delete('casal');
    window.history.replaceState({}, '', url.toString());
  } catch (e) {}
};

const storageKey = id => `wedding_planner_v1_${id}`;
const uid = () => Math.random().toString(36).slice(2, 9);
const brl = n => (+n || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const sum = (a, f) => (a || []).reduce((s, x) => s + (+f(x) || 0), 0);
const fd = d => d ? new Date(d + 'T12:00').toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' }) : '';

const IC = {
  home: 'M3 12 12 3l9 9M5 10v10h5v-6h4v6h5V10',
  store: 'M3 7h18v13H3zM8 7V4h8v3',
  users: 'M16 20v-2a4 4 0 0 0-8 0v2M12 12a3 3 0 1 0 0-6 3 3 0 0 0 0 6M20 20v-2a3 3 0 0 0-3-3M4 20v-2a3 3 0 0 1 3-3',
  heart: 'M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8z',
  check: 'M9 11l3 3L22 4M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11',
  music: 'M9 18V5l12-2v13M6 21a3 3 0 1 0 0-6 3 3 0 0 0 0 6M18 19a3 3 0 1 0 0-6 3 3 0 0 0 0 6',
  image: 'M3 3h18v18H3zM8.5 10a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3M21 15l-5-5L5 21',
  plus: 'M12 5v14M5 12h14',
  trash: 'M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14',
  edit: 'M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z',
  x: 'M18 6 6 18M6 6l12 12',
  save: 'M12 3v12m0 0-4-4m4 4 4-4M4 21h16',
  link: 'M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71'
};

const I = ({ n, s = 18 }) => (
  <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d={IC[n]} />
  </svg>
);

const CATS = ['Espaço', 'Buffet', 'Fotografia', 'Decoração', 'Música', 'Doces', 'Vestuário', 'Papelaria', 'Outros'];
const MOM = ['Entrada do Noivo', 'Entrada da Noiva', 'Alianças', 'Saída', 'Primeira Dança', 'Playlist da Festa'];
const PER = ['12 meses antes', '6 meses antes', '3 meses antes', 'Na semana do casamento'];
const GCAT = ['Vestido', 'Decoração', 'Bolo/Doces', 'Cabelo/Maquiagem', 'Fotos'];

const tile = (c, t, h) => 'data:image/svg+xml;utf8,' + encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='400' height='${h}'><rect width='100%' height='100%' fill='${c}'/><text x='50%' y='50%' text-anchor='middle' fill='#fff' font-family='Georgia' font-size='26'>${t}</text></svg>`);

const gen = (d0, n, val) => Array.from({ length: n }, (_, i) => {
  const d = new Date(d0 + 'T12:00');
  d.setMonth(d.getMonth() + i);
  return { id: uid(), val, date: d.toISOString().slice(0, 10), paid: false };
});

const CFG = {
  couple: {
    t: 'Dados do casamento',
    f: [
      { k: 'n1', l: 'Nome da noiva' },
      { k: 'n2', l: 'Nome do noivo' },
      { k: 'date', l: 'Data e hora', t: 'datetime-local' },
      { k: 'local', l: 'Local' }
    ]
  },
  sup: {
    t: 'Fornecedor',
    d: { name: '', cat: 'Outros', contact: '', total: 0, status: 'Cotando', inst: [] },
    f: [
      { k: 'name', l: 'Empresa / profissional' },
      { k: 'cat', l: 'Categoria', t: 'sel', o: CATS },
      { k: 'contact', l: 'Contato (WhatsApp / Instagram)' },
      { k: 'total', l: 'Valor total contratado (R$)', t: 'number' },
      { k: 'status', l: 'Status', t: 'sel', o: ['Cotando', 'Contratado', 'Quitado'] },
      { k: 'inst', l: 'Parcelas', t: 'inst' }
    ]
  },
  guest: {
    t: 'Convidado',
    d: { name: '', group: '', comp: 0, diet: '', status: 'Pendente' },
    f: [
      { k: 'name', l: 'Nome completo' },
      { k: 'group', l: 'Grupo / Família (ex.: Família da Noiva)' },
      { k: 'comp', l: 'Acompanhantes / crianças', t: 'number' },
      { k: 'diet', l: 'Restrições alimentares' },
      { k: 'status', l: 'Confirmação', t: 'sel', o: ['Confirmado', 'Pendente', 'Recusado'] }
    ]
  },
  party: {
    t: 'Padrinho / madrinha',
    d: { name: '', role: 'Padrinho', side: 'Noiva', status: 'A convidar', notes: '' },
    f: [
      { k: 'name', l: 'Nome' },
      { k: 'role', l: 'Papel', t: 'sel', o: ['Padrinho', 'Madrinha', 'Pajem', 'Daminha'] },
      { k: 'side', l: 'Lado', t: 'sel', o: ['Noiva', 'Noivo'] },
      { k: 'status', l: 'Convite', t: 'sel', o: ['A convidar', 'Convite entregue', 'Aceito'] },
      { k: 'notes', l: 'Observações (cor do vestido/terno, manual…)', t: 'area' }
    ]
  },
  task: {
    t: 'Tarefa',
    d: { title: '', cat: PER[0], prio: 'Média', done: false },
    f: [
      { k: 'title', l: 'Tarefa' },
      { k: 'cat', l: 'Prazo', t: 'sel', o: PER },
      { k: 'prio', l: 'Prioridade', t: 'sel', o: ['Alta', 'Média', 'Baixa'] }
    ]
  },
  song: {
    t: 'Música',
    d: { moment: MOM[0], name: '', artist: '', link: '' },
    f: [
      { k: 'moment', l: 'Momento', t: 'sel', o: MOM },
      { k: 'name', l: 'Música' },
      { k: 'artist', l: 'Artista / banda' },
      { k: 'link', l: 'Link (YouTube / Spotify)' }
    ]
  },
  mood: {
    t: 'Inspiração',
    d: { img: '', cat: GCAT[0], note: '' },
    f: [
      { k: 'img', l: 'Imagem (upload)', t: 'img' },
      { k: 'cat', l: 'Categoria', t: 'sel', o: GCAT },
      { k: 'note', l: 'Anotações', t: 'area' }
    ]
  }
};

const EMPTY = { sup: [], guest: [], party: [], task: [], song: [], mood: [] };

const SEED = (customCouple = null) => ({
  couple: customCouple || { n1: 'Noiva', n2: 'Noivo', date: '2028-11-18T15:45', local: 'Local da cerimônia' },
  sup: [
    {
      id: uid(),
      name: 'A Casa Eventos',
      cat: 'Espaço',
      contact: '@acasaeventos',
      total: 15680,
      status: 'Contratado',
      inst: [
        { id: uid(), val: 700, date: '2026-07-10', paid: true },
        ...gen('2026-08-10', 28, 500).map((p, i) => ({ ...p, paid: i < 4 })),
        { id: uid(), val: 980, date: '2028-10-10', paid: false }
      ]
    },
    {
      id: uid(),
      name: 'Porto Wedding',
      cat: 'Fotografia',
      contact: '@portowedding',
      total: 7220,
      status: 'Contratado',
      inst: [
        { id: uid(), val: 2166, date: '2026-12-10', paid: true },
        ...gen('2026-12-10', 23, 220)
      ]
    },
    { id: uid(), name: 'Amora Orquestra', cat: 'Música', contact: '(11) 90000-0000', total: 1520, status: 'Cotando', inst: [] },
    { id: uid(), name: 'La Falco Doceria', cat: 'Doces', contact: '@lafalcodoceria', total: 760, status: 'Cotando', inst: [] }
  ],
  guest: [
    ['Marina Souza', 'Família da Noiva', 1, '', 'Confirmado'],
    ['João Souza', 'Família da Noiva', 2, 'Sem lactose', 'Confirmado'],
    ['Pedro Lima', 'Amigos do Noivo', 1, '', 'Pendente'],
    ['Ana Beatriz', 'Amigos da Noiva', 0, 'Vegetariana', 'Confirmado'],
    ['Carlos Mendes', 'Família do Noivo', 3, '', 'Pendente'],
    ['Luciana Prado', 'Trabalho', 1, '', 'Recusado'],
    ['Rafael Dias', 'Amigos do Noivo', 0, 'Sem glúten', 'Confirmado']
  ].map(([name, group, comp, diet, status]) => ({ id: uid(), name, group, comp, diet, status })),
  party: [
    ['Beatriz Alves', 'Madrinha', 'Noiva', 'Aceito', 'Vestido sálvia; manual entregue'],
    ['Lucas Ferreira', 'Padrinho', 'Noivo', 'Convite entregue', 'Terno cinza chumbo'],
    ['Julia Ramos', 'Madrinha', 'Noiva', 'A convidar', ''],
    ['Mateus Rocha', 'Padrinho', 'Noivo', 'Aceito', 'Terno cinza chumbo'],
    ['Helena', 'Daminha', 'Noiva', 'A convidar', 'Vestido branco, 5 anos']
  ].map(([name, role, side, status, notes]) => ({ id: uid(), name, role, side, status, notes })),
  task: [
    ['Definir lista preliminar de convidados', 0, 'Alta', 1],
    ['Contratar fotógrafo', 0, 'Alta', 1],
    ['Escolher vestido da noiva', 0, 'Alta', 0],
    ['Contratar músicos da cerimônia', 0, 'Média', 0],
    ['Escolher e provar bolo', 1, 'Média', 0],
    ['Enviar convites virtuais', 1, 'Alta', 0],
    ['Prova do terno', 1, 'Média', 0],
    ['Fechar cardápio e bar de drinks', 2, 'Média', 0],
    ['Confirmar presenças (RSVP)', 2, 'Alta', 0],
    ['Teste de cabelo e maquiagem', 2, 'Média', 0],
    ['Conferir lista final com a assessoria', 3, 'Alta', 0],
    ['Separar alianças e documentos', 3, 'Alta', 0]
  ].map(([title, c, prio, done]) => ({ id: uid(), title, cat: PER[c], prio, done: !!done })),
  song: [
    ['Entrada do Noivo', "Can't Help Falling in Love", 'Kina Grannis'],
    ['Entrada da Noiva', 'A Thousand Years', 'Christina Perri'],
    ['Alianças', 'Perfect', 'Ed Sheeran'],
    ['Saída', 'Marry You', 'Bruno Mars'],
    ['Primeira Dança', 'All of Me', 'John Legend'],
    ['Playlist da Festa', 'Dancing Queen', 'ABBA']
  ].map(([moment, name, artist]) => ({ id: uid(), moment, name, artist, link: '' })),
  mood: [
    ['#8A9A86', 'Vestido', 'Vestido', 320],
    ['#B8975A', 'Decoração', 'Mesa posta dourada', 260],
    ['#9AA3A8', 'Bolo/Doces', 'Bolo naked', 300],
    ['#A9B7A4', 'Cabelo/Maquiagem', 'Penteado semi preso', 240],
    ['#C9B28A', 'Fotos', 'Foto no altar', 280],
    ['#7B8D78', 'Decoração', 'Arco de flores', 340]
  ].map(([c, cat, note, h]) => ({ id: uid(), img: tile(c, note, h), cat, note }))
});

const normalizeData = (raw, fallbackCouple) => {
  if (!raw || !raw.couple) {
    return fallbackCouple ? { couple: fallbackCouple, ...EMPTY } : SEED();
  }
  return {
    couple: raw.couple,
    sup: (raw.sup || []).map(s => ({ ...s, inst: s.inst || [] })),
    guest: raw.guest || [],
    party: raw.party || [],
    task: raw.task || [],
    song: raw.song || [],
    mood: raw.mood || []
  };
};

const loadLocal = id => {
  try {
    const s = localStorage.getItem(storageKey(id));
    if (s) return normalizeData(JSON.parse(s));
  } catch (e) {}
  return { couple: { n1: 'Noiva', n2: 'Noivo', date: '2028-11-18T15:45', local: 'Local do evento' }, ...EMPTY };
};

const readImg = f => new Promise(r => {
  const fr = new FileReader();
  fr.onload = () => {
    const im = new Image();
    im.onload = () => {
      const s = Math.min(1, 700 / im.width);
      const c = document.createElement('canvas');
      c.width = im.width * s;
      c.height = im.height * s;
      c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
      r(c.toDataURL('image/jpeg', 0.72));
    };
    im.src = fr.result;
  };
  fr.readAsDataURL(f);
});

const STC = {
  Confirmado: '#7F9479',
  Aceito: '#7F9479',
  Quitado: '#7F9479',
  Contratado: '#7F9479',
  Pendente: '#B8975A',
  'A convidar': '#B8975A',
  Cotando: '#B8975A',
  Recusado: '#B5645A',
  'Convite entregue': '#6F8AA0',
  Alta: '#B5645A',
  Média: '#B8975A',
  Baixa: '#7F9479'
};

const Pill = ({ t }) => (
  <span
    className="text-xs px-2 py-0.5 rounded-full whitespace-nowrap"
    style={{ background: (STC[t] || '#999') + '26', color: STC[t] || '#999' }}
  >
    {t}
  </span>
);

const Bar = ({ v }) => (
  <div className="h-2 rounded-full bg-soft overflow-hidden">
    <div className="h-full bg-sage" style={{ width: Math.min(100, v || 0) + '%' }} />
  </div>
);

const Card = ({ children, c = '' }) => (
  <div className={'bg-card border border-line rounded-2xl p-4 ' + c}>{children}</div>
);

const Act = ({ e, d }) => (
  <span className="flex gap-1 shrink-0 opacity-70">
    {e && <button onClick={e} aria-label="Editar" className="p-1"><I n="edit" s={16} /></button>}
    {d && <button onClick={d} aria-label="Excluir" className="p-1"><I n="trash" s={16} /></button>}
  </span>
);

const Head = ({ t, sub, add }) => (
  <div className="flex items-end justify-between mb-4 gap-3">
    <div>
      <h2 className="font-serif text-3xl text-ink">{t}</h2>
      {sub && <p className="text-sm opacity-70">{sub}</p>}
    </div>
    {add && (
      <button className="btn flex items-center gap-1" onClick={add}>
        <I n="plus" s={16} />Adicionar
      </button>
    )}
  </div>
);

const Empty = () => (
  <p className="text-sm opacity-60 py-8 text-center">Nada por aqui ainda. Use “Adicionar”.</p>
);

// =========================================================================
// TELA INICIAL (Criar novo casamento ou entrar com código)
// =========================================================================
function Welcome({ onEnter }) {
  const [tab, setTab] = useState('create');
  const [code, setCode] = useState('');
  const [n1, setN1] = useState('');
  const [n2, setN2] = useState('');
  const [date, setDate] = useState('2028-11-18T15:45');
  const [local, setLocal] = useState('');
  const [withSeed, setWithSeed] = useState(true);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const handleEnterExisting = async e => {
    e.preventDefault();
    const clean = slugify(code);
    if (!clean) return setErr('Digite o código do casal.');
    setBusy(true);
    setErr('');
    if (db) {
      try {
        const snap = await db.ref(`casais/${clean}`).get();
        if (!snap.exists()) {
          setBusy(false);
          return setErr('Código não encontrado. Verifique ou crie um novo casamento.');
        }
      } catch (error) {
        console.error(error);
      }
    }
    setBusy(false);
    onEnter(clean, null, false);
  };

  const handleCreate = async e => {
    e.preventDefault();
    if (!n1.trim() || !n2.trim()) return setErr('Preencha os nomes do casal.');
    const clean = slugify(code || `${n1}-e-${n2}`);
    if (!clean) return setErr('Escolha um código válido.');
    setBusy(true);
    setErr('');
    if (db) {
      try {
        const snap = await db.ref(`casais/${clean}`).get();
        if (snap.exists()) {
          setBusy(false);
          return setErr(`O código "${clean}" já está em uso. Escolha outro ou clique em "Entrar com código".`);
        }
      } catch (error) {
        console.error(error);
      }
    }
    const coupleObj = { n1: n1.trim(), n2: n2.trim(), date, local: local.trim() || 'Local a definir' };
    const initialData = withSeed ? SEED(coupleObj) : { couple: coupleObj, ...EMPTY };
    if (db) {
      try {
        await db.ref(`casais/${clean}`).set(initialData);
      } catch (error) {
        console.error(error);
      }
    }
    try {
      localStorage.setItem(storageKey(clean), JSON.stringify(initialData));
    } catch (error) {}
    setBusy(false);
    onEnter(clean, initialData, true);
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-card border border-line rounded-2xl p-6 shadow-sm">
        <div className="text-center mb-5">
          <h1 className="font-serif text-4xl">Wedding <span className="text-gold">Planner</span></h1>
          <p className="text-xs opacity-70 mt-1">Planejem o grande dia juntos e em tempo real</p>
        </div>

        <div className="grid grid-cols-2 gap-2 mb-5 bg-soft p-1 rounded-xl text-sm">
          <button
            type="button"
            onClick={() => { setTab('create'); setErr(''); }}
            className={'py-2 rounded-lg font-medium ' + (tab === 'create' ? 'bg-card shadow-sm text-sage' : 'opacity-70')}
          >
            Criar meu casamento
          </button>
          <button
            type="button"
            onClick={() => { setTab('join'); setErr(''); }}
            className={'py-2 rounded-lg font-medium ' + (tab === 'join' ? 'bg-card shadow-sm text-sage' : 'opacity-70')}
          >
            Entrar com código
          </button>
        </div>

        {tab === 'create' ? (
          <form onSubmit={handleCreate} className="space-y-3 text-sm">
            <label className="block text-xs font-medium">Nome da noiva / parceiro(a) 1
              <input className="mt-1 font-normal" value={n1} onChange={e => setN1(e.target.value)} placeholder="Ex.: Marina" />
            </label>
            <label className="block text-xs font-medium">Nome do noivo / parceiro(a) 2
              <input className="mt-1 font-normal" value={n2} onChange={e => setN2(e.target.value)} placeholder="Ex.: Pedro" />
            </label>
            <label className="block text-xs font-medium">Data e hora
              <input type="datetime-local" className="mt-1 font-normal" value={date} onChange={e => setDate(e.target.value)} />
            </label>
            <label className="block text-xs font-medium">Local (opcional)
              <input className="mt-1 font-normal" value={local} onChange={e => setLocal(e.target.value)} placeholder="Ex.: Espaço Jardim, SP" />
            </label>
            <label className="block text-xs font-medium">Código único do casal (opcional)
              <input
                className="mt-1 font-normal"
                value={code}
                onChange={e => setCode(e.target.value)}
                placeholder={slugify(`${n1 || 'marina'}-e-${n2 || 'pedro'}`)}
              />
            </label>
            <label className="flex items-center gap-2 text-xs opacity-80 pt-1">
              <input type="checkbox" checked={withSeed} onChange={e => setWithSeed(e.target.checked)} />
              Começar com dados de exemplo (pode limpar depois)
            </label>
            {err && <p className="text-xs text-[#B5645A]">{err}</p>}
            <button disabled={busy} className="btn w-full py-2.5 mt-2">
              {busy ? 'Criando…' : 'Criar e começar'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleEnterExisting} className="space-y-3 text-sm">
            <label className="block text-xs font-medium">Código do casal
              <input
                className="mt-1 font-normal"
                value={code}
                onChange={e => setCode(e.target.value)}
                placeholder="Ex.: marina-e-pedro"
              />
            </label>
            <p className="text-xs opacity-60">
              Peça o código ou o link direto para quem criou o planejamento.
            </p>
            {err && <p className="text-xs text-[#B5645A]">{err}</p>}
            <button disabled={busy} className="btn w-full py-2.5 mt-2">
              {busy ? 'Entrando…' : 'Acessar planejamento'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

function Modal({ title, fields, init, onSave, onClose }) {
  const [f, setF] = useState(init);
  const set = (k, v) => setF(p => ({ ...p, [k]: v }));
  const setInst = (id, k, v) => set('inst', (f.inst || []).map(i => i.id === id ? { ...i, [k]: v } : i));

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-end md:items-center justify-center" onClick={onClose}>
      <div
        className="bg-card w-full md:max-w-lg max-h-[90vh] overflow-auto rounded-t-2xl md:rounded-2xl p-5 shadow-xl"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex justify-between items-center mb-3">
          <h3 className="font-serif text-2xl">{title}</h3>
          <button onClick={onClose} aria-label="Fechar"><I n="x" /></button>
        </div>
        <div className="space-y-3">
          {fields.map(d => (
            <label key={d.k} className="block text-xs font-medium opacity-90">
              {d.l}
              <div className="mt-1 font-normal">
                {d.t === 'sel' ? (
                  <select value={f[d.k]} onChange={e => set(d.k, e.target.value)}>
                    {d.o.map(o => <option key={o}>{o}</option>)}
                  </select>
                ) : d.t === 'area' ? (
                  <textarea rows="3" value={f[d.k]} onChange={e => set(d.k, e.target.value)} />
                ) : d.t === 'img' ? (
                  <div>
                    {f.img && <img src={f.img} className="rounded-lg mb-2 max-h-48" />}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={async e => {
                        const x = e.target.files[0];
                        if (x) set('img', await readImg(x));
                      }}
                    />
                  </div>
                ) : d.t === 'inst' ? (
                  <div className="space-y-2">
                    {(f.inst || []).map(i => (
                      <div key={i.id} className="flex gap-2 items-center">
                        <input type="date" value={i.date} onChange={e => setInst(i.id, 'date', e.target.value)} />
                        <input type="number" value={i.val} onChange={e => setInst(i.id, 'val', e.target.value)} />
                        <input
                          type="checkbox"
                          checked={i.paid}
                          onChange={e => setInst(i.id, 'paid', e.target.checked)}
                          title="Pago"
                        />
                        <button
                          onClick={() => set('inst', f.inst.filter(x => x.id !== i.id))}
                          aria-label="Remover"
                        >
                          <I n="x" s={16} />
                        </button>
                      </div>
                    ))}
                    <button
                      type="button"
                      className="btn2"
                      onClick={() => set('inst', [...(f.inst || []), { id: uid(), val: 0, date: new Date().toISOString().slice(0, 10), paid: false }])}
                    >
                      + Parcela
                    </button>
                  </div>
                ) : (
                  <input type={d.t || 'text'} value={f[d.k]} onChange={e => set(d.k, e.target.value)} />
                )}
              </div>
            </label>
          ))}
        </div>
        <div className="flex gap-2 justify-end mt-5">
          <button className="btn2" onClick={onClose}>Cancelar</button>
          <button className="btn" onClick={() => onSave(f)}>Salvar</button>
        </div>
      </div>
    </div>
  );
}

function Backup({ D, updateData, onClose }) {
  const [t, setT] = useState(JSON.stringify(D, null, 1));
  const [msg, setMsg] = useState('');

  const imp = s => {
    try {
      const o = JSON.parse(s);
      if (!o.couple || !o.sup) throw 0;
      updateData(normalizeData({ ...EMPTY, ...o }));
      setMsg('Backup importado!');
    } catch (e) {
      setMsg('Arquivo inválido.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-3" onClick={onClose}>
      <div className="bg-card w-full max-w-lg rounded-2xl p-5" onClick={e => e.stopPropagation()}>
        <h3 className="font-serif text-2xl mb-1">Backup (JSON)</h3>
        <p className="text-xs opacity-70 mb-2">
          Copie o texto abaixo e guarde num arquivo .json. Para restaurar, cole um backup aqui ou escolha o arquivo.
        </p>
        <textarea rows="8" value={t} onChange={e => setT(e.target.value)} className="font-mono text-xs" />
        <input
          type="file"
          accept=".json,application/json"
          className="mt-2"
          onChange={e => {
            const x = e.target.files[0];
            if (x) x.text().then(s => { setT(s); imp(s); });
          }}
        />
        <p className="text-xs mt-2 text-gold min-h-4">{msg}</p>
        <div className="flex gap-2 justify-end mt-2">
          <button
            className="btn2"
            onClick={() => {
              setT(JSON.stringify(D, null, 1));
              navigator.clipboard &&
                navigator.clipboard
                  .writeText(JSON.stringify(D))
                  .then(() => setMsg('Copiado!'))
                  .catch(() => setMsg('Selecione o texto e copie.'));
            }}
          >
            Exportar / copiar
          </button>
          <button className="btn" onClick={() => imp(t)}>Importar</button>
        </div>
      </div>
    </div>
  );
}

function Planner({ coupleId, initialData, onExit }) {
  const [D, setD] = useState(() => initialData || loadLocal(coupleId));
  const [pg, setPg] = useState('dash');
  const [m, setM] = useState(null);
  const [bk, setBk] = useState(false);
  const [now, setNow] = useState(Date.now());
  const [arm, setArm] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [syncStatus, setSyncStatus] = useState(db ? 'conectando' : 'local');
  const [q, setQ] = useState('');
  const [fs, setFs] = useState('');
  const [fg, setFg] = useState('');
  const [fc, setFc] = useState('');

  useEffect(() => {
    if (!db) return;
    const ref = db.ref(`casais/${coupleId}`);

    const handleValue = snapshot => {
      const val = snapshot.val();
      if (val && val.couple) {
        const normalized = normalizeData(val);
        setD(normalized);
        try {
          localStorage.setItem(storageKey(coupleId), JSON.stringify(normalized));
        } catch (e) {}
        setSyncStatus('online');
      } else {
        setSyncStatus('online');
      }
    };

    const handleError = err => {
      console.error('Erro Firebase:', err);
      setSyncStatus('erro');
    };

    ref.on('value', handleValue, handleError);
    return () => ref.off('value', handleValue);
  }, [coupleId]);

  const updateData = updater => {
    setD(prev => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      try {
        localStorage.setItem(storageKey(coupleId), JSON.stringify(next));
      } catch (e) {}
      if (db) {
        db.ref(`casais/${coupleId}`).set(next).catch(err => console.error('Falha ao salvar no Firebase:', err));
      }
      return next;
    });
  };

  useEffect(() => {
    const i = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(i);
  }, []);

  const copyShareLink = () => {
    const url = `${window.location.origin}${window.location.pathname}?casal=${coupleId}`;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(url).then(() => {
        setCopiedLink(true);
        setTimeout(() => setCopiedLink(false), 2500);
      });
    } else {
      window.prompt('Copie o link do casal:', url);
    }
  };

  const up = (k, fn) => updateData(d => ({ ...d, [k]: fn(d[k] || []) }));
  const open = (k, it) => setM({ k, it: it || { id: uid(), ...CFG[k]?.d } });
  const save = f => {
    if (m.k === 'couple') {
      updateData(d => ({ ...d, couple: f }));
    } else {
      up(m.k, a => (a.some(x => x.id === f.id) ? a.map(x => (x.id === f.id ? f : x)) : [...a, f]));
    }
    setM(null);
  };
  const del = (k, id) => up(k, a => a.filter(x => x.id !== id));
  const patch = (k, id, p) => up(k, a => a.map(x => (x.id === id ? { ...x, ...p } : x)));

  const { couple: C, sup, guest, party, task, song, mood } = { ...EMPTY, ...D };
  const tot = sum(sup, s => s.total);
  const paid = sum(sup, s => sum((s.inst || []).filter(i => i.paid), i => i.val));
  const ppl = g => 1 + (+g.comp || 0);
  const conf = sum(guest.filter(g => g.status === 'Confirmado'), ppl);
  const pend = task.filter(t => !t.done).length;
  const prog = task.length ? Math.round((100 * (task.length - pend)) / task.length) : 0;
  const next = sup
    .flatMap(s => (s.inst || []).filter(i => !i.paid).map(i => ({ ...i, s: s.name })))
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 4);

  const diff = Math.max(0, new Date(C.date) - now);
  const dd = Math.floor(diff / 864e5);
  const hh = Math.floor(diff / 36e5) % 24;
  const mm = Math.floor(diff / 6e4) % 60;
  const ss = Math.floor(diff / 1e3) % 60;

  const NAV = [
    ['dash', 'Início', 'home'],
    ['sup', 'Fornecedores', 'store'],
    ['guest', 'Convidados', 'users'],
    ['party', 'Padrinhos', 'heart'],
    ['task', 'Tarefas', 'check'],
    ['song', 'Músicas', 'music'],
    ['mood', 'Inspiração', 'image']
  ];

  const Sel = ({ v, set, o, all }) => (
    <select className="!w-auto" value={v} onChange={e => set(e.target.value)}>
      <option value="">{all}</option>
      {o.map(x => <option key={x}>{x}</option>)}
    </select>
  );

  const SyncBadge = () => {
    const map = {
      online: { label: 'Sincronizado', color: '#7F9479' },
      conectando: { label: 'Conectando…', color: '#B8975A' },
      erro: { label: 'Offline / Erro', color: '#B5645A' },
      local: { label: 'Modo local', color: '#6F8AA0' }
    };
    const st = map[syncStatus] || map.local;
    return (
      <span className="inline-flex items-center gap-1.5 text-[11px] opacity-80">
        <span className="w-2 h-2 rounded-full" style={{ background: st.color }} />
        {st.label}
      </span>
    );
  };

  const pages = {
    dash: (
      <div className="space-y-4">
        <Card c="text-center !p-8 relative">
          <button className="absolute top-3 right-3 opacity-70" onClick={() => open('couple', C)} aria-label="Editar dados">
            <I n="edit" />
          </button>
          <h1 className="font-serif text-4xl md:text-5xl">
            {C.n1} <span className="text-gold">&amp;</span> {C.n2}
          </h1>
          <p className="mt-2 text-sm opacity-80">
            {new Date(C.date).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' })} · {C.local}
          </p>
          <div className="flex justify-center gap-3 mt-5">
            {[[dd, 'dias'], [hh, 'horas'], [mm, 'min'], [ss, 'seg']].map(([n, l]) => (
              <div key={l} className="bg-soft rounded-xl w-16 md:w-20 py-3">
                <div className="font-serif text-3xl">{n}</div>
                <div className="text-xs opacity-70">{l}</div>
              </div>
            ))}
          </div>
        </Card>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <Card>
            <p className="text-xs opacity-70">Orçamento vs. pago</p>
            <p className="font-serif text-2xl">{brl(paid)}</p>
            <p className="text-xs mb-2">de {brl(tot)}</p>
            <Bar v={tot && (100 * paid) / tot} />
          </Card>
          <Card>
            <p className="text-xs opacity-70">Convidados confirmados</p>
            <p className="font-serif text-3xl">{conf}</p>
            <p className="text-xs">pessoas</p>
          </Card>
          <Card>
            <p className="text-xs opacity-70">Tarefas pendentes</p>
            <p className="font-serif text-3xl">{pend}</p>
            <p className="text-xs">{prog}% concluído</p>
          </Card>
          <Card>
            <p className="text-xs opacity-70">Saldo devedor</p>
            <p className="font-serif text-2xl">{brl(tot - paid)}</p>
          </Card>
        </div>

        <Card>
          <h3 className="font-serif text-xl mb-2">Próximas parcelas</h3>
          {next.length ? (
            next.map(i => (
              <div key={i.id} className="flex justify-between py-1.5 border-b border-line last:border-0 text-sm">
                <span>
                  {i.s}
                  <span className="opacity-60"> · {fd(i.date)}</span>
                </span>
                <b>{brl(i.val)}</b>
              </div>
            ))
          ) : (
            <p className="text-sm opacity-60">Nenhuma parcela pendente.</p>
          )}
        </Card>
      </div>
    ),

    sup: (
      <div>
        <Head t="Fornecedores" sub={`Total ${brl(tot)} · pago ${brl(paid)} · saldo ${brl(tot - paid)}`} add={() => open('sup')} />
        <div className="grid md:grid-cols-2 gap-3">
          {sup.map(s => {
            const inst = s.inst || [];
            const p = sum(inst.filter(i => i.paid), i => i.val);
            return (
              <Card key={s.id}>
                <div className="flex justify-between gap-2">
                  <div>
                    <b>{s.name}</b>
                    <p className="text-xs opacity-70">{s.cat} · {s.contact}</p>
                  </div>
                  <div className="flex items-start gap-1">
                    <Pill t={s.status} />
                    <Act e={() => open('sup', s)} d={() => del('sup', s.id)} />
                  </div>
                </div>
                <div className="flex justify-between text-sm mt-2">
                  <span>Pago {brl(p)}</span>
                  <span>Total {brl(s.total)}</span>
                </div>
                <Bar v={s.total && (100 * p) / s.total} />
                {inst.length > 0 && (
                  <details className="mt-2 text-sm">
                    <summary className="cursor-pointer text-gold">
                      {inst.filter(i => i.paid).length}/{inst.length} parcelas pagas
                    </summary>
                    <div className="max-h-48 overflow-auto mt-1">
                      {[...inst]
                        .sort((a, b) => a.date.localeCompare(b.date))
                        .map(i => (
                          <label key={i.id} className="flex gap-2 items-center py-1">
                            <input
                              type="checkbox"
                              checked={i.paid}
                              onChange={e =>
                                patch('sup', s.id, {
                                  inst: inst.map(x => (x.id === i.id ? { ...x, paid: e.target.checked } : x))
                                })
                              }
                            />
                            <span className="flex-1">{fd(i.date)}</span>
                            <span>{brl(i.val)}</span>
                            <Pill t={i.paid ? 'Quitado' : 'Pendente'} />
                          </label>
                        ))}
                    </div>
                  </details>
                )}
              </Card>
            );
          })}
        </div>
        {!sup.length && <Empty />}
      </div>
    ),

    guest: (() => {
      const gs = [...new Set(guest.map(g => g.group))].filter(Boolean);
      const L = guest.filter(
        g => (!fs || g.status === fs) && (!fg || g.group === fg) && g.name.toLowerCase().includes(q.toLowerCase())
      );
      return (
        <div>
          <Head t="Convidados" sub={`${conf} pessoas confirmadas · ${sum(guest, ppl)} no total`} add={() => open('guest')} />
          <div className="flex flex-wrap gap-2 mb-3">
            <input className="!w-48" placeholder="Buscar nome…" value={q} onChange={e => setQ(e.target.value)} />
            <Sel v={fs} set={setFs} o={['Confirmado', 'Pendente', 'Recusado']} all="Todos os status" />
            <Sel v={fg} set={setFg} o={gs} all="Todos os grupos" />
          </div>
          <div className="space-y-2">
            {L.map(g => (
              <Card key={g.id} c="!p-3 flex items-center gap-3 justify-between">
                <div className="min-w-0">
                  <b className="text-sm">{g.name}</b>
                  <p className="text-xs opacity-70 truncate">
                    {g.group}
                    {+g.comp > 0 && ` · +${g.comp}`}
                    {g.diet && ` · ${g.diet}`}
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  <Pill t={g.status} />
                  <Act e={() => open('guest', g)} d={() => del('guest', g.id)} />
                </div>
              </Card>
            ))}
          </div>
          {!L.length && <Empty />}
        </div>
      );
    })(),

    party: (
      <div>
        <Head t="Padrinhos e madrinhas" sub="Padrinhos, madrinhas, pajens e daminhas" add={() => open('party')} />
        <div className="grid md:grid-cols-2 gap-3">
          {party.map(p => (
            <Card key={p.id}>
              <div className="flex justify-between gap-2">
                <div>
                  <b>{p.name}</b>
                  <p className="text-xs opacity-70">
                    {p.role} · lado {p.side === 'Noiva' ? 'da noiva' : 'do noivo'}
                  </p>
                </div>
                <div className="flex items-start gap-1">
                  <Pill t={p.status} />
                  <Act e={() => open('party', p)} d={() => del('party', p.id)} />
                </div>
              </div>
              {p.notes && <p className="text-sm mt-2 opacity-80">{p.notes}</p>}
            </Card>
          ))}
        </div>
        {!party.length && <Empty />}
      </div>
    ),

    task: (
      <div>
        <Head t="Tarefas" sub={`${prog}% concluído · ${pend} pendentes`} add={() => open('task')} />
        <div className="mb-4"><Bar v={prog} /></div>
        {PER.map(p => {
          const L = task.filter(t => t.cat === p);
          return (
            L.length > 0 && (
              <div key={p} className="mb-4">
                <h3 className="font-serif text-xl mb-2 text-gold">{p}</h3>
                <div className="space-y-2">
                  {L.map(t => (
                    <Card key={t.id} c="!p-3 flex items-center gap-3">
                      <input type="checkbox" checked={t.done} onChange={e => patch('task', t.id, { done: e.target.checked })} />
                      <span className={'flex-1 text-sm ' + (t.done ? 'line-through opacity-50' : '')}>{t.title}</span>
                      <Pill t={t.prio} />
                      <Act e={() => open('task', t)} d={() => del('task', t.id)} />
                    </Card>
                  ))}
                </div>
              </div>
            )
          );
        })}
        {!task.length && <Empty />}
      </div>
    ),

    song: (
      <div>
        <Head t="Trilha sonora" add={() => open('song')} />
        {MOM.map(mo => {
          const L = song.filter(s => s.moment === mo);
          return (
            L.length > 0 && (
              <div key={mo} className="mb-4">
                <h3 className="font-serif text-xl mb-2 text-gold">{mo}</h3>
                <div className="space-y-2">
                  {L.map(s => (
                    <Card key={s.id} c="!p-3 flex items-center gap-3 justify-between">
                      <div>
                        <b className="text-sm">{s.name}</b>
                        <p className="text-xs opacity-70">{s.artist}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        {s.link && (
                          <a href={s.link} target="_blank" rel="noopener" className="text-xs text-sage underline">
                            ouvir
                          </a>
                        )}
                        <Act e={() => open('song', s)} d={() => del('song', s.id)} />
                      </div>
                    </Card>
                  ))}
                </div>
              </div>
            )
          );
        })}
        {!song.length && <Empty />}
      </div>
    ),

    mood: (() => {
      const L = mood.filter(x => !fc || x.cat === fc);
      return (
        <div>
          <Head t="Galeria de inspiração" add={() => open('mood')} />
          <div className="flex gap-2 flex-wrap mb-3">
            {['', ...GCAT].map(c => (
              <button
                key={c}
                onClick={() => setFc(c)}
                className={'text-xs px-3 py-1.5 rounded-full border border-line ' + (fc === c ? 'bg-sage text-white' : '')}
              >
                {c || 'Todas'}
              </button>
            ))}
          </div>
          <div className="columns-2 md:columns-3 gap-3">
            {L.map(x => (
              <div key={x.id} className="break-inside-avoid mb-3 bg-card border border-line rounded-2xl overflow-hidden">
                <img src={x.img} className="w-full block" />
                <div className="p-3 flex justify-between gap-2">
                  <div>
                    <Pill t={x.cat} />
                    <p className="text-xs mt-1 opacity-80">{x.note}</p>
                  </div>
                  <Act e={() => open('mood', x)} d={() => del('mood', x.id)} />
                </div>
              </div>
            ))}
          </div>
          {!L.length && <Empty />}
        </div>
      );
    })()
  };

  return (
    <div className="md:flex min-h-screen">
      <aside className="hidden md:flex flex-col w-60 shrink-0 p-5 border-r border-line sticky top-0 h-screen">
        <div className="mb-6">
          <div className="font-serif text-2xl">
            {C.n1} <span className="text-gold">&amp;</span> {C.n2}
          </div>
          <SyncBadge />
          <div className="text-[11px] opacity-50 mt-0.5 truncate" title={coupleId}>
            Código: {coupleId}
          </div>
        </div>
        <nav className="space-y-1 flex-1">
          {NAV.map(([k, l, i]) => (
            <button
              key={k}
              onClick={() => setPg(k)}
              className={'w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm ' + (pg === k ? 'bg-soft text-sage font-medium' : '')}
            >
              <I n={i} />
              {l}
            </button>
          ))}
        </nav>
        <div className="space-y-2 text-xs">
          <button className="btn w-full flex gap-2 justify-center" onClick={copyShareLink}>
            <I n="link" s={14} />{copiedLink ? 'Link copiado!' : 'Copiar link do casal'}
          </button>
          <button className="btn2 w-full flex gap-2 justify-center" onClick={() => setBk(true)}>
            <I n="save" s={14} />Backup
          </button>
          <button
            className="btn2 w-full"
            onClick={() => {
              if (!arm) {
                setArm(true);
                setTimeout(() => setArm(false), 3000);
              } else {
                updateData(d => ({ couple: d.couple, ...EMPTY }));
                setArm(false);
              }
            }}
          >
            {arm ? 'Confirmar limpeza?' : 'Limpar dados de exemplo'}
          </button>
          <div className="flex justify-between pt-1">
            <button className="opacity-60 underline" onClick={() => updateData(d => SEED(d.couple))}>
              Restaurar exemplo
            </button>
            <button className="opacity-60 underline" onClick={onExit}>
              Trocar casal
            </button>
          </div>
        </div>
      </aside>

      <main className="flex-1 p-4 md:p-8 pb-28 md:pb-8 max-w-5xl w-full mx-auto">
        <div className="md:hidden flex flex-wrap items-center justify-between gap-2 mb-3 text-xs">
          <SyncBadge />
          <div className="flex gap-1.5 flex-wrap justify-end">
            <button className="btn !py-1.5 !px-2.5 !text-xs" onClick={copyShareLink}>
              {copiedLink ? 'Copiado!' : 'Link'}
            </button>
            <button className="btn2 !py-1.5 !px-2.5 !text-xs" onClick={() => setBk(true)}>Backup</button>
            <button
              className="btn2 !py-1.5 !px-2.5 !text-xs"
              onClick={() => {
                if (!arm) {
                  setArm(true);
                  setTimeout(() => setArm(false), 3000);
                } else {
                  updateData(d => ({ couple: d.couple, ...EMPTY }));
                  setArm(false);
                }
              }}
            >
              {arm ? 'Confirmar?' : 'Limpar'}
            </button>
            <button className="btn2 !py-1.5 !px-2.5 !text-xs" onClick={onExit}>Sair</button>
          </div>
        </div>
        {pages[pg]}
      </main>

      <nav
        className="md:hidden fixed bottom-0 inset-x-0 bg-card border-t border-line flex justify-around pt-2 z-40"
        style={{ paddingBottom: 'calc(env(safe-area-inset-bottom,0px) + 8px)' }}
      >
        {NAV.map(([k, l, i]) => (
          <button
            key={k}
            onClick={() => setPg(k)}
            aria-label={l}
            className={'p-2 rounded-xl ' + (pg === k ? 'text-sage bg-soft' : 'opacity-60')}
          >
            <I n={i} s={22} />
          </button>
        ))}
      </nav>

      {m && <Modal key={m.it.id} title={CFG[m.k].t} fields={CFG[m.k].f} init={m.it} onSave={save} onClose={() => setM(null)} />}
      {bk && <Backup D={D} updateData={updateData} onClose={() => setBk(false)} />}
    </div>
  );
}

function App() {
  const [coupleId, setCoupleId] = useState(getCoupleIdFromUrl);
  const [initialData, setInitialData] = useState(null);

  const handleEnter = (id, data) => {
    setCoupleIdInUrl(id);
    setInitialData(data);
    setCoupleId(id);
  };

  const handleExit = () => {
    setCoupleIdInUrl('');
    setInitialData(null);
    setCoupleId('');
  };

  if (!coupleId) {
    return <Welcome onEnter={handleEnter} />;
  }

  return <Planner coupleId={coupleId} initialData={initialData} onExit={handleExit} />;
}

ReactDOM.createRoot(document.getElementById('root')).render(<App />);