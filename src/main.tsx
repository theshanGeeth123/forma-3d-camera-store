import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Routes, Route, Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import {
  ArrowUpRight,
  ChevronDown,
  Heart,
  Menu,
  Moon,
  Search,
  ShoppingBag,
  Sun,
  UserRound,
} from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import Lenis from 'lenis'
import { Home, Showroom } from './Home'
import { byId, categories, kinds, family } from './catalog'
import { ProductDetail, Shop, Wishlist, Comparison, Categories, Results, Inspect } from './Products'
import { Booking, Contact, Gallery, Studio, About, Lightbox } from './Services'
import { Account, Bag, Checkout } from './Commerce'
import { useShop, open, close } from './store'
import { Modal, Icon, Empty } from './ui'
import '@fontsource-variable/inter/index.css'
import 'lenis/dist/lenis.css'
import './style.css'

const links = [
  ['Shop', '/shop'],
  ['3D Showroom', '/showroom'],
  ['Gallery', '/gallery'],
  ['Studio', '/studio'],
  ['About', '/about'],
]
const extra = [
  ['All categories', '/categories'],
  ['Compare', '/compare'],
  ['Studio booking', '/booking'],
  ['Contact', '/contact'],
  ['Wishlist', '/wishlist'],
  ['Shopping bag', '/cart'],
  ['My account', '/account'],
]
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
function Logo() {
  return (
    <Link className="logo" to="/" aria-label="Forma home">
      <svg viewBox="0 0 37 32" aria-hidden="true">
        <path d="M1 1H36L30.3 9H1ZM1 12.1H28.2L22.6 20H1ZM1 23H16L10.5 31H1Z" />
      </svg>
      FORMA
    </Link>
  )
}
function Header() {
  const dark = useShop((s) => s.dark),
    toggle = useShop((s) => s.toggle),
    saved = useShop((s) => s.saved),
    lines = useShop((s) => s.lines),
    count = lines.reduce((s, l) => s + l.qty, 0)
  const [drop, show] = useState(false),
    menu = useRef<HTMLElement>(null),
    { pathname } = useLocation()
  useEffect(() => {
    show(false)
  }, [pathname])
  useEffect(() => {
    if (!drop) return
    const dismiss = (e: Event) => {
      if (!menu.current?.contains(e.target as Node)) show(false)
    }
    function escape(e: KeyboardEvent) {
      if (e.key === 'Escape') show(false)
    }
    document.addEventListener('pointerdown', dismiss)
    document.addEventListener('focusin', dismiss)
    window.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('pointerdown', dismiss)
      document.removeEventListener('focusin', dismiss)
      window.removeEventListener('keydown', escape)
    }
  }, [drop])
  return (
    <header ref={menu}>
      <div className="nav-inner">
        <Logo />
        <nav aria-label="Main">
          {links.map(([title, url], i) =>
            i === 0 ? (
              <button
                className={drop || pathname === '/shop' ? 'active' : ''}
                key={url}
                aria-expanded={drop}
                onClick={() => show(!drop)}
              >
                {title}
                <ChevronDown size={14} />
              </button>
            ) : (
              <NavLink key={url} to={url}>
                {title}
              </NavLink>
            ),
          )}
        </nav>
        <div className="nav-actions" onClick={() => show(false)}>
          <Icon label="Search" onClick={() => open('search')}>
            <Search />
          </Icon>
          <Link aria-label="Wishlist" className="icon wish-link" to="/wishlist">
            <Heart />
            {!!saved.length && <i />}
          </Link>
          <Link aria-label="My account" className="icon account-link" to="/account">
            <UserRound />
          </Link>
          <Icon className="bag" label={'Shopping bag, ' + count + ' items'} onClick={() => open('bag')}>
            <ShoppingBag />
            {count > 0 && <b key={count}>{count}</b>}
          </Icon>
          <i />
          <Icon
            className="theme"
            label={dark ? 'Switch to light theme' : 'Switch to dark theme'}
            onClick={toggle}
          >
            {dark ? <Sun key="sun" /> : <Moon key="moon" />}
          </Icon>
          <Icon label="Open navigation" className="mobile" onClick={() => open('menu')}>
            <Menu />
          </Icon>
        </div>
      </div>
      {drop && (
        <div className="mega" onClick={() => show(false)}>
          <div className="wrap">
            {kinds.map((name, i) => (
              <div key={name}>
                <Link to={'/shop?type=' + i}>{name}</Link>
                {categories.map(
                  (cat, j) =>
                    family(j) === i && (
                      <Link key={cat} to={'/shop?cat=' + j}>
                        {cat}
                      </Link>
                    ),
                )}
              </div>
            ))}
            <div>
              <Link to="/shop">Shop all ↗</Link>
              <Link to="/categories">All categories</Link>
              <Link to="/compare">Compare</Link>
            </div>
          </div>
        </div>
      )}
      <div className="scroll-meter" />
    </header>
  )
}
function Find() {
  const [q, set] = useState(''),
    navigate = useNavigate()
  const go = () => {
    close()
    navigate('/shop?q=' + encodeURIComponent(q))
  }
  return (
    <Modal kind="search-modal" title="Search equipment">
      <div className="search-line">
        <Search />
        <input
          type="search"
          autoFocus
          value={q}
          aria-label="Search equipment"
          placeholder="Try a camera, lens or specification"
          onKeyDown={(e) => {
            if (e.key === 'Enter') go()
          }}
          onChange={(e) => set(e.target.value)}
        />
      </div>
      <Results query={q} go={go} />
    </Modal>
  )
}
function Overlays() {
  const overlay = useShop((s) => s.overlay),
    focus = useShop((s) => s.focus),
    note = useShop((s) => s.note)
  return (
    <>
      {overlay === 'menu' && (
        <Modal kind="drawer" title="Explore Forma">
          <div className="mobile-links">
            {[...links, ...extra].map(([name, url]) => (
              <Link to={url} onClick={close} key={url}>
                {name}
                <ArrowUpRight />
              </Link>
            ))}
          </div>
        </Modal>
      )}
      {overlay === 'search' && <Find />}
      {(overlay === 'model' || overlay === 'quick') && <Inspect id={focus} model={overlay === 'model'} />}
      {overlay === 'photo' && <Lightbox id={focus} />}
      {overlay === 'bag' && <Bag drawer />}
      <AnimatePresence>
        {note && (
          <motion.div
            className="toast"
            role="status"
            key={note}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduced.matches ? 0 : 0.2 }}
          >
            {note}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
function Footer() {
  return (
    <footer>
      <div className="wrap">
        <div className="footer-top">
          <div>
            <Logo />
            <p>Camera systems & photography studio</p>
          </div>
          {[
            ['Equipment', [...links.slice(0, 2), extra[0], extra[1]]],
            ['Studio', [links[2], links[3], extra[2], links[4], extra[3]]],
            ['Personal', extra.slice(4)],
          ].map(([label, group]) => (
            <div key={label as string}>
              <strong>{label as string}</strong>
              {(group as string[][]).map(([name, url]) => (
                <Link key={url} to={url}>
                  {name}
                </Link>
              ))}
            </div>
          ))}
        </div>
        <div className="between fine">
          <span>© 2026 Forma · Portfolio concept · USD</span>
          <Link to="/about">Photo credits & demo information ↗</Link>
        </div>
      </div>
    </footer>
  )
}
const routes: [string, string, React.ReactNode][] = [
  ['/', 'Cameras & Studio', <Home />],
  ['/shop', 'Shop equipment', <Shop />],
  ['/categories', 'Categories', <Categories />],
  ['/product/:id', 'Product', <ProductDetail />],
  ['/showroom', '3D showroom', <Showroom />],
  ['/compare', 'Comparison', <Comparison />],
  ['/gallery', 'Photography gallery', <Gallery />],
  ['/studio', 'Studio services', <Studio />],
  ['/booking', 'Book a session', <Booking />],
  ['/about', 'About us', <About />],
  ['/contact', 'Contact us', <Contact />],
  ['/wishlist', 'Wishlist', <Wishlist />],
  ['/cart', 'Shopping bag', <Bag />],
  ['/checkout', 'Checkout', <Checkout />],
  ['/account', 'Customer account', <Account />],
  [
    '*',
    'Page not found',
    <main>
      <Empty title="Page not found" body="Try browsing the collection." />
    </main>,
  ],
]
function App() {
  const { pathname } = useLocation()
  const lenis = useRef<Lenis | null>(null)
  useLayoutEffect(() => {
    close()
    document.title =
      (pathname.startsWith('/product/')
        ? byId[pathname.split('/')[2]]?.name
        : routes.find(([path]) => pathname === path)?.[1] || 'Page not found') + ' — Forma'
    if (lenis.current) {
      lenis.current.resize()
      lenis.current.scrollTo(0, { immediate: true, force: true })
    } else window.scrollTo(0, 0)
    const meta = document.querySelector('meta[name="description"]')
    if (meta)
      meta.setAttribute(
        'content',
        pathname.startsWith('/product/')
          ? byId[pathname.split('/')[2]]?.description || 'Forma cameras and equipment'
          : document.title +
              ' | Explore the F system in 3D, compare photographic equipment and book the Forma daylight studio.',
      )
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add('seen')
            io.unobserve(e.target)
          }
        }),
      { rootMargin: '85px' },
    )
    document.querySelectorAll('.reveal').forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [pathname])
  useEffect(() => {
    const scroller = reduced.matches
      ? null
      : new Lenis({
          autoRaf: true,
          lerp: 0.145,
          smoothWheel: true,
          prevent: (node) => !!node.closest?.('dialog,select,textarea,[data-lenis-prevent]'),
        })
    lenis.current = scroller
    const indicator = document.querySelector<HTMLElement>('.scroll-meter')!
    function scroll() {
      indicator.style.transform =
        'scaleX(' + scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight) + ')'
    }
    function jump(e: Event) {
      const y = (e as CustomEvent).detail
      if (scroller) scroller.scrollTo(y, { duration: 1.2 })
      else window.scrollTo(0, y)
    }
    function magnet(e: PointerEvent) {
      if (reduced.matches || e.pointerType !== 'mouse' || !(e.target instanceof Element)) return
      const el = e.target.closest<HTMLElement>('.primary')
      if (!el) return
      const box = el.getBoundingClientRect()
      el.style.translate =
        (e.clientX - box.x - box.width * 0.5) * 0.05 +
        'px ' +
        (e.clientY - box.y - box.height * 0.5) * 0.09 +
        'px'
    }
    const reset = (e: PointerEvent) => {
      if (e.target instanceof Element) {
        const el = e.target.closest<HTMLElement>('.primary')
        if (el) el.style.translate = ''
      }
    }
    window.addEventListener('scroll', scroll)
    window.addEventListener('forma-scroll', jump)
    document.addEventListener('pointermove', magnet)
    document.addEventListener('pointerout', reset)
    return () => {
      scroller?.destroy()
      window.removeEventListener('scroll', scroll)
      window.removeEventListener('forma-scroll', jump)
      document.removeEventListener('pointermove', magnet)
      document.removeEventListener('pointerout', reset)
    }
  }, [])
  return (
    <>
      <a className="skip-link" href="#content">
        Skip to content
      </a>
      <Header />
      <div key={pathname} id="content" className="route">
        <Routes>
          {routes.map(([path, , el]) => (
            <Route path={path} key={path} element={el} />
          ))}
        </Routes>
      </div>
      <Footer />
      <Overlays />
    </>
  )
}
createRoot(document.getElementById('root')!).render(
  <BrowserRouter>
    <App />
  </BrowserRouter>,
)
