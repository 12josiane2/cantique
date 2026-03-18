// ============================================================
// Cantiques App — React Application (Babel JSX, CDN)
// ============================================================
const { useState, useEffect, useRef, useCallback, useMemo } = React;

// ─── Helpers ─────────────────────────────────────────────────
const FAVORITES_KEY = 'cantiques_favorites';

function getFavorites() {
  try { return JSON.parse(localStorage.getItem(FAVORITES_KEY)) || []; }
  catch { return []; }
}
function saveFavorites(favs) {
  localStorage.setItem(FAVORITES_KEY, JSON.stringify(favs));
}

function normalize(str) {
  return (str || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

// ─── Icons ───────────────────────────────────────────────────
const Icon = ({ name, className = '' }) => (
  <i className={`fa-solid fa-${name} ${className}`}></i>
);
const IconR = ({ name, className = '' }) => (
  <i className={`fa-regular fa-${name} ${className}`}></i>
);

// ─── Audio Player ───────────────────────────────────────────
function AudioPlayer({ src }) {
  const audioRef = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const [loaded, setLoaded] = useState(false);

  const togglePlay = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (!loaded) {
      audio.src = src;
      audio.load();
      setLoaded(true);
    }
    if (audio.paused) {
      audio.play().then(() => setPlaying(true)).catch(console.error);
    } else {
      audio.pause();
      setPlaying(false);
    }
  };

  const onTimeUpdate = () => {
    const audio = audioRef.current;
    if (audio && audio.duration) {
      setProgress((audio.currentTime / audio.duration) * 100);
    }
  };

  const onLoadedMetadata = () => {
    setDuration(audioRef.current?.duration || 0);
  };

  const onEnded = () => { setPlaying(false); setProgress(0); };

  const seek = (e) => {
    const audio = audioRef.current;
    if (!audio || !loaded) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = (e.clientX - rect.left) / rect.width;
    audio.currentTime = ratio * audio.duration;
  };

  const formatTime = (s) => {
    if (!s || isNaN(s)) return '0:00';
    const m = Math.floor(s / 60);
    const sec = Math.floor(s % 60);
    return `${m}:${sec.toString().padStart(2, '0')}`;
  };

  return (
    <div className="audio-player">
      <audio
        ref={audioRef}
        onTimeUpdate={onTimeUpdate}
        onLoadedMetadata={onLoadedMetadata}
        onEnded={onEnded}
      />
      <div className="audio-controls">
        <button onClick={togglePlay} className="play-btn" aria-label={playing ? 'Pause' : 'Lecture'}>
          <Icon name={playing ? 'pause' : 'play'} />
        </button>
        <div className="audio-progress-wrap">
          <div className="audio-progress-bar" onClick={seek} role="progressbar" aria-valuenow={progress}>
            <div className="audio-progress-fill" style={{ width: `${progress}%` }} />
            <div className="audio-thumb" style={{ left: `${progress}%` }} />
          </div>
          <div className="audio-time">
            <span>{formatTime(audioRef.current?.currentTime)}</span>
            <span>{formatTime(duration)}</span>
          </div>
        </div>
      </div>
      {!loaded && (
        <p className="audio-hint"><Icon name="info-circle" className="mr-1" />Appuyez sur play pour charger l'audio</p>
      )}
    </div>
  );
}

// ─── Search Bar ──────────────────────────────────────────────
function SearchBar({ query, onChange }) {
  const inputRef = useRef(null);
  return (
    <div className="search-bar">
      <Icon name="magnifying-glass" className="search-icon" />
      <input
        ref={inputRef}
        type="search"
        className="search-input"
        placeholder="Rechercher un cantique..."
        value={query}
        onChange={e => onChange(e.target.value)}
        aria-label="Rechercher un cantique"
      />
      {query && (
        <button className="search-clear" onClick={() => { onChange(''); inputRef.current?.focus(); }} aria-label="Effacer">
          <Icon name="xmark" />
        </button>
      )}
    </div>
  );
}

// ─── Cantique Card ───────────────────────────────────────────
function CantiqueCard({ cantique, isFavorite, onClick }) {
  const categoryColors = {
    'Louange': 'bg-gold-dim text-gold',
    'Adoration': 'bg-purple-dim text-purple-300',
    'Prière': 'bg-blue-dim text-blue-300',
    'Noël': 'bg-red-dim text-red-300',
    'Pâques': 'bg-green-dim text-green-300',
    'Psaume': 'bg-gray-dim text-gray-300',
  };
  const catClass = categoryColors[cantique.categorie] || 'bg-gray-dim text-gray-300';

  return (
    <button className="cantique-card" onClick={onClick} aria-label={`Ouvrir ${cantique.titre}`}>
      <div className="card-numero">{cantique.numero}</div>
      <div className="card-body">
        <h3 className="card-title">{cantique.titre}</h3>
        <div className="card-meta">
          <span className={`card-badge ${catClass}`}>{cantique.categorie}</span>
          {cantique.auteur && (
            <span className="card-author"><Icon name="user" className="mr-1 text-xs" />{cantique.auteur}</span>
          )}
        </div>
      </div>
      <div className="card-right">
        {cantique.audio && <Icon name="music" className="media-icon" title="Audio disponible" />}
        {cantique.portee && <Icon name="image" className="media-icon ml-1" title="Partition disponible" />}
        {isFavorite && <Icon name="heart" className="fav-icon ml-1" />}
        <Icon name="chevron-right" className="chevron-icon" />
      </div>
    </button>
  );
}

// ─── Cantique List ───────────────────────────────────────────
function CantiqueList({ cantiques, favorites, onSelect, emptyMessage }) {
  const favSet = useMemo(() => new Set(favorites), [favorites]);

  if (cantiques.length === 0) {
    return (
      <div className="empty-state">
        <Icon name="face-sad-tear" className="empty-icon" />
        <p>{emptyMessage || 'Aucun cantique trouvé.'}</p>
      </div>
    );
  }

  return (
    <div className="cantique-list">
      {cantiques.map(c => (
        <CantiqueCard
          key={c.id}
          cantique={c}
          isFavorite={favSet.has(c.id)}
          onClick={() => onSelect(c)}
        />
      ))}
    </div>
  );
}

// ─── Cantique Detail ─────────────────────────────────────────
function CantiqueDetail({ cantique, favorites, onToggleFavorite, onBack }) {
  const isFav = favorites.includes(cantique.id);
  const [imgError, setImgError] = useState(false);
  const [showSheet, setShowSheet] = useState(false);

  // Format paroles: detect REFRAIN and strophes
  const formatParoles = (text) => {
    if (!text) return null;
    const paragraphs = text.trim().split(/\n\n+/);
    return paragraphs.map((para, i) => {
      const isRefrain = para.startsWith('REFRAIN');
      return (
        <div key={i} className={isRefrain ? 'paroles-refrain' : 'paroles-strophe'}>
          {para.split('\n').map((line, j) => (
            <p key={j} className={j === 0 && isRefrain ? 'refrain-label' : ''}>{line || <br />}</p>
          ))}
        </div>
      );
    });
  };

  return (
    <div className="detail-view">
      {/* Header */}
      <div className="detail-header">
        <button className="back-btn" onClick={onBack} aria-label="Retour">
          <Icon name="arrow-left" />
        </button>
        <div className="detail-header-info">
          <span className="detail-numero">N° {cantique.numero}</span>
          <h1 className="detail-title">{cantique.titre}</h1>
        </div>
        <button
          className={`fav-btn ${isFav ? 'active' : ''}`}
          onClick={() => onToggleFavorite(cantique.id)}
          aria-label={isFav ? 'Retirer des favoris' : 'Ajouter aux favoris'}
        >
          {isFav ? <Icon name="heart" /> : <IconR name="heart" />}
        </button>
      </div>

      {/* Meta tags */}
      <div className="detail-meta">
        {cantique.categorie && (
          <span className="meta-tag"><Icon name="tag" className="mr-1" />{cantique.categorie}</span>
        )}
        {cantique.auteur && (
          <span className="meta-tag"><Icon name="user" className="mr-1" />{cantique.auteur}</span>
        )}
        {cantique.audio && (
          <span className="meta-tag media-tag"><Icon name="music" className="mr-1" />Audio</span>
        )}
        {cantique.portee && (
          <span className="meta-tag media-tag"><Icon name="file-image" className="mr-1" />Partition</span>
        )}
      </div>

      {/* Audio Player */}
      {cantique.audio && (
        <div className="detail-section">
          <h2 className="section-title"><Icon name="headphones" className="mr-2" />Écouter</h2>
          <AudioPlayer src={cantique.audio} />
        </div>
      )}

      {/* Partition / Sheet music */}
      {cantique.portee && (
        <div className="detail-section">
          <h2 className="section-title"><Icon name="file-image" className="mr-2" />Partition</h2>
          {showSheet ? (
            !imgError ? (
              <img
                src={cantique.portee}
                alt={`Partition de ${cantique.titre}`}
                className="sheet-img"
                onError={() => setImgError(true)}
              />
            ) : (
              <p className="sheet-error"><Icon name="triangle-exclamation" className="mr-1" />Impossible de charger la partition.</p>
            )
          ) : (
            <button className="show-sheet-btn" onClick={() => setShowSheet(true)}>
              <Icon name="eye" className="mr-2" />Afficher la partition
            </button>
          )}
        </div>
      )}

      {/* Paroles */}
      <div className="detail-section">
        <h2 className="section-title"><Icon name="align-left" className="mr-2" />Paroles</h2>
        <div className="paroles-container">
          {formatParoles(cantique.paroles)}
        </div>
      </div>

      {/* Bottom padding for nav */}
      <div className="bottom-spacer" />
    </div>
  );
}

// ─── Bottom Nav ──────────────────────────────────────────────
function BottomNav({ view, onNavigate, favCount }) {
  return (
    <nav className="bottom-nav" role="navigation" aria-label="Navigation principale">
      <button
        className={`nav-item ${view === 'list' ? 'active' : ''}`}
        onClick={() => onNavigate('list')}
        aria-current={view === 'list' ? 'page' : undefined}
      >
        <Icon name="music" className="nav-icon" />
        <span>Cantiques</span>
      </button>
      <button
        className={`nav-item ${view === 'favorites' ? 'active' : ''}`}
        onClick={() => onNavigate('favorites')}
        aria-current={view === 'favorites' ? 'page' : undefined}
      >
        <div className="nav-icon-wrap">
          <Icon name="heart" className="nav-icon" />
          {favCount > 0 && <span className="nav-badge">{favCount}</span>}
        </div>
        <span>Favoris</span>
      </button>
    </nav>
  );
}

// ─── Home View (List + Search) ───────────────────────────────
function HomeView({ cantiques, favorites, onSelect }) {
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    if (!query.trim()) return cantiques;
    const q = normalize(query);
    return cantiques.filter(c =>
      normalize(c.titre).includes(q) ||
      normalize(c.numero).includes(q) ||
      normalize(c.categorie).includes(q) ||
      normalize(c.auteur).includes(q) ||
      normalize(c.paroles).includes(q)
    );
  }, [cantiques, query]);

  return (
    <div className="view-container">
      <div className="view-header">
        <div className="app-brand">
          <Icon name="music" className="brand-icon" />
          <h1 className="brand-title">Cantiques</h1>
        </div>
        <p className="brand-subtitle">{cantiques.length} cantiques disponibles</p>
      </div>
      <div className="search-wrap">
        <SearchBar query={query} onChange={setQuery} />
      </div>
      {query && (
        <p className="result-count">
          {filtered.length} résultat{filtered.length !== 1 ? 's' : ''} pour &laquo;{query}&raquo;
        </p>
      )}
      <CantiqueList
        cantiques={filtered}
        favorites={favorites}
        onSelect={onSelect}
        emptyMessage="Aucun cantique trouvé pour cette recherche."
      />
      <div className="bottom-spacer" />
    </div>
  );
}

