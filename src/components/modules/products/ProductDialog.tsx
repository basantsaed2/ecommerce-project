"use client";

import React, { useState, useMemo, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useGet } from '@/hooks/useGet';
import { Product, ProductOption, SingleApiResponse } from '@/types/api';
import { Loader2, X, Plus, Minus, ShoppingCart, Zap, Tag, Box, Award, Star } from 'lucide-react';
import { useSelector, useDispatch } from 'react-redux';
import { addItem, syncCart } from '@/store/slices/cartSlice';
import { RootState, AppDispatch } from '@/store/store';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import {
    getProductAvailableStock,
    getProductPriceInfo,
    hasProductPurchasableStock,
    findImageForOption,
    isColorVariation,
    getColorHex,
    preloadProductImageColors
} from '@/utils/productUtils';
import { useStoreSettings } from '@/hooks/useStoreSettings';
import { useTranslation } from '@/hooks/useTranslation';
import { resolveCartVariantId } from '@/utils/cartUtils';
import axiosInstance from '@/api/axiosInstance';

interface ProductDialogProps {
    productId: string;
    isOpen: boolean;
    onClose: () => void;
}

export default function ProductDialog({ productId, isOpen, onClose }: ProductDialogProps) {
    const { logoUrl } = useStoreSettings();
    const { t, getLocalized, formatPrice } = useTranslation();
    const dispatch = useDispatch<AppDispatch>();
    const router = useRouter();
    const token = useSelector((state: RootState) => state.auth.token);
    const [selectedOptions, setSelectedOptions] = useState<Record<string, string>>({});
    const [quantity, setQuantity] = useState(1);
    const [selectedImage, setSelectedImage] = useState<string | null>(null);
    const [optionGallery, setOptionGallery] = useState<string[]>([]);
    const [isBuyingNow, setIsBuyingNow] = useState(false);

    const { data, isLoading, error } = useGet<SingleApiResponse<Product>>(
        ['product', productId],
        `/product/${productId}`,
        { enabled: isOpen }
    );

    const product = data?.data?.data;

    const productQuantity = product?.quantity ?? 0;

    // Product has purchasable stock only if product has stock AND (if variations exist) at least one valid variation/SKU has stock
    const hasAvailableStock = hasProductPurchasableStock(product);

    const getSkuStock = (sku: any): number => {
        if (!sku) return productQuantity;
        return typeof sku.quantity === 'number' ? Math.max(0, sku.quantity) : productQuantity;
    };

    // Preload image colors for smart matching
    useEffect(() => {
        if (isOpen && product) {
            preloadProductImageColors(product);
        }
    }, [isOpen, product]);

    // Fetch matching gallery images whenever options change
    useEffect(() => {
        if (!isOpen || !product?._id) return;
        const optionIds = Object.values(selectedOptions).filter(Boolean);
        if (optionIds.length === 0) {
            setOptionGallery([]);
            return;
        }

        let isCancelled = false;
        axiosInstance.post('/product/gallery', {
            options: optionIds,
            productId: product._id
        }).then((response) => {
            if (isCancelled) return;
            const gallery = response?.data?.data?.gallery;
            if (Array.isArray(gallery) && gallery.length > 0) {
                setOptionGallery(gallery);
                setSelectedImage(gallery[0]);
            } else {
                setOptionGallery([]);
            }
        }).catch((err) => {
            if (!isCancelled) {
                console.debug('No specific gallery for options in dialog:', err);
            }
        });

        return () => {
            isCancelled = true;
        };
    }, [isOpen, product?._id, selectedOptions]);

    // Reset optionGallery when dialog closes or productId changes
    useEffect(() => {
        if (!isOpen) {
            setOptionGallery([]);
            setSelectedOptions({});
            setSelectedImage(null);
        }
    }, [isOpen, productId]);

    useEffect(() => {
        if (isOpen && hasAvailableStock && product?.variations && product.variations.length > 0 && Object.keys(selectedOptions).length === 0) {
            const inStockSku = product.skus?.find(sku => getSkuStock(sku) > 0);
            const initialOptions: Record<string, string> = {};
            let initialMatchedOption: ProductOption | null = null;
            let initialMatchedVariation: any = null;

            if (inStockSku) {
                product.variations.forEach(v => {
                    const matchedOption = v.options.find(opt => inStockSku.option_ids.includes(opt._id));
                    if (matchedOption) {
                        initialOptions[v._id] = matchedOption._id;
                        if (!initialMatchedOption || isColorVariation(v)) {
                            initialMatchedOption = matchedOption;
                            initialMatchedVariation = v;
                        }
                    } else if (v.options.length > 0) {
                        initialOptions[v._id] = v.options[0]._id;
                        if (!initialMatchedOption) {
                            initialMatchedOption = v.options[0];
                            initialMatchedVariation = v;
                        }
                    }
                });
            } else {
                product.variations.forEach(v => {
                    const firstInStockOption = v.options.find(option => (option.quantity ?? productQuantity) > 0);
                    if (firstInStockOption) {
                        initialOptions[v._id] = firstInStockOption._id;
                        if (!initialMatchedOption || isColorVariation(v)) {
                            initialMatchedOption = firstInStockOption;
                            initialMatchedVariation = v;
                        }
                    }
                });
            }
            setSelectedOptions(initialOptions);

            // Automatically display the image matching the initial color/option
            if (initialMatchedOption) {
                const initialImg = findImageForOption(product, initialMatchedOption, initialMatchedVariation, inStockSku);
                if (initialImg) {
                    setSelectedImage(initialImg);
                }
            }
        }
    }, [hasAvailableStock, isOpen, product, selectedOptions, productQuantity]);

    const currentSkuObj = useMemo(() => {
        if (!product?.skus) return null;

        const selectedOptionIds = Object.values(selectedOptions);
        if (selectedOptionIds.length === 0) return null;

        return product.skus.find(sku => {
            if (getSkuStock(sku) <= 0) return false;
            return selectedOptionIds.every(id => sku.option_ids.includes(id));
        }) ?? null;
    }, [product, selectedOptions]);

    const selectedOptionWithPrice = useMemo(() => {
        return product?.variations
            ?.map(variation => variation.options.find(option => option._id === selectedOptions[variation._id]))
            .find((option): option is ProductOption => typeof option?.price === 'number') ?? null;
    }, [product, selectedOptions]);

    const priceInfo = useMemo(() => {
        return getProductPriceInfo(product as Product, currentSkuObj ?? selectedOptionWithPrice);
    }, [product, currentSkuObj, selectedOptionWithPrice]);

    const currentStock = hasAvailableStock
        ? (getProductAvailableStock(product, {
            quantity: currentSkuObj?.quantity,
            selectedVariations: Object.values(selectedOptions).map(optionId => ({ optionId })),
        }) ?? 0)
        : 0;
    const isOutOfStock = !hasAvailableStock || currentStock <= 0;

    const isOptionInStock = (optionId: string): boolean => {
        const option = product?.variations?.flatMap(variation => variation.options).find(item => item._id === optionId);
        if (typeof option?.quantity === 'number') return option.quantity > 0;
        if (!product?.skus || product.skus.length === 0) return productQuantity > 0;
        return product.skus.some(sku =>
            getSkuStock(sku) > 0 && sku.option_ids.includes(optionId)
        );
    };

    const handleVariationSelect = (variationId: string, optionId: string) => {
        const nextSelections = { ...selectedOptions, [variationId]: optionId };
        const nextStock = getProductAvailableStock(product, {
            selectedVariations: Object.values(nextSelections).map(selectedId => ({ optionId: selectedId })),
        }) ?? 0;
        setSelectedOptions(nextSelections);
        setQuantity(currentQuantity => Math.min(currentQuantity, Math.max(1, nextStock)));

        // Automatically switch the product image to match the clicked option/color
        const variation = product?.variations?.find(v => v._id === variationId);
        const option = variation?.options?.find(o => o._id === optionId);
        if (option) {
            const selectedOptionIds = Object.values(nextSelections);
            const matchingSku = product?.skus?.find(s => selectedOptionIds.every(id => s.option_ids.includes(id))) ?? null;
            const matchedImg = findImageForOption(product, option, variation, matchingSku);
            if (matchedImg) {
                setSelectedImage(matchedImg);
            }
        }
    };

    const handleAddToCart = () => {
        if (!product) return;

        if (isOutOfStock) {
            toast.error(t.product.soldOutCombination);
            return;
        }
        if (quantity > currentStock) {
            setQuantity(currentStock);
            toast.error(`${t.product.onlyLeft} ${currentStock}`);
            return;
        }

        const selectedVariationDetails = product?.variations?.map(v => {
            const selectedOptId = selectedOptions[v._id];
            const opt = v.options?.find(o => o._id === selectedOptId);
            if (!opt) return null;
            return {
                variationId: v._id,
                optionId: opt._id,
                productVariantId: v.product_price_id,
                variationName: v.name,
                ar_variationName: v.ar_name,
                optionName: opt.name,
                ar_optionName: opt.ar_name,
            };
        }).filter(Boolean) || [];
        const productVariantId = resolveCartVariantId(selectedVariationDetails, currentSkuObj?._id);

        dispatch(addItem({
            product: product,
            variant: currentSkuObj || selectedVariationDetails.length > 0 ? {
                ...(currentSkuObj || {}),
                ...(productVariantId ? { _id: productVariantId } : {}),
                price: currentSkuObj?.price ?? priceInfo.mainPrice,
                final_price: currentSkuObj?.final_price ?? priceInfo.finalPrice,
                selectedVariations: selectedVariationDetails
            } : undefined,
            quantity: quantity
        }));

        dispatch(syncCart());
        toast.success(t.product.addedToCartSimple);
        onClose();
    };

    const handleBuyNow = async () => {
        if (!product) return;

        if (isOutOfStock) {
            toast.error(t.product.soldOutCombination);
            return;
        }
        if (quantity > currentStock) {
            setQuantity(currentStock);
            toast.error(`${t.product.onlyLeft} ${currentStock}`);
            return;
        }

        const selectedVariationDetails = product?.variations?.map(v => {
            const selectedOptId = selectedOptions[v._id];
            const opt = v.options?.find(o => o._id === selectedOptId);
            if (!opt) return null;
            return {
                variationId: v._id,
                optionId: opt._id,
                productVariantId: v.product_price_id,
                variationName: v.name,
                ar_variationName: v.ar_name,
                optionName: opt.name,
                ar_optionName: opt.ar_name,
            };
        }).filter(Boolean) || [];
        const productVariantId = resolveCartVariantId(selectedVariationDetails, currentSkuObj?._id);

        setIsBuyingNow(true);
        dispatch(addItem({
            product: product,
            variant: currentSkuObj || selectedVariationDetails.length > 0 ? {
                ...(currentSkuObj || {}),
                ...(productVariantId ? { _id: productVariantId } : {}),
                price: currentSkuObj?.price ?? priceInfo.mainPrice,
                final_price: currentSkuObj?.final_price ?? priceInfo.finalPrice,
                selectedVariations: selectedVariationDetails
            } : undefined,
            quantity: quantity
        }));

        await dispatch(syncCart());
        setIsBuyingNow(false);
        onClose();
        router.push('/cart');
    };

    // Combine base product images with option-specific gallery images, removing duplicates
    const baseGallery = Array.isArray(product?.gallery_product) ? product.gallery_product : [];
    const allImages = useMemo(() => {
        const list: string[] = [];
        
        // If option-specific gallery returned images, prioritize them at the beginning
        if (optionGallery.length > 0) {
            optionGallery.forEach(img => {
                if (img && !list.includes(img)) list.push(img);
            });
        }
        
        // Add main product image
        if (product?.image && !list.includes(product.image)) {
            list.push(product.image);
        }
        
        // Add base product gallery
        baseGallery.forEach(img => {
            if (img && !list.includes(img)) list.push(img);
        });
        
        // Fallback to logo if completely empty
        if (list.length === 0 && logoUrl) {
            list.push(logoUrl);
        }
        
        return list;
    }, [optionGallery, product?.image, baseGallery, logoUrl]);

    if (!isOpen || typeof document === 'undefined') return null;

    return createPortal(
        <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-2.5 sm:p-4"
            onClick={onClose}
        >
            <div
                className="bg-white w-full max-w-4xl rounded-3xl sm:rounded-[2.5rem] shadow-2xl overflow-y-auto md:overflow-hidden relative flex flex-col md:flex-row transform transition-all max-h-[92vh] md:max-h-[90vh]"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Close Button */}
                <button
                    onClick={onClose}
                    className="absolute top-3 right-3 sm:top-4 sm:right-4 z-[110] p-2 sm:p-2.5 bg-white/90 backdrop-blur-sm hover:bg-red-500 text-gray-600 hover:text-white rounded-full transition-all active:scale-95 shadow-md border border-gray-100"
                >
                    <X size={20} strokeWidth={2.5} />
                </button>

                {isLoading || !product ? (
                    <div className="w-full h-72 sm:h-96 flex items-center justify-center">
                        <Loader2 className="animate-spin text-primary" size={40} />
                    </div>
                ) : (
                    <>
                        {/* Image Panel */}
                        <div className="w-full md:w-1/2 md:border-r border-gray-100 bg-gray-50 flex flex-col items-center justify-center p-4 sm:p-6 md:p-10 relative shrink-0">
                            <div className="relative w-full aspect-[4/3] sm:aspect-square max-h-[240px] sm:max-h-none flex items-center justify-center mb-3 sm:mb-6">
                                {/* Discount badge */}
                                {priceInfo.hasDiscount && (
                                    <div className="absolute top-0 left-0 z-10 bg-gradient-to-r from-red-600 to-rose-500 text-white font-black text-[10px] sm:text-xs px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-xl uppercase tracking-wider shadow-md flex items-center gap-1">
                                        <Tag size={12} className="fill-current" />
                                        -{priceInfo.discountPercent}% {t.product.discount}
                                    </div>
                                )}

                                <img
                                    src={selectedImage || allImages[0] || product.image || logoUrl || undefined}
                                    alt={getLocalized(product)}
                                    className={`max-w-full max-h-full object-contain drop-shadow-xl transition-all duration-500 ${hasAvailableStock ? 'hover:scale-105' : 'grayscale opacity-60'}`}
                                />
                                {!hasAvailableStock && (
                                    <div className="absolute inset-0 flex items-center justify-center bg-white/40 backdrop-blur-sm rounded-3xl">
                                        <div className="bg-red-500 text-white font-black px-5 sm:px-6 py-1.5 sm:py-2 rounded-xl transform -rotate-12 shadow-xl text-sm sm:text-lg tracking-widest uppercase border-4 border-white">
                                            {t.product.outOfStock}
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* Gallery Thumbnails */}
                            {allImages.length > 1 && (
                                <div className="flex flex-wrap justify-center gap-2 mt-auto w-full pt-1">
                                    {allImages.map((img, idx) => {
                                        const isCurrentActive = selectedImage === img || (!selectedImage && img === allImages[0]);
                                        return (
                                            <button
                                                key={`${img}-${idx}`}
                                                onClick={() => setSelectedImage(img)}
                                                className={`w-12 h-12 rounded-xl border-2 transition-all overflow-hidden bg-white p-1 cursor-pointer ${
                                                    isCurrentActive
                                                        ? 'border-secondary shadow-md ring-2 ring-secondary/20 scale-105'
                                                        : 'border-gray-200/80 hover:border-gray-300 opacity-80 hover:opacity-100 hover:scale-102'
                                                }`}
                                            >
                                                <img src={img} alt={`${product.name} ${idx}`} className="w-full h-full object-contain" />
                                            </button>
                                        );
                                    })}
                                </div>
                            )}
                        </div>

                        {/* Content Panel */}
                        <div className="w-full md:w-1/2 p-5 sm:p-6 md:p-8 flex flex-col justify-between md:overflow-y-auto">
                            <div>
                                {/* Brand & Category tags */}
                                <div className="flex items-center gap-2 mb-3 flex-wrap">
                                    {product.brand?.name && (
                                        <span className="text-[10px] font-black text-gray-600 bg-gray-100 px-2.5 py-1 rounded-md uppercase tracking-wider flex items-center gap-1">
                                            <Award size={10} className="text-gray-600" />
                                            {getLocalized(product.brand)}
                                        </span>
                                    )}
                                    {product.category?.name && (
                                        <span className="text-[10px] font-black text-gray-800 bg-secondary/10 px-2.5 py-1 rounded-md uppercase tracking-wider">
                                            {getLocalized(product.category)}
                                        </span>
                                    )}
                                </div>

                                <h1 className="text-lg sm:text-xl md:text-2xl font-black text-primary mb-2 leading-tight">
                                    {getLocalized(product)}
                                </h1>

                                {/* Price Box */}
                                <div className="flex items-baseline gap-2 mb-4 flex-wrap">
                                    <span className="text-2xl sm:text-3xl font-black text-primary">
                                        {formatPrice(priceInfo.finalPrice)}
                                    </span>
                                    {priceInfo.hasDiscount && (
                                        <span className="text-sm sm:text-base font-bold text-gray-600 line-through">
                                            {formatPrice(priceInfo.mainPrice)}
                                        </span>
                                    )}
                                </div>

                                {product.description && (
                                    <p className="text-gray-700 text-xs sm:text-sm mb-5 sm:mb-6 leading-relaxed line-clamp-3">
                                        {getLocalized(product, 'description')}
                                    </p>
                                )}

                                {/* Variations */}
                                {product?.variations && product.variations.length > 0 && (
                                    <div className="space-y-4 mb-6">
                                        {product.variations.map(variation => (
                                            <div key={variation._id}>
                                                <label className="text-xs font-bold text-gray-700 block mb-2 uppercase tracking-wider">
                                                    {getLocalized(variation)}
                                                </label>
                                                <div className="flex flex-wrap gap-2">
                                                    {variation.options.map(option => {
                                                        const inStock = isOptionInStock(option._id);
                                                        const isSelected = selectedOptions[variation._id] === option._id;
                                                        const isColor = isColorVariation(variation);
                                                        const colorHex = isColor ? getColorHex(option.name, option.ar_name, option.color || option.hex) : null;
                                                        return (
                                                            <button
                                                                key={option._id}
                                                                disabled={!inStock}
                                                                onClick={() => handleVariationSelect(variation._id, option._id)}
                                                                className={`px-3 py-2 rounded-xl text-xs font-bold transition-all border-2 flex flex-col items-center gap-1 ${isSelected
                                                                    ? inStock
                                                                        ? 'bg-primary border-primary text-[var(--color-on-primary)] shadow-md'
                                                                        : 'bg-gray-50 border-gray-100 text-gray-300 opacity-60 cursor-not-allowed'
                                                                    : !inStock
                                                                        ? 'bg-gray-50 border-gray-100 text-gray-300 opacity-60 cursor-not-allowed'
                                                                        : 'bg-white border-gray-200 text-gray-800 hover:border-gray-400'
                                                                    }`}
                                                            >
                                                                {typeof option.quantity === 'number' && option.quantity > 0 && option.quantity < 5 && (
                                                                    <span
                                                                        className="inline-flex min-w-6 items-center justify-center rounded-full bg-rose-600 px-2 py-1 text-[11px] font-black leading-none text-white shadow-md shadow-rose-500/40 ring-1 ring-rose-700 motion-safe:animate-bounce"
                                                                        title={t.product.quantity}
                                                                    >
                                                                        {option.quantity}
                                                                    </span>
                                                                )}
                                                                <div className="flex items-center gap-1.5">
                                                                    {colorHex && (
                                                                        <span
                                                                            className={`w-3.5 h-3.5 rounded-full border shadow-xs shrink-0 ${isSelected ? 'border-white ring-1 ring-white/60' : 'border-black/20'}`}
                                                                            style={{ backgroundColor: colorHex }}
                                                                            aria-hidden="true"
                                                                        />
                                                                    )}
                                                                    <span className={!inStock ? 'line-through' : undefined}>{getLocalized(option)}</span>
                                                                </div>
                                                                {!inStock && <span className="text-[9px] opacity-70">{t.product.soldOut}</span>}
                                                            </button>
                                                        );
                                                    })}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>

                            {/* Controls */}
                            {!isOutOfStock ? (
                                <div className="space-y-4 mt-auto">
                                    <div className="flex items-center justify-between">
                                        <label className="text-xs font-bold text-gray-700 uppercase tracking-wider">{t.product.quantity}</label>
                                        <div className="flex items-center gap-3 bg-gray-50 border border-gray-100 rounded-xl p-1 shadow-inner">
                                            <button
                                                onClick={() => setQuantity(q => Math.max(1, q - 1))}
                                                className="w-8 h-8 flex items-center justify-center bg-white border border-gray-100 rounded-lg text-primary hover:text-primary active:scale-90"
                                            >
                                                <Minus size={14} strokeWidth={2.5} />
                                            </button>
                                            <span className="w-6 text-center font-black text-sm">{quantity}</span>
                                            <button
                                                onClick={() => setQuantity(q => Math.min(currentStock, q + 1))}
                                                className="w-8 h-8 flex items-center justify-center bg-white border border-gray-100 rounded-lg text-primary hover:text-primary active:scale-90"
                                            >
                                                <Plus size={14} strokeWidth={2.5} />
                                            </button>
                                        </div>
                                    </div>

                                    <div className="flex flex-col gap-2.5">
                                        <button
                                            onClick={handleAddToCart}
                                            className="w-full py-3 rounded-xl font-black text-sm flex items-center justify-center gap-2 transition-all shadow-md active:scale-[0.98] border-2 bg-white text-primary border-primary hover:bg-primary hover:text-[var(--color-on-primary)]"
                                        >
                                            <ShoppingCart size={16} strokeWidth={2.5} />
                                            {`${t.product.addToCart} • ${formatPrice(priceInfo.finalPrice * quantity)}`}
                                        </button>

                                        <button
                                            onClick={handleBuyNow}
                                            disabled={isBuyingNow}
                                            className="w-full py-3 rounded-xl font-black text-sm flex items-center justify-center gap-2 transition-all shadow-lg active:scale-[0.98] bg-primary text-[var(--color-on-primary)] hover:brightness-90 disabled:opacity-60"
                                        >
                                            {isBuyingNow
                                                ? <Loader2 size={16} className="animate-spin" />
                                                : <Zap size={16} strokeWidth={2.5} />
                                            }
                                            {isBuyingNow ? t.product.processing : t.product.buyNow}
                                        </button>
                                    </div>
                                </div>
                            ) : (
                                <div className="mt-auto rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-center text-xs sm:text-sm font-black uppercase tracking-wider text-red-600">
                                    {t.product.outOfStock}
                                </div>
                            )}
                        </div>
                    </>
                )}
            </div>
        </div>,
        document.body
    );
}
