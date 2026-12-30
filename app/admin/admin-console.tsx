"use client";

import { useMemo, useState } from "react";
import {
  Ban,
  Boxes,
  CalendarPlus,
  CircleDollarSign,
  CreditCard,
  Crown,
  Eye,
  Headphones,
  LayoutDashboard,
  Layers3,
  LoaderCircle,
  PackagePlus,
  Pencil,
  Save,
  Search,
  Settings2,
  ShieldCheck,
  TrendingUp,
  Trash2,
  Users,
  TriangleAlert,
  WandSparkles,
} from "lucide-react";
import { MarketingManager } from "./marketing-manager";
import { StoreSettingsManager } from "./store-settings-manager";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { AdminData, AdminPendingOrder, AdminSubscription, AdminSupportTicket, AdminWalletDeposit, TicketStatus } from "@/types/admin";
import type { Product } from "@/types/product";
import {
  createSubscription as createSubscriptionAction,
  confirmPendingOrder as confirmPendingOrderAction,
  confirmWalletDeposit as confirmWalletDepositAction,
  deleteCategory as deleteCategoryAction,
  deleteProduct as deleteProductAction,
  deleteSubscription as deleteSubscriptionAction,
  deleteSupportTicket as deleteSupportTicketAction,
  rejectPendingOrder as rejectPendingOrderAction,
  rejectWalletDeposit as rejectWalletDepositAction,
  seedCatalogue as seedCatalogueAction,
  updateSupportTicket as updateSupportTicketAction,
  updateSubscription as updateSubscriptionAction,
  updateUserRole, updateUserVip,
  upsertCategory as upsertCategoryAction,
  upsertProduct,
  uploadProductImage,
  updateFeaturedProduct,
} from "./actions";

type Tab = "overview" | "orders" | "deposits" | "subscriptions" | "products" | "categories" | "bundles" | "users" | "tickets" | "marketing" | "store";

const emptyProduct = {
  name: "",
  description: "",
  price: "",
  old_price: "",
  sales_count: "0",
  activation_label: "تفعيل سريع",
  image_url: "",
  image_storage_path: "",
  duration_days: "30",
  duration_label: "شهر",
  warranty: "شهر",
  type: "مشترك",
  category: "AI",
};

const emptyBundle = {
  name: "",
  description: "",
  price: "",
  old_price: "",
  sales_count: "0",
  activation_label: "تفعيل سريع",
  image_url: "",
  image_storage_path: "",
  duration_days: "30",
  duration_label: "شهر",
  warranty: "حسب كل خدمة",
  type: "باقة جاهزة",
  category: "Bundles",
};

