import { I18nProvider, useI18n } from './lib/i18n';
import { RouterProvider, useRouter, matchPath } from './lib/router';
import { StoreProvider, useStore } from './lib/store';
import { Shell, ToastProvider } from './components/Layout';
import { Loading, Empty, Button } from './components/ui';
import Today from './pages/Today';
import Rentals from './pages/Rentals';
import RentalForm from './pages/RentalForm';
import RentalDetail from './pages/RentalDetail';
import Cars from './pages/Cars';
import CarDetail from './pages/CarDetail';
import Customers from './pages/Customers';
import CustomerDetail from './pages/CustomerDetail';
import Stats from './pages/Stats';
import Settings from './pages/Settings';
import Contract from './pages/Contract';

const ROUTES = [
    ['/', () => <Today />],
    ['/rentals', () => <Rentals />],
    ['/rentals/new', () => <RentalForm />],
    ['/rentals/:id/edit', (p) => <RentalForm id={p.id} />],
    ['/rentals/:id', (p) => <RentalDetail id={p.id} />],
    ['/cars', () => <Cars />],
    ['/cars/:id', (p) => <CarDetail id={p.id} />],
    ['/customers', () => <Customers />],
    ['/customers/:id', (p) => <CustomerDetail id={p.id} />],
    ['/stats', () => <Stats />],
    ['/settings', () => <Settings />],
];

const Screen = () => {
    const { path } = useRouter();
    const { loading, error, refresh } = useStore();
    const { t } = useI18n();

    const contract = matchPath('/contract/:id', path);
    if (contract) return loading ? <Loading /> : <Contract id={contract.id} />;

    let page = null;
    for (const [pattern, render] of ROUTES) {
        const params = matchPath(pattern, path);
        if (params) { page = render(params); break; }
    }
    return (
        <Shell>
            {loading ? <Loading />
                : error ? <Empty><p>{t('app.offline')}</p><Button variant="primary" onClick={refresh}>{t('act.retry')}</Button></Empty>
                    : page || <Empty>{t('app.notFound')}</Empty>}
        </Shell>
    );
};

export default function App() {
    return (
        <I18nProvider>
            <RouterProvider>
                <StoreProvider>
                    <ToastProvider>
                        <Screen />
                    </ToastProvider>
                </StoreProvider>
            </RouterProvider>
        </I18nProvider>
    );
}
