"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import {
  createUserWithEmailAndPassword, GoogleAuthProvider, onAuthStateChanged,
  sendPasswordResetEmail, signInWithEmailAndPassword, signInWithPopup, signOut, updateProfile
} from "firebase/auth";
import { collection, deleteDoc, doc, getDoc, onSnapshot, orderBy, query, setDoc, where } from "firebase/firestore";
import { httpsCallable } from "firebase/functions";
import { firebaseConfigured, getClientFirebase } from "@/lib/firebase/client";
import { calculateShipping, cartSubtotal, isServiceablePincode, toSummary } from "@/lib/commerce";
import { defaultCms, defaultShipping } from "@/lib/defaults";
import type {
  Address, AdminRole, CartLine, Category, CmsSettings, ContentPage, Enquiry,
  Order, Product, ProductSummary, ShippingSettings, UserProfile
} from "@/types";

type Notice = { id: number; message: string; tone: "success" | "error" | "info" };
export type PaymentStart = { orderId: string; paymentId: string; provider: "emulator" | "razorpay"; amountMinor: number; currency: "INR"; razorpayOrderId?: string; keyId?: string };

interface StoreValue {
  hydrated: boolean;
  mode: "preview" | "firebase";
  user: UserProfile | null;
  role?: AdminRole;
  cart: CartLine[];
  wishlist: string[];
  orders: Order[];
  addresses: Address[];
  products: ProductSummary[];
  categories: Category[];
  pageOverrides: Record<string, ContentPage>;
  cms: CmsSettings;
  shipping: ShippingSettings;
  enquiries: Enquiry[];
  notices: Notice[];
  cartCount: number;
  subtotalMinor: number;
  shippingMinor: number;
  totalMinor: number;
  notify: (message: string, tone?: Notice["tone"]) => void;
  dismissNotice: (id: number) => void;
  signIn: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  googleSignIn: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  logout: () => Promise<void>;
  addToCart: (product: ProductSummary, quantity?: number) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  removeFromCart: (productId: string) => void;
  toggleWishlist: (productId: string) => void;
  saveAddress: (address: Omit<Address, "id"> & { id?: string }) => void;
  removeAddress: (id: string) => void;
  createOrder: (address: Address) => Promise<PaymentStart | null>;
  completeTestPayment: (orderId: string) => Promise<void>;
  requestOrderAction: (orderId: string, action: "cancellation" | "return") => void;
  saveProduct: (product: Product) => Promise<void>;
  deleteProduct: (product: Product) => Promise<void>;
  saveCategory: (category: Category) => void;
  deleteCategory: (category: Category) => void;
  moveCategory: (id: string, direction: -1 | 1) => void;
  updateOrder: (id: string, patch: Partial<Order>) => Promise<void>;
  adjustInventory: (productId: string, quantity: number) => Promise<void>;
  saveCms: (settings: CmsSettings) => Promise<void>;
  saveShipping: (settings: ShippingSettings) => Promise<void>;
  savePage: (page: ContentPage) => Promise<void>;
  addEnquiry: (enquiry: Omit<Enquiry, "id" | "createdAt" | "status">) => Promise<void>;
  resolveEnquiry: (id: string) => void;
  subscribe: (email: string) => Promise<void>;
  enterPreviewAdmin: () => void;
  setPreviewRole: (role: AdminRole) => void;
}

const StoreContext = createContext<StoreValue | null>(null);
const readLocal = <T,>(key: string, fallback: T): T => {
  try { return JSON.parse(localStorage.getItem(key) || "null") as T ?? fallback; } catch { return fallback; }
};
const writeLocal = (key: string, value: unknown) => localStorage.setItem(key, JSON.stringify(value));
const previewUserKey = "magentapress-preview-user";

