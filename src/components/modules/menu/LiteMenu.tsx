'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
    AlertCircle,
    Facebook,
    Instagram,
    LoaderCircle,
    MapPin,
    MessageCircle,
    ShoppingBag,
    UtensilsCrossed,
    X,
    Youtube,
} from 'lucide-react';
import { getLiteCategories, getLiteCategoryProducts, getLiteProduct } from '@/api/liteCatalog';
import type { LiteProduct } from '@/api/liteCatalog';
import type { ApiResponse, Banner } from '@/types/api';
import { useGet } from '@/hooks/useGet';
import { useTranslation } from '@/hooks/useTranslation';
import { useStoreSettings } from '@/hooks/useStoreSettings';

type FormatPrice = (value: number | string | undefined | null) => string;

/*
 * Colour notes
 * - Neutral colours are written as fixed hex values (ink #18181b, body #3f3f46,
 *   muted #71717a, line #e4e4e7, soft #f4f4f5, page #fafafa) so the store theme
 *   cannot recolour them. Only `primary` comes from the store theme.
 */

/**
 * `avaliablePrice` comes from /api/store/store-settings.
 * true -> show prices, false -> hide them. If the key is missing, prices are shown.
 */
function parseAvailablePrice(value: unknown): boolean {
    if (value === undefined || value === null) return true;
    if (typeof value === 'string') {
        const normalized = value.trim().toLowerCase();
        return normalized !== 'false' && normalized !== '0' && normalized !== '';
    }
    return Boolean(value);
}

