"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { usePathname } from "next/navigation";
import { calculateShipping, cartSubtotal, storefrontPrice, toSummary, hasPrice, loadPricedCatalogue, withUsdPrice } from "@/lib/commerce";
import { defaultShipping } from "@/lib/defaults";
import { api, ApiError } from "@/lib/api";
import type {
  Address, AddressInput, AdminCapability, AdminRole, Cart, CartLine, Category, CmsSettings,
  ContentPage, Enquiry, Order, PagedResult, Product, ProductStatus, ProductSummary, ShippingSettings, UserProfile
} from "@/types";

export type StoreCurrency = "INR" | "USD";

type Notice = { id: number; message: string; tone: "success" | "error" | "info" };

interface StoreValue {
  hydrated: boolean;
  user: UserProfile | null;
  role?: AdminRole;
  capabilities: AdminCapability[];
  cart: CartLine[];
  wishlist: string[];
  orders: Order[];
  addresses: Address[];
  products: ProductSummary[];
  catalogue: ProductSummary[];
  categories: Category[];
  pageOverrides: Record<string, ContentPage>;
  cms: CmsSettings;
  shipping: ShippingSettings;
  enquiries: Enquiry[];
  notices: Notice[];
  currency: StoreCurrency;
  setCurrency: (next: StoreCurrency) => void;
  cartCount: number;
  subtotalMinor: number;
  shippingMinor: number;
  totalMinor: number;
  notify: (message: string, tone?: Notice["tone"]) => void;
  dismissNotice: (id: number) => void;
  signIn: (email: string, password: string) => Promise<void>;
  signInWithGoogle: (idToken: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  updateProfile: (input: { displayName?: string; phone?: string }) => Promise<UserProfile>;
  logout: () => Promise<void>;
  addToCart: (product: ProductSummary, quantity?: number) => Promise<void>;
  updateQuantity: (bookId: string, quantity: number) => Promise<void>;
  removeFromCart: (bookId: string) => Promise<void>;
  toggleWishlist: (bookId: string) => Promise<void>;
  saveAddress: (address: AddressInput) => Promise<void>;
  removeAddress: (id: string) => Promise<void>;
  checkout: (input: { addressId?: string; address?: AddressInput }) => Promise<Order>;
  refreshOrders: () => Promise<void>;
  requestOrderAction: (orderId: string, action: "cancellation" | "return") => Promise<void>;
  refreshAdminEnquiries: () => Promise<void>;
  saveProduct: (product: Product) => Promise<void>;
  deleteProduct: (product: Product) => Promise<void>;
  saveCategory: (category: Category) => Promise<void>;
  deleteCategory: (category: Category) => Promise<void>;
  moveCategory: (id: string, direction: -1 | 1) => void;
  updateOrder: (id: string, patch: Partial<Order>) => Promise<Order>;
  adjustInventory: (bookId: string, quantity: number, reason?: string) => Promise<void>;
  saveCms: (settings: CmsSettings) => Promise<void>;
  saveShipping: (settings: ShippingSettings) => Promise<void>;
  savePage: (page: ContentPage) => Promise<void>;
  addEnquiry: (enquiry: Omit<Enquiry, "id" | "createdAt" | "status">) => Promise<void>;
  resolveEnquiry: (id: string) => Promise<void>;
  subscribe: (email: string) => Promise<void>;
}

const StoreContext = createContext<StoreValue | null>(null);
const GUEST_CART_KEY = "magentapress-cart";
const GUEST_WISHLIST_KEY = "magentapress-wishlist";
const CURRENCY_KEY = "magentapress-currency";

const readLocal = <T,>(key: string, fallback: T): T => {
  try { return JSON.parse(localStorage.getItem(key) || "null") as T ?? fallback; } catch { return fallback; }
};
const writeLocal = (key: string, value: unknown) => {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage unavailable */ }
};

