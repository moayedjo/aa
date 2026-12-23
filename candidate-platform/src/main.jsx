import './fonts.js';
import './styles.css';
import { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { isDemo, say, store } from './store/index.js';
import { Ctx } from './ui.jsx';
import Landing from './pages/Landing.jsx';
import Login, { NewPassword } from './pages/Login.jsx';
import Campaign from './pages/Campaign.jsx';
import Public from './pages/Public.jsx';
import Terms from './pages/Terms.jsx';
import Admin from './pages/Admin.jsx';

const go = h => { location.hash = h; };
const route = () => location.hash.match(/^#\/([\w/-]*)/)?.[1] ?? '';

function App() {
  const [full, setPath] = useState(route()), [path, slug] = full.split('/'), [user, setUser] = useState(), [settings, setSettings] = useState(null), [toast, setToast] = useState(''), [recover, setRecover] = useState(false);
  const refresh = async () => { const u = await store.session(); setUser(u); return u; };
  const tell = m => setToast(m), fail = e => { console.error(e); setToast(say(e)); };
  useEffect(() => {
    const f = () => { setPath(route()); scrollTo(0, 0); }; addEventListener('hashchange', f);
    refresh().catch(e => { fail(e); setUser(null); }); store.settings().then(setSettings).catch(fail);
    store.onRecovery?.(() => setRecover(true));
    return () => removeEventListener('hashchange', f);
  }, []);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(''), 5000); return () => clearTimeout(t); }, [toast]);
  const app = useMemo(() => ({
    user, settings, setSettings, demo: isDemo, tell, fail, go, refresh,
    signOut: async () => { await store.signOut(); await refresh(); go('/'); },
  }), [user, settings]);
  let page = null;
  if (recover) page = <NewPassword done={() => { setRecover(false); go('/campaign'); }} />;
  else if (user === undefined || !settings) page = <p className="in sec" role="status">جارٍ التحميل…</p>;
  else if (path === 'c' || path === 'support') page = <Public key={full} slug={slug} frame={path === 'support'} />;
  else if (path === 'terms' || path === 'privacy') page = <Terms privacy={path === 'privacy'} />;
  else if (path === '') page = <Landing />;
  else if (!user || path === 'login') page = <Login />;
  else if (path === 'admin') page = user.admin ? <Admin /> : <Campaign />;
  else page = user.admin && isDemo ? <Admin /> : <Campaign />;
  return <Ctx.Provider value={app}>{page}{toast && <div className="toast" role="status">{toast}</div>}</Ctx.Provider>;
}
createRoot(document.getElementById('root')).render(<App />);
