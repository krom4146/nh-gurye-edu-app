import React from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { Home, ChevronLeft } from 'lucide-react';
import HomeSky from './HomeSky';
import PWAInstallPrompt from './PWAInstallPrompt';
import { useIsNight } from '../lib/dayNight';

const Layout = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const isHome = location.pathname === '/';
    const night = useIsNight();

    return (
        <div className={`app-container flex flex-col min-h-screen bg-gray-50 max-w-md mx-auto shadow-lg ${isHome && night ? 'home-night' : ''}`}>
            {isHome && <HomeSky night={night} />}

            {/* Header */}
            <header className={`h-16 px-4 flex items-center justify-between text-gray-900 ${isHome ? '' : 'bg-white border-b border-gray-100'}`}>
                <div className="flex items-center">
                    {!isHome && (
                        <button onClick={() => navigate(-1)} aria-label="뒤로" className="grid place-items-center w-11 h-11 -ml-3 rounded-full hover:bg-gray-900/5">
                            <ChevronLeft size={24} />
                        </button>
                    )}
                    <div className="flex items-center gap-2 cursor-pointer" onClick={() => navigate('/')}>
                        <img src="/logo.png" alt="" className="h-6" />
                        <h1 className="text-lg font-bold">
                            농협구례교육원
                        </h1>
                    </div>
                </div>
                <button onClick={() => navigate('/')} aria-label="홈으로" className="grid place-items-center w-11 h-11 -mr-2.5 rounded-full hover:bg-gray-900/5">
                    <Home size={22} strokeWidth={1.75} />
                </button>
            </header>

            {/* Main Content */}
            <main className={`flex-1 px-4 pt-4 ${isHome ? '' : 'pb-20'}`}>
                <Outlet />
            </main>

            {/* Footer (Optional) */}
            <footer className={`p-4 text-center text-xs ${isHome ? 'home-footer' : 'text-gray-500'}`}>
                농협구례교육원
                <span className="block mt-0.5 text-[0.6875rem]">기획·제작 유승훈</span>
            </footer>

            <PWAInstallPrompt />
        </div>
    );
};


export default Layout;