export default function LiteMenu() {
    const { language, isRtl, formatPrice, getLocalized } = useTranslation();
    const { settings, storeName, logoUrl } = useStoreSettings();
    const [activeCategoryId, setActiveCategoryId] = useState('');
    const [selectedProductId, setSelectedProductId] = useState('');

    const { data: bannersData } = useGet<ApiResponse<Banner>>(['lite-menu-banners'], '/banner');
    const categoriesQuery = useQuery({
        queryKey: ['lite-menu-categories', language],
        queryFn: () => getLiteCategories(language),
    });
    const banners = bannersData?.data?.data ?? [];
    const heroBanner = banners.find((banner) =>
        banner.name.some((name) => /menu|cover|restaurant/i.test(name))
    ) ?? banners.find((banner) => banner.name.some((name) => /home/i.test(name))) ?? banners[0];
    const heroImage = heroBanner?.images?.[0];
    const ecommerceData = settings.ecommerceData?.[0];
    const displayLogo = ecommerceData?.header?.logo || logoUrl;
    const socialLinks = ecommerceData?.social_links;
    const socialItems = [
        { label: 'Instagram', href: socialLinks?.instagram, Icon: Instagram },
        { label: 'Facebook', href: socialLinks?.facebook, Icon: Facebook },
        { label: 'YouTube', href: socialLinks?.youtube, Icon: Youtube },
        { label: 'WhatsApp', href: socialLinks?.whatsapp, Icon: MessageCircle },
    ].filter((item): item is typeof item & { href: string } => Boolean(item.href));
    const branchHref = ecommerceData?.address
        ? `https://maps.google.com/?q=${encodeURIComponent(ecommerceData.address)}`
        : '/about';
    const isExternalBranchLink = branchHref.startsWith('http');

    // Price visibility, controlled by the backend.
    const showPrice = parseAvailablePrice(
        settings.avaliablePrice
            ?? settings.availablePrice
            ?? ecommerceData?.avaliablePrice
            ?? ecommerceData?.availablePrice
    );

    const categories = useMemo(() => categoriesQuery.data ?? [], [categoriesQuery.data]);
    const categoryId = categories.some((category) => category._id === activeCategoryId)
        ? activeCategoryId
        : categories[0]?._id || '';
    const activeCategory = categories.find((category) => category._id === categoryId);

    const productsQuery = useQuery({
        queryKey: ['lite-menu-products', categoryId, language],
        queryFn: () => getLiteCategoryProducts(categoryId, language),
        enabled: Boolean(categoryId),
    });
    const productQuery = useQuery({
        queryKey: ['lite-menu-product', selectedProductId, language],
        queryFn: () => getLiteProduct(selectedProductId, language),
        enabled: Boolean(selectedProductId),
    });
    const products = productsQuery.data ?? [];
    const selectedProduct = productQuery.data;

    // Close the dialog with Escape and lock page scroll while it is open
    useEffect(() => {
        if (!selectedProductId) return;
        const closeOnEscape = (event: KeyboardEvent) => {
            if (event.key === 'Escape') setSelectedProductId('');
        };
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        window.addEventListener('keydown', closeOnEscape);
        return () => {
            window.removeEventListener('keydown', closeOnEscape);
            document.body.style.overflow = previousOverflow;
        };
    }, [selectedProductId]);

    const loading = (label: string) => (
        <div className="flex min-h-48 flex-col items-center justify-center gap-3 text-sm text-[#71717a]" role="status">
            <LoaderCircle className="animate-spin text-primary" size={28} />
            <span>{label}</span>
        </div>
    );

    const errorState = (retry: () => void, label: string) => (
        <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-red-200 bg-red-50 p-8 text-center text-sm text-red-700" role="alert">
            <AlertCircle size={26} />
            <p>{label}</p>
            <button type="button" onClick={() => void retry()} className="rounded-full bg-white px-5 py-2 font-semibold shadow-sm transition hover:bg-red-100">
                {isRtl ? 'حاول مرة أخرى' : 'Try again'}
            </button>
        </div>
    );

    const productsSkeleton = (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3" aria-hidden="true">
            {Array.from({ length: 6 }).map((_, index) => (
                <div key={index} className="overflow-hidden rounded-2xl border border-[#e4e4e7] bg-white">
                    <div className="aspect-[4/3] animate-pulse bg-[#f4f4f5]" />
                    <div className="space-y-3 p-3 sm:p-4">
                        <div className="h-4 w-3/4 animate-pulse rounded bg-[#f4f4f5]" />
                        <div className="h-4 w-1/3 animate-pulse rounded bg-[#f4f4f5]" />
                    </div>
                </div>
            ))}
        </div>
    );

    return (
        <main className="store-themed-page min-h-screen bg-[#fafafa] pb-20">
            {/* Cover */}
            <section className="relative h-44 overflow-hidden bg-[#e4e4e7] sm:h-60">
                {heroImage ? (
                    <Image src={heroImage} alt="" fill priority unoptimized sizes="100vw" className="object-cover" />
                ) : (
                    <div className="absolute inset-0 bg-gradient-to-br from-primary to-secondary" />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-black/10 to-transparent" />
            </section>

            {/* Store card (sits on top of the cover; relative + z-10 keeps it above the image) */}
            <div className="relative z-10 mx-auto -mt-16 max-w-5xl px-4 sm:-mt-20 sm:px-8">
                <div className="rounded-2xl border border-[#e4e4e7] bg-white p-5 shadow-lg shadow-black/5 sm:p-6">
                    <div className="flex items-center gap-4 sm:gap-5">
                        {displayLogo && (
                            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl border border-[#e4e4e7] bg-white p-1.5 sm:h-20 sm:w-20">
                                <Image src={displayLogo} alt={storeName || ''} width={80} height={80} unoptimized className="max-h-full max-w-full object-contain" />
                            </div>
                        )}
                        <div className="min-w-0 flex-1">
                            <h1 className="truncate text-xl font-bold text-[#18181b] sm:text-2xl">
                                {storeName || (isRtl ? 'قائمتنا' : 'Our Menu')}
                            </h1>
                            {ecommerceData?.address && (
                                <p className="mt-1 flex items-center gap-1.5 text-sm text-[#71717a]">
                                    <MapPin size={14} className="shrink-0" />
                                    <span className="truncate">{ecommerceData.address}</span>
                                </p>
                            )}
                        </div>
                    </div>

                    <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-[#f4f4f5] pt-5">
                        {showPrice && (
                            <Link
                                href="/products"
                                className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-bold text-white transition hover:opacity-90 sm:flex-none"
                            >
                                <ShoppingBag size={17} />
                                {isRtl ? 'اطلب الآن' : 'Order now'}
                            </Link>
                        )}
                        {/* <a
                            href={branchHref}
                            target={isExternalBranchLink ? '_blank' : undefined}
                            rel={isExternalBranchLink ? 'noopener noreferrer' : undefined}
                            className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl border border-[#d4d4d8] bg-white px-5 text-sm font-bold text-[#18181b] transition hover:bg-[#f4f4f5] sm:flex-none"
                        >
                            <MapPin size={17} />
                            {isRtl ? 'عرض الفروع' : 'Find a branch'}
                        </a> */}

                        {socialItems.length > 0 && (
                            <div className="flex w-full items-center justify-center gap-2 pt-2 sm:ms-auto sm:w-auto sm:pt-0" aria-label={isRtl ? 'تابعنا' : 'Follow us'}>
                                {socialItems.map(({ label, href, Icon }) => (
                                    <a
                                        key={label}
                                        href={href}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        aria-label={label}
                                        className="flex h-10 w-10 items-center justify-center rounded-full border border-[#e4e4e7] bg-white text-[#52525b] transition hover:border-[#a1a1aa] hover:text-[#18181b]"
                                    >
                                        <Icon size={17} />
                                    </a>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Sticky category navigation */}
            <div className="sticky top-0 z-30 mt-6 border-b border-[#e4e4e7] bg-white/95 backdrop-blur">
                <div className="mx-auto max-w-5xl px-4 sm:px-8">
                    {categoriesQuery.isLoading ? (
                        <div className="flex gap-2 py-3" aria-hidden="true">
                            {Array.from({ length: 5 }).map((_, index) => (
                                <div key={index} className="h-10 w-24 shrink-0 animate-pulse rounded-full bg-[#f4f4f5]" />
                            ))}
                        </div>
                    ) : categories.length > 0 ? (
                        <nav
                            className="flex gap-2 overflow-x-auto py-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                            aria-label={isRtl ? 'التصنيفات' : 'Menu categories'}
                        >
                            {categories.map((category) => {
                                const isActive = category._id === categoryId;
                                return (
                                    <button
                                        key={category._id}
                                        type="button"
                                        onClick={() => setActiveCategoryId(category._id)}
                                        aria-pressed={isActive}
                                        className={`h-10 shrink-0 rounded-full border px-5 text-sm font-semibold transition ${
                                            isActive
                                                ? 'border-primary bg-primary text-white'
                                                : 'border-[#e4e4e7] bg-white text-[#3f3f46] hover:border-[#a1a1aa]'
                                        }`}
                                    >
                                        {getLocalized(category)}
                                    </button>
                                );
                            })}
                        </nav>
                    ) : (
                        <div className="h-3" />
                    )}
                </div>
            </div>

            {/* Menu items */}
            <div className="mx-auto max-w-5xl px-4 sm:px-8">
                {categoriesQuery.isError ? (
                    <div className="pt-8">
                        {errorState(() => { void categoriesQuery.refetch(); }, isRtl ? 'تعذر تحميل التصنيفات.' : 'Could not load categories.')}
                    </div>
                ) : !categoriesQuery.isLoading && categories.length === 0 ? (
                    <p className="mt-8 rounded-2xl border border-dashed border-[#d4d4d8] bg-white p-10 text-center text-[#71717a]">
                        {isRtl ? 'لا توجد تصنيفات متاحة حاليًا.' : 'No categories are available right now.'}
                    </p>
                ) : (
                    <section className="pt-6 sm:pt-8" aria-live="polite">
                        <div className="mb-5 flex items-center justify-between gap-4">
                            <h2 className="text-xl font-bold text-[#18181b] sm:text-2xl">
                                {activeCategory ? getLocalized(activeCategory) : (isRtl ? 'الأصناف' : 'Items')}
                            </h2>
                            {!productsQuery.isLoading && products.length > 0 && (
                                <span className="shrink-0 rounded-full bg-[#f4f4f5] px-3 py-1 text-xs font-semibold text-[#52525b]">
                                    {isRtl ? `${products.length} صنف` : `${products.length} ${products.length === 1 ? 'item' : 'items'}`}
                                </span>
                            )}
                        </div>

                        {productsQuery.isLoading || categoriesQuery.isLoading ? productsSkeleton :
                            productsQuery.isError ? errorState(() => { void productsQuery.refetch(); }, isRtl ? 'تعذر تحميل المنتجات.' : 'Could not load menu items.') :
                                products.length ? (
                                    <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
                                        {products.map((product) => (
                                            <MenuProductCard
                                                key={product._id}
                                                product={product}
                                                formatPrice={formatPrice}
                                                showPrice={showPrice}
                                                onSelect={() => setSelectedProductId(product._id)}
                                                isRtl={isRtl}
                                            />
                                        ))}
                                    </div>
                                ) : (
                                    <p className="rounded-2xl border border-dashed border-[#d4d4d8] bg-white p-10 text-center text-[#71717a]">
                                        {isRtl ? 'لا توجد منتجات في هذا التصنيف.' : 'There are no items in this category yet.'}
                                    </p>
                                )}
                    </section>
                )}
            </div>

            {/* Item details dialog */}
            {selectedProductId && (
                <div
                    className="fixed inset-0 z-[100] flex items-end justify-center bg-black/60 p-0 sm:items-center sm:p-5"
                    onMouseDown={(event) => {
                        if (event.target === event.currentTarget) setSelectedProductId('');
                    }}
                >
                    <section
                        role="dialog"
                        aria-modal="true"
                        aria-label={selectedProduct ? getLocalized(selectedProduct) : (isRtl ? 'تفاصيل المنتج' : 'Item details')}
                        className="relative max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl"
                    >
                        <button
                            type="button"
                            onClick={() => setSelectedProductId('')}
                            aria-label={isRtl ? 'إغلاق' : 'Close'}
                            className="absolute end-3 top-3 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-white/95 text-[#18181b] shadow transition hover:bg-white"
                        >
                            <X size={20} />
                        </button>
                        {productQuery.isLoading ? loading(isRtl ? 'جارٍ تحميل التفاصيل...' : 'Loading details...') :
                            productQuery.isError ? errorState(() => { void productQuery.refetch(); }, isRtl ? 'تعذر تحميل تفاصيل المنتج.' : 'Could not load item details.') :
                                selectedProduct ? (
                                    <ProductDetails
                                        key={selectedProduct._id}
                                        product={selectedProduct}
                                        getLocalized={getLocalized}
                                        formatPrice={formatPrice}
                                        showPrice={showPrice}
                                        isRtl={isRtl}
                                    />
                                ) : null}
                    </section>
                </div>
            )}
        </main>
    );
}

function MenuProductCard({
    product,
    formatPrice,
    showPrice,
    onSelect,
    isRtl,
}: {
    product: LiteProduct;
    formatPrice: FormatPrice;
    showPrice: boolean;
    onSelect: () => void;
    isRtl: boolean;
}) {
    const unavailable = typeof product.quantity === 'number' && product.quantity <= 0;
    const currentPrice = product.final_price ?? product.price;
    const hasDiscount = product.main_price != null && product.main_price > currentPrice;
    const showStock = product.show_quantity && typeof product.quantity === 'number' && product.quantity > 0;

    return (
        <button
            type="button"
            onClick={onSelect}
            className="group flex h-full w-full flex-col overflow-hidden rounded-2xl border border-[#e4e4e7] bg-white text-start transition hover:border-[#a1a1aa] hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
            <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#f4f4f5]">
                {product.image ? (
                    <Image
                        src={product.image}
                        alt=""
                        fill
                        sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 320px"
                        unoptimized
                        className={`object-cover transition duration-300 group-hover:scale-105 ${unavailable ? 'opacity-50 grayscale' : ''}`}
                    />
                ) : (
                    <div className="flex h-full items-center justify-center text-[#d4d4d8]">
                        <UtensilsCrossed size={32} />
                    </div>
                )}
                {unavailable && (
                    <span className="absolute start-2 top-2 rounded-full bg-black/70 px-2.5 py-1 text-[11px] font-semibold text-white">
                        {isRtl ? 'غير متوفر' : 'Unavailable'}
                    </span>
                )}
            </div>

            <div className="flex flex-1 flex-col p-3 sm:p-4">
                <h3 className={`line-clamp-2 text-sm font-semibold leading-snug sm:text-base ${unavailable ? 'text-[#a1a1aa]' : 'text-[#18181b]'}`}>
                    {product.name}
                </h3>
                {showStock && (
                    <p className="mt-1 text-xs text-[#71717a]">
                        {isRtl ? `المتاح: ${product.quantity}` : `${product.quantity} available`}
                    </p>
                )}
                {showPrice && (
                    <div className="mt-auto flex flex-wrap items-baseline gap-x-2 gap-y-0.5 pt-3">
                        <span className="text-base font-bold text-[#18181b] sm:text-lg">{formatPrice(currentPrice)}</span>
                        {hasDiscount && (
                            <span className="text-xs text-[#a1a1aa] line-through">{formatPrice(product.main_price)}</span>
                        )}
                    </div>
                )}
            </div>
        </button>
    );
}

function ProductDetails({
    product,
    getLocalized,
    formatPrice,
    showPrice,
    isRtl,
}: {
    product: LiteProduct;
    getLocalized: (item: unknown) => string;
    formatPrice: FormatPrice;
    showPrice: boolean;
    isRtl: boolean;
}) {
    const [activeImage, setActiveImage] = useState(0);
    const images = [product.image, ...(product.gallery_product ?? [])].filter((image): image is string => Boolean(image));
    const currentPrice = product.final_price ?? product.price;
    const hasDiscount = product.main_price != null && product.main_price > currentPrice;

    return (
        <div>
            {images.length > 0 && (
                <div className="bg-[#f4f4f5]">
                    <div className="relative aspect-[4/3] w-full overflow-hidden">
                        <Image
                            src={images[Math.min(activeImage, images.length - 1)]}
                            alt=""
                            fill
                            sizes="(max-width: 640px) 100vw, 576px"
                            unoptimized
                            className="object-cover"
                        />
                    </div>
                    {images.length > 1 && (
                        <div className="flex gap-2 overflow-x-auto p-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                            {images.slice(0, 6).map((image, index) => (
                                <button
                                    key={`${image}-${index}`}
                                    type="button"
                                    onClick={() => setActiveImage(index)}
                                    aria-label={isRtl ? `الصورة ${index + 1}` : `Image ${index + 1}`}
                                    aria-pressed={index === activeImage}
                                    className={`relative h-14 w-14 shrink-0 overflow-hidden rounded-lg border-2 transition ${
                                        index === activeImage ? 'border-primary' : 'border-transparent opacity-70 hover:opacity-100'
                                    }`}
                                >
                                    <Image src={image} alt="" fill sizes="56px" unoptimized className="object-cover" />
                                </button>
                            ))}
                        </div>
                    )}
                </div>
            )}

            <div className="p-5 sm:p-7">
                <h2 className="text-2xl font-bold text-[#18181b]">{getLocalized(product)}</h2>

                {showPrice && (
                    <div className="mt-2 flex items-baseline gap-2">
                        <span className="text-2xl font-bold text-[#18181b]">{formatPrice(currentPrice)}</span>
                        {hasDiscount && (
                            <span className="text-sm text-[#a1a1aa] line-through">{formatPrice(product.main_price)}</span>
                        )}
                    </div>
                )}

                {product.show_quantity && typeof product.quantity === 'number' && (
                    <p className={`mt-2 text-sm ${product.quantity > 0 ? 'text-[#71717a]' : 'font-medium text-red-600'}`}>
                        {product.quantity > 0
                            ? (isRtl ? `المتاح: ${product.quantity}` : `${product.quantity} available`)
                            : (isRtl ? 'غير متوفر حاليًا' : 'Currently unavailable')}
                    </p>
                )}

                {product.variations?.map((variation) => (
                    <div key={variation._id} className="mt-6 border-t border-[#f4f4f5] pt-5">
                        <h3 className="mb-2 font-semibold text-[#18181b]">{getLocalized(variation)}</h3>
                        <ul className="divide-y divide-[#f4f4f5] rounded-xl border border-[#e4e4e7]">
                            {variation.options.map((option) => (
                                <li key={option._id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                                    <span className="text-[#3f3f46]">{getLocalized(option)}</span>
                                    {showPrice && (
                                        <span className="font-semibold text-[#18181b]">
                                            {formatPrice(option.final_price ?? option.price ?? currentPrice)}
                                        </span>
                                    )}
                                </li>
                            ))}
                        </ul>
                    </div>
                ))}
            </div>
        </div>
    );
}