"use client";

import React, { useState, useMemo } from 'react';
import { Product } from '@/types/api';
import { ShoppingCart, Heart, Eye, Zap, Tag, Sparkles, Box } from 'lucide-react';
import { useSelector, useDispatch } from 'react-redux';
import { addItem, syncCart } from '@/store/slices/cartSlice';
import { RootState, AppDispatch } from '@/store/store';
import ProductDialog from './ProductDialog';
import { toast } from 'sonner';
import { useGetWishlist, useToggleWishlist } from '@/hooks/useWishlist';
import { useRouter } from 'next/navigation';
import { getProductAvailableStock, getProductPriceInfo, hasProductPurchasableStock, isColorVariation, getColorHex, findImageForOption } from '@/utils/productUtils';
import { useStoreSettings } from '@/hooks/useStoreSettings';
import { useTranslation } from '@/hooks/useTranslation';

interface ProductCardProps {
    product: Product;
    badge?: string;
}

export default function ProductCard({ product, badge }: ProductCardProps) {
    const { logoUrl } = useStoreSettings();
    const { t, getLocalized, formatPrice } = useTranslation();
    const dispatch = useDispatch<AppDispatch>();
    const router = useRouter();
    const token = useSelector((state: RootState) => state.auth.token);
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [selectedColorOptionId, setSelectedColorOptionId] = useState<string | null>(null);

    const hasVariations = product.variations && product.variations.length > 0;
    const colorVariation = product.variations?.find(v => isColorVariation(v));
    const canPurchase = hasProductPurchasableStock(product);
    const displayStock = getProductAvailableStock(product) ?? product.quantity ?? 0;

    const cardImage = useMemo(() => {
        if (selectedColorOptionId && colorVariation) {
            const option = colorVariation.options.find(o => o._id === selectedColorOptionId);
            if (option) {
                const matchedImg = findImageForOption(product, option, colorVariation);
                if (matchedImg) return matchedImg;
            }
        }
        return product.image || product.gallery_product?.[0] || logoUrl || undefined;
    }, [selectedColorOptionId, colorVariation, product, logoUrl]);

    const { data: wishlistData } = useGetWishlist(!!token);
    const { mutate: toggleWishlist, isPending: isTogglingWishlist } = useToggleWishlist();

    const isInWishlist = (
        wishlistData?.data?.data?.some((item) => item._id === product._id) ??
        product.is_favorite ??
        false
    );

    const priceInfo = getProductPriceInfo(product);

    const handleWishlistToggle = (e: React.MouseEvent) => {
        e.stopPropagation();
        if (!token) {
            toast.error(t.product.wishlistLogin);
            return;
        }
        toggleWishlist({ productId: product._id });
    };

    const handleAddToCart = async (e: React.MouseEvent) => {
        e.stopPropagation();
        if (!canPurchase) return;

        if (hasVariations) {
            setIsDialogOpen(true);
            return;
        }

        dispatch(addItem({ product, quantity: 1 }));
        await dispatch(syncCart());
        toast.success(`${getLocalized(product)} ${t.product.addedToCartNamed}`);
    };

    const handleBuyNow = async (e: React.MouseEvent) => {
        e.stopPropagation();
        if (!canPurchase) return;

        if (hasVariations) {
            setIsDialogOpen(true);
            return;
        }

        dispatch(addItem({ product, quantity: 1 }));
        await dispatch(syncCart());
        router.push('/cart');
    };

    const handleCardClick = () => {
        router.push(`/product/${product._id}`);
    };

    return (
        <>
            <div
                onClick={handleCardClick}
                className="group relative flex h-full flex-col bg-[var(--color-surface)] rounded-2xl sm:rounded-[24px] border border-[var(--color-border)] transition-all duration-300 hover:shadow-[0_20px_50px_rgba(0,0,0,0.08)] md:hover:-translate-y-1 overflow-hidden cursor-pointer"
            >
                {/* Badges & Actions Overlay */}
                <div className="absolute top-2 inset-x-2 sm:top-3 sm:inset-x-3 z-20 flex justify-between items-start gap-1.5 pointer-events-none">
                    <div className="flex flex-col gap-1 items-start max-w-[calc(100%-38px)]">
                        {badge && (
                            <span className="bg-gray-900 text-white text-[9px] sm:text-[10px] font-black px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-full uppercase tracking-wider shadow-md truncate max-w-full">
                                {badge}
                            </span>
                        )}

                        {/* Discount Badge */}
                        {priceInfo.hasDiscount && (
                            <span className="bg-gradient-to-r from-red-600 to-rose-500 text-white text-[9px] sm:text-[10px] font-black px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-full uppercase tracking-wider shadow-md flex items-center gap-1 max-w-full truncate">
                                <Tag size={10} className="fill-current shrink-0" />
                                <span className="truncate">
                                    {priceInfo.discountLabel ? `${priceInfo.discountLabel} ` : ''}
                                    -{priceInfo.discountPercent}%
                                </span>
                            </span>
                        )}

                        {/* Featured Badge */}
                        {product.is_featured && (
                            <span className="bg-amber-500 text-white text-[9px] sm:text-[10px] font-black px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-full uppercase tracking-wider shadow-md flex items-center gap-1 max-w-full truncate">
                                {logoUrl ? (
                                    <img src={logoUrl} alt="" aria-hidden="true" className="h-2.5 w-2.5 sm:h-3 sm:w-3 rounded-sm object-contain shrink-0" />
                                ) : (
                                    <Sparkles size={10} className="fill-current shrink-0" />
                                )}
                                <span className="truncate">{t.product.featuredLabel}</span>
                            </span>
                        )}

                        {/* Low Stock Badge */}
                        {canPurchase && displayStock > 0 && displayStock < 5 && (
                            <span className="bg-red-50 text-red-600 text-[9px] sm:text-[10px] font-bold px-1.5 sm:px-2 py-0.5 rounded-md uppercase border border-red-100 shadow-sm truncate max-w-full">
                                {t.product.onlyLeft} {displayStock}
                            </span>
                        )}
                    </div>

                    {/* Wishlist & Mobile Quick View Actions */}
                    <div className="flex flex-col gap-1.5 pointer-events-auto shrink-0">
                        <button
                            onClick={handleWishlistToggle}
                            disabled={isTogglingWishlist}
                            aria-label={t.nav.wishlist}
                            className={`p-1.5 sm:p-2.5 rounded-xl transition-all active:scale-90 shadow-sm border ${
                                isInWishlist
                                    ? 'bg-red-50 border-red-100 text-red-500'
                                    : 'bg-[var(--color-surface)]/95 backdrop-blur-sm border-[var(--color-border)] text-[var(--color-text-muted)] hover:text-red-500'
                            }`}
                        >
                            <Heart className={`w-4 h-4 sm:w-[18px] sm:h-[18px] ${isInWishlist ? 'fill-current animate-pulse' : ''}`} />
                        </button>
                        <button
                            type="button"
                            onClick={(e) => {
                                e.stopPropagation();
                                setIsDialogOpen(true);
                            }}
                            aria-label={t.product.quickView}
                            title={t.product.quickView}
                            className="md:hidden p-1.5 rounded-xl bg-[var(--color-surface)]/95 backdrop-blur-sm border border-[var(--color-border)] text-[var(--color-text-muted)] hover:text-primary shadow-sm transition-all active:scale-90"
                        >
                            <Eye className="w-4 h-4" />
                        </button>
                    </div>
                </div>

                {/* Image Container */}
                <div className="relative aspect-square w-full shrink-0 bg-[#F8FAFC] overflow-hidden flex items-center justify-center p-3 sm:p-5 md:p-6">
                    {/* Desktop Hover Overlay */}
                    <div className="hidden md:flex absolute inset-0 z-10 items-end justify-center bg-black/35 p-3 opacity-0 transition-opacity duration-300 md:group-hover:opacity-100 md:group-focus-within:opacity-100">
                        <div className="flex w-full flex-wrap items-center justify-center gap-2">
                            {canPurchase && (
                                <>
                                    <button
                                        type="button"
                                        onClick={handleAddToCart}
                                        aria-label={t.product.addToCart}
                                        className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-xs font-bold text-[var(--color-on-primary)] shadow-lg transition hover:brightness-90"
                                    >
                                        <ShoppingCart size={15} />
                                        {t.product.addToCart}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={handleBuyNow}
                                        aria-label={t.product.buyNow}
                                        className="inline-flex items-center gap-1.5 rounded-lg border border-primary bg-secondary px-3 py-2 text-xs font-bold text-[var(--color-on-secondary)] shadow-lg transition hover:brightness-95"
                                    >
                                        <Zap size={14} />
                                        {t.product.buyNow}
                                    </button>
                                </>
                            )}
                            <button
                                type="button"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    setIsDialogOpen(true);
                                }}
                                aria-label={t.product.quickView}
                                title={t.product.quickView}
                                className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-white text-gray-900 shadow-lg transition hover:bg-gray-100"
                            >
                                <Eye size={16} />
                            </button>
                        </div>
                    </div>

                    <img
                        src={cardImage}
                        alt={getLocalized(product) || t.nav.product}
                        loading="lazy"
                        className={`max-w-full max-h-full object-contain transition-transform duration-700 ease-out md:group-hover:scale-105 ${
                            canPurchase ? '' : 'grayscale opacity-40'
                        }`}
                    />

                    {!canPurchase && (
                        <div className="absolute inset-0 bg-white/60 backdrop-blur-[2px] flex items-center justify-center z-10 pointer-events-none">
                            <span className="bg-gray-900 text-white px-3 sm:px-4 py-1 sm:py-1.5 rounded-full text-[10px] sm:text-xs font-bold uppercase tracking-widest shadow-lg border border-gray-700">
                                {t.product.outOfStock}
                            </span>
                        </div>
                    )}
                </div>

                {/* Content Container */}
                <div className="flex flex-1 flex-col p-3 sm:p-4 md:p-5">
                    {/* Brand & Category badges */}
                    <div className="flex items-center justify-between gap-1.5 mb-1.5 flex-wrap">
                        {product.brand?.name && (
                            <span className="text-[9px] sm:text-[10px] font-black text-[var(--color-text-muted)] uppercase tracking-wider bg-[var(--color-surface)] border border-[var(--color-border)] px-1.5 sm:px-2 py-0.5 rounded-md truncate max-w-[110px]">
                                {getLocalized(product.brand)}
                            </span>
                        )}
                        {product.category?.name ? (
                            <span className="text-[8px] sm:text-[9px] font-bold text-[var(--color-text-muted)] bg-[var(--color-surface)] border border-[var(--color-border)] px-1.5 sm:px-2 py-0.5 rounded-md uppercase tracking-wider truncate max-w-[110px]">
                                {getLocalized(product.category)}
                            </span>
                        ) : product.categoryId && product.categoryId.length > 0 ? (
                            <span className="text-[8px] sm:text-[9px] font-bold text-[var(--color-text-muted)] bg-[var(--color-surface)] border border-[var(--color-border)] px-1.5 sm:px-2 py-0.5 rounded-md uppercase tracking-wider truncate max-w-[110px]">
                                {getLocalized(product.categoryId[0])}
                            </span>
                        ) : null}
                    </div>

                    {/* Product Name */}
                    <h3 className="font-bold text-[var(--color-text)] text-xs sm:text-sm md:text-base line-clamp-1 group-hover:text-[var(--color-text-muted)] transition-colors mb-0.5 sm:mb-1">
                        {getLocalized(product)}
                    </h3>

                    {/* Description preview */}
                    {product.description && (
                        <p className="text-[var(--color-text-muted)] text-[11px] sm:text-xs line-clamp-1 mb-2">
                            {getLocalized(product, 'description')}
                        </p>
                    )}

                    {/* Variation Info Badges & Color Swatches */}
                    {hasVariations && (
                        <div className="mt-1 mb-2 sm:mb-3 flex flex-col gap-1.5">
                            {colorVariation && colorVariation.options && colorVariation.options.length > 0 && (
                                <div className="flex items-center gap-1.5 flex-wrap py-0.5">
                                    {colorVariation.options.map(option => {
                                        const colorHex = getColorHex(option.name, option.ar_name, option.color || option.hex);
                                        if (!colorHex) return null;
                                        const isSelected = selectedColorOptionId === option._id;
                                        return (
                                            <button
                                                key={option._id}
                                                type="button"
                                                title={getLocalized(option)}
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    setSelectedColorOptionId(option._id);
                                                }}
                                                className={`w-3.5 h-3.5 rounded-full border transition-all ${
                                                    isSelected
                                                        ? 'ring-2 ring-primary ring-offset-1 scale-110 border-black/30'
                                                        : 'border-black/20 hover:scale-110 opacity-75 hover:opacity-100'
                                                }`}
                                                style={{ backgroundColor: colorHex }}
                                            />
                                        );
                                    })}
                                </div>
                            )}
                            <div className="flex flex-wrap gap-1">
                                {product.variations!.map((v) => (
                                    <span key={v._id} className="text-[9px] font-semibold text-[var(--color-text-muted)] bg-[var(--color-surface)] px-1.5 sm:px-2 py-0.5 rounded border border-[var(--color-border)] flex items-center gap-1">
                                        <Box size={10} className="text-[var(--color-text-muted)] shrink-0" />
                                        <span className="truncate max-w-[100px]">{getLocalized(v)}: {v.options?.length || 0}</span>
                                    </span>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Price section + Mobile Actions */}
                    <div className="mt-auto pt-2 sm:pt-3 border-t border-[var(--color-border)]">
                        <span className="block text-[9px] text-[var(--color-text-muted)] font-bold uppercase tracking-wider mb-0.5">{t.product.price}</span>
                        <div className="flex items-baseline gap-1.5 sm:gap-2 flex-wrap">
                            <span className="font-black text-base sm:text-xl text-[var(--color-text)]">
                                {formatPrice(priceInfo.finalPrice)}
                            </span>

                            {priceInfo.hasDiscount && (
                                <span className="text-[11px] sm:text-xs font-bold text-[var(--color-text-muted)] line-through">
                                    {priceInfo.mainPrice.toLocaleString()}
                                </span>
                            )}
                        </div>

                        {canPurchase && (
                            <div className="mt-2.5 grid grid-cols-2 gap-1.5 md:hidden">
                                <button
                                    type="button"
                                    onClick={handleAddToCart}
                                    aria-label={t.product.addToCart}
                                    className="inline-flex items-center justify-center gap-1 rounded-lg bg-primary px-2 py-2 text-[10px] font-bold text-[var(--color-on-primary)] shadow-sm transition active:scale-95 min-w-0"
                                >
                                    <ShoppingCart size={12} className="shrink-0" />
                                    <span className="truncate">{t.product.addToCart}</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={handleBuyNow}
                                    aria-label={t.product.buyNow}
                                    className="inline-flex items-center justify-center gap-1 rounded-lg border border-primary bg-secondary px-2 py-2 text-[10px] font-bold text-[var(--color-on-secondary)] shadow-sm transition active:scale-95 min-w-0"
                                >
                                    <Zap size={12} className="shrink-0" />
                                    <span className="truncate">{t.product.buyNow}</span>
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {isDialogOpen && (
                <ProductDialog
                    productId={product._id}
                    isOpen={isDialogOpen}
                    onClose={() => setIsDialogOpen(false)}
                />
            )}
        </>
    );
}