export function AdminConsole({ initialData }: { initialData: AdminData }) {
  const [activeTab, setActiveTab] = useState<Tab>("overview");
  const [users, setUsers] = useState(initialData.users);
  const [products, setProducts] = useState(initialData.products);
  const [subscriptions, setSubscriptions] = useState(initialData.subscriptions);
  const [tickets, setTickets] = useState(initialData.tickets);
  const [orders, setOrders] = useState(initialData.orders);
  const [deposits, setDeposits] = useState(initialData.deposits);
  const [categories, setCategories] = useState(initialData.categories);
  const [productDraft, setProductDraft] = useState(emptyProduct);
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState("");
  const [subscriptionSearch, setSubscriptionSearch] = useState("");
  const [productSearch, setProductSearch] = useState("");
  const [userSearch, setUserSearch] = useState("");
  const [ticketFilter, setTicketFilter] = useState<"all" | TicketStatus>("all");
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);

  const stats = useMemo(
    () => ({
      users: users.length,
      active: subscriptions.filter((item) => item.status === "active").length,
      products: products.filter((item) => item.category !== "Bundles").length,
      bundles: products.filter((item) => item.category === "Bundles").length,
      vip: users.filter((item) => item.is_vip).length,
      openTickets: tickets.filter((item) => item.status !== "closed").length,
      pendingOrders: orders.filter((item) => item.status === "pending").length,
      pendingDeposits: deposits.filter((item) => item.status === "pending").length,
    }),
    [users, subscriptions, products, tickets, orders, deposits],
  );

  const expiringThisWeek = subscriptions.filter((item) => {
    const days = Math.ceil((new Date(item.end_date).getTime() - Date.now()) / 86_400_000);
    return item.status === "active" && days >= 0 && days <= 7;
  });
  const churnRisks = subscriptions.filter((item) => {
    const days = Math.ceil((new Date(item.end_date).getTime() - Date.now()) / 86_400_000);
    const lastSeen = initialData.last_seen_by_user[item.user_id];
    const hasTicket = tickets.some((ticket) => ticket.user_id === item.user_id);
    return item.status === "active" && days >= 0 && days <= 10 && lastSeen && Date.now() - new Date(lastSeen).getTime() > 14 * 86_400_000 && !hasTicket;
  }).filter((item, index, list) => list.findIndex((candidate) => candidate.user_id === item.user_id) === index);
  const upsellOpportunities = users.map((user) => {
    const userSubscriptions = subscriptions.filter((item) => item.user_id === user.id && item.status === "active");
    const userCategories = new Set(userSubscriptions.map((item) => products.find((product) => product.id === item.product_id)?.category));
    const matchingBundle = products.find((product) => product.category === "Bundles" && userCategories.size >= 2);
    return matchingBundle && userSubscriptions.length >= 2 ? { user, bundle: matchingBundle, count: userSubscriptions.length } : null;
  }).filter((item): item is { user: typeof users[number]; bundle: Product; count: number } => Boolean(item)).slice(0, 5);

  const filteredSubscriptions = subscriptions.filter((item) =>
    `${item.user_name} ${item.product_name}`.toLowerCase().includes(subscriptionSearch.trim().toLowerCase()),
  );
  const filteredProducts = products.filter((item) =>
    `${item.name} ${item.type} ${item.category}`.toLowerCase().includes(productSearch.trim().toLowerCase()),
  );
  const filteredUsers = users.filter((item) =>
    `${item.full_name ?? ""} ${item.email} ${item.phone ?? ""}`.toLowerCase().includes(userSearch.trim().toLowerCase()),
  );
  const filteredTickets = tickets.filter((item) => ticketFilter === "all" || item.status === ticketFilter);

  async function saveProduct(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setNotice("");

    const payload = {
      ...productDraft,
      price: Number(productDraft.price),
      old_price: productDraft.old_price ? Number(productDraft.old_price) : null,
      sales_count: Number(productDraft.sales_count || 0),
      activation_label: productDraft.activation_label,
      image_url: productDraft.image_url || null,
      image_storage_path: productDraft.image_storage_path || null,
      duration_days: Number(productDraft.duration_days),
      is_vip_membership: products.find((product) => product.id === editingProductId)?.is_vip_membership ?? false,
    };

    try {
      if (initialData.demo) {
        const nextProduct: Product = {
          id: editingProductId ?? crypto.randomUUID(),
          slug: editingProductId ?? productDraft.name.toLowerCase().replaceAll(" ", "-"),
          name: payload.name,
          description: payload.description,
          price: payload.price,
          duration_days: payload.duration_days,
          duration_label: payload.duration_label,
          warranty: payload.warranty,
          type: payload.type,
          category: payload.category,
          is_vip_membership: payload.is_vip_membership,
          image_url: payload.image_url,
          image_storage_path: payload.image_storage_path,
          old_price: payload.old_price ?? undefined,
          sales_count: payload.sales_count,
          activation_label: payload.activation_label,
        };

        setProducts((current) =>
          editingProductId
            ? current.map((product) => product.id === editingProductId ? nextProduct : product)
            : [nextProduct, ...current],
        );
      } else {
        const result = await upsertProduct({
          id: editingProductId ?? undefined,
          ...payload,
        });
        if (result.error) throw new Error(result.error);
        window.location.reload();
        return;
      }

      setProductDraft(activeTab === "bundles" ? emptyBundle : emptyProduct);
      setEditingProductId(null);
      setNotice(editingProductId ? "تم تحديث المنتج." : "تمت إضافة المنتج.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "حدث خطأ غير متوقع");
    } finally {
      setLoading(false);
    }
  }

  async function uploadProductArtwork(file: File) {
    setLoading(true);
    setNotice("");
    try {
      const formData = new FormData();
      formData.set("file", file);
      const result = await uploadProductImage(formData);
      if (result.error || !result.data) throw new Error(result.error ?? "تعذر رفع الصورة");
      setProductDraft((current) => ({
        ...current,
        image_url: result.data.image_url,
        image_storage_path: result.data.image_storage_path,
      }));
      setNotice("تم رفع صورة الاشتراك. اضغط حفظ لتثبيت التعديل.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "تعذر رفع الصورة");
    } finally {
      setLoading(false);
    }
  }

  function startEditProduct(product: Product) {
    setEditingProductId(product.id);
    setProductDraft({
      name: product.name,
      description: product.description,
      price: String(product.price),
      old_price: product.old_price ? String(product.old_price) : "",
      sales_count: String(product.sales_count ?? 0),
      activation_label: product.activation_label ?? "تفعيل سريع",
      image_url: product.image_url ?? "",
      image_storage_path: product.image_storage_path ?? "",
      duration_days: String(product.duration_days),
      duration_label: product.duration_label,
      warranty: product.warranty,
      type: product.type,
      category: product.category,
    });
    setActiveTab(product.category === "Bundles" ? "bundles" : "products");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function deleteProduct(productId: string) {
    if (!window.confirm("هل تريد حذف هذا المنتج؟")) return;
    setLoading(true);
    try {
      if (!initialData.demo) {
        const result = await deleteProductAction(productId);
        if (result.error) throw new Error(result.error);
      }
      setProducts((current) => current.filter((product) => product.id !== productId));
      setNotice("تم حذف المنتج.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "تعذر حذف المنتج");
    } finally {
      setLoading(false);
    }
  }

  async function toggleFeatured(productId: string, nextValue: boolean) {
    setLoading(true); setNotice("");
    try {
      if (!initialData.demo) { const result = await updateFeaturedProduct(productId, nextValue); if (result.error) throw new Error(result.error); }
      setProducts((current) => current.map((product) => product.id === productId ? { ...product, is_featured: nextValue } : product));
      setNotice(nextValue ? "تمت إضافة الاشتراك إلى المميز." : "تمت إزالة الاشتراك من المميز.");
    } catch (error) { setNotice(error instanceof Error ? error.message : "تعذر تحديث المنتج"); } finally { setLoading(false); }
  }

  async function toggleVip(userId: string, nextValue: boolean) {
    setLoading(true);
    try {
      if (!initialData.demo) {
        const result = await updateUserVip(userId, nextValue);
        if (result.error) throw new Error(result.error);
      }
      setUsers((current) =>
        current.map((user) => user.id === userId ? { ...user, is_vip: nextValue } : user),
      );
      setNotice(nextValue ? "تم تفعيل عضوية VIP." : "تم إيقاف عضوية VIP.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "تعذر تحديث العضوية");
    } finally {
      setLoading(false);
    }
  }


  async function toggleRole(userId: string, nextRole: "user" | "admin") {
    setLoading(true);
    try {
      if (!initialData.demo) {
        const result = await updateUserRole(userId, nextRole);
        if (result.error) throw new Error(result.error);
      }
      setUsers((current) => current.map((user) => user.id === userId ? { ...user, role: nextRole } : user));
      setNotice(nextRole === "admin" ? "تمت ترقية الحساب إلى أدمن." : "تم إلغاء صلاحية الأدمن.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "تعذر تحديث الصلاحية");
    } finally {
      setLoading(false);
    }
  }

  async function seedCatalogue() {
    setLoading(true);
    setNotice("");
    try {
      const result = await seedCatalogueAction();
      if (result.error) throw new Error(result.error);
      window.location.reload();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "تعذر إضافة الكتالوج");
    } finally {
      setLoading(false);
    }
  }

  async function addSubscription(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setNotice("");
    const form = new FormData(event.currentTarget);
    const userId = String(form.get("user_id"));
    const productId = String(form.get("product_id"));
    const startDate = String(form.get("start_date"));
    const endDate = String(form.get("end_date"));
    const user = users.find((item) => item.id === userId);
    const product = products.find((item) => item.id === productId);

    try {
      if (initialData.demo) {
        const nextSubscription: AdminSubscription = {
          id: crypto.randomUUID(),
          user_id: userId,
          user_name: user?.full_name ?? user?.email ?? "مستخدم",
          product_id: productId,
          product_name: product?.name ?? "اشتراك",
          start_date: new Date(startDate).toISOString(),
          end_date: new Date(endDate).toISOString(),
          status: "active",
        };
        setSubscriptions((current) => [nextSubscription, ...current]);
      } else {
        const result = await createSubscriptionAction({
          user_id: userId,
          product_id: productId,
          start_date: new Date(startDate).toISOString(),
          end_date: new Date(endDate).toISOString(),
        });
        if (result.error) throw new Error(result.error);
        window.location.reload();
        return;
      }
      setNotice("تم تفعيل الاشتراك للمستخدم.");
      event.currentTarget.reset();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "تعذر إضافة الاشتراك");
    } finally {
      setLoading(false);
    }
  }

  async function updateSubscriptionEnd(subscriptionId: string, endDate: string) {
    setLoading(true);
    try {
      if (!initialData.demo) {
        const result = await updateSubscriptionAction(
          subscriptionId,
          new Date(endDate).toISOString(),
          "active",
        );
        if (result.error) throw new Error(result.error);
      }
      setSubscriptions((current) =>
        current.map((item) =>
          item.id === subscriptionId
            ? { ...item, end_date: new Date(endDate).toISOString(), status: "active" }
            : item,
        ),
      );
      setNotice("تم تعديل تاريخ انتهاء الاشتراك.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "تعذر تعديل الاشتراك");
    } finally {
      setLoading(false);
    }
  }

  async function cancelSubscription(subscriptionId: string, endDate: string) {
    if (!window.confirm("هل تريد إلغاء هذا الاشتراك؟ سيظل محفوظًا في السجل.")) return;
    setLoading(true);
    try {
      if (!initialData.demo) {
        const result = await updateSubscriptionAction(
          subscriptionId,
          new Date(endDate).toISOString(),
          "cancelled",
        );
        if (result.error) throw new Error(result.error);
      }
      setSubscriptions((current) =>
        current.map((item) => item.id === subscriptionId ? { ...item, status: "cancelled" } : item),
      );
      setNotice("تم إلغاء الاشتراك مع الاحتفاظ به في السجل.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "تعذر إلغاء الاشتراك");
    } finally {
      setLoading(false);
    }
  }

  async function removeSubscription(subscriptionId: string) {
    if (!window.confirm("هل تريد حذف هذا الاشتراك؟")) return;
    setLoading(true);
    try {
      if (!initialData.demo) {
        const result = await deleteSubscriptionAction(subscriptionId);
        if (result.error) throw new Error(result.error);
      }
      setSubscriptions((current) =>
        current.filter((item) => item.id !== subscriptionId),
      );
      setNotice("تم حذف الاشتراك.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "تعذر حذف الاشتراك");
    } finally {
      setLoading(false);
    }
  }

  async function saveTicket(ticketId: string, status: TicketStatus, adminReply: string) {
    setLoading(true);
    try {
      if (!initialData.demo) {
        const result = await updateSupportTicketAction(ticketId, status, adminReply);
        if (result.error) throw new Error(result.error);
      }
      setTickets((current) => current.map((item) => item.id === ticketId
        ? { ...item, status, admin_reply: adminReply || null, updated_at: new Date().toISOString() }
        : item));
      setNotice("تم حفظ الرد وتحديث حالة التذكرة.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "تعذر تحديث التذكرة");
    } finally {
      setLoading(false);
    }
  }

  async function removeTicket(ticketId: string) {
    if (!window.confirm("هل تريد حذف هذه التذكرة نهائيًا؟")) return;
    setLoading(true);
    try {
      if (!initialData.demo) {
        const result = await deleteSupportTicketAction(ticketId);
        if (result.error) throw new Error(result.error);
      }
      setTickets((current) => current.filter((item) => item.id !== ticketId));
      setNotice("تم حذف التذكرة.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "تعذر حذف التذكرة");
    } finally {
      setLoading(false);
    }
  }

  async function confirmOrder(orderId: string) {
    setLoading(true);
    try {
      if (!initialData.demo) {
        const result = await confirmPendingOrderAction(orderId);
        if (result.error) throw new Error(result.error);
      }
      setOrders((current) => current.map((item) => item.id === orderId ? { ...item, status: "confirmed" } : item));
      setNotice("تم تأكيد الدفع وتفعيل الاشتراك تلقائيًا.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "تعذر تأكيد الطلب");
    } finally {
      setLoading(false);
    }
  }

  async function rejectOrder(orderId: string) {
    if (!window.confirm("هل تريد رفض هذا الطلب؟")) return;
    setLoading(true);
    try {
      if (!initialData.demo) {
        const result = await rejectPendingOrderAction(orderId);
        if (result.error) throw new Error(result.error);
      }
      setOrders((current) => current.map((item) => item.id === orderId ? { ...item, status: "rejected" } : item));
      setNotice("تم رفض الطلب.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "تعذر رفض الطلب");
    } finally {
      setLoading(false);
    }
  }

  async function confirmDeposit(depositId: string) {
    setLoading(true); setNotice("");
    try { const result = await confirmWalletDepositAction(depositId); if (result.error) throw new Error(result.error); setDeposits((current) => current.map((item) => item.id === depositId ? { ...item, status: "confirmed", bonus_amount: item.amount >= 1000 ? 75 : item.amount >= 500 ? 25 : 0 } : item)); setNotice(`تمت إضافة ${result.credited ?? 0} جنيه إلى محفظة العميل.`); }
    catch (error) { setNotice(error instanceof Error ? error.message : "تعذر تأكيد الإيداع"); } finally { setLoading(false); }
  }

  async function rejectDeposit(depositId: string) {
    if (!window.confirm("هل تريد رفض طلب الإيداع؟")) return;
    setLoading(true); setNotice("");
    try { const result = await rejectWalletDepositAction(depositId); if (result.error) throw new Error(result.error); setDeposits((current) => current.map((item) => item.id === depositId ? { ...item, status: "rejected" } : item)); setNotice("تم رفض طلب الإيداع."); }
    catch (error) { setNotice(error instanceof Error ? error.message : "تعذر رفض الإيداع"); } finally { setLoading(false); }
  }

  async function saveCategory(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setLoading(true); setNotice(""); const form = new FormData(event.currentTarget);
    try { const result = await upsertCategoryAction({ slug: String(form.get("slug")), name_ar: String(form.get("name_ar")), description: String(form.get("description")), is_featured: form.get("is_featured") === "on" }); if (result.error) throw new Error(result.error); window.location.reload(); }
    catch (error) { setNotice(error instanceof Error ? error.message : "تعذر حفظ الفئة"); } finally { setLoading(false); }
  }

  async function removeCategory(id: string) {
    if (!window.confirm("حذف الفئة؟ ستظل المنتجات موجودة لكن بدون ربط بالفئة.")) return;
    setLoading(true); try { const result = await deleteCategoryAction(id); if (result.error) throw new Error(result.error); setCategories((current) => current.filter((item) => item.id !== id)); } catch (error) { setNotice(error instanceof Error ? error.message : "تعذر حذف الفئة"); } finally { setLoading(false); }
  }

  const navItems: { id: Tab; label: string; icon: typeof LayoutDashboard }[] = [
    { id: "overview", label: "نظرة عامة", icon: LayoutDashboard },
    { id: "orders", label: "تأكيد الطلبات", icon: CreditCard },
    { id: "deposits", label: "طلبات الإيداع", icon: CircleDollarSign },
    { id: "subscriptions", label: "الاشتراكات", icon: CalendarPlus },
    { id: "products", label: "الخدمات والخطط", icon: PackagePlus },
    { id: "categories", label: "إدارة الفئات", icon: Layers3 },
    { id: "bundles", label: "الباقات", icon: Boxes },
    { id: "users", label: "العملاء", icon: Users },
    { id: "tickets", label: "الدعم الفني", icon: Headphones },
    { id: "marketing", label: "الرئيسية والثقة", icon: WandSparkles },
    { id: "store", label: "إعدادات المتجر والتواصل", icon: Settings2 },
  ];

  return (
    <section className="site-container py-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm font-bold text-[#1597ff]">لوحة الإدارة</p>
          <h1 className="mt-1 text-3xl font-black text-white">إدارة منصة المهندس</h1>
        </div>
        {initialData.demo && (
          <span className="rounded-full border border-amber-300/20 bg-amber-300/8 px-4 py-2 text-xs font-bold text-amber-100">
            وضع المعاينة — التغييرات محلية
          </span>
        )}
      </div>

      <div className="mt-8 flex gap-2 overflow-x-auto rounded-2xl border border-white/8 bg-[#0b1f31]/80 p-2">
        {navItems.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => {
              setActiveTab(id);
              setEditingProductId(null);
              if (id === "bundles") setProductDraft(emptyBundle);
              if (id === "products") setProductDraft(emptyProduct);
            }}
            className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition ${activeTab === id ? "bg-[#1597ff] text-[#061722]" : "text-[#8da1ba] hover:bg-white/5"}`}
          >
            <Icon className="size-4" /> {label}
          </button>
        ))}
      </div>

      {notice && (
        <div className="mt-5 flex items-center justify-between rounded-xl border border-[#1597ff]/20 bg-[#1597ff]/8 px-4 py-3 text-sm text-[#bdeee2]">
          <span>{notice}</span>
          {loading && <LoaderCircle className="size-4 animate-spin" />}
        </div>
      )}

      {activeTab === "overview" && (
        <div className="mt-8">
          <section className="rounded-2xl border border-[#1597ff]/25 bg-[linear-gradient(120deg,rgba(21,151,255,.13),rgba(255,173,31,.06))] p-6">
            <div className="flex flex-wrap items-start justify-between gap-4"><div><p className="flex items-center gap-2 text-sm font-bold text-[#67bcff]"><TriangleAlert className="size-4" /> مركز القيادة</p><h2 className="mt-1 text-2xl font-black text-white">الإجراءات المطلوبة الآن</h2><p className="mt-2 text-sm text-[#9cb0c7]">ابدأ بالأمور التي تؤثر مباشرة في المبيعات ورضا العملاء.</p></div><span className="rounded-full bg-white/8 px-4 py-2 text-sm font-bold text-white">{stats.pendingOrders + stats.pendingDeposits + stats.openTickets + expiringThisWeek.length} إجراء</span></div>
            <div className="mt-5 grid gap-3 lg:grid-cols-4">
              <ActionItem count={stats.pendingOrders} title="طلبات فودافون كاش بانتظار التأكيد" detail="طابق التحويل ثم فعّل الاشتراك بنقرة." onClick={() => setActiveTab("orders")} tone="blue" />
              <ActionItem count={stats.pendingDeposits} title="طلبات إيداع للمحفظة" detail="أكد التحويل وأضف الرصيد والمكافأة." onClick={() => setActiveTab("deposits")} tone="blue" />
              <ActionItem count={stats.openTickets} title="تذاكر دعم تحتاج إلى رد" detail="راجع الرسائل المفتوحة أولًا." onClick={() => setActiveTab("tickets")} tone="amber" />
              <ActionItem count={expiringThisWeek.length} title="اشتراكات تنتهي هذا الأسبوع" detail="تواصل معهم بعرض تجديد مناسب." onClick={() => setActiveTab("subscriptions")} tone="rose" />
            </div>
          </section>
          {stats.products === 0 && (
            <section className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-amber-300/25 bg-amber-300/5 p-5">
              <div><h2 className="font-black text-amber-100">كتالوج الخدمات غير مضاف بعد</h2><p className="mt-1 text-sm text-amber-100/70">أضف خدمات المهندس الأساسية والباقات الجاهزة إلى قاعدة البيانات ليصبح تعديل الأسعار والتفعيل اليدوي جاهزًا.</p></div>
              <Button onClick={seedCatalogue} disabled={loading} className="font-black"><PackagePlus /> إضافة 22 خدمة و3 باقات</Button>
            </section>
          )}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {[
              { label: "كل المستخدمين", value: stats.users, icon: Users },
              { label: "اشتراكات نشطة", value: stats.active, icon: ShieldCheck },
              { label: "الخدمات والخطط", value: stats.products, icon: PackagePlus },
              { label: "الباقات الجاهزة", value: stats.bundles, icon: Boxes },
              { label: "تذاكر تحتاج متابعة", value: stats.openTickets, icon: Headphones },
              { label: "طلبات معلقة", value: stats.pendingOrders, icon: CreditCard },
              { label: "إيداعات معلقة", value: stats.pendingDeposits, icon: CircleDollarSign },
            ].map(({ label, value, icon: Icon }) => (
              <div key={label} className="rounded-2xl border border-white/8 bg-[#0c2032]/80 p-5">
                <div className="flex items-center justify-between"><p className="text-sm text-[#8297b0]">{label}</p><Icon className="size-5 text-[#1597ff]" /></div>
                <p className="mt-4 text-3xl font-black text-white">{value}</p>
              </div>
            ))}
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-rose-300/15 bg-[#0c2032]/80 p-6">
              <div className="flex items-center justify-between"><div><p className="flex items-center gap-2 text-sm font-bold text-rose-200"><TriangleAlert className="size-4" /> خطر فقدان العملاء</p><h2 className="mt-1 text-lg font-black text-white">عملاء يحتاجون تواصلًا استباقيًا</h2></div><span className="rounded-full bg-rose-300/10 px-3 py-1 text-sm font-black text-rose-200">{churnRisks.length}</span></div>
              <div className="mt-5 space-y-3">{churnRisks.length ? churnRisks.slice(0, 4).map((item) => <div key={item.id} className="flex items-center justify-between gap-3 rounded-xl border border-white/7 p-3"><div><p className="font-bold text-white">{item.user_name}</p><p className="mt-1 text-xs text-[#8297b0]">{item.product_name} ينتهي خلال {Math.max(0, Math.ceil((new Date(item.end_date).getTime() - Date.now()) / 86_400_000))} أيام</p></div><button onClick={() => setActiveTab("subscriptions")} className="text-sm font-bold text-[#67bcff]">تابع</button></div>) : <p className="rounded-xl border border-dashed border-white/10 p-4 text-sm text-[#71869f]">سيظهر هنا من تنتهي اشتراكاته خلال 10 أيام ولم يسجل نشاطًا منذ أسبوعين.</p>}</div>
            </div>
            <div className="rounded-2xl border border-amber-300/15 bg-[#0c2032]/80 p-6">
              <div className="flex items-center justify-between"><div><p className="flex items-center gap-2 text-sm font-bold text-amber-200"><TrendingUp className="size-4" /> فرص البيع الإضافي</p><h2 className="mt-1 text-lg font-black text-white">عملاء مرشحون لباقات موفرة</h2></div><span className="rounded-full bg-amber-300/10 px-3 py-1 text-sm font-black text-amber-200">{upsellOpportunities.length}</span></div>
              <div className="mt-5 space-y-3">{upsellOpportunities.length ? upsellOpportunities.map(({ user, bundle, count }) => <div key={user.id} className="flex items-center justify-between gap-3 rounded-xl border border-white/7 p-3"><div><p className="font-bold text-white">{user.full_name ?? user.email}</p><p className="mt-1 text-xs text-[#8297b0]">{count} اشتراكات نشطة — اقترح {bundle.name}</p></div><button onClick={() => { setEditingProductId(null); setProductDraft(emptyBundle); setActiveTab("bundles"); }} className="text-sm font-bold text-[#ffbd49]">عرض الباقة</button></div>) : <p className="rounded-xl border border-dashed border-white/10 p-4 text-sm text-[#71869f]">تظهر الاقتراحات عند امتلاك العميل اشتراكين أو أكثر مع وجود باقة مناسبة.</p>}</div>
            </div>
            <div className="rounded-2xl border border-white/8 bg-[#0c2032]/80 p-6">
              <h2 className="text-lg font-black text-white">آخر الاشتراكات</h2>
              <div className="mt-5 space-y-4">
                {subscriptions.slice(0, 5).map((item) => (
                  <div key={item.id} className="flex items-center justify-between gap-4">
                    <div><p className="font-bold text-[#dce6f5]">{item.user_name}</p><p className="mt-1 text-xs text-[#71869f]">{item.product_name}</p></div>
                    <span className="rounded-full bg-emerald-300/10 px-3 py-1 text-xs text-emerald-200">نشط</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="rounded-2xl border border-white/8 bg-[#0c2032]/80 p-6"><h2 className="text-lg font-black text-white">أكثر كلمات البحث</h2><div className="mt-5 space-y-3">{initialData.search_terms.length ? initialData.search_terms.slice(0, 6).map((term) => <div key={term.query} className="flex items-center justify-between"><span className="text-sm text-[#c4d0df]">{term.query}</span><span className="rounded-full bg-[#1597ff]/10 px-2.5 py-1 text-xs font-bold text-[#67bcff]">{term.count}</span></div>) : <p className="text-sm text-[#71869f]">ستظهر الكلمات بعد استخدام العملاء للبحث.</p>}</div></div>
            <div className="rounded-2xl border border-white/8 bg-[#0c2032]/80 p-6">
              <h2 className="text-lg font-black text-white">إجراءات سريعة</h2>
              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                <button onClick={() => setActiveTab("subscriptions")} className="rounded-xl border border-white/8 p-5 text-right hover:border-[#1597ff]/30"><CalendarPlus className="size-5 text-[#1597ff]" /><strong className="mt-3 block text-white">تفعيل اشتراك</strong><span className="mt-1 block text-xs text-[#7489a2]">إضافة اشتراك يدويًا</span></button>
                <button onClick={() => { setEditingProductId(null); setProductDraft(emptyProduct); setActiveTab("products"); }} className="rounded-xl border border-white/8 p-5 text-right hover:border-[#1597ff]/30"><PackagePlus className="size-5 text-[#1597ff]" /><strong className="mt-3 block text-white">خطة جديدة</strong><span className="mt-1 block text-xs text-[#7489a2]">أضف مدة أو نوعًا جديدًا</span></button>
                <button onClick={() => { setEditingProductId(null); setProductDraft(emptyBundle); setActiveTab("bundles"); }} className="rounded-xl border border-white/8 p-5 text-right hover:border-[#ffad1f]/30"><Boxes className="size-5 text-[#ffad1f]" /><strong className="mt-3 block text-white">باقة جديدة</strong><span className="mt-1 block text-xs text-[#7489a2]">أنشئ عرضًا مجمعًا</span></button>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === "orders" && (
        <div className="mt-8 overflow-hidden rounded-2xl border border-white/8 bg-[#0c2032]/80">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/8 p-5"><div><h2 className="text-xl font-black text-white">تأكيد طلبات فودافون كاش</h2><p className="mt-1 text-sm text-[#71869f]">طابق رقم الهاتف والمبلغ مع إشعار التحويل، ثم اضغط تأكيد وتفعيل.</p></div><span className="rounded-full bg-[#1597ff]/10 px-4 py-2 text-sm font-black text-[#67bcff]">{orders.filter((item) => item.status === "pending").length} قيد الانتظار</span></div>
          <Table><TableHeader><TableRow><TableHead className="text-right">العميل</TableHead><TableHead className="text-right">الخدمة</TableHead><TableHead className="text-right">هاتف الدفع</TableHead><TableHead className="text-right">المبلغ</TableHead><TableHead className="text-right">الإثبات</TableHead><TableHead className="text-right">الحالة</TableHead><TableHead className="text-right">إجراء</TableHead></TableRow></TableHeader><TableBody>{orders.length ? orders.map((order) => <OrderRow key={order.id} order={order} onConfirm={confirmOrder} onReject={rejectOrder} />) : <TableRow><TableCell colSpan={7} className="py-12 text-center text-[#71869f]">لا توجد طلبات بعد.</TableCell></TableRow>}</TableBody></Table>
        </div>
      )}

      {activeTab === "deposits" && (
        <div className="mt-8 overflow-hidden rounded-2xl border border-white/8 bg-[#0c2032]/80">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/8 p-5"><div><h2 className="text-xl font-black text-white">طلبات إيداع المحفظة</h2><p className="mt-1 text-sm text-[#71869f]">طابق المبلغ وآخر 4 أرقام، ثم أضف الرصيد والمكافأة تلقائيًا.</p></div><span className="rounded-full bg-amber-300/10 px-4 py-2 text-sm font-black text-amber-200">{stats.pendingDeposits} قيد المراجعة</span></div>
          <Table><TableHeader><TableRow><TableHead className="text-right">العميل</TableHead><TableHead className="text-right">المبلغ</TableHead><TableHead className="text-right">آخر 4 أرقام</TableHead><TableHead className="text-right">المكافأة</TableHead><TableHead className="text-right">الإثبات</TableHead><TableHead className="text-right">الحالة</TableHead><TableHead className="text-right">إجراء</TableHead></TableRow></TableHeader><TableBody>{deposits.length ? deposits.map((deposit) => <DepositRow key={deposit.id} deposit={deposit} onConfirm={confirmDeposit} onReject={rejectDeposit} />) : <TableRow><TableCell colSpan={7} className="py-12 text-center text-[#71869f]">لا توجد طلبات إيداع بعد.</TableCell></TableRow>}</TableBody></Table>
        </div>
      )}

      {activeTab === "subscriptions" && (
        <div className="mt-8 grid gap-6 xl:grid-cols-[380px_1fr]">
          <form onSubmit={addSubscription} className="glass-panel h-fit rounded-2xl border border-white/10 p-6">
            <h2 className="text-xl font-black text-white">تفعيل اشتراك يدوي</h2>
            <p className="mt-2 text-sm leading-6 text-[#8196af]">استخدمه بعد تأكيد التحويل أو الدفع من العميل.</p>
            <label className="mt-5 block text-sm text-[#a7b7ca]">
              المستخدم
              <select name="user_id" required className="mt-2 h-11 w-full rounded-lg border border-white/10 bg-[#071522] px-3 text-white">
                <option value="">اختر مستخدمًا</option>
                {users.map((user) => <option key={user.id} value={user.id}>{user.full_name ?? user.email}</option>)}
              </select>
            </label>
            <label className="mt-4 block text-sm text-[#a7b7ca]">
              المنتج
              <select name="product_id" required className="mt-2 h-11 w-full rounded-lg border border-white/10 bg-[#071522] px-3 text-white">
                <option value="">اختر منتجًا</option>
                {products.map((product) => <option key={product.id} value={product.id}>{product.name} — {product.type}</option>)}
              </select>
            </label>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <label className="text-sm text-[#a7b7ca]">البداية<Input name="start_date" type="date" required defaultValue={new Date().toISOString().slice(0, 10)} className="mt-2 h-11 border-white/10 bg-[#071522]" /></label>
              <label className="text-sm text-[#a7b7ca]">الانتهاء<Input name="end_date" type="date" required className="mt-2 h-11 border-white/10 bg-[#071522]" /></label>
            </div>
            <Button type="submit" disabled={loading} className="mt-5 h-11 w-full font-black"><CalendarPlus /> تفعيل الاشتراك</Button>
          </form>

          <div className="overflow-hidden rounded-2xl border border-white/8 bg-[#0c2032]/80">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/8 p-5"><h2 className="text-xl font-black text-white">كل الاشتراكات</h2><SearchField value={subscriptionSearch} onChange={setSubscriptionSearch} placeholder="ابحث بالعميل أو المنتج" /></div>
            <Table>
              <TableHeader><TableRow><TableHead className="text-right">المستخدم</TableHead><TableHead className="text-right">المنتج</TableHead><TableHead className="text-right">الانتهاء</TableHead><TableHead className="text-right">الحالة</TableHead><TableHead className="text-right">إجراءات</TableHead></TableRow></TableHeader>
              <TableBody>
                {filteredSubscriptions.map((item) => (
                  <SubscriptionRow key={item.id} item={item} onSave={updateSubscriptionEnd} onCancel={cancelSubscription} onDelete={removeSubscription} />
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      )}

      {activeTab === "categories" && (
        <div className="mt-8 grid gap-6 xl:grid-cols-[360px_1fr]">
          <form onSubmit={saveCategory} className="h-fit rounded-2xl border border-white/8 bg-[#0c2032]/80 p-6"><h2 className="text-xl font-black text-white">فئة جديدة</h2><p className="mt-2 text-sm text-[#71869f]">استخدم رمزًا إنجليزيًا ثابتًا مثل VideoAI.</p><div className="mt-5 space-y-4"><Field label="اسم الفئة"><Input name="name_ar" required placeholder="أدوات الفيديو" className="bg-[#071522]" /></Field><Field label="الرمز"><Input name="slug" required placeholder="VideoAI" dir="ltr" className="bg-[#071522]" /></Field><Field label="الوصف"><textarea name="description" className="min-h-24 w-full rounded-lg border border-white/10 bg-[#071522] p-3 text-sm text-white" /></Field><label className="flex items-center gap-2 text-sm text-[#a7b7ca]"><input name="is_featured" type="checkbox" /> إظهارها ضمن الفئات المميزة</label><Button type="submit" disabled={loading} className="w-full font-black"><Save /> حفظ الفئة</Button></div></form>
          <div className="overflow-hidden rounded-2xl border border-white/8 bg-[#0c2032]/80"><div className="border-b border-white/8 p-5"><h2 className="text-xl font-black text-white">الفئات ({categories.length})</h2></div><Table><TableHeader><TableRow><TableHead className="text-right">الاسم</TableHead><TableHead className="text-right">الرمز</TableHead><TableHead className="text-right">الخدمات</TableHead><TableHead className="text-right">إجراء</TableHead></TableRow></TableHeader><TableBody>{categories.length ? categories.map((category) => <TableRow key={category.id}><TableCell className="font-bold text-white">{category.name_ar}</TableCell><TableCell dir="ltr">{category.slug}</TableCell><TableCell>{products.filter((product) => product.category === category.slug).length}</TableCell><TableCell><Button size="icon-sm" variant="destructive" onClick={() => removeCategory(category.id)} aria-label="حذف الفئة"><Trash2 /></Button></TableCell></TableRow>) : <TableRow><TableCell colSpan={4} className="py-12 text-center text-[#71869f]">ستظهر الفئات بعد تفعيل تحديث قاعدة البيانات.</TableCell></TableRow>}</TableBody></Table></div>
        </div>
      )}

      {(activeTab === "products" || activeTab === "bundles") && (
        <div className="mt-8 grid gap-6 xl:grid-cols-[400px_1fr]">
          <form onSubmit={saveProduct} className="glass-panel h-fit rounded-2xl border border-white/10 p-6">
            <h2 className="text-xl font-black text-white">
              {editingProductId ? "تعديل" : "إضافة"} {activeTab === "bundles" ? "باقة" : "خطة اشتراك"}
            </h2>
            <p className="mt-2 text-sm leading-6 text-[#8196af]">
              {activeTab === "bundles" ? "اكتب الخدمات الموجودة داخل الباقة في الوصف." : "استخدم نفس اسم الخدمة لإظهار المدد والأنواع داخل بطاقة واحدة."}
            </p>
            <div className="mt-5 space-y-4">
              <div className="overflow-hidden rounded-2xl border border-dashed border-white/12 bg-[#071522]/70">
                <div className="relative aspect-[16/9] bg-[radial-gradient(circle_at_top,#133b5d,#071522_62%,#030b17)]">
                  {productDraft.image_url ? <img src={productDraft.image_url} alt="معاينة صورة الاشتراك" className="h-full w-full object-cover" /> : <div className="flex h-full items-center justify-center px-6 text-center text-sm text-[#71869f]">ستظهر صورة الاشتراك هنا بعد رفعها</div>}
                  {productDraft.image_url && <button type="button" onClick={() => setProductDraft({ ...productDraft, image_url: "", image_storage_path: "" })} className="absolute left-3 top-3 rounded-lg bg-red-500/90 px-3 py-1.5 text-xs font-bold text-white">إزالة</button>}
                </div>
                <label className="block cursor-pointer p-3 text-center text-sm font-bold text-[#65bdff]">
                  {loading ? "جارٍ رفع الصورة..." : "رفع صورة البطاقة (JPG / PNG / WebP)"}
                  <input type="file" accept="image/jpeg,image/png,image/webp" disabled={loading} className="sr-only" onChange={(event) => { const file = event.target.files?.[0]; if (file) void uploadProductArtwork(file); event.currentTarget.value = ""; }} />
                </label>
              </div>
              <Field label={activeTab === "bundles" ? "اسم الباقة" : "اسم الخدمة"}><Input required value={productDraft.name} onChange={(event) => setProductDraft({ ...productDraft, name: event.target.value })} className="h-11 bg-[#071522]/70" /></Field>
              <Field label={activeTab === "bundles" ? "الخدمات داخل الباقة" : "الوصف"}><textarea required value={productDraft.description} onChange={(event) => setProductDraft({ ...productDraft, description: event.target.value })} className="min-h-24 w-full rounded-lg border border-white/10 bg-[#071522]/70 p-3 text-sm text-white" /></Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="السعر الحالي"><Input required type="number" min="0" value={productDraft.price} onChange={(event) => setProductDraft({ ...productDraft, price: event.target.value })} className="h-11 bg-[#071522]/70" /></Field>
                <Field label="السعر قبل الخصم"><Input type="number" min={productDraft.price || "0"} placeholder="اختياري" value={productDraft.old_price} onChange={(event) => setProductDraft({ ...productDraft, old_price: event.target.value })} className="h-11 bg-[#071522]/70" /></Field>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Field label="عدد المبيعات المعروض"><Input required type="number" min="0" step="1" value={productDraft.sales_count} onChange={(event) => setProductDraft({ ...productDraft, sales_count: event.target.value })} className="h-11 bg-[#071522]/70" /></Field>
                <Field label="وسم التفعيل"><Input required placeholder="مثال: تفعيل فوري" value={productDraft.activation_label} onChange={(event) => setProductDraft({ ...productDraft, activation_label: event.target.value })} className="h-11 bg-[#071522]/70" /></Field>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Field label="عدد الأيام"><Input required type="number" min="1" value={productDraft.duration_days} onChange={(event) => setProductDraft({ ...productDraft, duration_days: event.target.value })} className="h-11 bg-[#071522]/70" /></Field>
                <Field label="المدة المكتوبة"><Input required value={productDraft.duration_label} onChange={(event) => setProductDraft({ ...productDraft, duration_label: event.target.value })} className="h-11 bg-[#071522]/70" /></Field>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Field label="الضمان"><Input required value={productDraft.warranty} onChange={(event) => setProductDraft({ ...productDraft, warranty: event.target.value })} className="h-11 bg-[#071522]/70" /></Field>
                <Field label={activeTab === "bundles" ? "وسم الباقة" : "اسم الخطة / النوع"}><Input required value={productDraft.type} onChange={(event) => setProductDraft({ ...productDraft, type: event.target.value })} className="h-11 bg-[#071522]/70" /></Field>
              </div>
              {activeTab === "products" && (
                <Field label="التصنيف">
                  <select required value={productDraft.category} onChange={(event) => setProductDraft({ ...productDraft, category: event.target.value })} className="h-11 w-full rounded-lg border border-white/10 bg-[#071522]/70 px-3 text-sm text-white">
                    {categories.length ? categories.filter((item) => item.slug !== "Bundles").map((item) => <option key={item.id} value={item.slug}>{item.name_ar}</option>) : <><option value="AI">ذكاء اصطناعي</option><option value="Design">تصميم</option><option value="Productivity">إنتاجية</option><option value="Assets">أصول رقمية</option><option value="Software">برامج</option><option value="Security">حماية</option><option value="Career">وظائف</option><option value="Engineering">هندسة</option><option value="Membership">العضوية</option></>}
                  </select>
                </Field>
              )}
            </div>
            <div className="mt-5 flex gap-2">
              <Button type="submit" disabled={loading} className="h-11 flex-1 font-black"><Save /> {editingProductId ? "حفظ التعديل" : activeTab === "bundles" ? "إضافة الباقة" : "إضافة الخطة"}</Button>
              {editingProductId && <Button type="button" variant="outline" className="h-11" onClick={() => { setEditingProductId(null); setProductDraft(activeTab === "bundles" ? emptyBundle : emptyProduct); }}>إلغاء</Button>}
            </div>
          </form>

          <div className="overflow-hidden rounded-2xl border border-white/8 bg-[#0c2032]/80">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/8 p-5"><h2 className="text-xl font-black text-white">{activeTab === "bundles" ? "الباقات" : "الخدمات والخطط"} ({products.filter((product) => activeTab === "bundles" ? product.category === "Bundles" : product.category !== "Bundles").length})</h2><SearchField value={productSearch} onChange={setProductSearch} placeholder="ابحث في الكتالوج" /></div>
            <Table>
              <TableHeader><TableRow><TableHead className="text-right">المنتج</TableHead><TableHead className="text-right">السعر</TableHead><TableHead className="text-right">المبيعات</TableHead><TableHead className="text-right">المدة</TableHead>{activeTab === "products" && <TableHead className="text-right">الرئيسية</TableHead>}<TableHead className="text-right">إجراءات</TableHead></TableRow></TableHeader>
              <TableBody>
                {filteredProducts.filter((product) => activeTab === "bundles" ? product.category === "Bundles" : product.category !== "Bundles").map((product) => (
                  <TableRow key={product.id}>
                    <TableCell><div className="flex min-w-52 items-center gap-3">{product.image_url ? <img src={product.image_url} alt="" className="size-14 rounded-xl object-cover" /> : <div className="flex size-14 items-center justify-center rounded-xl bg-[#071522] text-xs text-[#71869f]">بدون صورة</div>}<div><p className="font-bold text-white">{product.name}</p><p className="mt-1 text-xs text-[#71869f]">{product.type} · {product.activation_label ?? "تفعيل سريع"}</p></div></div></TableCell>
                    <TableCell><p className="font-bold text-[#ffbd49]">{product.price} جنيه</p>{product.old_price && product.old_price > product.price ? <p className="mt-1 text-xs text-[#71869f] line-through">{product.old_price} جنيه</p> : null}</TableCell>
                    <TableCell>{product.sales_count ?? 0}</TableCell>
                    <TableCell>{product.duration_label}</TableCell>
                    {activeTab === "products" && <TableCell><label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[#91a5bd]"><input type="checkbox" checked={Boolean(product.is_featured)} onChange={(event) => toggleFeatured(product.id, event.target.checked)} disabled={loading} className="size-4 accent-[#1597ff]" /> مميز</label></TableCell>}
                    <TableCell><div className="flex gap-2"><Button size="icon-sm" variant="ghost" onClick={() => startEditProduct(product)} aria-label="تعديل"><Pencil /></Button><Button size="icon-sm" variant="destructive" onClick={() => deleteProduct(product.id)} aria-label="حذف"><Trash2 /></Button></div></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      )}

      {activeTab === "marketing" && <MarketingManager initialSettings={initialData.settings} initialMedia={initialData.trust_media} initialBenefits={initialData.benefits} />}
      {activeTab === "store" && <StoreSettingsManager initial={initialData.store_settings} demo={initialData.demo} />}

      {activeTab === "users" && (
        <div className="mt-8 overflow-hidden rounded-2xl border border-white/8 bg-[#0c2032]/80">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/8 p-5"><div><h2 className="text-xl font-black text-white">العملاء المسجلون ({users.length})</h2><p className="mt-1 text-sm text-[#71869f]">كل حساب أنشأه عميل يظهر هنا تلقائيًا.</p></div><SearchField value={userSearch} onChange={setUserSearch} placeholder="ابحث بالاسم أو البريد" /></div>
          <Table>
            <TableHeader><TableRow><TableHead className="text-right">الاسم</TableHead><TableHead className="text-right">الهاتف</TableHead><TableHead className="text-right">البريد</TableHead><TableHead className="text-right">الاشتراكات النشطة</TableHead><TableHead className="text-right">الصلاحية</TableHead><TableHead className="text-right">VIP</TableHead></TableRow></TableHeader>
            <TableBody>
              {filteredUsers.map((user) => (
                <TableRow key={user.id}>
                  <TableCell className="font-bold text-white">{user.full_name ?? "بدون اسم"}</TableCell>
                  <TableCell dir="ltr" className="text-right">{user.phone ?? "—"}</TableCell>
                  <TableCell dir="ltr" className="text-right">{user.email}</TableCell>
                  <TableCell><span className="rounded-full bg-[#1597ff]/10 px-3 py-1 text-xs font-bold text-[#67bcff]">{subscriptions.filter((item) => item.user_id === user.id && item.status === "active").length}</span></TableCell>
                  <TableCell><div className="flex items-center gap-2"><span className="rounded-full bg-white/6 px-3 py-1 text-xs">{user.role === "admin" ? "أدمن" : "عضو"}</span><button type="button" disabled={loading} onClick={() => toggleRole(user.id, user.role === "admin" ? "user" : "admin")} className="rounded-full bg-[#1597ff]/10 px-3 py-1.5 text-xs font-bold text-[#67bcff]">{user.role === "admin" ? "إلغاء الأدمن" : "اجعله أدمن"}</button></div></TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2"><button
                      type="button"
                      onClick={() => toggleVip(user.id, !user.is_vip)}
                      className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-bold ${user.is_vip ? "bg-amber-300/12 text-amber-200" : "bg-white/6 text-[#8095ad]"}`}
                    >
                      <Crown className="size-3.5" /> {user.is_vip ? "مفعّل" : "تفعيل"}
                    </button><Button size="icon-sm" variant="ghost" aria-label="عرض تفاصيل العميل" onClick={() => setSelectedUserId(selectedUserId === user.id ? null : user.id)}><Eye /></Button></div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          {selectedUserId && (() => {
            const user = users.find((item) => item.id === selectedUserId);
            const history = subscriptions.filter((item) => item.user_id === selectedUserId);
            const userTickets = tickets.filter((item) => item.user_id === selectedUserId);
            if (!user) return null;
            return <div className="border-t border-white/8 bg-[#071522]/50 p-6"><div className="flex flex-wrap items-start justify-between gap-4"><div><p className="text-xs font-bold text-[#1597ff]">تفاصيل العميل</p><h3 className="mt-1 text-xl font-black text-white">{user.full_name ?? user.email}</h3><p dir="ltr" className="mt-1 text-right text-sm text-[#8196af]">{user.email}</p></div><div className="flex gap-3"><span className="rounded-xl bg-white/5 px-4 py-2 text-sm text-[#a7b7ca]">{history.length} اشتراك</span><span className="rounded-xl bg-white/5 px-4 py-2 text-sm text-[#a7b7ca]">{userTickets.length} تذكرة</span></div></div><div className="mt-5 grid gap-3 md:grid-cols-2">{history.length ? history.map((item) => <div key={item.id} className="rounded-xl border border-white/8 p-4"><p className="font-bold text-white">{item.product_name}</p><p className="mt-1 text-xs text-[#71869f]">{item.status} — ينتهي {new Date(item.end_date).toLocaleDateString("ar-EG")}</p></div>) : <p className="text-sm text-[#71869f]">لا يوجد سجل اشتراكات.</p>}</div></div>;
          })()}
        </div>
      )}

      {activeTab === "tickets" && (
        <div className="mt-8 overflow-hidden rounded-2xl border border-white/8 bg-[#0c2032]/80">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/8 p-5"><div><h2 className="text-xl font-black text-white">تذاكر الدعم ({tickets.length})</h2><p className="mt-1 text-sm text-[#71869f]">راجع رسائل العملاء، أرسل الرد، ثم غيّر حالة التذكرة.</p></div><select value={ticketFilter} onChange={(event) => setTicketFilter(event.target.value as "all" | TicketStatus)} className="h-10 rounded-lg border border-white/10 bg-[#071522] px-3 text-sm text-white"><option value="all">كل الحالات</option><option value="open">مفتوحة</option><option value="in_progress">قيد المعالجة</option><option value="closed">مغلقة</option></select></div>
          <div className="grid gap-4 p-5">
            {filteredTickets.length ? filteredTickets.map((ticket) => <TicketCard key={ticket.id} ticket={ticket} onSave={saveTicket} onDelete={removeTicket} />) : <div className="rounded-xl border border-dashed border-white/10 p-10 text-center text-[#71869f]">لا توجد تذاكر بهذه الحالة.</div>}
          </div>
        </div>
      )}
    </section>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="block text-sm text-[#a7b7ca]"><span className="mb-2 block">{label}</span>{children}</label>;
}

function ActionItem({ count, title, detail, onClick, tone }: { count: number; title: string; detail: string; onClick: () => void; tone: "blue" | "amber" | "rose" }) {
  const colors = { blue: "border-[#1597ff]/20 hover:border-[#1597ff]/50", amber: "border-amber-300/20 hover:border-amber-300/50", rose: "border-rose-300/20 hover:border-rose-300/50" };
  return <button type="button" onClick={onClick} className={`rounded-xl border bg-[#071522]/55 p-4 text-right transition ${colors[tone]}`}><span className="text-2xl font-black text-white">{count}</span><strong className="mt-2 block text-sm text-[#dce6f5]">{title}</strong><span className="mt-1 block text-xs leading-5 text-[#8297b0]">{detail}</span></button>;
}

function SearchField({ value, onChange, placeholder }: { value: string; onChange: (value: string) => void; placeholder: string }) {
  return <label className="relative block min-w-64"><Search className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-[#607791]" /><Input value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} className="h-10 bg-[#071522] pr-9" /></label>;
}

function TicketCard({ ticket, onSave, onDelete }: { ticket: AdminSupportTicket; onSave: (id: string, status: TicketStatus, reply: string) => void; onDelete: (id: string) => void }) {
  const [status, setStatus] = useState<TicketStatus>(ticket.status);
  const [reply, setReply] = useState(ticket.admin_reply ?? "");
  const labels: Record<TicketStatus, string> = { open: "مفتوحة", in_progress: "قيد المعالجة", closed: "مغلقة" };
  return <article className="rounded-2xl border border-white/8 bg-[#071522]/55 p-5">
    <div className="flex flex-wrap items-start justify-between gap-4"><div><div className="flex flex-wrap items-center gap-2"><h3 className="font-black text-white">{ticket.subject}</h3><span className={`rounded-full px-2.5 py-1 text-xs font-bold ${status === "open" ? "bg-amber-300/10 text-amber-200" : status === "in_progress" ? "bg-[#1597ff]/10 text-[#67bcff]" : "bg-emerald-300/10 text-emerald-200"}`}>{labels[status]}</span></div><p className="mt-2 text-sm text-[#8ca0b8]">{ticket.user_name} · <span dir="ltr">{ticket.user_email}</span> · {new Date(ticket.created_at).toLocaleDateString("ar-EG")}</p></div><Button size="icon-sm" variant="destructive" onClick={() => onDelete(ticket.id)} aria-label="حذف التذكرة"><Trash2 /></Button></div>
    <div className="mt-4 rounded-xl border border-white/7 bg-white/[0.025] p-4 text-sm leading-7 text-[#c7d2e0]">{ticket.message}</div>
    <div className="mt-4 grid gap-3 md:grid-cols-[180px_1fr_auto]"><select value={status} onChange={(event) => setStatus(event.target.value as TicketStatus)} className="h-11 rounded-lg border border-white/10 bg-[#071522] px-3 text-sm text-white"><option value="open">مفتوحة</option><option value="in_progress">قيد المعالجة</option><option value="closed">مغلقة</option></select><textarea value={reply} onChange={(event) => setReply(event.target.value)} placeholder="اكتب ردك للعميل..." className="min-h-11 rounded-lg border border-white/10 bg-[#071522] px-3 py-2 text-sm text-white" /><Button onClick={() => onSave(ticket.id, status, reply)} className="h-11 font-black"><Save /> حفظ الرد</Button></div>
  </article>;
}

function OrderRow({ order, onConfirm, onReject }: { order: AdminPendingOrder; onConfirm: (id: string) => void; onReject: (id: string) => void }) {
  const statusLabel = order.status === "pending" ? "قيد الانتظار" : order.status === "confirmed" ? "تم التفعيل" : "مرفوض";
  const statusColor = order.status === "pending" ? "bg-amber-300/10 text-amber-200" : order.status === "confirmed" ? "bg-emerald-300/10 text-emerald-200" : "bg-rose-300/10 text-rose-200";
  return <TableRow><TableCell><p className="font-bold text-white">{order.user_name}</p><p dir="ltr" className="mt-1 text-xs text-[#71869f]">{order.user_email}</p></TableCell><TableCell>{order.product_name}</TableCell><TableCell dir="ltr">{order.payer_phone}</TableCell><TableCell className="font-bold text-[#ffbd49]">{order.amount_paid} جنيه</TableCell><TableCell>{order.payment_proof_url ? <a href={order.payment_proof_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-lg border border-[#1597ff]/25 bg-[#1597ff]/8 px-3 py-2 text-xs font-bold text-[#67bcff] transition hover:border-[#1597ff]/60"><Eye className="size-4" /> عرض الصورة</a> : <span className="text-xs text-[#71869f]">غير متاح</span>}</TableCell><TableCell><span className={`rounded-full px-2.5 py-1 text-xs font-bold ${statusColor}`}>{statusLabel}</span></TableCell><TableCell>{order.status === "pending" ? <div className="flex gap-2"><Button size="sm" onClick={() => onConfirm(order.id)} className="font-bold">تأكيد وتفعيل</Button><Button size="sm" variant="destructive" onClick={() => onReject(order.id)}>رفض</Button></div> : <span className="text-xs text-[#71869f]">تمت المراجعة</span>}</TableCell></TableRow>;
}

function DepositRow({ deposit, onConfirm, onReject }: { deposit: AdminWalletDeposit; onConfirm: (id: string) => void; onReject: (id: string) => void }) {
  const bonus = deposit.amount >= 1000 ? 75 : deposit.amount >= 500 ? 25 : 0;
  const label = deposit.status === "pending" ? "قيد المراجعة" : deposit.status === "confirmed" ? "تمت الإضافة" : "مرفوض";
  return <TableRow><TableCell><p className="font-bold text-white">{deposit.user_name}</p><p dir="ltr" className="text-xs text-[#71869f]">{deposit.user_email}</p></TableCell><TableCell className="font-black text-[#ffbd49]">{deposit.amount} جنيه</TableCell><TableCell dir="ltr">•••• {deposit.phone_last4}</TableCell><TableCell className="text-emerald-200">+{deposit.status === "confirmed" ? deposit.bonus_amount : bonus} جنيه</TableCell><TableCell>{deposit.payment_proof_url ? <a href={deposit.payment_proof_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-lg border border-[#1597ff]/25 bg-[#1597ff]/8 px-3 py-2 text-xs font-bold text-[#67bcff]"><Eye className="size-4" /> عرض الصورة</a> : <span className="text-xs text-[#71869f]">غير متاح</span>}</TableCell><TableCell>{label}</TableCell><TableCell>{deposit.status === "pending" ? <div className="flex gap-2"><Button size="sm" onClick={() => onConfirm(deposit.id)}>تأكيد وإضافة</Button><Button size="sm" variant="destructive" onClick={() => onReject(deposit.id)}>رفض</Button></div> : "—"}</TableCell></TableRow>;
}

function SubscriptionRow({
  item,
  onSave,
  onCancel,
  onDelete,
}: {
  item: AdminSubscription;
  onSave: (id: string, endDate: string) => void;
  onCancel: (id: string, endDate: string) => void;
  onDelete: (id: string) => void;
}) {
  const [date, setDate] = useState(item.end_date.slice(0, 10));
  return (
    <TableRow>
      <TableCell className="font-bold text-white">{item.user_name}</TableCell>
      <TableCell>{item.product_name}</TableCell>
      <TableCell><Input type="date" value={date} onChange={(event) => setDate(event.target.value)} className="h-9 min-w-36 bg-[#071522]" /></TableCell>
      <TableCell><span className={`rounded-full px-2.5 py-1 text-xs font-bold ${item.status === "active" ? "bg-emerald-300/10 text-emerald-200" : item.status === "cancelled" ? "bg-rose-300/10 text-rose-200" : "bg-white/6 text-[#8397af]"}`}>{item.status === "active" ? "نشط" : item.status === "cancelled" ? "ملغي" : "منتهي"}</span></TableCell>
      <TableCell><div className="flex gap-1"><Button size="icon-sm" variant="ghost" onClick={() => onSave(item.id, date)} aria-label="حفظ المدة"><Save /></Button>{item.status === "active" && <Button size="icon-sm" variant="outline" onClick={() => onCancel(item.id, date)} aria-label="إلغاء الاشتراك"><Ban /></Button>}<Button size="icon-sm" variant="destructive" onClick={() => onDelete(item.id)} aria-label="حذف نهائي"><Trash2 /></Button></div></TableCell>
    </TableRow>
  );
}
