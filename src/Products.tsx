import { useState, useRef } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import {
  ArrowRight,
  ArrowUpRight,
  Box,
  Eye,
  Plus,
  Search,
  ShoppingBag,
  SlidersHorizontal,
  Star,
  X,
} from 'lucide-react'
import {
  byId,
  categories,
  kinds,
  products,
  family,
  finishes,
  money,
  imageOf,
  gallery,
  genres,
  preview,
  unitPrice,
  type Config,
  type Product,
} from './catalog'
import {
  Chosen,
  Compare,
  Empty,
  Finish,
  Heading,
  Icon,
  Modal,
  PageTitle,
  Quantity,
  Status,
  useConfig,
} from './ui'
import { open, useShop } from './store'
import { Viewer } from './Viewer'

export function Add({ cfg, n = 1, icon = false }: { cfg: Config; n?: number; icon?: boolean }) {
  const add = useShop((s) => s.add)
  const run = () => add(cfg, n)
  return icon ? (
    <Icon className="card-add" label={'Add ' + byId[cfg.id].name + ' to bag'} onClick={run}>
      <Plus />
    </Icon>
  ) : (
    <button className="btn primary" onClick={run}>
      <ShoppingBag />
      Add to bag
    </button>
  )
}
export function Card({ id }: { id: string }) {
  const p = byId[id],
    cfg = useConfig(id)
  return (
    <article className="card">
      <div className="tile">
        <Link to={'/product/' + id} tabIndex={-1} aria-label={p.name}>
          <img src={preview(id)} loading="lazy" alt={p.name} />
        </Link>
        <Chosen id={id} />
        <div className="card-tools">
          <button onClick={() => open('model', id)}>
            <Box />
            View in 3D
          </button>
          <button onClick={() => open('quick', id)}>
            <Eye />
            Quick view
          </button>
        </div>
      </div>
      <div className="card-name">
        <div>
          <small>{categories[p.cat]}</small>
          <h3>
            <Link to={'/product/' + id}>{p.name}</Link>
          </h3>
        </div>
        <strong>{money(unitPrice(cfg))}</strong>
      </div>
      <p className="key-spec">
        {cfg.lens !== p.defaultLens
          ? byId[cfg.lens].name + ' kit'
          : Object.values(p.specs).slice(0, 2).join(' · ')}
      </p>
      <Status p={p} />
      <div className="between card-buy">
        <Finish cfg={cfg} compact />
        <Add cfg={cfg} icon />
      </div>
    </article>
  )
}
export function Grid({ ids, mini = false }: { ids: string[]; mini?: boolean }) {
  return (
    <div className={'cards' + (mini ? ' mini' : '')}>
      {ids.map((id) => (
        <Card key={id} id={id} />
      ))}
    </div>
  )
}
export function LensSelect({ cfg }: { cfg: Config }) {
  const change = useShop((s) => s.change)
  if (!cfg.lens) return null
  return (
    <label>
      Lens
      <select value={cfg.lens} onChange={(e) => change({ ...cfg, lens: e.target.value })}>
        {products
          .filter((q) => family(q.cat) === 1)
          .map((q) => (
            <option key={q.id} value={q.id}>
              {q.name}
              {q.id === byId[cfg.id].defaultLens ? ' · Standard kit' : ''}
            </option>
          ))}
      </select>
    </label>
  )
}
export function Purchase({ id, quick = false }: { id: string; quick?: boolean }) {
  const cfg = useConfig(id),
    p = byId[id],
    [n, setN] = useState(1),
    navigate = useNavigate()
  return (
    <div className="purchase">
      <div className="between">
        <div className="eyebrow">{categories[p.cat]}</div>
        <Chosen id={id} />
      </div>
      <h1>{p.name}</h1>
      <div className="between">
        <div className="price">{money(n * unitPrice(cfg))}</div>
        <Status p={p} />
      </div>
      <p>{p.description}</p>
      <Finish cfg={cfg} />
      <LensSelect cfg={cfg} />
      <div className="row add-row">
        <Quantity n={n} max={p.stock} change={setN} />
        <Add cfg={cfg} n={n} />
      </div>
      {quick ? (
        <Link className="btn outline" to={'/product/' + id}>
          View full details
          <ArrowUpRight />
        </Link>
      ) : (
        <button
          className="btn outline"
          onClick={() => navigate('/checkout', { state: { direct: { ...cfg, qty: n } } })}
        >
          Buy now
        </button>
      )}
      <Compare id={id} />
    </div>
  )
}
export function Inspect({ id, model }: { id: string; model: boolean }) {
  const cfg = useConfig(id)
  return (
    <Modal
      kind={model ? 'fullscreen' : 'quick'}
      title={model ? byId[id].name + ' · 3D inspection' : 'Quick view'}
    >
      {model ? (
        <Viewer cfg={cfg} full />
      ) : (
        <div className="product-grid">
          <Viewer cfg={cfg} />
          <Purchase id={id} quick />
        </div>
      )}
    </Modal>
  )
}
export function Photos({ items }: { items: typeof gallery }) {
  return (
    <div className="photos">
      {items.map((pic) => (
        <button className="photo" key={pic.id} onClick={() => open('photo', pic.id)}>
          <img loading="lazy" alt={pic.description} src={imageOf(pic.id)} />
          <div className="between">
            <span>{pic.title}</span>
            <small>{pic.genre}</small>
          </div>
        </button>
      ))}
    </div>
  )
}
export function ProductDetail() {
  const { id = '' } = useParams()
  if (!products.some((p) => p.id === id))
    return <Empty title="Product not found" body="Browse our current collection." />
  return <ProductView key={id} id={id} />
}
function ProductView({ id }: { id: string }) {
  const cfg = useConfig(id),
    p = byId[id],
    g = genres[p.genre]
  const related = products
    .filter((q) => q !== p)
    .sort(
      (a, b) =>
        Number(b.cat === p.cat) * 10 -
        Number(a.cat === p.cat) * 10 +
        Number(family(b.cat) === family(p.cat)) -
        Number(family(a.cat) === family(p.cat)),
    )
  return (
    <main className="wrap page">
      <div className="crumb">
        <Link to="/shop">Shop</Link> / <Link to={'/shop?cat=' + p.cat}>{categories[p.cat]}</Link> / {p.name}
      </div>
      <div className="product-grid">
        <Viewer cfg={cfg} />
        <Purchase id={id} />
      </div>
      <div className="detail-info section">
        <div>
          <h2>Technical specifications</h2>
          <dl>
            {Object.entries({
              ...p.specs,
              ...(cfg.lens ? { 'Selected lens': byId[cfg.lens].name } : {}),
            }).map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div>
          <h2>Customer reviews</h2>
          <div className="rating">
            <Star fill="currentColor" />
            {p.rating.toFixed(1)} / 5
          </div>
          <blockquote>“{p.review}”</blockquote>
          <small>{['Noah S.', 'Lina C.', 'Leah T.', 'Samuel R.'][p.cat % 4]} · Illustrative review</small>
          <details>
            <summary>Delivery & collection</summary>
            <p>
              Standard shipping is included. Choose studio collection at checkout to pick up your kit in
              person. This portfolio store processes demonstration orders only.
            </p>
          </details>
        </div>
      </div>
      <section className="section">
        <Heading
          title={g + ' studies'}
          subtitle="Sample photography"
          link="/gallery"
          label="Full gallery"
        />
        <Photos items={gallery.filter((x) => x.genre === g)} />
        <p className="fine">Editorial examples for inspiration. Open an image for photographer credits.</p>
      </section>
      <section className="section">
        <Heading title="You may also like" />
        <Grid ids={related.slice(0, 4).map((q) => q.id)} />
      </section>
    </main>
  )
}
export function Departments({ all = false }: { all?: boolean }) {
  return (
    <div className={'departments' + (all ? ' all-dept' : '')}>
      {(all ? categories : kinds).map((name, i) => {
        const list = products.filter((p) => (all ? p.cat : family(p.cat)) === i)
        const id = all ? list[0].id : ['n2', '85', 'glide', 'beam', 'mic'][i]
        return (
          <Link key={name} to={'/shop?' + (all ? 'cat' : 'type') + '=' + i}>
            <img src={preview(id)} loading="lazy" alt="" />
            <div className="between">
              <strong>{name}</strong>
              <ArrowUpRight />
            </div>
            <small>
              {list.length} {list.length === 1 ? 'product' : 'products'}
            </small>
          </Link>
        )
      })}
    </div>
  )
}
export function Categories() {
  return (
    <main className="wrap page">
      <PageTitle title="Shop by category" tag="The Forma system" />
      <Departments all />
    </main>
  )
}
export function Results({ query, go }: { query: string; go: () => void }) {
  const items = products.filter((p) => match(p, query)).slice(0, 5)
  return (
    <>
      <div className="result-list">
        {items.map((p) => (
          <Link key={p.id} to={'/product/' + p.id}>
            <img src={preview(p.id)} alt="" />
            <span>
              {p.name}
              <small>{categories[p.cat]}</small>
            </span>
            {money(p.price)}
          </Link>
        ))}
      </div>
      {items.length ? (
        <button className="btn" onClick={go}>
          Shop all results <ArrowRight />
        </button>
      ) : (
        <p>No matches. Try “portrait”, “zoom” or “X1”.</p>
      )}
    </>
  )
}
function match(p: Product, q: string) {
  const index = [
    p.name,
    p.id,
    p.description,
    categories[p.cat],
    kinds[family(p.cat)],
    ...Object.values(p.specs),
  ]
    .join(' ')
    .toLowerCase()
  return q
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .every((word) => index.includes(word))
}
export function Shop() {
  const [sp, set] = useSearchParams()
  const latest = useRef(sp)
  const observed = useRef(sp)
  if (observed.current !== sp) {
    latest.current = sp
    observed.current = sp
  }
  const type = sp.get('type'),
    cat = sp.get('cat'),
    q = sp.get('q') || '',
    sort = sp.get('sort') || '',
    finish = sp.get('finish'),
    max = sp.get('max')
  const [drawer, show] = useState(false)
  const update = (key: string, v: string) => {
    const next = new URLSearchParams(latest.current)
    if (key === 'cat') next.delete('type')
    if (key === 'type') next.delete('cat')
    if (v === '') next.delete(key)
    else next.set(key, v)
    latest.current = next
    set(next, { replace: true, preventScrollReset: true })
  }
  const selected = useShop((s) => s.choices)
  const currentPrice = (p: Product) => (selected[p.id] ? unitPrice(selected[p.id]) : p.price)
  const list = products.filter(
    (p) =>
      (cat === null || p.cat === +cat) &&
      (type === null || family(p.cat) === +type) &&
      match(p, q) &&
      (finish === null || p.colors.includes(+finish)) &&
      (!max || currentPrice(p) <= +max) &&
      (!sp.has('high') || p.rating >= 4.8),
  )
  const order: Record<string, (a: Product, b: Product) => number> = {
    price: (a, b) => currentPrice(a) - currentPrice(b),
    desc: (a, b) => currentPrice(b) - currentPrice(a),
    rating: (a, b) => b.rating - a.rating,
    name: (a, b) => a.name.localeCompare(b.name),
  }
  if (order[sort]) list.sort(order[sort])
  const filters = (
    <div className="filter-fields">
      <label>
        Category
        <select value={cat ?? ''} onChange={(e) => update('cat', e.target.value)}>
          <option value="">All categories</option>
          {categories.map((c, i) => (
            <option value={i} key={c}>
              {c}
            </option>
          ))}
        </select>
      </label>
      <label>
        Finish
        <select value={finish ?? ''} onChange={(e) => update('finish', e.target.value)}>
          <option value="">All finishes</option>
          {finishes.map(([c], i) => (
            <option value={i} key={c}>
              {c}
            </option>
          ))}
        </select>
      </label>
      <label>
        Price
        <select value={max || ''} onChange={(e) => update('max', e.target.value)}>
          <option value="">Any price</option>
          {[200, 500, 1000, 2000, 4000, 5000].map((n) => (
            <option value={n} key={n}>
              Up to {money(n)}
            </option>
          ))}
        </select>
      </label>
      <label className="checkbox">
        <input
          type="checkbox"
          checked={sp.has('high')}
          onChange={(e) => update('high', e.target.checked ? '1' : '')}
        />
        4.8 stars and up
      </label>
      <button
        className="text"
        onClick={() => {
          latest.current = new URLSearchParams()
          set({})
        }}
      >
        Clear filters
        <X />
      </button>
    </div>
  )
  return (
    <main className="wrap page">
      <PageTitle tag="Equipment" title={cat === null ? 'Shop all' : categories[+cat] || 'Shop all'} />
      <div className="tabs">
        {['All products', ...kinds].map((t, i) => (
          <button
            key={t}
            aria-pressed={i ? type === String(i - 1) : type === null && cat === null}
            onClick={() => update('type', i ? String(i - 1) : '')}
          >
            {t}
          </button>
        ))}
      </div>
      <div className="shop-bar">
        <div className="search-line">
          <Search />
          <input
            aria-label="Search products"
            type="search"
            placeholder="Search products"
            value={q}
            onChange={(e) => update('q', e.target.value)}
          />
        </div>
        <button className="text" onClick={() => show(true)}>
          <SlidersHorizontal />
          Filters{(finish || max || sp.has('high') || cat) && ' •'}
        </button>
        <select aria-label="Sort products" value={sort} onChange={(e) => update('sort', e.target.value)}>
          <option value="">Featured</option>
          <option value="price">Price, low to high</option>
          <option value="desc">Price, high to low</option>
          <option value="rating">Top rated</option>
          <option value="name">Name, A–Z</option>
        </select>
      </div>
      <div className="between fine">
        <span>
          {list.length} of {products.length} products
        </span>
        <Link to="/compare">Compare products ↗</Link>
      </div>
      {drawer && (
        <Modal kind="drawer" title="Filter products" dismiss={() => show(false)}>
          {filters}
          <button className="btn" onClick={() => show(false)}>
            Show {list.length} products
          </button>
        </Modal>
      )}
      {list.length ? (
        <Grid ids={list.map((p) => p.id)} />
      ) : (
        <div className="empty">
          <h2>No products found</h2>
          <p>Try another category, price or finish.</p>
          <button className="btn" onClick={() => set({})}>
            Reset search & filters
          </button>
        </div>
      )}
    </main>
  )
}
export function Wishlist() {
  const saved = useShop((s) => s.saved)
  return (
    <main className="wrap page">
      <PageTitle tag="Personal collection" title="Wishlist" />
      {saved.length ? (
        <Grid ids={saved} />
      ) : (
        <Empty title="Save a piece of kit" body="Tap the heart on a product to keep it here." />
      )}
    </main>
  )
}
export function Comparison() {
  const ids = useShop((s) => s.compare),
    versus = useShop((s) => s.versus)
  const list = ids.map((id) => byId[id]),
    names = new Set(list.flatMap((p) => Object.keys(p.specs)))
  return (
    <main className="wrap page">
      <PageTitle tag="Side by side" title="Compare products" />
      <label className="chooser">
        Add up to three products
        <select disabled={ids.length >= 3} value="" onChange={(e) => versus(e.target.value)}>
          <option value="" disabled>
            Select equipment
          </option>
          {products
            .filter((p) => !ids.includes(p.id))
            .map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
        </select>
      </label>
      {ids.length ? (
        <div className="compare-table" data-lenis-prevent-horizontal="">
          <table>
            <thead>
              <tr>
                <th>Standard kits</th>
                {list.map((p) => (
                  <th key={p.id}>
                    <Icon label={'Remove ' + p.name} onClick={() => versus(p.id)}>
                      <X />
                    </Icon>
                    <Link to={'/product/' + p.id}>
                      <img alt="" src={preview(p.id)} />
                      {p.name} ↗
                    </Link>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {['Price', 'Rating', 'Category', ...names].map((name) => (
                <tr key={name}>
                  <th>{name}</th>
                  {list.map((p) => (
                    <td key={p.id}>
                      {name === 'Price'
                        ? money(p.price)
                        : name === 'Rating'
                          ? p.rating.toFixed(1) + ' / 5'
                          : name === 'Category'
                            ? categories[p.cat]
                            : p.specs[name] || '—'}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <Empty
          title="Start with a camera"
          body="Choose products above, or compare the featured mirrorless cameras."
          link="/shop?type=0"
          action="See cameras"
        />
      )}
    </main>
  )
}
