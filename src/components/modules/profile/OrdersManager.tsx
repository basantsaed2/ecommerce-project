"use client";
import React, { useState } from 'react';
import { useGet } from '@/hooks/useGet';
import { useStoreSettings } from '@/hooks/useStoreSettings';
import { Loader2, Package, ChevronRight, FileText, X, CheckCircle2, Clock, MapPin, CreditCard, Store, AlertCircle, Truck } from 'lucide-react';
import Link from 'next/link';
import { toast } from 'sonner';
import { useTranslation } from '@/hooks/useTranslation';
import { getOrderStatusLabel } from '@/utils/shipping/bostaStatus';

export default function OrdersManager() {
    const { logoUrl } = useStoreSettings();
    const { t, language, getLocalized, formatPrice } = useTranslation();
    const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);

    // Fetch My Orders
    const { data: ordersData, isLoading: isFetchingOrders } = useGet<any>(
        ['orders'],
        '/order/my-orders'
    );
    const orders = ordersData?.data?.orders || ordersData?.orders || [];

    // Fetch Specific Order Detail when selected
    const { data: orderDetailData, isLoading: isFetchingDetail } = useGet<any>(
        ['order', selectedOrderId],
        `/order/${selectedOrderId}`,
        { enabled: !!selectedOrderId }
    );
    const orderDetails = orderDetailData?.data?.order || orderDetailData?.order;

    if (isFetchingOrders) {
        return <div className="flex justify-center p-12"><Loader2 className="animate-spin text-gray-400" size={32} /></div>;
    }

    if (orders.length === 0) {
        return (
            <div className="p-12 border-2 border-dashed border-gray-200 rounded-3xl text-center bg-gray-50/50">
                <Package className="mx-auto text-gray-300 mb-4" size={48} />
                <p className="text-gray-500 font-black text-xl mb-2">{t.profile.orderEmptyTitle}</p>
                <p className="text-gray-400 text-sm max-w-xs mx-auto">{t.profile.orderEmptyDescription}</p>
            </div>
        );
    }

    return (
        <div className="space-y-6 relative">
            <h2 className="text-2xl font-black text-primary tracking-tight mb-6">{t.profile.orderHistory}</h2>
            
            <div className="grid grid-cols-1 gap-4">
                {orders.map((order: any) => (
                    <div 
                        key={order._id} 
                        onClick={() => setSelectedOrderId(order._id)}
                        className="bg-white border-2 border-gray-100 rounded-2xl sm:rounded-[24px] p-4 sm:p-6 cursor-pointer hover:border-secondary transition-all hover:shadow-xl hover:shadow-secondary/10 group flex flex-col md:flex-row md:items-center justify-between gap-4"
                    >
                        <div className="flex items-center gap-3.5 sm:gap-5 min-w-0">
                            <div className="w-12 h-12 sm:w-14 sm:h-14 bg-gray-50 rounded-2xl flex items-center justify-center text-gray-400 group-hover:bg-secondary group-hover:text-white transition-colors shrink-0">
                                <Package size={22} />
                            </div>
                            <div className="min-w-0">
                                <p className="text-[10px] font-black uppercase tracking-widest text-gray-400">
                                    {t.tracking.reference}
                                </p>
                                <p className="font-black text-primary text-base sm:text-lg font-mono truncate">
                                    {order.reference || `#${order._id.slice(-6).toUpperCase()}`}
                                </p>
                                <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mt-1">
                                    {new Date(order.createdAt).toLocaleDateString(language === 'ar' ? 'ar-EG' : 'en-US')}
                                </p>
                            </div>
                        </div>
                        
                        <div className="flex flex-wrap items-center gap-3 sm:gap-6 justify-between md:justify-end">
                            <div className="text-start md:text-end">
                                <p className="font-black text-secondary text-base sm:text-lg">{formatPrice(order.totalOrderPrice || order.totalPrice || order.totalAmount || 0)}</p>
                                <div className="mt-1 flex flex-wrap items-center gap-1.5 sm:gap-2">
                                    <span className={`px-2.5 py-1 text-[10px] font-black uppercase tracking-widest rounded-lg flex items-center gap-1 ${
                                        order.status === 'delivered' ? 'bg-green-100 text-green-700' :
                                        ['cancelled', 'canceled', 'rejected'].includes(order.status) ? 'bg-red-100 text-red-700' :
                                        order.status === 'out_for_delivery' || order.status === 'shipped' ? 'bg-purple-100 text-purple-700' :
                                        order.status === 'returned' ? 'bg-orange-100 text-orange-700' :
                                        order.status === 'failed_to_deliver' ? 'bg-rose-100 text-rose-700' :
                                        order.status === 'processing' ? 'bg-blue-100 text-blue-700' :
                                        'bg-amber-100 text-amber-700'
                                    }`}>
                                        {order.status === 'pending' && <Clock size={10} />}
                                        {order.status === 'delivered' && <CheckCircle2 size={10} />}
                                        {order.status === 'out_for_delivery' && <Truck size={10} />}
                                        {order.status === 'pending' ? t.profile.pendingStatus
                                            : order.status === 'delivered' ? t.tracking.delivered
                                            : ['cancelled', 'canceled', 'rejected'].includes(order.status) ? t.tracking.cancelled
                                            : order.status === 'shipped' ? t.tracking.shipped
                                            : order.status === 'out_for_delivery' ? (t.tracking.outForDelivery || (language === 'ar' ? 'خرج للتوصيل' : 'Out for Delivery'))
                                            : order.status === 'returned' ? (t.tracking.returned || (language === 'ar' ? 'مرتجع' : 'Returned'))
                                            : order.status === 'failed_to_deliver' ? (t.tracking.failedToDeliver || (language === 'ar' ? 'تعذر التوصيل' : 'Failed to deliver'))
                                            : order.status === 'processing' ? t.profile.processingStatus
                                            : getOrderStatusLabel(order.status, language === 'ar')}
                                    </span>
                                    <span className={`px-2.5 py-1 text-[10px] font-black uppercase tracking-widest rounded-lg ${
                                        order.paymentStatus === 'paid' ? 'bg-green-100 text-green-600' :
                                        ['failed', 'unpaid'].includes(order.paymentStatus) ? 'bg-red-100 text-red-600' :
                                        'bg-yellow-100 text-yellow-600'
                                    }`}>
                                        {order.paymentStatus === 'paid' ? t.profile.paidStatus
                                            : order.paymentStatus === 'failed' ? t.profile.failedStatus
                                            : order.paymentStatus === 'unpaid' ? t.profile.unpaidStatus
                                            : order.paymentStatus || t.profile.paymentPendingStatus}
                                    </span>
                                    {order.orderType === 'pickup' && order.warehouse && (
                                        <span className="px-2.5 py-1 text-[10px] font-black uppercase tracking-widest rounded-lg bg-gray-100 text-gray-600 flex items-center gap-1">
                                            <Store size={10} /> {order.warehouse.name}
                                        </span>
                                    )}
                                </div>
                            </div>
                            <Link
                                href={`/order-tracking?ref=${encodeURIComponent(order.reference || order._id)}`}
                                onClick={(event) => event.stopPropagation()}
                                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-secondary/10 text-secondary text-[10px] font-black uppercase tracking-widest hover:bg-secondary hover:text-white transition-colors"
                            >
                                <Truck size={14} /> {t.tracking.trackButton}
                            </Link>
                            <ChevronRight className="text-gray-300 group-hover:text-secondary transition-colors" />
                        </div>
                    </div>
                ))}
            </div>

            {/* Order Details Modal Overlay */}
            {selectedOrderId && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-primary/40 backdrop-blur-sm">
                    <div className="bg-white rounded-3xl sm:rounded-[40px] w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl relative custom-scrollbar">
                        <button 
                            onClick={() => setSelectedOrderId(null)}
                            className="absolute top-4 right-4 sm:top-6 sm:right-6 w-9 h-9 sm:w-10 sm:h-10 bg-gray-50 text-gray-500 rounded-full flex items-center justify-center hover:bg-red-50 hover:text-red-500 transition-colors z-10"
                        >
                            <X size={20} />
                        </button>
                        
                        <div className="p-5 sm:p-8 md:p-12">
                            {isFetchingDetail ? (
                                <div className="flex flex-col items-center justify-center py-20 text-gray-400">
                                    <Loader2 className="animate-spin mb-4" size={40} />
                                    <p className="font-bold uppercase tracking-widest text-xs">{t.profile.orderDetailsLoading}</p>
                                </div>
                            ) : orderDetails ? (
                                <div>
                                    <div className="flex items-center gap-4 mb-8">
                                        <div className="w-16 h-16 bg-primary/5 text-primary rounded-2xl flex items-center justify-center">
                                            <FileText size={32} />
                                        </div>
                                        <div>
                                            <h3 className="text-2xl font-black text-primary">{t.profile.orderDetailsTitle}</h3>
                                            <p className="text-gray-400 font-bold tracking-widest text-xs uppercase mt-1">
                                                {t.tracking.reference}: <span className="font-mono text-primary">{orderDetails.reference || orderDetails._id}</span>
                                            </p>
                                        </div>
                                    </div>

                                    {/* Status & Live Description */}
                                    {orderDetails.statusDescription && (
                                        <div className="mb-6 px-4 py-3 bg-amber-50/80 border border-amber-200/60 rounded-2xl flex items-center gap-2.5 text-xs text-amber-800 font-bold">
                                            <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse shrink-0" />
                                            <span>{orderDetails.statusDescription}</span>
                                        </div>
                                    )}

                                    {/* Products List */}
                                    <div className="space-y-4 mb-10">
                                        <h4 className="text-xs font-black text-gray-400 uppercase tracking-widest mb-4 border-b border-gray-100 pb-2">{t.profile.items}</h4>
                                        {(orderDetails.cartItems || orderDetails.products || orderDetails.items || []).map((item: any) => {
                                            const isPopulated = item.product && typeof item.product === 'object';
                                            const productName = isPopulated ? getLocalized(item.product) : `${t.profile.productId}: ${item.product}`;
                                            const productImage = isPopulated && item.product.image ? item.product.image : logoUrl;

                                            return (
                                                <div key={item._id || (isPopulated ? item.product._id : item.product)} className="flex gap-4 items-center bg-gray-50 p-4 rounded-2xl">
                                                    <div className="w-16 h-16 bg-white rounded-xl p-2 shrink-0">
                                                        <img src={productImage} alt={productName} className="w-full h-full object-contain" />
                                                    </div>
                                                    <div className="flex-1">
                                                        <p className="font-bold text-sm line-clamp-1 text-primary">{productName}</p>
                                                        <p className="text-[10px] text-gray-400 font-black uppercase tracking-widest mt-1">{t.profile.quantityLabel}: {item.quantity}</p>
                                                    </div>
                                                    <div className="font-black text-secondary">
                                                        {formatPrice(item.price * item.quantity)}
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>

                                    {/* Metadata */}
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-gray-50 p-6 rounded-3xl mb-8">
                                        <div>
                                            <p className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-gray-400 mb-2">
                                                {orderDetails.orderType === 'pickup' ? <Store size={12} /> : <MapPin size={12} />} 
                                                {orderDetails.orderType === 'pickup' ? t.profile.pickupBranch : t.profile.shippingDetails}
                                            </p>
                                            {orderDetails.orderType === 'pickup' ? (
                                                <div className="text-sm font-bold text-primary">
                                                    <p>{orderDetails.warehouse?.name || t.profile.unknownBranch}</p>
                                                </div>
                                            ) : orderDetails.shippingAddress ? (
                                                <div className="text-sm font-bold text-primary">
                                                    <p>{orderDetails.shippingAddress.details || orderDetails.shippingAddress.street}</p>
                                                    <p className="text-gray-500 uppercase text-[10px] mt-1 font-black">
                                                        {orderDetails.shippingAddress.city && `${orderDetails.shippingAddress.city} • `} 
                                                        {orderDetails.shippingAddress.zone || ''}
                                                    </p>
                                                </div>
                                            ) : (
                                                <p className="text-sm font-bold text-gray-500">{t.profile.addressUnavailable}</p>
                                            )}
                                        </div>
                                        <div>
                                            <p className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-gray-400 mb-2">
                                                <CreditCard size={12} /> {t.profile.payment}
                                            </p>
                                            <div className="space-y-1">
                                                {orderDetails.paymentMethod ? (
                                                    <p className="text-sm font-bold text-primary uppercase inline-block mr-3">
                                                        {typeof orderDetails.paymentMethod === 'string' ? orderDetails.paymentMethod : orderDetails.paymentMethod.name || t.profile.manualPayment}
                                                    </p>
                                                ) : (
                                                    <p className="text-sm font-bold text-gray-500 inline-block mr-3">{t.profile.notSpecified}</p>
                                                )}
                                                <span className={`text-[10px] font-black uppercase tracking-widest px-2 py-0.5 rounded inline-block align-middle ${
                                                    orderDetails.paymentStatus === 'paid' ? 'bg-green-100 text-green-600' :
                                                    ['failed'].includes(orderDetails.paymentStatus) ? 'bg-red-100 text-red-600' :
                                                    'bg-yellow-100 text-yellow-600'
                                                }`}>
                                                    {orderDetails.paymentStatus === 'paid' ? t.profile.paidStatus
                                                        : orderDetails.paymentStatus === 'failed' ? t.profile.failedStatus
                                                        : orderDetails.paymentStatus === 'unpaid' ? t.profile.unpaidStatus
                                                        : orderDetails.paymentStatus || t.profile.paymentPendingStatus}
                                                </span>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Total */}
                                    <div className="flex items-center justify-between pt-6 border-t border-gray-100">
                                        <span className="text-lg font-black text-gray-400">{t.profile.orderTotal}</span>
                                        <span className="text-3xl font-black text-primary">{formatPrice(orderDetails.totalOrderPrice || orderDetails.totalPrice || orderDetails.totalAmount || 0)}</span>
                                    </div>

                                    <Link
                                        href={`/order-tracking?ref=${encodeURIComponent(orderDetails.reference || orderDetails._id)}`}
                                        className="mt-6 w-full inline-flex items-center justify-center gap-2 px-6 py-3 rounded-2xl bg-secondary text-white font-black text-sm hover:opacity-90 transition-all"
                                    >
                                        <Truck size={16} /> {t.tracking.trackButton}
                                    </Link>

                                </div>
                            ) : (
                                <div className="text-center py-20 text-gray-400">
                                    <p className="font-bold">{t.profile.orderDetailsError}</p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}

        </div>
    );
}