// ─── Favorites View ──────────────────────────────────────────
function FavoritesView({ cantiques, favorites, onSelect }) {
  const favCantiques = useMemo(
    () => cantiques.filter(c => favorites.includes(c.id)),
    [cantiques, favorites]
  );

  return (
    <div className="view-container">
      <div className="view-header">
        <div className="app-brand">
          <Icon name="heart" className="brand-icon fav-brand" />
          <h1 className="brand-title">Mes Favoris</h1>
        </div>
        <p className="brand-subtitle">
          {favCantiques.length > 0
            ? `${favCantiques.length} favori${favCantiques.length !== 1 ? 's' : ''}`
            : 'Aucun favori enregistré'}
        </p>
      </div>
      <CantiqueList
        cantiques={favCantiques}
        favorites={favorites}
        onSelect={onSelect}
        emptyMessage="Aucun favori. Ajoutez des cantiques depuis la liste principale."
      />
      <div className="bottom-spacer" />
    </div>
  );
}

// ─── Install Banner ──────────────────────────────────────────
function InstallBanner() {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const handler = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setVisible(true);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const install = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    setDeferredPrompt(null);
    setVisible(false);
  };

  if (!visible) return null;
  return (
    <div className="install-banner">
      <Icon name="mobile-screen" className="mr-2" />
      <span>Installer l'application sur votre appareil</span>
      <button onClick={install} className="install-btn">Installer</button>
      <button onClick={() => setVisible(false)} className="install-close" aria-label="Fermer">
        <Icon name="xmark" />
      </button>
    </div>
  );
}

