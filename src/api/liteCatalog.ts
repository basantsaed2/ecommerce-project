import axios from 'axios';
import type { StoreLanguage } from '@/types/storeSettings';

export interface LiteCategory {
    _id: string;
    name: string;
    ar_name?: string;
    image?: string;
}

export interface LiteProductOption {
    _id: string;
    name: string;
    ar_name?: string;
    price?: number;
    quantity?: number;
    tax?: number;
    discount?: number;
    final_price?: number;
}

export interface LiteProductVariation {
    _id: string;
    name: string;
    ar_name?: string;
    options: LiteProductOption[];
}

export interface LiteProduct {
    _id: string;
    name: string;
    ar_name?: string;
    price: number;
    main_price?: number;
    image?: string;
    discount?: number;
    tax?: number;
    final_price?: number;
    quantity?: number;
    show_quantity?: boolean;
    gallery_product?: string[];
    variations?: LiteProductVariation[];
}

interface LiteListResponse<T> {
    success: boolean;
    data: {
        message: string;
        data: T[];
    };
}

interface LiteItemResponse<T> {
    success: boolean;
    data: {
        message: string;
        data: T;
    };
}

const liteCatalogApi = axios.create({
    baseURL: `${process.env.NEXT_PUBLIC_API_URL || ''}/api/store`,
    timeout: 15000,
    headers: {
        Accept: 'application/json',
    },
});

export async function getLiteCategories(language: StoreLanguage): Promise<LiteCategory[]> {
    const { data } = await liteCatalogApi.get<LiteListResponse<LiteCategory>>('/category/lite', {
        params: { lang: language },
    });
    return data.data.data;
}

export async function getLiteCategoryProducts(
    categoryId: string,
    language: StoreLanguage
): Promise<LiteProduct[]> {
    const { data } = await liteCatalogApi.get<LiteListResponse<LiteProduct>>(
        `/product/lite/category/${encodeURIComponent(categoryId)}`,
        { params: { lang: language } }
    );
    return data.data.data;
}

export async function getLiteProduct(
    productId: string,
    language: StoreLanguage
): Promise<LiteProduct> {
    const { data } = await liteCatalogApi.get<LiteItemResponse<LiteProduct>>(
        `/product/lite/${encodeURIComponent(productId)}`,
        { params: { lang: language } }
    );
    return data.data.data;
}
