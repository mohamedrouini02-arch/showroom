import { createContext, useContext, useEffect, useState } from 'react';

// A small history-API router: the app has a handful of routes and no nesting.
const RouterContext = createContext(null);

const readLocation = () => ({
    path: window.location.pathname || '/',
    query: new URLSearchParams(window.location.search),
});

export const RouterProvider = ({ children }) => {
    const [location, setLocation] = useState(readLocation);

    useEffect(() => {
        const onPop = () => setLocation(readLocation());
        window.addEventListener('popstate', onPop);
        return () => window.removeEventListener('popstate', onPop);
    }, []);

    const navigate = (to, { replace = false } = {}) => {
        if (to === -1) { window.history.back(); return; }
        if (replace) window.history.replaceState(null, '', to);
        else window.history.pushState(null, '', to);
        setLocation(readLocation());
        window.scrollTo(0, 0);
    };

    return <RouterContext.Provider value={{ ...location, navigate }}>{children}</RouterContext.Provider>;
};

export const useRouter = () => useContext(RouterContext);

// Match "/rentals/:id" against "/rentals/abc" → { id: 'abc' }
export const matchPath = (pattern, path) => {
    const p = pattern.split('/').filter(Boolean);
    const s = path.split('/').filter(Boolean);
    if (p.length !== s.length) return null;
    const params = {};
    for (let i = 0; i < p.length; i++) {
        if (p[i].startsWith(':')) params[p[i].slice(1)] = decodeURIComponent(s[i]);
        else if (p[i] !== s[i]) return null;
    }
    return params;
};

export const Link = ({ to, children, className, ...rest }) => {
    const { navigate } = useRouter();
    const onClick = (e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
        e.preventDefault();
        navigate(to);
    };
    return <a href={to} onClick={onClick} className={className} {...rest}>{children}</a>;
};
