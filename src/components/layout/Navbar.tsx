"use client";
import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
    Home, Grid, Heart, ShoppingCart, User, UtensilsCrossed,
    Menu, X, Briefcase, LogIn, LogOut, Package, Sun, Moon, Info
} from 'lucide-react';
import { useSelector, useDispatch } from 'react-redux';
import { RootState } from '@/store/store';
import { logout } from '@/store/slices/authSlice';
import { useStoreSettings } from '@/hooks/useStoreSettings';
import { useTranslation } from '@/hooks/useTranslation';
import { CART_COUNT_BADGE_CLASS, HEADER_ACTION_BASE_CLASS } from '@/components/layout/headerStyles';
import MarwanHeader from '@/components/layout/MarwanHeader';

const headerActionClassName = `${HEADER_ACTION_BASE_CLASS} border-gray-200 bg-white text-primary hover:border-gray-400 hover:bg-gray-50 hover:text-black`;

function parseAvailablePrice(value: unknown): boolean {
    if (value === undefined || value === null) return true;
    if (typeof value === 'string') {
        const normalized = value.trim().toLowerCase();
        return normalized !== 'false' && normalized !== '0' && normalized !== '';
    }
    return Boolean(value);
}

type HeaderThemeStyle = React.CSSProperties & {
    '--store-header-bg': string;
    '--store-header-surface': string;
    '--store-header-text': string;
    '--store-header-muted': string;
    '--store-header-border': string;
    '--store-header-primary': string;
    '--store-header-primary-on': string;
};