export function StoreProvider({
  children,
  initialProducts,
  initialCategories,
  initialCms = defaultCms
}: {
  children: React.ReactNode;
  initialProducts: ProductSummary[];
  initialCategories: Category[];
  initialCms?: CmsSettings;
}) {
  const mode = firebaseConfigured() ? "firebase" : "preview";
  const [hydrated, setHydrated] = useState(false);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [previewRole, setPreviewRoleState] = useState<AdminRole | undefined>();
  const [cart, setCart] = useState<CartLine[]>([]);
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [products, setProducts] = useState(initialProducts);
  const [categories, setCategories] = useState(initialCategories);
  const [pageOverrides, setPageOverrides] = useState<Record<string, ContentPage>>({});
  const [cms, setCms] = useState(initialCms);
  const [shipping, setShipping] = useState(defaultShipping);
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [notices, setNotices] = useState<Notice[]>([]);
  const [remoteReady, setRemoteReady] = useState(false);

  const notify = useCallback((message: string, tone: Notice["tone"] = "success") => {
    const id = Date.now() + Math.random();
    setNotices(current => [...current, { id, message, tone }]);
    window.setTimeout(() => setNotices(current => current.filter(item => item.id !== id)), 4500);
  }, []);
  const dismissNotice = (id: number) => setNotices(current => current.filter(item => item.id !== id));

  useEffect(() => {
    const firebase = getClientFirebase();
    if (!firebase) {
      setUser(readLocal<UserProfile | null>(previewUserKey, null));
      setPreviewRoleState(readLocal<AdminRole | undefined>("magentapress-preview-role", undefined));
      setCart(readLocal("magentapress-cart", []));
      setWishlist(readLocal("magentapress-wishlist", []));
      setOrders(readLocal("magentapress-orders", []));
      setAddresses(readLocal("magentapress-addresses", []));
      setProducts(readLocal("magentapress-admin-products", initialProducts));
      setCategories(readLocal("magentapress-admin-categories", initialCategories));
      setPageOverrides(readLocal("magentapress-page-overrides", {}));
      setCms(readLocal("magentapress-cms", initialCms));
      setShipping(readLocal("magentapress-shipping", defaultShipping));
      setEnquiries(readLocal("magentapress-enquiries", []));
      setHydrated(true);
      return;
    }
    const offCms = onSnapshot(doc(firebase.db, "settings", "store"), snapshot => { const value = snapshot.data()?.cms; if (value) setCms(value as CmsSettings); });
    const offShipping = onSnapshot(doc(firebase.db, "settings", "shipping-public"), snapshot => { if (snapshot.exists()) setShipping(snapshot.data() as ShippingSettings); });
    const unsubscribe = onAuthStateChanged(firebase.auth, async firebaseUser => {
      setRemoteReady(false);
      if (!firebaseUser) {
        setUser(null);
        setOrders([]);
        setAddresses([]);
        setRemoteReady(true);
        setHydrated(true);
        return;
      }
      const token = await firebaseUser.getIdTokenResult();
      const profile = await getDoc(doc(firebase.db, "users", firebaseUser.uid));
      setUser({
        uid: firebaseUser.uid,
        email: firebaseUser.email || "",
        displayName: firebaseUser.displayName || profile.data()?.displayName || firebaseUser.email?.split("@")[0] || "Reader",
        phone: profile.data()?.phone,
        role: token.claims.role as AdminRole | undefined
      });
      const [cartSnap, wishlistSnap] = await Promise.all([
        getDoc(doc(firebase.db, "carts", firebaseUser.uid)),
        getDoc(doc(firebase.db, "wishlists", firebaseUser.uid))
      ]);
      if (cartSnap.exists()) setCart(cartSnap.data().items || []);
      if (wishlistSnap.exists()) setWishlist(wishlistSnap.data().productIds || []);
      setRemoteReady(true);
      setHydrated(true);
    });
    return () => { unsubscribe(); offCms(); offShipping(); };
  }, [initialCategories, initialCms, initialProducts]);

  useEffect(() => {
    if (!hydrated || !user || mode !== "firebase") return;
    const firebase = getClientFirebase();
    if (!firebase) return;
    const ordersQuery = query(collection(firebase.db, "orders"), where("uid", "==", user.uid), orderBy("createdAt", "desc"));
    const addressQuery = query(collection(firebase.db, "addresses"), where("uid", "==", user.uid));
    const offOrders = onSnapshot(ordersQuery, snapshot => setOrders(snapshot.docs.map(item => ({ id: item.id, ...item.data() }) as Order)));
    const offAddresses = onSnapshot(addressQuery, snapshot => setAddresses(snapshot.docs.map(item => ({ id: item.id, ...item.data() }) as Address)));
    return () => { offOrders(); offAddresses(); };
  }, [hydrated, mode, user]);

  useEffect(() => { if (hydrated && mode === "preview") writeLocal("magentapress-cart", cart); }, [cart, hydrated, mode]);
  useEffect(() => { if (hydrated && mode === "preview") writeLocal("magentapress-wishlist", wishlist); }, [wishlist, hydrated, mode]);
  useEffect(() => { if (hydrated && mode === "preview") writeLocal("magentapress-orders", orders); }, [orders, hydrated, mode]);
  useEffect(() => { if (hydrated && mode === "preview") writeLocal("magentapress-addresses", addresses); }, [addresses, hydrated, mode]);
  useEffect(() => { if (hydrated && mode === "preview") writeLocal("magentapress-admin-products", products); }, [products, hydrated, mode]);
  useEffect(() => { if (hydrated && mode === "preview") writeLocal("magentapress-admin-categories", categories); }, [categories, hydrated, mode]);
  useEffect(() => { if (hydrated && mode === "preview") writeLocal("magentapress-page-overrides", pageOverrides); }, [pageOverrides, hydrated, mode]);
  useEffect(() => { if (hydrated && mode === "preview") writeLocal("magentapress-cms", cms); }, [cms, hydrated, mode]);
  useEffect(() => { if (hydrated && mode === "preview") writeLocal("magentapress-shipping", shipping); }, [shipping, hydrated, mode]);
  useEffect(() => { if (hydrated && mode === "preview") writeLocal("magentapress-enquiries", enquiries); }, [enquiries, hydrated, mode]);

  useEffect(() => {
    if (!remoteReady || mode !== "firebase" || !user) return;
    const firebase = getClientFirebase();
    if (!firebase) return;
    void setDoc(doc(firebase.db, "carts", user.uid), { items: cart, updatedAt: new Date() });
    void setDoc(doc(firebase.db, "wishlists", user.uid), { productIds: wishlist, updatedAt: new Date() });
  }, [cart, wishlist, mode, remoteReady, user]);

  const signIn = async (email: string, password: string) => {
    const firebase = getClientFirebase();
    if (firebase) await signInWithEmailAndPassword(firebase.auth, email, password);
    else {
      const profile = { uid: `preview-${email.toLowerCase()}`, email, displayName: email.split("@")[0] };
      setUser(profile); writeLocal(previewUserKey, profile);
      notify("Signed in to the local preview workspace", "info");
    }
  };

  const register = async (name: string, email: string, password: string) => {
    const firebase = getClientFirebase();
    if (firebase) {
      const credential = await createUserWithEmailAndPassword(firebase.auth, email, password);
      await updateProfile(credential.user, { displayName: name });
      await setDoc(doc(firebase.db, "users", credential.user.uid), { email, displayName: name, createdAt: new Date(), updatedAt: new Date() });
    } else {
      const profile = { uid: `preview-${email.toLowerCase()}`, email, displayName: name };
      setUser(profile); writeLocal(previewUserKey, profile);
      notify("Local preview account created; no cloud account was created", "info");
    }
  };

  const googleSignIn = async () => {
    const firebase = getClientFirebase();
    if (!firebase) throw new Error("Google sign-in is unavailable in preview. Configure Firebase Authentication to enable it.");
    await signInWithPopup(firebase.auth, new GoogleAuthProvider());
  };

  const resetPassword = async (email: string) => {
    const firebase = getClientFirebase();
    if (!firebase) throw new Error("Password reset email is unavailable in preview. Configure Firebase Authentication to enable it.");
    await sendPasswordResetEmail(firebase.auth, email);
  };

  const logout = async () => {
    const firebase = getClientFirebase();
    if (firebase) await signOut(firebase.auth);
    setUser(null); setPreviewRoleState(undefined);
    localStorage.removeItem(previewUserKey); localStorage.removeItem("magentapress-preview-role");
    notify("Signed out");
  };

  const addToCart = (product: ProductSummary, quantity = 1) => {
    if (product.availability !== "available") { notify("This edition is currently unavailable", "error"); return; }
    setCart(current => {
      const existing = current.find(line => line.productId === product.id);
      if (existing) return current.map(line => line.productId === product.id ? { ...line, quantity: Math.min(10, line.quantity + quantity) } : line);
      return [...current, {
        productId: product.id, quantity, title: product.title, author: product.author, type: product.type, slug: product.slug, image: product.image,
        priceMinor: product.priceMinor, currency: product.currency, language: product.language, availability: product.availability
      }];
    });
    notify(`${product.title} added to cart`);
  };

  const updateQuantity = (productId: string, quantity: number) => {
    const product = products.find(item => item.id === productId);
    if (!product || !Number.isInteger(quantity) || quantity < 1 || quantity > 10 || (product.trackInventory && (product.stock === null || quantity > product.stock))) {
      notify("The requested quantity is not available", "error"); return;
    }
    setCart(current => current.map(line => line.productId === productId ? { ...line, quantity } : line));
  };

  const removeFromCart = (productId: string) => setCart(current => current.filter(line => line.productId !== productId));
  const toggleWishlist = (productId: string) => setWishlist(current => current.includes(productId) ? current.filter(id => id !== productId) : [...current, productId]);

  const saveAddress = (input: Omit<Address, "id"> & { id?: string }) => {
    if (!user) { notify("Sign in to save an address", "error"); return; }
    const address = { ...input, id: input.id || crypto.randomUUID() };
    setAddresses(current => [...current.filter(item => item.id !== address.id).map(item => input.isDefault ? { ...item, isDefault: false } : item), address]);
    if (mode === "firebase") {
      const firebase = getClientFirebase();
      if (firebase) void setDoc(doc(firebase.db, "addresses", address.id), { ...address, uid: user.uid });
    }
  };
  const removeAddress = (id: string) => {
    setAddresses(current => current.filter(item => item.id !== id));
    if (mode === "firebase") {
      const firebase = getClientFirebase();
      if (firebase) void deleteDoc(doc(firebase.db, "addresses", id));
    }
    notify("Address removed", "info");
  };

  const subtotalMinor = cartSubtotal(cart);
  const shippingMinor = calculateShipping(subtotalMinor, shipping);
  const totalMinor = subtotalMinor + shippingMinor;

  const adminRequest = async (path: string, method: string, payload?: unknown) => {
    const firebase = getClientFirebase();
    const token = await firebase?.auth.currentUser?.getIdToken();
    const response = await fetch(path, {
      method,
      headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: payload ? JSON.stringify(payload) : undefined
    });
    if (!response.ok) throw new Error((await response.json()).error || "Admin request failed");
    return response.json();
  };

  const createOrder = async (address: Address): Promise<PaymentStart | null> => {
    if (!user) { notify("Sign in before checkout", "error"); return null; }
    if (!cart.length) { notify("Your cart is empty", "error"); return null; }
    if (!isServiceablePincode(address.pincode, shipping)) { notify("This pincode is not currently serviceable", "error"); return null; }
    if (mode === "preview") {
      const order: Order = {
        id: `MP-${Date.now().toString().slice(-10)}`, uid: user.uid, email: user.email,
        items: cart, subtotalMinor, shippingMinor, totalMinor, currency: "INR",
        status: "payment_pending", paymentStatus: "pending", paymentProvider: "emulator",
        address, createdAt: new Date().toISOString()
      };
      setOrders(current => [order, ...current]);
      notify("Preview order created. No real payment has been taken.", "info");
      return { orderId: order.id, paymentId: `preview-${order.id}`, provider: "emulator", amountMinor: order.totalMinor, currency: "INR" };
    }
    const firebase = getClientFirebase();
    if (!firebase) return null;
    const callable = httpsCallable(firebase.functions, "createPayment");
    const result = await callable({ address, items: cart.map(line => ({ productId: line.productId, quantity: line.quantity })) });
    return result.data as PaymentStart;
  };

  const completeTestPayment = async (orderId: string) => {
    if (process.env.NEXT_PUBLIC_ALLOW_EMULATOR_PAYMENT !== "true") { notify("Emulator payment is disabled. Enable it only in the local emulator environment.", "error"); return; }
    if (mode === "preview") {
      setOrders(current => current.map(order => order.id === orderId ? { ...order, status: "confirmed", paymentStatus: "succeeded" } : order));
      setCart([]);
      notify("Emulator payment completed. No real money was transferred.", "info");
      return;
    }
    const firebase = getClientFirebase();
    if (!firebase) return;
    await httpsCallable(firebase.functions, "completeEmulatorPayment")({ orderId });
    setCart([]);
  };

  const requestOrderAction = (orderId: string, action: "cancellation" | "return") => {
    setOrders(current => current.map(order => order.id === orderId ? {
      ...order, ...(action === "cancellation" ? { cancellationStatus: "requested" as const } : { returnStatus: "requested" as const })
    } : order));
    if (mode === "firebase") void httpsCallable(getClientFirebase()!.functions, "requestOrderAction")({ orderId, action });
    notify(`${action === "cancellation" ? "Cancellation" : "Return"} request recorded`);
  };

  const saveProduct = async (product: Product) => {
    if (mode === "firebase") await adminRequest(`/api/admin/products/${product.id}`, "PATCH", product);
    setProducts(current => {
      const summary = toSummary(product);
      return current.some(item => item.id === product.id)
        ? current.map(item => item.id === product.id ? summary : item)
        : [summary, ...current];
    });
    notify(`${product.title} saved`);
  };

  const deleteProduct = async (product: Product) => {
    if (mode === "firebase") await adminRequest(`/api/admin/products/${product.id}`, "DELETE");
    setProducts(current => current.filter(item => item.id !== product.id));
    notify(`${product.title} unpublished`, "info");
  };

  const saveCategory = (category: Category) => {
    setCategories(current => current.some(item => item.id === category.id)
      ? current.map(item => item.id === category.id ? category : item)
      : [...current, { ...category, order: current.length }]);
    if (mode === "firebase") void adminRequest("/api/admin/content", "POST", { kind: "category", value: category });
    notify(`${category.name} saved`);
  };
  const deleteCategory = (category: Category) => {
    if (products.some(product => product.category === category.id)) { notify("Move products to another category before deleting this one", "error"); return; }
    setCategories(current => current.filter(item => item.id !== category.id));
    if (mode === "firebase") void adminRequest("/api/admin/content", "POST", { kind: "deleteCategory", value: category });
  };
  const moveCategory = (id: string, direction: -1 | 1) => {
    setCategories(current => {
      const index = current.findIndex(item => item.id === id);
      const target = index + direction;
      if (index < 0 || target < 0 || target >= current.length) return current;
      const next = [...current]; [next[index], next[target]] = [next[target], next[index]];
      return next.map((item, position) => ({ ...item, order: position }));
    });
  };

  const updateOrder = async (id: string, patch: Partial<Order>) => {
    if (mode === "firebase") await adminRequest("/api/admin/orders", "PATCH", { id, patch });
    setOrders(current => current.map(order => order.id === id ? { ...order, ...patch } : order));
    notify(`Order ${id} updated`);
  };

  const adjustInventory = async (productId: string, quantity: number) => {
    if (!Number.isInteger(quantity) || quantity < 0) { notify("Inventory must be a non-negative integer", "error"); return; }
    if (mode === "firebase") await adminRequest("/api/admin/inventory", "POST", { productId, quantity });
    setProducts(current => current.map(product => product.id === productId ? { ...product, stock: quantity, trackInventory: true } : product));
    notify("Inventory quantity updated");
  };

  const saveCms = async (settings: CmsSettings) => {
    if (mode === "firebase") await adminRequest("/api/admin/content", "POST", { kind: "cms", value: settings });
    setCms(settings); notify("Homepage content saved");
  };
  const saveShipping = async (settings: ShippingSettings) => {
    if (mode === "firebase") await adminRequest("/api/admin/content", "POST", { kind: "shipping", value: settings });
    setShipping(settings); notify("Shipping configuration saved");
  };
  const savePage = async (page: ContentPage) => {
    if (mode === "firebase") await adminRequest("/api/admin/content", "POST", { kind: "page", value: page });
    setPageOverrides(current => ({ ...current, [page.slug]: page })); notify(`${page.title} saved`);
  };

  const addEnquiry = async (input: Omit<Enquiry, "id" | "createdAt" | "status">) => {
    if (mode === "firebase") {
      const firebase = getClientFirebase();
      if (firebase) await httpsCallable(firebase.functions, "submitEnquiry")(input);
    } else {
      const enquiry: Enquiry = { ...input, id: crypto.randomUUID(), createdAt: new Date().toISOString(), status: "new" };
      setEnquiries(current => [enquiry, ...current]);
    }
    notify("Your enquiry has been recorded");
  };
  const resolveEnquiry = (id: string) => setEnquiries(current => current.map(item => item.id === id ? { ...item, status: "resolved" } : item));

  const subscribe = async (email: string) => {
    if (mode === "firebase") {
      const firebase = getClientFirebase();
      if (firebase) await httpsCallable(firebase.functions, "subscribeNewsletter")({ email });
    } else {
      const existing = readLocal<string[]>("magentapress-newsletter", []);
      writeLocal("magentapress-newsletter", [...new Set([...existing, email])]);
    }
    notify(mode === "preview" ? "Subscription saved in this preview browser" : "Subscription confirmed", "info");
  };

  const enterPreviewAdmin = () => {
    if (mode !== "preview") return;
    setPreviewRoleState("super_admin"); writeLocal("magentapress-preview-role", "super_admin");
    notify("Preview administration enabled; changes stay in this browser", "info");
  };
  const setPreviewRole = (role: AdminRole) => {
    if (mode !== "preview") return;
    setPreviewRoleState(role); writeLocal("magentapress-preview-role", role);
  };

  return <StoreContext.Provider value={{
    hydrated, mode, user, role: previewRole || user?.role, cart, wishlist, orders, addresses,
    products, categories, pageOverrides, cms, shipping, enquiries, notices,
    cartCount: cart.reduce((sum, item) => sum + item.quantity, 0), subtotalMinor, shippingMinor, totalMinor,
    notify, dismissNotice, signIn, register, googleSignIn, resetPassword, logout,
    addToCart, updateQuantity, removeFromCart, toggleWishlist, saveAddress, removeAddress,
    createOrder, completeTestPayment, requestOrderAction, saveProduct, deleteProduct,
    saveCategory, deleteCategory, moveCategory, updateOrder, adjustInventory,
    saveCms, saveShipping, savePage, addEnquiry, resolveEnquiry, subscribe,
    enterPreviewAdmin, setPreviewRole
  }}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const value = useContext(StoreContext);
  if (!value) throw new Error("useStore must be used inside StoreProvider");
  return value;
}