// ─── Toast Notification ──────────────────────────────────────
function Toast({ message, type, onDone }) {
  useEffect(() => {
    const t = setTimeout(onDone, 2000);
    return () => clearTimeout(t);
  }, [onDone]);
  return (
    <div className={`toast toast-${type}`}>
      <Icon name={type === 'add' ? 'heart' : 'heart-crack'} className="mr-2" />
      {message}
    </div>
  );
}

// ─── Root App ─────────────────────────────────────────────────
function App() {
  const cantiques = window.CANTIQUES || [];
  const [view, setView] = useState('list');
  const [selectedCantique, setSelectedCantique] = useState(null);
  const [favorites, setFavorites] = useState(() => getFavorites());
  const [toast, setToast] = useState(null);
  const [prevView, setPrevView] = useState('list');

  // Persist favorites
  useEffect(() => {
    saveFavorites(favorites);
  }, [favorites]);

  const navigateTo = useCallback((v) => {
    setSelectedCantique(null);
    setView(v);
  }, []);

  const openDetail = useCallback((cantique) => {
    setPrevView(view);
    setSelectedCantique(cantique);
    setView('detail');
  }, [view]);

  const goBack = useCallback(() => {
    setSelectedCantique(null);
    setView(prevView);
  }, [prevView]);

  const toggleFavorite = useCallback((id) => {
    setFavorites(prev => {
      const isFav = prev.includes(id);
      const next = isFav ? prev.filter(f => f !== id) : [...prev, id];
      setToast({ message: isFav ? 'Retiré des favoris' : 'Ajouté aux favoris', type: isFav ? 'remove' : 'add' });
      return next;
    });
  }, []);

  const clearToast = useCallback(() => setToast(null), []);

  return (
    <div className="app-root">
      <InstallBanner />
      {toast && <Toast message={toast.message} type={toast.type} onDone={clearToast} />}

      <main className="app-main">
        {view === 'list' && (
          <HomeView cantiques={cantiques} favorites={favorites} onSelect={openDetail} />
        )}
        {view === 'favorites' && (
          <FavoritesView cantiques={cantiques} favorites={favorites} onSelect={openDetail} />
        )}
        {view === 'detail' && selectedCantique && (
          <CantiqueDetail
            cantique={selectedCantique}
            favorites={favorites}
            onToggleFavorite={toggleFavorite}
            onBack={goBack}
          />
        )}
      </main>

      {view !== 'detail' && (
        <BottomNav view={view} onNavigate={navigateTo} favCount={favorites.length} />
      )}
    </div>
  );
}

// ─── Mount ───────────────────────────────────────────────────
const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(<App />);
