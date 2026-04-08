import logo from './assets/Single-Logo-white.png'
import { useEffect, useMemo, useState } from 'react'

const API_KEY = import.meta.env.VITE_TMDB_API_KEY
const BASE_URL = 'https://api.themoviedb.org/3'
const IMAGE_BASE = 'https://image.tmdb.org/t/p/w500'

const featuredFallback = [
  {
    id: 1,
    title: 'Dune: Part Two',
    media_type: 'movie',
    vote_average: 8.3,
    release_date: '2024-03-01',
    overview:
      'Paul Atreides unites with the Fremen while seeking revenge against those who destroyed his family.',
    poster_path: null,
  },
  {
    id: 2,
    title: 'Blade Runner 2049',
    media_type: 'movie',
    vote_average: 7.6,
    release_date: '2017-10-06',
    overview:
      'A young blade runner discovers a secret that could plunge what remains of society into chaos.',
    poster_path: null,
  },
]

function App() {
  const [view, setView] = useState('discover')
  const [query, setQuery] = useState('')
  const [searchTerm, setSearchTerm] = useState('')
  const [results, setResults] = useState([])
  const [featured, setFeatured] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const [watchlist, setWatchlist] = useState(() => {
    const saved = localStorage.getItem('cue_watchlist')
    return saved ? JSON.parse(saved) : []
  })

  const [watched, setWatched] = useState(() => {
    const saved = localStorage.getItem('cue_watched')
    return saved ? JSON.parse(saved) : []
  })

  useEffect(() => {
    fetchTrending()
  }, [])

  useEffect(() => {
    localStorage.setItem('cue_watchlist', JSON.stringify(watchlist))
  }, [watchlist])

  useEffect(() => {
    localStorage.setItem('cue_watched', JSON.stringify(watched))
  }, [watched])

  useEffect(() => {
    if (!searchTerm.trim()) {
      setResults([])
      return
    }

    searchTitles(searchTerm)
  }, [searchTerm])

  async function fetchTrending() {
    if (!API_KEY) {
      setFeatured(featuredFallback)
      return
    }

    try {
      const res = await fetch(`${BASE_URL}/trending/all/day?api_key=${API_KEY}`)
      if (!res.ok) throw new Error('Could not load featured titles.')

      const data = await res.json()
      setFeatured((data.results || []).slice(0, 8))
    } catch {
      setFeatured(featuredFallback)
    }
  }

  async function searchTitles(term) {
    if (!API_KEY) {
      setError('Missing TMDB API key. Add VITE_TMDB_API_KEY in your .env file.')
      return
    }

    try {
      setLoading(true)
      setError('')

      const res = await fetch(
        `${BASE_URL}/search/multi?api_key=${API_KEY}&query=${encodeURIComponent(term)}`
      )

      if (!res.ok) throw new Error('Search failed.')

      const data = await res.json()

      const filtered = (data.results || []).filter(
        (item) => item.media_type === 'movie' || item.media_type === 'tv'
      )

      setResults(filtered)
    } catch {
      setError('Something went wrong while searching. Try again.')
      setResults([])
    } finally {
      setLoading(false)
    }
  }

  function handleSubmit(e) {
    e.preventDefault()
    setView('search')
    setSearchTerm(query)
  }

  function addToWatchlist(item) {
    const exists = watchlist.some(
      (movie) => movie.id === item.id && movie.media_type === item.media_type
    )

    if (!exists) {
      setWatchlist([...watchlist, item])
    }
  }

  function addToWatched(item) {
    const exists = watched.some(
      (movie) => movie.id === item.id && movie.media_type === item.media_type
    )

    if (!exists) {
      setWatched([...watched, item])
    }
  }

  function removeFromWatchlist(id, mediaType) {
    setWatchlist(
      watchlist.filter(
        (movie) => !(movie.id === id && movie.media_type === mediaType)
      )
    )
  }

  function removeFromWatched(id, mediaType) {
    setWatched(
      watched.filter(
        (movie) => !(movie.id === id && movie.media_type === mediaType)
      )
    )
  }

  const displayItems = useMemo(() => {
    return view === 'discover' ? featured : results
  }, [view, featured, results])

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <img src={logo} alt="The Cue logo" className="logo" />
        </div>

        <nav className="nav">
          <button
            className={view === 'discover' ? 'nav-link active' : 'nav-link'}
            onClick={() => setView('discover')}
          >
            Discover
          </button>

          <button
            className={view === 'search' ? 'nav-link active' : 'nav-link'}
            onClick={() => setView('search')}
          >
            Search
          </button>

          <button
            className={view === 'profile' ? 'nav-link active' : 'nav-link'}
            onClick={() => setView('profile')}
          >
            Profile
          </button>
        </nav>
      </header>

      <main className="page">
        {view !== 'profile' ? (
          <>
            <section className="hero">
              <p className="eyebrow">Curated for the cinematic eye</p>
              <h1>
                Find your next <span>obsession.</span>
              </h1>
              <p className="hero-copy">
                A mobile-first movie and TV discovery experience inspired by The Cue.
              </p>

              <form className="search-form" onSubmit={handleSubmit}>
                <input
                  type="text"
                  placeholder="Search movies or TV shows..."
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
                <button type="submit">Search</button>
              </form>
            </section>

            {error && <p className="message error">{error}</p>}
            {loading && <p className="message">Loading titles...</p>}

            <section className="section-heading">
              <div>
                <p className="eyebrow">
                  {view === 'discover' ? 'Trending now' : 'Search results'}
                </p>
                <h2>
                  {view === 'discover' ? 'Discover' : `Results for "${searchTerm}"`}
                </h2>
              </div>
            </section>

            <section className="cards-grid">
              {displayItems.length > 0 ? (
                displayItems.map((item) => (
                  <TitleCard
                    key={`${item.media_type}-${item.id}`}
                    item={item}
                    onAddToWatchlist={addToWatchlist}
                    onAddToWatched={addToWatched}
                  />
                ))
              ) : (
                !loading && (
                  <div className="empty-state">
                    <h3>No titles yet</h3>
                    <p>Try searching for a film or series to populate the page.</p>
                  </div>
                )
              )}
            </section>
          </>
        ) : (
          <section className="profile-page">
            <div className="profile-header">
              <p className="eyebrow">Your cinematic profile</p>
              <h2>Profile</h2>
              <p className="hero-copy">
                Track what you want to watch and what you have already watched.
              </p>
            </div>

            <div className="profile-section">
              <h3>Watchlist</h3>
              <div className="cards-grid">
                {watchlist.length > 0 ? (
                  watchlist.map((item) => (
                    <SavedCard
                      key={`watchlist-${item.media_type}-${item.id}`}
                      item={item}
                      onRemove={removeFromWatchlist}
                    />
                  ))
                ) : (
                  <div className="empty-state">
                    <p>No saved titles in your watchlist yet.</p>
                  </div>
                )}
              </div>
            </div>

            <div className="profile-section">
              <h3>Watched</h3>
              <div className="cards-grid">
                {watched.length > 0 ? (
                  watched.map((item) => (
                    <SavedCard
                      key={`watched-${item.media_type}-${item.id}`}
                      item={item}
                      onRemove={removeFromWatched}
                    />
                  ))
                ) : (
                  <div className="empty-state">
                    <p>No watched titles yet.</p>
                  </div>
                )}
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
  )
}

function TitleCard({ item, onAddToWatchlist, onAddToWatched }) {
  const title = item.title || item.name || 'Untitled'
  const year = (item.release_date || item.first_air_date || '').slice(0, 4) || 'N/A'
  const rating = item.vote_average ? item.vote_average.toFixed(1) : 'N/A'
  const image = item.poster_path ? `${IMAGE_BASE}${item.poster_path}` : null

  return (
    <article className="card">
      {image ? (
        <img
          src={image}
          alt={`${title} poster`}
          className="card-image"
          onError={(e) => {
            e.currentTarget.style.display = 'none'
            e.currentTarget.nextSibling.style.display = 'flex'
          }}
        />
      ) : null}

      <div
        className="card-image fallback-poster"
        style={{ display: image ? 'none' : 'flex' }}
      >
        <span>{title}</span>
      </div>

      <div className="card-content">
        <div className="meta-row">
          <span className="badge">⭐ {rating}</span>
          <span className="subtle">{year}</span>
        </div>

        <h3>{title}</h3>
        <p className="subtle type">{item.media_type === 'tv' ? 'TV Show' : 'Movie'}</p>
        <p className="overview">
          {item.overview
            ? item.overview.slice(0, 130) + (item.overview.length > 130 ? '...' : '')
            : 'No description available.'}
        </p>

        <div className="card-actions">
          <button onClick={() => onAddToWatchlist(item)} className="secondary-btn">
            + Watchlist
          </button>
          <button onClick={() => onAddToWatched(item)} className="primary-btn">
            ✓ Watched
          </button>
        </div>
      </div>
    </article>
  )
}

function SavedCard({ item, onRemove }) {
  const title = item.title || item.name || 'Untitled'
  const year = (item.release_date || item.first_air_date || '').slice(0, 4) || 'N/A'
  const image = item.poster_path ? `${IMAGE_BASE}${item.poster_path}` : null

  return (
    <article className="card">
      {image ? (
        <img
          src={image}
          alt={`${title} poster`}
          className="card-image"
          onError={(e) => {
            e.currentTarget.style.display = 'none'
            e.currentTarget.nextSibling.style.display = 'flex'
          }}
        />
      ) : null}

      <div
        className="card-image fallback-poster"
        style={{ display: image ? 'none' : 'flex' }}
      >
        <span>{title}</span>
      </div>

      <div className="card-content">
        <h3>{title}</h3>
        <p className="subtle type">{year}</p>

        <div className="card-actions">
          <button
            onClick={() => onRemove(item.id, item.media_type)}
            className="secondary-btn"
          >
            Remove
          </button>
        </div>
      </div>
    </article>
  )
}

export default App