export default function Navbar() {
    const pathname = usePathname();
    const router = useRouter();
    const dispatch = useDispatch();
    const [isSidebarOpen, setSidebarOpen] = useState(false);
    const [mounted, setMounted] = useState(false);

    const { settings, storeName, logoUrl, colors, templateSlug, themeMode, toggleTheme, language, toggleLanguage } = useStoreSettings();
    const { t } = useTranslation();

    const token = useSelector((state: RootState) => state.auth.token);
    const user = useSelector((state: RootState) => state.auth.user);
    const cartCount = useSelector((state: RootState) => state.cart.items.length);
    const isDarkMode = themeMode === 'dark';
    const activePrimary = isDarkMode ? colors.primaryDark || colors.primary : colors.primary;
    const activeSecondary = isDarkMode ? colors.secondaryDark || colors.secondary : colors.secondary;
    const activeBackground = isDarkMode ? colors.backgroundDark || colors.background : colors.background;
    const activeTextPrimary = isDarkMode ? colors.textPrimaryDark || colors.textPrimary : colors.textPrimary;
    const activeTextSecondary = isDarkMode ? colors.textSecondaryDark || colors.textSecondary : colors.textSecondary;
    const headerThemeStyle: HeaderThemeStyle = {
        '--store-header-bg': isDarkMode
            ? `color-mix(in srgb, ${activeBackground || '#111827'} 86%, white 14%)`
            : activeSecondary || activeBackground || '#ffffff',
        '--store-header-surface': isDarkMode
            ? activeBackground || '#111827'
            : `color-mix(in srgb, ${activeBackground || '#ffffff'} 92%, ${activeTextPrimary || '#111827'} 8%)`,
        '--store-header-text': activeTextPrimary || '#111827',
        '--store-header-muted': activeTextSecondary || '#6b7280',
        '--store-header-border': isDarkMode
            ? 'color-mix(in srgb, white 18%, transparent)'
            : `color-mix(in srgb, ${activeTextPrimary || '#111827'} 14%, transparent)`,
        '--store-header-primary': activePrimary || '#1a1a1a',
        '--store-header-primary-on': activeSecondary || '#ffffff',
    };

    // التأكد من تحميل المكون على الكلاينت لحل مشكلة الـ Hydration و null data
    useEffect(() => {
        setMounted(true);
    }, []);

    const isLoggedIn = !!token;

    const isActive = (path: string) => {
        if (path === '/') return pathname === '/';
        return pathname?.startsWith(path);
    };

    const headerLinks = settings.ecommerceData?.[0]?.header?.links || [];
    const linkConfig: Record<string, { name: string; href: string; icon: any }> = {
        home: { name: t.nav.home, href: '/', icon: Home },
        about: { name: t.nav.about, href: '/about', icon: Info },
        category: { name: t.nav.categories, href: '/categories', icon: Grid },
        categories: { name: t.nav.categories, href: '/categories', icon: Grid },
        menu: { name: t.nav.menu, href: '/menu', icon: UtensilsCrossed },
        products: { name: t.nav.products, href: '/products', icon: ShoppingCart },
        product: { name: t.nav.products, href: '/products', icon: ShoppingCart },
        brands: { name: t.nav.brands, href: '/brands', icon: Briefcase },
        brand: { name: t.nav.brands, href: '/brands', icon: Briefcase },
        'track-order': { name: t.nav.trackOrder, href: '/order-tracking', icon: Package },
        'order-tracking': { name: t.nav.trackOrder, href: '/order-tracking', icon: Package },
    };
    const fallbackLinks = ['home', 'category', 'menu', 'brands', 'track-order'];
    const navLinks = (headerLinks.length ? headerLinks : fallbackLinks)
        .map((link) => {
            const normalizedLink = link.toLowerCase().trim();
            return linkConfig[normalizedLink as keyof typeof linkConfig] || {
                name: normalizedLink.replace(/-/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase()),
                href: `/${normalizedLink.replace(/\s+/g, '-')}`,
                icon: Grid,
            };
        });
    if (!navLinks.some((link) => link.href === '/menu')) {
        navLinks.push(linkConfig.menu);
    }

    const handleLogout = () => {
        dispatch(logout());
        setSidebarOpen(false);
        router.push('/login');
    };

    const authRoutes = ["/login", "/signup"];
    const showPrice = parseAvailablePrice(
        settings.avaliablePrice
            ?? settings.availablePrice
            ?? settings.ecommerceData?.[0]?.avaliablePrice
            ?? settings.ecommerceData?.[0]?.availablePrice
    );
    if (!showPrice) return null;
    if (authRoutes.includes(pathname) || pathname === '/menu') return null;
    const hasHomePageHeader = templateSlug === 'marwan' || templateSlug === 'example';
    if (hasHomePageHeader && pathname === '/') return null;
    if (templateSlug === 'marwan') return <MarwanHeader />;

    // منع الرندر غير المتوافق مع السيرفر حتى يكتمل التحميل
    if (!mounted) return <nav style={headerThemeStyle} className="store-themed-chrome h-20 border-b border-gray-100" />;

    return (
        <>
            {/* --- 1. Top Navbar (Desktop & Mobile) --- */}
            <nav style={headerThemeStyle} className="store-themed-chrome sticky top-0 w-full z-50 bg-white/80 backdrop-blur-md border-b border-gray-100 px-3 sm:px-6 h-16 sm:h-20 flex items-center justify-between gap-2">
                <Link href="/" className="flex items-center gap-2 min-w-0 shrink">
                    {logoUrl ? (
                        <img
                            src={logoUrl}
                            alt={storeName || 'Store'}
                            className="h-8 sm:h-10 max-w-[120px] sm:max-w-[160px] md:max-w-[200px] object-contain"
                        />
                    ) : (
                        <span className="text-lg sm:text-2xl font-black tracking-tighter text-primary truncate max-w-[140px] sm:max-w-none">
                            {storeName || 'STORE'}<span className="text-secondary">.</span>
                        </span>
                    )}
                </Link>

                {/* Desktop Links */}
                <div className="hidden lg:flex items-center gap-8 text-sm font-semibold">
                    {navLinks.map((link) => (
                        <Link
                            key={link.href}
                            href={link.href}
                            className={`${isActive(link.href) ? 'text-primary' : 'text-gray-600'} hover:text-primary transition relative group`}
                        >
                            {link.name}
                            <span className={`absolute -bottom-1 left-0 h-0.5 bg-primary transition-all ${isActive(link.href) ? 'w-full' : 'w-0 group-hover:w-full'}`} />
                        </Link>
                    ))}
                </div>

                <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
                    <button
                        type="button"
                        onClick={toggleLanguage}
                        aria-label={language === 'ar' ? t.sections.switchToEnglish : t.sections.switchToArabic}
                        title={language === 'ar' ? t.sections.english : t.sections.arabic}
                        className={`${headerActionClassName} text-xs font-black`}
                    >
                        {language.toUpperCase()}
                    </button>
                    <button
                        type="button"
                        onClick={toggleTheme}
                        aria-label={themeMode === 'dark' ? t.sections.switchToLightMode : t.sections.switchToDarkMode}
                        aria-pressed={themeMode === 'dark'}
                        title={themeMode === 'dark' ? t.sections.lightMode : t.sections.darkMode}
                        className={headerActionClassName}
                    >
                        {themeMode === 'dark' ? (
                            <Sun size={18} className="transition-transform duration-300 rotate-0" />
                        ) : (
                            <Moon size={18} className="transition-transform duration-300 rotate-[-18deg]" />
                        )}
                    </button>
                    {/* Icons (Desktop/Tablet) */}
                    <div className="flex items-center gap-1">
                        {isLoggedIn && (
                            <Link href="/favourite" className="p-2 text-gray-500 hover:text-red-500 transition-colors hidden md:block">
                                <Heart size={20} />
                            </Link>
                        )}
                        <Link href="/cart" aria-label={`${t.nav.cart}${cartCount > 0 ? ` (${cartCount})` : ''}`} className={headerActionClassName}>
                            <ShoppingCart size={20} />
                            {cartCount > 0 && (
                                <span className={CART_COUNT_BADGE_CLASS}>
                                    {cartCount}
                                </span>
                            )}
                        </Link>
                    </div>

                    {/* Auth Buttons (Desktop) */}
                    <div className="hidden md:flex items-center gap-3 ml-2">
                        {!isLoggedIn ? (
                            <>
                                <Link href="/login" className="inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold text-primary transition hover:bg-gray-50">
                                    <LogIn size={17} aria-hidden="true" />
                                    {t.nav.login}
                                </Link>
                                <Link href="/signup" className="px-5 py-2.5 text-sm font-bold bg-primary text-[var(--store-header-primary-on)] rounded-xl hover:shadow-lg transition">{t.nav.register}</Link>
                            </>
                        ) : (
                            <div className="flex items-center gap-3">
                                <Link href="/profile" className="flex items-center gap-2 group">
                                    <div className="w-10 h-10 flex items-center justify-center bg-primary/10 rounded-full text-primary font-bold border border-primary/20 group-hover:bg-primary group-hover:text-white transition-all overflow-hidden">
                                        {user?.imagePath ? (
                                            <img src={user.imagePath} alt={user.name} className="w-full h-full object-cover" />
                                        ) : (
                                            user?.name?.charAt(0).toUpperCase() || <User size={18} />
                                        )}
                                    </div>
                                    <span className="text-sm font-bold text-gray-700 hidden lg:block uppercase tracking-tight">
                                        {user?.name}
                                    </span>
                                </Link>
                                <button onClick={handleLogout} className="p-2.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all">
                                    <LogOut size={20} />
                                </button>
                            </div>
                        )}
                    </div>

                    <button className="lg:hidden p-2 text-gray-900 bg-gray-50 rounded-lg" onClick={() => setSidebarOpen(true)}>
                        <Menu size={24} />
                    </button>
                </div>
            </nav>

            {/* --- 2. Mobile Bottom Navigation (PWA Style) --- */}
            <div style={headerThemeStyle} className="store-themed-chrome lg:hidden fixed bottom-0 left-0 w-full border-t border-gray-100 px-2 sm:px-4 py-2.5 z-50 flex justify-around items-center shadow-[0_-4px_20px_rgba(0,0,0,0.05)]">
                <Link href="/" className={`flex flex-col items-center gap-1 min-w-0 transition-colors ${isActive('/') ? 'text-primary' : 'text-gray-400'}`}>
                    <Home size={20} />
                    <span className="text-[10px] font-bold truncate max-w-[60px]">{t.nav.home}</span>
                </Link>
                <Link href="/categories" className={`flex flex-col items-center gap-1 min-w-0 transition-colors ${isActive('/categories') ? 'text-primary' : 'text-gray-400'}`}>
                    <Grid size={20} />
                    <span className="text-[10px] font-bold truncate max-w-[60px]">{t.nav.categories}</span>
                </Link>
                <Link href="/menu" className={`flex flex-col items-center gap-1 min-w-0 transition-colors ${isActive('/menu') ? 'text-primary' : 'text-gray-400'}`}>
                    <UtensilsCrossed size={20} />
                    <span className="text-[10px] font-bold truncate max-w-[60px]">{t.nav.menu}</span>
                </Link>
                <Link href="/cart" className={`relative flex flex-col items-center gap-1 min-w-0 transition-colors ${isActive('/cart') || isActive('/checkout') ? 'text-primary' : 'text-gray-400'}`}>
                    <ShoppingCart size={20} />
                    <span className="text-[10px] font-bold truncate max-w-[60px]">{t.nav.cart}</span>
                    {cartCount > 0 && (
                        <span className={CART_COUNT_BADGE_CLASS}>
                            {cartCount}
                        </span>
                    )}
                </Link>
                {isLoggedIn && (
                    <Link href="/favourite" className={`flex flex-col items-center gap-1 min-w-0 transition-colors ${isActive('/favourite') ? 'text-primary' : 'text-gray-400'}`}>
                        <Heart size={20} />
                        <span className="text-[10px] font-bold truncate max-w-[60px]">{t.nav.wishlist}</span>
                    </Link>
                )}
                <Link href={isLoggedIn ? "/profile" : "/login"} className={`flex flex-col items-center gap-1 min-w-0 transition-colors ${isActive('/profile') || isActive('/login') ? 'text-primary' : 'text-gray-400'}`}>
                    <User size={20} />
                    <span className="text-[10px] font-bold truncate max-w-[60px]">{isLoggedIn ? t.nav.profile : t.nav.account}</span>
                </Link>
            </div>

            {/* --- 3. Sidebar (Mobile/Tablet) --- */}
            <aside style={headerThemeStyle} className={`store-themed-chrome fixed top-0 left-0 h-full w-72 max-w-[85vw] z-[60] shadow-2xl transform transition-transform duration-500 lg:hidden overflow-y-auto ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
                <div className="p-6 sm:p-8 flex flex-col min-h-full">
                    <div className="flex justify-between items-center mb-10">
                        {logoUrl ? (
                            <img src={logoUrl} alt={storeName || 'Store'} className="h-8 max-w-[140px] object-contain" />
                        ) : (
                            <span className="font-black text-2xl tracking-tighter text-primary">
                                {storeName || 'STORE'}<span className="text-secondary">.</span>
                            </span>
                        )}
                        <button onClick={() => setSidebarOpen(false)} className="p-2 bg-gray-50 rounded-full"><X size={20} /></button>
                    </div>

                    <div className="flex flex-col gap-6">
                        {navLinks.map((link) => (
                            <Link key={link.href} href={link.href} onClick={() => setSidebarOpen(false)} className={`flex items-center gap-4 text-lg font-bold transition group ${isActive(link.href) ? 'text-primary' : 'text-gray-700 hover:text-primary'}`}>
                                <div className={`p-2 rounded-xl transition-colors ${isActive(link.href) ? 'bg-primary/10' : 'bg-gray-50 group-hover:bg-primary/10'}`}>
                                    <link.icon size={20} className={`${isActive(link.href) ? 'text-primary' : 'text-gray-400 group-hover:text-primary'}`} />
                                </div>
                                {link.name}
                            </Link>
                        ))}
                    </div>

                    <div className="mt-auto pt-10 border-t border-gray-100">
                        {!isLoggedIn ? (
                            <div className="flex flex-col gap-3">
                                <Link href="/login" onClick={() => setSidebarOpen(false)} className="w-full py-4 text-center font-bold border border-gray-200 rounded-2xl flex items-center justify-center gap-2 hover:bg-gray-50 transition">
                                    <LogIn size={18} /> {t.nav.login}
                                </Link>
                                <Link href="/signup" onClick={() => setSidebarOpen(false)} className="w-full py-4 text-center font-bold bg-primary text-[var(--store-header-primary-on)] rounded-2xl">{t.auth.signUpButton}</Link>
                            </div>
                        ) : (
                            <div className="space-y-3">
                                <div className="flex items-center gap-3 p-4 bg-gray-50 rounded-2xl border border-gray-100">
                                    <div className="w-12 h-12 bg-primary rounded-xl flex items-center justify-center text-white font-black text-xl italic shadow-md overflow-hidden">
                                        {user?.imagePath ? (
                                            <img src={user.imagePath} alt={user.name} className="w-full h-full object-cover" />
                                        ) : (
                                            user?.name?.charAt(0).toUpperCase()
                                        )}
                                    </div>
                                    <div className="overflow-hidden">
                                        <p className="font-black text-sm text-gray-900 truncate uppercase">{user?.name}</p>
                                        <p className="text-xs text-gray-500 truncate">{user?.email}</p>
                                    </div>
                                </div>
                                <button onClick={handleLogout} className="w-full py-4 bg-red-50 text-red-600 rounded-2xl font-bold flex items-center justify-center gap-2">
                                    <LogOut size={18} /> {t.nav.logout}
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            </aside>

            {/* Overlay */}
            {isSidebarOpen && <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[55] lg:hidden" onClick={() => setSidebarOpen(false)} />}
        </>
    );
}