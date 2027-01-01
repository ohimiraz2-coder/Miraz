// One viewer for certificates, posters and photos.
import { createContext, useCallback, useContext, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { certificate } from '~/lib/content.js';
import { usePlatform } from '~/lib/platform.jsx';
import { Icon } from './bits.jsx';

const Viewer = createContext(() => {});
export const useViewer = () => useContext(Viewer);

export const fromCertificate = c => ({ src: `media/certificates/${c.image}.webp`, ratio: c.ratio, title: c.title, line: [c.issuer, c.when].filter(Boolean).join(', ') });
export const fromPhoto = p => ({ src: `media/photos/${p.image}.webp`, ratio: p.ratio, title: p.caption, line: '', alt: p.alt });

export function ViewerProvider({ children }) {
  const { media } = usePlatform();
  const dialog = useRef(null);
  const [set, setSet] = useState(null);
  const open = useCallback((items, index = 0) => { flushSync(() => setSet({ items, index })); if (!dialog.current.open) dialog.current.showModal(); }, []);
  const close = useCallback(() => dialog.current?.close(), []);
  const move = useCallback(by => setSet(s => (s ? { ...s, index: (s.index + by + s.items.length) % s.items.length } : s)), []);
  const item = set?.items[set.index], many = (set?.items.length ?? 0) > 1;
  return (
    <Viewer.Provider value={open}>
      {children}
      <dialog
        ref={dialog} className="viewer" aria-label={item?.title ?? 'Picture'} onClose={() => setSet(null)}
        onClick={e => { if (e.target === e.currentTarget || e.target.classList.contains('viewer-space')) close(); }}
        onKeyDown={e => { if (!many) return; if (e.key === 'ArrowRight') move(1); if (e.key === 'ArrowLeft') move(-1); }}
      >
        {item && (
          <>
            <div className="viewer-space">
              <picture key={item.src}><source type="image/avif" srcSet={media(item.src.replace('.webp', '.avif'))} /><img src={media(item.src)} alt={item.alt ?? item.title} /></picture>
            </div>
            <div className="viewer-bar">
              <p><b>{item.title}</b>{item.line && <span>{item.line}</span>}</p>
              {many && <>
                <button type="button" className="round" onClick={() => move(-1)} aria-label="Previous"><Icon name="prev" /></button>
                <button type="button" className="round" onClick={() => move(1)} aria-label="Next"><Icon name="next" /></button>
              </>}
              <button type="button" className="round" onClick={close} aria-label="Close"><Icon name="close" /></button>
            </div>
          </>
        )}
      </dialog>
    </Viewer.Provider>
  );
}

export function CertificateButton({ id, children = 'See certificate' }) {
  const open = useViewer(), c = certificate(id);
  if (!c) return null;
  return <button type="button" className="textlink" onClick={() => open([fromCertificate(c)])}>{children}<span className="unseen">: {c.title}</span></button>;
}