export function StoreProvider({
  children,
  initialProducts,
  initialCategories,
  initialCms
}: {
  children: React.ReactNode;
  initialProducts: ProductSummary[];
  initialCategories: Category[];
  initialCms: CmsSettings;
}) {
  const [hydrated, setHydrated] = useState(false);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [cart, setCart] = useState<CartLine[]>([]);
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [catalogue, setProducts] = useState(initialProducts);
  const [categories, setCategories] = useState(initialCategories);
  const [pageOverrides, setPageOverrides] = useState<Record<string, ContentPage>>({});
  const [cms, setCms] = useState(initialCms);
  const [shipping, setShipping] = useState(defaultShipping);
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [notices, setNotices] = useState<Notice[]>([]);
  const [currency, setCurrencyState] = useState<StoreCurrency>("INR");

  const products = useMemo(() => catalogue.map(book => storefrontPrice(book, currency)), [catalogue, currency]);

  // A statically rendered cart may predate the last price edit. Refresh the base
  // catalogue once, keeping both admin-entered prices in the same record.
  const pathname = usePathname();
  const reviewingCart = pathname === "/cart" || pathname === "/checkout";
  const refreshPrices = hydrated && reviewingCart && cart.length > 0 && catalogue === initialProducts;
  useEffect(() => {
    if (!refreshPrices) return;
    let active = true;
    async function refresh() {
      const books = await loadPricedCatalogue(path => api.get<PagedResult<ProductSummary>>(path), initialProducts);
      if (active && books.length) setProducts(current => current === initialProducts ? books : current);
    }
    void refresh().catch(() => { /* Keep the server-rendered catalogue when offline. */ });
    return () => { active = false; };
  }, [refreshPrices, initialProducts]);

  const setCurrency = useCallback((next: StoreCurrency) => {
    setCurrencyState(next);
    try { localStorage.setItem(CURRENCY_KEY, next); } catch { /* storage unavailable */ }
  }, []);

  useEffect(() => {
    let saved: string | null = null;
    try { saved = localStorage.getItem(CURRENCY_KEY); } catch { /* storage unavailable */ }
    if (saved === "USD") setCurrencyState("USD");
  }, []);

  const notify = useCallback((message: string, tone: Notice["tone"] = "success") => {
    const id = Date.now() + Math.random();
    setNotices(current => [...current, { id, message, tone }]);
    window.setTimeout(() => setNotices(current => current.filter(item => item.id !== id)), 4500);
  }, []);
  const dismissNotice = (id: number) => setNotices(current => current.filter(item => item.id !== id));

  const handleAuthError = useCallback((error: unknown) => {
    if (error instanceof ApiError && error.status === 401) {
      setUser(null);
      setOrders([]);
      setAddresses([]);
    }
  }, []);

  const loadAccount = useCallback(async () => {
    const [cartResult, wishlistResult, addressResult, orderResult] = await Promise.allSettled([
      api.get<Cart>("cart"),
      api.get<ProductSummary[]>("wishlist"),
      api.get<Address[]>("account/addresses"),
      api.get<Order[]>("orders")
    ]);
    if (cartResult.status === "fulfilled") setCart(cartResult.value.lines);
    if (wishlistResult.status === "fulfilled") setWishlist(wishlistResult.value.map(item => item.id));
    if (addressResult.status === "fulfilled") setAddresses(addressResult.value);
    if (orderResult.status === "fulfilled") setOrders(orderResult.value);
    for (const result of [cartResult, wishlistResult, addressResult, orderResult]) {
      if (result.status === "rejected") handleAuthError(result.reason);
    }
  }, [handleAuthError]);

  // Move any guest cart / wishlist into the authenticated account after sign-in.
  const mergeGuestState = useCallback(async () => {
    const guestCart = readLocal<CartLine[]>(GUEST_CART_KEY, []);
    const guestWishlist = readLocal<string[]>(GUEST_WISHLIST_KEY, []);
    if (!guestCart.length && !guestWishlist.length) return;
    for (const line of guestCart.slice(0, 50)) {
      await api.post("cart/items", { bookId: line.bookId, quantity: line.quantity }).catch(() => undefined);
    }
    if (guestWishlist.length) {
      const saved = await api.get<ProductSummary[]>("wishlist").catch(() => [] as ProductSummary[]);
      for (const bookId of guestWishlist.slice(0, 100)) {
        if (!saved.some(item => item.id === bookId)) await api.post("wishlist/toggle", { bookId }).catch(() => undefined);
      }
    }
    localStorage.removeItem(GUEST_CART_KEY);
    localStorage.removeItem(GUEST_WISHLIST_KEY);
  }, []);

  const refreshAdminEnquiries = useCallback(async () => {
    const value = await api.get<Enquiry[]>("admin/enquiries");
    setEnquiries(value);
  }, []);

  // Session bootstrap: the proxy refreshes expired access tokens transparently.
  useEffect(() => {
    let active = true;
    // Skip the discarded mount when development Strict Mode replays effects.
    queueMicrotask(async () => {
      if (!active) return;
      try {
        const profile = await api.get<UserProfile>("auth/me");
        if (!active) return;
        setUser(profile);
        await mergeGuestState();
        await loadAccount();
        if (profile.capabilities.includes("customers")) {
          await refreshAdminEnquiries().catch(() => undefined);
        }
      } catch {
        if (!active) return;
        setCart(readLocal(GUEST_CART_KEY, []));
        setWishlist(readLocal(GUEST_WISHLIST_KEY, []));
      } finally {
        if (active) setHydrated(true);
      }
    });
    return () => { active = false; };
  }, [mergeGuestState, loadAccount, refreshAdminEnquiries]);

  // Guest cart/wishlist persist locally; signed-in state lives on the server.
  useEffect(() => { if (hydrated && !user) writeLocal(GUEST_CART_KEY, cart); }, [cart, hydrated, user]);
  useEffect(() => { if (hydrated && !user) writeLocal(GUEST_WISHLIST_KEY, wishlist); }, [wishlist, hydrated, user]);

  const signIn = async (email: string, password: string) => {
    const result = await api.post<{ user: UserProfile }>("auth/login", { email, password });
    setUser(result.user);
    await mergeGuestState();
    await loadAccount();
    if (result.user.capabilities.includes("customers")) await refreshAdminEnquiries().catch(() => undefined);
  };

  const signInWithGoogle = async (idToken: string) => {
    const result = await api.post<{ user: UserProfile }>("auth/google", { idToken });
    setUser(result.user);
    await mergeGuestState();
    await loadAccount();
    if (result.user.capabilities.includes("customers")) await refreshAdminEnquiries().catch(() => undefined);
  };

  const register = async (name: string, email: string, password: string) => {
    const result = await api.post<{ user: UserProfile }>("auth/register", { email, password, displayName: name });
    setUser(result.user);
    await mergeGuestState();
    await loadAccount();
  };

  const updateProfile = async (input: { displayName?: string; phone?: string }): Promise<UserProfile> => {
    const updated = await api.patch<UserProfile>("auth/me", input);
    setUser(updated);
    notify("Profile updated");
    return updated;
  };

  const logout = async () => {
    await api.post("auth/logout").catch(() => undefined);
    setUser(null);
    setCart([]);
    setWishlist([]);
    setOrders([]);
    setAddresses([]);
    setEnquiries([]);
    notify("Signed out");
  };

  const addToCart = async (product: ProductSummary, quantity = 1) => {
    if (product.availability !== "available") { notify("This edition is currently unavailable", "error"); return; }
    if (!user) {
      setCart(current => {
        const existing = current.find(line => line.bookId === product.id);
        if (existing) return current.map(line => line.bookId === product.id ? { ...line, quantity: Math.min(10, line.quantity + quantity), lineTotalMinor: Math.min(10, line.quantity + quantity) * line.priceMinor } : line);
        return [...current, {
          bookId: product.id, quantity, title: product.title, author: product.author, type: product.type, slug: product.slug,
          image: product.image, priceMinor: product.priceMinor, currency: product.currency, language: product.language,
          availability: product.availability, lineTotalMinor: product.priceMinor * quantity
        }];
      });
      notify(`${product.title} added to cart`);
      return;
    }
    try {
      const updated = await api.post<Cart>("cart/items", { bookId: product.id, quantity });
      setCart(updated.lines);
      notify(`${product.title} added to cart`);
    } catch (error) {
      handleAuthError(error);
      notify(error instanceof Error ? error.message : "Could not add to cart", "error");
    }
  };

  const updateQuantity = async (bookId: string, quantity: number) => {
    const product = products.find(item => item.id === bookId);
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 10 || (product?.trackInventory && (product.stock == null || quantity > product.stock))) {
      notify("The requested quantity is not available", "error");
      return;
    }
    if (!user) {
      setCart(current => current.map(line => line.bookId === bookId ? { ...line, quantity, lineTotalMinor: quantity * line.priceMinor } : line));
      return;
    }
    try {
      const updated = await api.patch<Cart>(`cart/items/${encodeURIComponent(bookId)}`, { quantity });
      setCart(updated.lines);
    } catch (error) {
      handleAuthError(error);
      notify(error instanceof Error ? error.message : "Could not update quantity", "error");
    }
  };

  const removeFromCart = async (bookId: string) => {
    if (!user) {
      setCart(current => current.filter(line => line.bookId !== bookId));
      return;
    }
    try {
      const updated = await api.delete<Cart>(`cart/items/${encodeURIComponent(bookId)}`);
      setCart(updated.lines);
    } catch (error) {
      handleAuthError(error);
      notify(error instanceof Error ? error.message : "Could not remove the item", "error");
    }
  };

  const toggleWishlist = async (bookId: string) => {
    if (!user) {
      setWishlist(current => current.includes(bookId) ? current.filter(id => id !== bookId) : [...current, bookId]);
      return;
    }
    try {
      const result = await api.post<{ saved: boolean }>("wishlist/toggle", { bookId });
      setWishlist(current => result.saved ? [...new Set([...current, bookId])] : current.filter(id => id !== bookId));
    } catch (error) {
      handleAuthError(error);
      notify(error instanceof Error ? error.message : "Could not update the wishlist", "error");
    }
  };

  const saveAddress = async (input: AddressInput) => {
    if (!user) { notify("Sign in to save an address", "error"); return; }
    try {
      const saved = input.id
        ? await api.put<Address>(`account/addresses/${encodeURIComponent(input.id)}`, input)
        : await api.post<Address>("account/addresses", input);
      setAddresses(current => {
        const rest = current.filter(item => item.id !== saved.id).map(item => saved.isDefault ? { ...item, isDefault: false } : item);
        return [...rest, saved];
      });
      notify("Address saved");
    } catch (error) {
      handleAuthError(error);
      notify(error instanceof Error ? error.message : "Could not save the address", "error");
    }
  };

  const removeAddress = async (id: string) => {
    if (!user) return;
    try {
      await api.delete(`account/addresses/${encodeURIComponent(id)}`);
      setAddresses(current => current.filter(item => item.id !== id));
      notify("Address removed", "info");
    } catch (error) {
      handleAuthError(error);
      notify(error instanceof Error ? error.message : "Could not remove the address", "error");
    }
  };

  const refreshOrders = useCallback(async () => {
    try {
      setOrders(await api.get<Order[]>("orders"));
    } catch (error) {
      handleAuthError(error);
    }
  }, [handleAuthError]);

  const checkout = async (input: { addressId?: string; address?: AddressInput }): Promise<Order> => {
    const order = await api.post<Order>("checkout", { ...input, currency });
    setCart([]);
    setOrders(current => [order, ...current.filter(item => item.id !== order.id)]);
    return order;
  };

  const requestOrderAction = async (orderId: string, action: "cancellation" | "return") => {
    try {
      const updated = await api.post<Order>(`orders/${encodeURIComponent(orderId)}/${action === "cancellation" ? "cancel" : "return"}`);
      setOrders(current => current.map(order => order.id === orderId ? updated : order));
      notify(`${action === "cancellation" ? "Cancellation" : "Return"} request recorded`);
    } catch (error) {
      handleAuthError(error);
      notify(error instanceof Error ? error.message : "The request could not be recorded", "error");
    }
  };

  const pricedCart = useMemo(() => {
    const byId = new Map(products.map(book => [book.id, book]));
    return cart.map(line => {
      const book = byId.get(line.bookId);
      if (!book || !hasPrice(book)) return { ...line, currency: "" };
      return { ...line, currency, priceMinor: book.priceMinor, lineTotalMinor: book.priceMinor * line.quantity };
    });
  }, [cart, products, currency]);
  const subtotalMinor = pricedCart.every(line => line.currency) ? cartSubtotal(pricedCart) : 0;
  const shippingMinor = currency === "INR" ? calculateShipping(subtotalMinor, shipping) : 0;
  const totalMinor = subtotalMinor + shippingMinor;

  // ---- Admin operations (capability-gated by the backend; all actions are audited there) ----

  const saveProduct = async (product: Product) => {
    const payload = {
      id: product.id,
      slug: product.slug,
      title: product.title,
      shortDescription: product.shortDescription,
      description: product.description,
      author: product.author,
      publisher: product.publisher,
      isbn10: product.isbn10 ?? null,
      isbn13: product.isbn13 ?? null,
      edition: product.edition ?? null,
      pages: product.pages ?? null,
      binding: product.binding ?? null,
      type: product.type,
      category: product.category,
      categoryPath: product.categoryPath,
      collection: product.collection,
      series: product.series,
      seriesCode: product.seriesCode,
      language: product.language,
      currency: product.currency,
      price: product.price,
      priceMinor: product.priceMinor,
      priceUsd: product.priceUsd,
      priceMinorUsd: product.priceMinorUsd,
      mrp: product.mrp ?? null,
      sku: product.sku,
      productCode: product.productCode,
      availability: product.availability,
      stock: product.stock ?? 0,
      trackInventory: product.trackInventory,
      shippingNote: product.shippingNote,
      sourceImages: product.sourceImages ?? [],
      image: product.image,
      backImage: product.backImage ?? null,
      spineImage: product.spineImage || null,
      images: product.images,
      status: product.status ?? "published",
      featured: product.featured,
      searchText: product.searchText ?? "",
      sourceUrl: product.sourceUrl ?? "",
      digitalStoragePath: product.digitalStoragePath ?? null,
    };
    const saved = await api.put<Product>(`admin/products/${encodeURIComponent(product.id)}`, payload);
    const summary = withUsdPrice(toSummary(saved), product);
    setProducts(current => current.some(item => item.id === saved.id)
      ? current.map(item => item.id === saved.id ? summary : item)
      : [summary, ...current]);
    notify(`${product.title} saved`);
  };

  const deleteProduct = async (product: Product) => {
    await api.delete(`admin/products/${encodeURIComponent(product.id)}`);
    setProducts(current => current.filter(item => item.id !== product.id));
    notify(`${product.title} unpublished`, "info");
  };

  const saveCategory = async (category: Category) => {
    const saved = await api.put<Category>(`admin/categories/${encodeURIComponent(category.id)}`, {
      id: category.id, name: category.name, slug: category.slug, description: category.description,
      order: category.order ?? 999, status: category.status ?? "published"
    });
    setCategories(current => current.some(item => item.id === saved.id)
      ? current.map(item => item.id === saved.id ? { ...item, ...saved } : item)
      : [...current, saved]);
    notify(`${category.name} saved`);
  };

  const deleteCategory = async (category: Category) => {
    if (products.some(product => product.category === category.id || product.category === category.slug)) {
      notify("Move products to another category before deleting this one", "error");
      return;
    }
    await api.put<Category>(`admin/categories/${encodeURIComponent(category.id)}`, {
      id: category.id, name: category.name, slug: category.slug, description: category.description,
      order: category.order ?? 999, status: "deleted" satisfies ProductStatus
    });
    setCategories(current => current.filter(item => item.id !== category.id));
    notify(`${category.name} removed`, "info");
  };

  const moveCategory = (id: string, direction: -1 | 1) => {
    setCategories(current => {
      const index = current.findIndex(item => item.id === id);
      const target = index + direction;
      if (index < 0 || target < 0 || target >= current.length) return current;
      const next = [...current];
      [next[index], next[target]] = [next[target], next[index]];
      const reordered = next.map((item, position) => ({ ...item, order: position + 1 }));
      for (const item of [reordered[index], reordered[target]]) {
        api.put(`admin/categories/${encodeURIComponent(item.id)}`, {
          id: item.id, name: item.name, slug: item.slug, description: item.description,
          order: item.order, status: item.status ?? "published"
        }).catch(() => notify(`Could not persist the ${item.name} position`, "error"));
      }
      return reordered;
    });
  };

  const updateOrder = async (id: string, patch: Partial<Order>): Promise<Order> => {
    const updated = await api.patch<Order>(`admin/orders/${encodeURIComponent(id)}`, {
      status: patch.status, trackingCode: patch.trackingCode,
      cancellationStatus: patch.cancellationStatus, returnStatus: patch.returnStatus
    });
    notify(`Order ${id} updated`);
    return updated;
  };

  const adjustInventory = async (bookId: string, quantity: number, reason = "manual_adjustment") => {
    if (!Number.isInteger(quantity) || quantity < 0) { notify("Inventory must be a non-negative integer", "error"); return; }
    const product = products.find(item => item.id === bookId);
    const currentStock = product?.trackInventory ? product.stock ?? 0 : 0;
    await api.post("admin/products/inventory", { bookId, delta: quantity - currentStock, reason });
    setProducts(current => current.map(item => item.id === bookId ? { ...item, stock: quantity, trackInventory: true } : item));
    notify("Inventory quantity updated");
  };

  const saveCms = async (settings: CmsSettings) => {
    await api.put("admin/settings/cms", settings);
    setCms(settings);
    notify("Homepage content saved");
  };

  const saveShipping = async (settings: ShippingSettings) => {
    await api.put("admin/settings/shipping", settings);
    setShipping(settings);
    notify("Shipping configuration saved");
  };

  const savePage = async (page: ContentPage) => {
    await api.put(`admin/content/${encodeURIComponent(page.slug)}`, {
      slug: page.slug, title: page.title, content: page.content,
      shortDescription: page.shortDescription, sourceUrl: page.sourceUrl ?? "", status: page.status ?? "published"
    });
    setPageOverrides(current => ({ ...current, [page.slug]: page }));
    notify(`${page.title} saved`);
  };

  const addEnquiry = async (input: Omit<Enquiry, "id" | "createdAt" | "status">) => {
    await api.post("enquiries", input);
    notify("Your enquiry has been recorded");
  };

  const resolveEnquiry = async (id: string) => {
    await api.post(`admin/enquiries/${encodeURIComponent(id)}/resolve`);
    setEnquiries(current => current.map(item => item.id === id ? { ...item, status: "resolved" } : item));
  };

  const subscribe = async (email: string) => {
    const result = await api.post<{ subscribed: boolean; alreadySubscribed: boolean; message: string }>("newsletter/subscribe", { email: email.trim(), source: "footer" });
    notify(result.message || (result.alreadySubscribed ? "You are already subscribed." : "Subscription confirmed."), "success");
  };

  return <StoreContext.Provider value={{
    hydrated, user, role: user?.role, capabilities: user?.capabilities ?? [],
    cart: pricedCart, wishlist, orders, addresses, products, catalogue, categories, pageOverrides, cms, shipping, enquiries, notices,
    currency, setCurrency,
    cartCount: cart.reduce((sum, item) => sum + item.quantity, 0), subtotalMinor, shippingMinor, totalMinor,
    notify, dismissNotice, signIn, signInWithGoogle, register, updateProfile, logout,
    addToCart, updateQuantity, removeFromCart, toggleWishlist, saveAddress, removeAddress,
    checkout, refreshOrders, requestOrderAction, refreshAdminEnquiries,
    saveProduct, deleteProduct, saveCategory, deleteCategory, moveCategory, updateOrder, adjustInventory,
    saveCms, saveShipping, savePage, addEnquiry, resolveEnquiry, subscribe
  }}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const value = useContext(StoreContext);
  if (!value) throw new Error("useStore must be used inside StoreProvider");
  return value;
}
