"use client";
import React from 'react';
import { useGet } from '@/hooks/useGet';
import { ApiResponse, Brand } from '@/types/api';
import { Loader2 } from 'lucide-react';
import Link from 'next/link';
import { useTranslation } from '@/hooks/useTranslation';

interface BrandsProps {
    title?: string;
    subtitle?: string;
    config?: Record<string, any>;
}

export default function DefaultBrands({
    title,
    subtitle
}: BrandsProps) {
    const { t, getLocalized } = useTranslation();
    const { data, isLoading, error } = useGet<ApiResponse<Brand>>(['brands'], '/brand');

    if (isLoading) {
        return (
            <div className="flex justify-center py-12">
                <Loader2 className="animate-spin text-[var(--color-text-muted)]" size={32} />
            </div>
        );
    }
    if (error) return null;

    const brands = (data?.data?.data || []).filter((brand) => brand.is_featured === true);
    if (brands.length === 0) return null;

    const midPoint = Math.ceil(brands.length / 2);
    const firstRow = brands.slice(0, midPoint);
    const secondRow = brands.slice(midPoint);
    const firstRowItems = firstRow.length > 1 ? [...firstRow, ...firstRow, ...firstRow] : firstRow;
    const secondRowItems = secondRow.length > 1 ? [...secondRow, ...secondRow, ...secondRow] : secondRow;

    return (
        <section className="w-full px-3 sm:px-6 py-10 md:py-16 bg-[var(--color-surface)] backdrop-blur-xl rounded-3xl md:rounded-[3rem] border border-[var(--color-border)] shadow-xl overflow-hidden my-6">
            <div className="flex flex-col items-center text-center mb-8 sm:mb-10 px-4 sm:px-6">
                <span className="text-xs font-black uppercase tracking-[0.25em] sm:tracking-[0.3em] text-[var(--color-text-muted)] mb-2 block">
                    {subtitle || t.sections.officialPartners}
                </span>
                <h2 className="text-2xl sm:text-3xl md:text-5xl font-black text-[var(--color-text)] tracking-tight">
                    {title || t.sections.featuredBrands}
                </h2>
            </div>

            <div className="flex flex-col gap-5 sm:gap-6">
                {/* Row 1 */}
                <div className="relative flex overflow-hidden px-2 sm:px-5 md:px-8">
                    <div className="animate-marquee flex items-center gap-4 sm:gap-6 py-2">
                        {firstRowItems.map((brand, idx) => (
                            <Link
                                key={`${brand._id}-r1-${idx}`}
                                href={`/brands#${brand._id}`}
                                className="min-w-[140px] sm:min-w-[160px] md:min-w-[200px] h-24 sm:h-28 md:h-36 bg-[var(--color-background)] backdrop-blur-sm border border-[var(--color-border)] rounded-2xl flex flex-col items-center justify-center gap-2 p-3 sm:p-4 hover:shadow-xl hover:border-[var(--color-text-muted)] transition-all duration-300 group"
                            >
                                <img
                                    src={brand.logo}
                                    alt={getLocalized(brand)}
                                    className="max-w-[85%] max-h-14 object-contain transition-all duration-300 group-hover:scale-105"
                                    onError={(event) => {
                                        event.currentTarget.style.display = 'none';
                                    }}
                                />
                                <span className="text-sm font-bold text-[var(--color-text)] text-center line-clamp-1">{getLocalized(brand)}</span>
                            </Link>
                        ))}
                    </div>
                </div>

                {/* Row 2 (if enough brands) */}
                {secondRow.length > 0 && (
                    <div className="relative flex overflow-hidden px-5 md:px-8">
                        <div className="animate-marquee-reverse flex items-center gap-6 py-2">
                            {secondRowItems.map((brand, idx) => (
                                <Link
                                    key={`${brand._id}-r2-${idx}`}
                                    href={`/brands#${brand._id}`}
                                    className="min-w-[160px] md:min-w-[200px] h-28 md:h-36 bg-[var(--color-background)] backdrop-blur-sm border border-[var(--color-border)] rounded-2xl flex flex-col items-center justify-center gap-2 p-4 hover:shadow-xl hover:border-[var(--color-text-muted)] transition-all duration-300 group"
                                >
                                    <img
                                        src={brand.logo}
                                        alt={getLocalized(brand)}
                                        className="max-w-[85%] max-h-14 object-contain transition-all duration-300 group-hover:scale-105"
                                        onError={(event) => {
                                            event.currentTarget.style.display = 'none';
                                        }}
                                    />
                                    <span className="text-sm font-bold text-[var(--color-text)] text-center line-clamp-1">{getLocalized(brand)}</span>
                                </Link>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </section>
    );
}