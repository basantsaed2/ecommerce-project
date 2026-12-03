"use client";
import React, { useEffect } from 'react';
import { usePaginatedGet } from '@/hooks/usePaginatedGet';
import { Brand, Product } from '@/types/api';
import DynamicBanner from '@/components/common/DynamicBanner';
import { Loader2, Briefcase, Award, Star, Plus } from 'lucide-react';
import ProductCard from '@/components/modules/products/ProductCard';
import { useTranslation } from '@/hooks/useTranslation';

export default function BrandsPage() {
    const { t, getLocalized, isRtl } = useTranslation();
    const {
        data: brandsData,
        isLoading: isLoadingBrands,
        error: brandsError,
        fetchNextPage: fetchNextBrandsPage,
        hasNextPage: hasNextBrandsPage,
        isFetchingNextPage: isFetchingNextBrandsPage,
    } = usePaginatedGet<Brand>(['brands', 'listing-page'], '/brand', 20);
    const {
        data: productsData,
        isLoading: isLoadingProds,
        error: productsError,
        fetchNextPage: fetchNextProductsPage,
        hasNextPage: hasNextProductsPage,
        isFetchingNextPage: isFetchingNextProductsPage,
    } = usePaginatedGet<Product>(['products', 'brands-page'], '/product', 20);

    useEffect(() => {
        if (isLoadingBrands || isLoadingProds || !window.location.hash) return;

        const brandElement = document.getElementById(window.location.hash.slice(1));
        if (!brandElement) return;

        const frame = window.requestAnimationFrame(() => {
            brandElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });

        return () => window.cancelAnimationFrame(frame);
    }, [isLoadingBrands, isLoadingProds, brandsData, productsData]);

    if (isLoadingBrands || isLoadingProds) {
        return (
            <div className="min-h-[70vh] flex flex-col items-center justify-center grayscale opacity-20">
                <Loader2 className="animate-spin text-secondary mb-4" size={48} />
                <p className="font-bold uppercase tracking-widest text-xs tracking-[0.3em]">{t.brandPage.loading}</p>
            </div>
        );
    }

    if (brandsError || productsError) {
        return <p role="alert" className="min-h-[50vh] flex items-center justify-center text-red-600">{t.common.error}</p>;
    }

    const brands = brandsData?.pages.flatMap((page) => page.data?.data || []) || [];
    const products = productsData?.pages.flatMap((page) => page.data?.data || []) || [];

    if (brands.length === 0) {
        return (
            <div className="min-h-[60vh] flex flex-col items-center justify-center p-6 text-center">
                <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center mb-6">
                    <Briefcase className="text-gray-200" size={40} />
                </div>
                <h3 className="text-xl font-black text-primary mb-2">{t.brandPage.noBrands}</h3>
                <p className="text-gray-400 font-medium max-w-xs">{t.brandPage.onboarding}</p>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-white pb-20">
            {/* Elite Brand Hub Hero */}
            <section className="relative h-[280px] sm:h-[400px] md:h-[550px] flex items-center overflow-hidden mb-6 sm:mb-8 bg-black">
                <div className="absolute inset-0 z-0">
                    <DynamicBanner
                        pageName="brand"
                        fallbackImage="https://images.unsplash.com/photo-1534452203294-49c8ad1bc00c?q=80&w=2070&auto=format&fit=crop"
                        alt="Brands Hub"
                        className="w-full h-full object-cover opacity-40 scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent" />
                </div>

                <div className="relative z-20 container mx-auto px-4 sm:px-6">
                    <div className="max-w-4xl">
                        <div className="flex items-center gap-3 sm:gap-4 mb-4 sm:mb-8 animate-in slide-in-from-left-4 duration-700">
                            <span className="w-8 sm:w-12 h-px bg-secondary" />
                            <span className="text-secondary text-xs sm:text-sm font-black uppercase tracking-[0.25em] sm:tracking-[0.4em]">{t.brandPage.selection}</span>
                        </div>
                        <h1 className="text-4xl sm:text-6xl md:text-9xl font-black text-white tracking-tighter leading-[0.9] sm:leading-[0.85] mb-4 sm:mb-8 animate-in slide-in-from-left-6 duration-1000">
                            <span className="text-secondary">{t.brandPage.heading}</span>
                        </h1>
                        <p className="text-gray-400 text-sm sm:text-lg md:text-2xl font-medium max-w-2xl leading-relaxed animate-in slide-in-from-left-8 duration-1000 delay-200">
                            {t.brandPage.description}
                        </p>
                    </div>
                </div>

                {/* Floating Stats */}
                <div className="absolute bottom-12 right-12 hidden lg:flex items-center gap-12 text-white/40">
                    <div className="text-center">
                        <p className="text-3xl font-black text-white mb-1">{brands.length}</p>
                        <p className="text-[10px] font-black uppercase tracking-widest">{t.brandPage.featuredBrands}</p>
                    </div>
                    <div className="w-px h-10 bg-white/10" />
                    <div className="text-center">
                        <p className="text-3xl font-black text-white mb-1">{products.length}+</p>
                        <p className="text-[10px] font-black uppercase tracking-widest">{t.brandPage.curatedItems}</p>
                    </div>
                </div>
            </section>

            <div className="container py-4">
                <div className="flex flex-col gap-24">
                    {brands.map((brand) => {
                        const brandProducts = products.filter(p => p?.brand?._id?.toString() === brand._id.toString());

                        return (
                            <div key={brand._id} id={brand._id} className="scroll-mt-32 group">
                                {/* Premium Brand Showcase Header */}
                                <div className="flex flex-col md:flex-row items-center gap-6 sm:gap-10 mb-8 sm:mb-12 relative">
                                    <div className="hidden md:block absolute -left-20 top-1/2 -translate-y-1/2 w-40 h-40 bg-secondary/5 rounded-full blur-3xl opacity-0 group-hover:opacity-100 transition-opacity duration-700" />

                                    <div className="relative w-24 h-24 sm:w-32 sm:h-32 md:w-44 md:h-28 bg-white overflow-hidden shrink-0 flex items-center justify-center rounded-2xl sm:rounded-[32px] p-4 sm:p-6 shadow-xl shadow-gray-100 border border-gray-50 transform group-hover:scale-105 transition-all duration-500">
                                        <img
                                            src={brand.logo}
                                            alt={getLocalized(brand)}
                                            className="max-w-full max-h-full object-contain"
                                            onError={(event) => {
                                                event.currentTarget.style.display = 'none';
                                                event.currentTarget.nextElementSibling?.classList.remove('hidden');
                                            }}
                                        />
                                        <span className="hidden text-lg font-black text-primary">{getLocalized(brand)}</span>
                                    </div>

                                    <div className={`text-center ${isRtl ? 'md:text-right' : 'md:text-left'} flex-1`}>
                                        <div className="flex flex-col md:flex-row md:items-end gap-2 sm:gap-3 mb-3 sm:mb-4">
                                            <h2 className="text-2xl sm:text-4xl md:text-5xl font-black text-primary tracking-tighter capitalize leading-none">
                                                {getLocalized(brand)}
                                            </h2>
                                            <div className="flex items-center justify-center md:justify-start gap-1 py-1 px-3 bg-secondary/10 rounded-full w-fit mx-auto md:mx-0">
                                                <Award size={12} className="text-secondary" />
                                                <span className="text-secondary text-[10px] font-black uppercase tracking-widest">{t.brandPage.verified}</span>
                                            </div>
                                        </div>
                                        <p className="text-gray-400 font-bold uppercase tracking-[0.15em] sm:tracking-[0.2em] text-xs flex items-center justify-center md:justify-start gap-2 sm:gap-3">
                                            <Star size={14} className="text-yellow-400 fill-yellow-400" />
                                            <span>{t.brandPage.collection} • {brandProducts.length} {t.brandPage.itemsAvailable}</span>
                                        </p>
                                    </div>

                                    <div className="hidden md:block h-px flex-1 bg-gradient-to-r from-gray-100 to-transparent" />
                                </div>

                                {brandProducts.length > 0 ? (
                                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-6 md:gap-10">
                                        {brandProducts.map(product => (
                                            <div key={product._id} className="transform hover:-translate-y-2 transition-transform duration-500">
                                                <ProductCard product={product} />
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="rounded-3xl border border-dashed border-gray-200 bg-gray-50 px-6 py-12 text-center">
                                        <p className="text-lg font-black text-primary">{t.brandPage.noProducts}</p>
                                        <p className="mt-2 text-sm font-medium text-gray-400">{t.brandPage.productsComingSoon}</p>
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
                {(hasNextBrandsPage || hasNextProductsPage) && (
                    <div className="mt-16 flex flex-wrap justify-center gap-4">
                        {hasNextBrandsPage && (
                            <button
                                onClick={() => void fetchNextBrandsPage()}
                                disabled={isFetchingNextBrandsPage}
                                className="inline-flex items-center gap-2 rounded-full border-2 border-secondary px-8 py-3 font-bold text-secondary transition-all hover:bg-secondary hover:text-white disabled:cursor-wait disabled:opacity-60"
                            >
                                {isFetchingNextBrandsPage ? t.common.loadingMore : t.brandPage.showMoreBrands}
                                {!isFetchingNextBrandsPage && <Plus size={18} />}
                            </button>
                        )}
                        {hasNextProductsPage && (
                            <button
                                onClick={() => void fetchNextProductsPage()}
                                disabled={isFetchingNextProductsPage}
                                className="inline-flex items-center gap-2 rounded-full bg-primary px-8 py-3 font-bold text-white transition-all hover:bg-secondary disabled:cursor-wait disabled:opacity-60"
                            >
                                {isFetchingNextProductsPage ? t.common.loadingMore : t.product.loadMore}
                                {!isFetchingNextProductsPage && <Plus size={18} />}
                            </button>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}
