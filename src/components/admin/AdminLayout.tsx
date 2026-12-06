import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell, Briefcase, CaretDown as CaretDownIcon, CheckSquare, ArrowSquareOut as ExternalLink, PencilSimpleLine as FileEdit, GearSix, Tray as Inbox, SquaresFour as LayoutDashboard, SignOut as LogOut, DotsThree as MoreHorizontal, MagnifyingGlass as Search, Receipt, UsersThree as Users } from "@phosphor-icons/react";
import { Toaster, toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { getSupabase } from "@/lib/supabase";
import { useAuth } from "@/lib/admin/auth";
import { IconContext } from "@phosphor-icons/react";
import { BrandLogo } from "@/components/layout/BrandLogo";
import { useAdminTheme } from "./useAdminTheme";
import { ConfirmProvider, useConfirm } from "./confirm";

type NavItem = { to: string; label: string; short: string; icon: typeof LayoutDashboard; tile: string; exact?: true };

/** Flat list used for the mobile bottom tab bar and the "every page" badge/notification lookups. */
const nav = [
  { to: "/admin-pannel", label: "Dashboard", short: "Home", icon: LayoutDashboard, tile: "#4f46e5", exact: true },
  { to: "/admin-pannel/inquiries", label: "Inquiries", short: "Inquiries", icon: Inbox, tile: "#ec4899" },
  { to: "/admin-pannel/content", label: "Pages & content", short: "Pages", icon: FileEdit, tile: "#8b5cf6" },
  { to: "/admin-pannel/services", label: "Services", short: "Services", icon: Briefcase, tile: "#0ea5e9" },
  { to: "/admin-pannel/portfolio", label: "Portfolio", short: "Portfolio", icon: Briefcase, tile: "#f97316" },
  { to: "/admin-pannel/case-studies", label: "Case studies", short: "Cases", icon: Briefcase, tile: "#84cc16" },
  { to: "/admin-pannel/blog", label: "Blog posts", short: "Blog", icon: FileEdit, tile: "#06b6d4" },
  { to: "/admin-pannel/contacts", label: "Contacts", short: "Contacts", icon: Users, tile: "#10b981" },
  { to: "/admin-pannel/tasks", label: "Tasks & Follow-ups", short: "Tasks", icon: CheckSquare, tile: "#f59e0b" },
  { to: "/admin-pannel/invoices", label: "Invoices", short: "Invoices", icon: Receipt, tile: "#0d9488" },
  { to: "/admin-pannel/settings/business-profile", label: "Business profile", short: "Profile", icon: GearSix, tile: "#64748b" },
] as const satisfies readonly NavItem[];

/** Grouped structure for the sidebar and the mobile "more" sheet — same items as `nav`, organized under collapsible sections. */
const navGroups: { id: string; label: string; items: NavItem[] }[] = [
  { id: "overview", label: "Overview", items: [nav[0]] },
  { id: "content", label: "Website content", items: [nav[2], nav[3], nav[4], nav[5], nav[6]] },
  { id: "crm", label: "Inquiries & CRM", items: [nav[1], nav[7], nav[8], nav[9]] },
  { id: "settings", label: "Settings", items: [nav[10]] },
];

function Brand() {
  return (
    <Link to="/admin-pannel" className="admin-logo block" aria-label="ReckoMEDIA admin home">
      <BrandLogo />
    </Link>
  );
}

const NAV_GROUPS_STORAGE_KEY = "recko-admin-nav-open-groups";

function loadOpenGroups(activeGroupId: string): Set<string> {
  try {
    const saved = JSON.parse(localStorage.getItem(NAV_GROUPS_STORAGE_KEY) ?? "[]") as string[];
    return new Set([...saved, activeGroupId]);
  } catch {
    return new Set([activeGroupId]);
  }
}

function NavLinks({ badge, onNavigate }: { badge: number; onNavigate?: () => void }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const activeGroupId =
    navGroups.find((group) => group.items.some((item) => item.to !== "/admin-pannel" && pathname.startsWith(item.to)))?.id ??
    "overview";
  const [openGroups, setOpenGroups] = useState<Set<string>>(() => loadOpenGroups(activeGroupId));

  function toggleGroup(id: string) {
    setOpenGroups((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      localStorage.setItem(NAV_GROUPS_STORAGE_KEY, JSON.stringify([...next]));
      return next;
    });
  }

  return (
    <nav aria-label="Admin" className="space-y-4">
      {navGroups.map((group) => {
        const open = openGroups.has(group.id);
        return (
          <div key={group.id}>
            <button
              type="button"
              className="flex w-full items-center justify-between px-2 py-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground"
              aria-expanded={open}
              onClick={() => toggleGroup(group.id)}
            >
              {group.label}
              <CaretDownIcon className={`size-3 transition-transform ${open ? "" : "-rotate-90"}`} aria-hidden="true" />
            </button>
            {open && (
              <div className="mt-1 space-y-1">
                {group.items.map(({ to, label, icon: Icon, tile, ...rest }) => (
                  <Link
                    key={to}
                    to={to}
                    activeOptions={{ exact: "exact" in rest }}
                    onClick={onNavigate}
                    className="admin-nav-link"
                  >
                    <span className="admin-tile" style={{ ["--tile" as string]: tile }}><Icon className="size-4" aria-hidden="true" /></span>
                    <span className="flex-1">{label}</span>
                    {to === "/admin-pannel/inquiries" && badge > 0 && (
                      <span className="grid min-w-5 place-items-center rounded-full bg-pink-500 px-1.5 text-[10px] font-bold text-white">{badge}</span>
                    )}
                  </Link>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </nav>
  );
}

function notifyDesktop(id: string, title: string, body: string) {
  if (typeof Notification === "undefined" || Notification.permission !== "granted") return;
  if (document.visibilityState === "visible") return; // the in-app toast already covers this
  try {
    new Notification(title, { body, tag: id, icon: "/android-chrome-192x192.png" });
  } catch {
    /* some mobile browsers only allow notifications from a service worker */
  }
}

/** Realtime table -> cached queries that must refresh when that table changes. */
const liveTables: Record<string, string[]> = {
  inquiries: ["inquiries", "dashboard", "contacts"],
  inquiry_notes: ["inquiries"],
  contacts: ["contacts", "dashboard", "inquiries"],
  tasks: ["tasks", "dashboard"],
  services: ["services"],
  portfolio_items: ["portfolio"],
  case_studies: ["case-studies"],
  blog_posts: ["blog-posts"],
  invoices: ["invoices"],
  business_profile: ["business-profile"],
  content_drafts: ["content"],
  content_published: ["content"],
  activity_logs: ["dashboard", "inquiries"],
};

export function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <IconContext.Provider value={{ weight: "duotone" }}>
      <ConfirmProvider>
        <AdminFrame>{children}</AdminFrame>
      </ConfirmProvider>
    </IconContext.Provider>
  );
}

function AdminFrame({ children }: { children: ReactNode }) {
  useAdminTheme();
  const confirm = useConfirm();
  const [live, setLive] = useState(false);
  const { signOut, session } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [menuOpen, setMenuOpen] = useState(false);
  const [search, setSearch] = useState("");

  const newCount = useQuery({
    queryKey: ["inquiries", "new-count"],
    queryFn: async () => {
      const { count, error } = await getSupabase()
        .from("inquiries")
        .select("id", { count: "exact", head: true })
        .eq("status", "new")
        .eq("archived", false)
        .eq("spam", false);
      if (error) throw error;
      return count ?? 0;
    },
  });
  const badge = newCount.data ?? 0;

  // Unread count in the browser tab title, so a new inquiry is visible from another tab.
  useEffect(() => {
    document.title = badge > 0 ? `(${badge}) Admin | ReckoMEDIA` : "Admin | ReckoMEDIA";
  }, [badge]);
  const [alerts, setAlerts] = useState<NotificationPermission | "unsupported">(
    typeof Notification === "undefined" ? "unsupported" : Notification.permission,
  );

  // One realtime channel for the whole admin: every table change refreshes the screens that show it.
  useEffect(() => {
    const supabase = getSupabase();
    const timers = new Map<string, ReturnType<typeof setTimeout>>();
    // Coalesce bursts of changes into one refetch per table.
    const refresh = (table: string) => {
      clearTimeout(timers.get(table));
      timers.set(table, setTimeout(() => {
        for (const key of liveTables[table] ?? []) queryClient.invalidateQueries({ queryKey: [key] });
      }, 250));
    };
    let channel = supabase.channel("admin-live");
    for (const table of Object.keys(liveTables)) {
      channel = channel.on("postgres_changes", { event: "*", schema: "public", table }, (payload) => {
        refresh(table);
        if (table === "inquiries" && payload.eventType === "INSERT") {
          const row = payload.new as { id: string; name: string; service: string | null; spam?: boolean };
          if (row.spam) return; // flagged submissions never interrupt the admin
          notifyDesktop(row.id, `New inquiry from ${row.name}`, row.service ?? "Open the admin to reply");
          toast.success(`New inquiry from ${row.name}`, {
            description: row.service ?? undefined,
            action: { label: "Open", onClick: () => navigate({ to: "/admin-pannel/inquiries", search: { q: "", open: row.id } }) },
          });
        }
      });
    }
    channel.subscribe((status) => setLive(status === "SUBSCRIBED"));
    // Catch up after the connection or tab was asleep.
    const onVisible = () => document.visibilityState === "visible" && queryClient.invalidateQueries();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      timers.forEach(clearTimeout);
      supabase.removeChannel(channel);
    };
  }, [queryClient, navigate]);

  function onSearch(event: FormEvent) {
    event.preventDefault();
    navigate({ to: "/admin-pannel/inquiries", search: { q: search.trim(), open: "" } });
  }

  async function logout() {
    if (!(await confirm({ title: "Sign out?", description: "You will need to sign in again to manage the website.", confirmLabel: "Yes, sign out" }))) return;
    await signOut();
    queryClient.clear();
    navigate({ to: "/admin-pannel/login" });
  }

  const tabs = nav.slice(0, 4);

  return (
    <div className="admin-shell text-foreground">
      <Toaster richColors position="top-center" />

      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r border-border bg-white/80 p-4 backdrop-blur lg:flex">
        <div className="mb-6 px-1 pt-1"><Brand /></div>
        <NavLinks badge={badge} />
        <div className="mt-auto space-y-2 pt-4">
          <a href="/" target="_blank" rel="noreferrer noopener" className="admin-nav-link">
            <span className="admin-tile"><ExternalLink className="size-4" aria-hidden="true" /></span>View website
          </a>
          <div className="admin-card flex items-center gap-2 p-2.5">
            <span className="admin-gradient grid size-8 shrink-0 place-items-center rounded-full text-xs font-bold">{(session?.user.email ?? "A")[0]?.toUpperCase()}</span>
            <span className="min-w-0 flex-1 truncate text-xs text-muted-foreground">{session?.user.email}</span>
            <Button variant="ghost" size="icon" className="size-8" aria-label="Sign out" onClick={logout}><LogOut className="size-4" /></Button>
          </div>
        </div>
      </aside>

      {/* Mobile "more" sheet */}
      <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
        <SheetContent side="bottom" className="rounded-t-3xl px-4 pb-8">
          <SheetTitle className="sr-only">Menu</SheetTitle>
          <SheetDescription className="sr-only">All admin sections</SheetDescription>
          <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-border" />
          <NavLinks badge={badge} onNavigate={() => setMenuOpen(false)} />
          <a href="/" target="_blank" rel="noreferrer noopener" className="admin-nav-link mt-1">
            <span className="admin-tile"><ExternalLink className="size-4" /></span>View website
          </a>
          <Button variant="outline" className="mt-3 w-full justify-start gap-2" onClick={logout}><LogOut className="size-4" />Sign out</Button>
        </SheetContent>
      </Sheet>

      <div className="lg:pl-60">
        <header className="sticky top-0 z-20 flex h-14 items-center gap-2 border-b border-border bg-white/80 px-3 backdrop-blur sm:px-5 lg:px-8">
          <div className="lg:hidden"><Brand /></div>
          <form onSubmit={onSearch} className="relative ml-auto hidden w-full max-w-sm sm:block lg:ml-0" role="search">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search inquiries…" className="h-9 rounded-full bg-muted/60 pl-9" aria-label="Search inquiries" />
          </form>
          <span className="ml-auto hidden items-center gap-1.5 text-[11px] font-medium text-muted-foreground sm:flex" role="status" aria-live="polite">
            <span className={"size-2 rounded-full " + (live ? "bg-emerald-500 shadow-[0_0_0_3px_rgb(16_185_129/0.2)]" : "bg-amber-400")} aria-hidden="true" />
            {live ? "Live" : "Connecting…"}
          </span>
          {alerts === "default" && (
            <Button
              variant="outline" size="sm" className="hidden h-8 rounded-full text-xs sm:inline-flex"
              onClick={async () => setAlerts(await Notification.requestPermission())}
            >
              Enable desktop alerts
            </Button>
          )}
          <Tooltip>
            <TooltipTrigger asChild>
              <Link
                to="/admin-pannel/inquiries"
                search={{ q: "", open: "" }}
                className="relative ml-auto grid size-9 place-items-center rounded-full border border-border bg-white hover:bg-muted sm:ml-0"
                aria-label={`Notifications: ${badge} new inquiries`}
              >
                <Bell className="size-4" aria-hidden="true" />
                {badge > 0 && <span className="absolute -right-1 -top-1 grid min-w-4 place-items-center rounded-full bg-pink-500 px-1 text-[10px] font-bold text-white">{badge}</span>}
              </Link>
            </TooltipTrigger>
            <TooltipContent>{`Notifications: ${badge} new inquiries`}</TooltipContent>
          </Tooltip>
        </header>

        <main className="admin-rise mx-auto max-w-7xl px-3 pb-24 pt-4 sm:px-5 sm:pt-6 lg:px-8 lg:pb-10">{children}</main>
      </div>

      {/* Mobile bottom tab bar */}
      <nav className="admin-tabbar lg:hidden" aria-label="Admin quick navigation">
        {tabs.map(({ to, short, icon: Icon, tile, ...rest }) => (
          <Link key={to} to={to} activeOptions={{ exact: "exact" in rest }} className="admin-tab" style={{ ["--tile" as string]: tile }}>
            <span className="admin-tab-icon relative">
              <Icon className="size-5" aria-hidden="true" />
              {to === "/admin-pannel/inquiries" && badge > 0 && <span className="absolute -right-2 -top-1 size-2 rounded-full bg-pink-500" />}
            </span>
            {short}
          </Link>
        ))}
        <button type="button" className="admin-tab" style={{ ["--tile" as string]: "#64748b" }} onClick={() => setMenuOpen(true)} aria-label="More">
          <span className="admin-tab-icon"><MoreHorizontal className="size-5" aria-hidden="true" /></span>More
        </button>
      </nav>
    </div>
  );
}
