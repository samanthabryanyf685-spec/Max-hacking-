import { useCallback, useEffect, useState, type FormEvent } from "react";
import type { Session } from "@supabase/supabase-js";
import {
  Activity, ArrowDownToLine, ArrowUpRight, Bell, BookOpen, Check, ChevronDown,
  CircleHelp, Clock3, Cloud, Code2, FileCheck2, FileText, Fingerprint, Globe2,
  HardDrive, LayoutDashboard, LoaderCircle, LockKeyhole, LogOut, Menu,
  Network, Plus, Search, Server, Settings2, Shield, ShieldAlert, ShieldCheck,
  Smartphone, Sparkles, Wifi, X,
} from "lucide-react";
import {
  Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { isSupabaseConfigured, supabase } from "./lib/supabase";

type Language = "pt" | "ny";
type Role = "admin" | "security_analyst" | "user";
type Copy = (typeof copy)[Language];
type PageKey = "overview" | "assets" | "network" | "agent" | "payments" | "api" | "wifi" | "website" | "android" | "social" | "server" | "reports" | "alerts" | "settings";
type Asset = { id: string; name: string; asset_type: string; target_reference: string; status: string; created_at: string; owner_id: string; authorization_note?: string };
type TestRequest = { id: string; asset_id: string; test_type: string; environment: string; requested_at: string };
type Overview = { registered_users: number; security_tests: number; protected_assets: number; open_alerts: number; completed_reports: number; pending_approvals: number; pending_analysts: number; recent_activities: { action: string; resource_type: string; created_at: string }[] };

const copy = {
  pt: {
    overview: "Visão geral", assets: "Ativos autorizados", network: "Monitor de rede", agent: "Auditoria de agente", payments: "Depósitos e levantamentos",
    api: "Testes de API", wifi: "Segurança Wi-Fi", website: "Auditoria web", android: "Segurança Android", social: "Proteção social",
    server: "Monitor de servidor", reports: "Relatórios", alerts: "Alertas e atividade", settings: "Definições", search: "Pesquisar",
    greeting: "Bom dia", dashboard: "Painel de segurança", subtitle: "Veja o estado da sua segurança numa só vista.",
    register: "Registar ativo", seeAll: "Ver tudo", users: "Utilizadores registados", tests: "Testes de segurança", protected: "Ativos protegidos",
    openAlerts: "Alertas abertos", reportsDone: "Relatórios concluídos", networkOverview: "Visão geral da rede", secure: "Sistemas operacionais",
    last7: "Últimos 7 dias", recent: "Atividade recente", allActivity: "Toda a atividade", approval: "Aprovação pendente",
    quickAccess: "Acesso rápido", simulated: "Laboratório simulado", authorized: "Auditoria autorizada", simulationDesc: "Pratique com segurança em ambientes isolados.",
    authorizedDesc: "Só começa após autorização documentada e aprovação do administrador.",
    authorizationNotice: "Apenas ativos autorizados. Todos os testes reais exigem aprovação administrativa.",
    preview: "Pré-visualização", previewNotice: "Modo de pré-visualização — os dados são de demonstração e não são guardados.",
    signIn: "Iniciar sessão", signUp: "Criar conta", email: "E-mail", password: "Palavra-passe", name: "Nome completo", forgot: "Esqueceu a palavra-passe?",
    sendReset: "Enviar ligação de recuperação", backLogin: "Voltar ao início de sessão", noAccount: "Ainda não tem conta?", hasAccount: "Já tem conta?",
    setupTitle: "Ligue o seu projeto Lovable Cloud", setupText: "Configure as credenciais do Supabase para ativar autenticação e armazenamento persistente.",
    setupStep: "Adicione VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY ao ambiente e aplique a migração SQL incluída.",
    logout: "Terminar sessão", addAsset: "Solicitar aprovação de ativo", assetName: "Nome do ativo", assetType: "Tipo de ativo", target: "Domínio ou referência do ativo",
    authorization: "Prova de autorização", submit: "Enviar para aprovação", cancel: "Cancelar", pending: "Pendente", approved: "Aprovado", rejected: "Rejeitado",
    review: "Rever", requestTest: "Solicitar teste", testType: "Tipo de teste", testEnvironment: "Ambiente", chooseAsset: "Escolha um ativo aprovado",
    approvalOnly: "O pedido fica pendente; nenhum teste é executado automaticamente.", assetEmpty: "Ainda não há ativos registados.", activityEmpty: "A atividade aparecerá aqui quando usar o sistema.",
    allTypes: "Todos", websiteType: "Website", networkType: "Rede", applicationType: "Aplicação", serverType: "Servidor", accountType: "Conta", otherType: "Outro",
    moduleHeading: "Área de segurança", moduleBody: "Ferramentas de aprendizagem e pedidos de avaliação. Não existe qualquer ligação a sistemas externos.",
    simulatedOnly: "Conteúdo educativo e simulado", noIntegration: "Nenhuma integração externa configurada", alertsEmpty: "Não existem alertas por ler.",
    user: "Utilizador", analyst: "Analista de segurança", admin: "Administrador", analystPending: "A sua candidatura de analista aguarda aprovação administrativa.",
    save: "Guardar", profile: "Perfil", language: "Idioma", portuguese: "Português", chichewa: "Chichewa",
  },
  ny: {
    overview: "Mwachidule", assets: "Zinthu zovomerezeka", network: "Kuyang'anira netiweki", agent: "Kuwunika kwa wothandizira", payments: "Madipoziti ndi zochotsa",
    api: "Mayeso a API", wifi: "Chitetezo cha Wi-Fi", website: "Kuwunika tsamba", android: "Chitetezo cha Android", social: "Chitetezo cha akaunti",
    server: "Kuyang'anira seva", reports: "Malipoti", alerts: "Zidziwitso ndi zochitika", settings: "Zokonda", search: "Sakani",
    greeting: "Mwauka bwanji", dashboard: "Dashboard yachitetezo", subtitle: "Onani momwe chitetezo chanu chilili pamalo amodzi.",
    register: "Lembetsani chinthu", seeAll: "Onani zonse", users: "Ogwiritsa olembetsedwa", tests: "Mayeso achitetezo", protected: "Zinthu zotetezedwa",
    openAlerts: "Zidziwitso zotseguka", reportsDone: "Malipoti omalizidwa", networkOverview: "Chidule cha netiweki", secure: "Makina akugwira ntchito",
    last7: "Masiku 7 apitawa", recent: "Zochitika zaposachedwa", allActivity: "Zochitika zonse", approval: "Chivomerezo chikudikira",
    quickAccess: "Njira zazifupi", simulated: "Malo oyeserera", authorized: "Kuwunika kovomerezeka", simulationDesc: "Yeserani mosamala m'malo olekanitsidwa.",
    authorizedDesc: "Zimayamba pokhapokha chilolezo chikalembedwa ndi kuvomerezedwa ndi woyang'anira.",
    authorizationNotice: "Zinthu zovomerezeka zokha. Mayeso enieni amafuna chivomerezo cha woyang'anira.",
    preview: "Chiwonetsero", previewNotice: "Njira yowonerera — deta ndi yachitsanzo ndipo sisungidwa.",
    signIn: "Lowani", signUp: "Pangani akaunti", email: "Imelo", password: "Mawu achinsinsi", name: "Dzina lonse", forgot: "Mwaiwala mawu achinsinsi?",
    sendReset: "Tumizani ulalo wokonzanso", backLogin: "Bwererani polowera", noAccount: "Mulibe akaunti?", hasAccount: "Muli ndi akaunti kale?",
    setupTitle: "Lumikizani projekiti yanu ya Lovable Cloud", setupText: "Konzani zinsinsi za Supabase kuti muyatse kulowa ndi kusunga deta.",
    setupStep: "Onjezani VITE_SUPABASE_URL ndi VITE_SUPABASE_ANON_KEY ku malo anu ndikugwiritsa ntchito kusamuka kwa SQL.",
    logout: "Tulukani", addAsset: "Pemphani chivomerezo cha chinthu", assetName: "Dzina la chinthu", assetType: "Mtundu wa chinthu", target: "Domeni kapena chizindikiro cha chinthu",
    authorization: "Umboni wa chilolezo", submit: "Tumizani kuti ivomerezedwe", cancel: "Letsani", pending: "Ikudikira", approved: "Yavomerezedwa", rejected: "Yakanidwa",
    review: "Unikani", requestTest: "Pemphani mayeso", testType: "Mtundu wa mayeso", testEnvironment: "Malo", chooseAsset: "Sankhani chinthu chovomerezeka",
    approvalOnly: "Pempho lidikira; palibe mayeso omwe ayambitsidwa okha.", assetEmpty: "Palibe zinthu zolembetsedwa.", activityEmpty: "Zochitika zidzawoneka mukamagwiritsa ntchito dongosololi.",
    allTypes: "Zonse", websiteType: "Tsamba", networkType: "Neteiweki", applicationType: "Pulogalamu", serverType: "Seva", accountType: "Akaunti", otherType: "Zina",
    moduleHeading: "Chitetezo", moduleBody: "Zida zophunzirira ndi zopempha kuwunika. Palibe kulumikizana ndi makina akunja.",
    simulatedOnly: "Maphunziro ndi zoyeserera zokha", noIntegration: "Palibe kulumikizana kwakunja kokonzedwa", alertsEmpty: "Palibe zidziwitso zosawerengedwa.",
    user: "Wogwiritsa", analyst: "Katswiri wachitetezo", admin: "Woyang'anira", analystPending: "Pempho lanu la katswiri likuyembekezera chivomerezo.",
    save: "Sungani", profile: "Mbiri", language: "Chilankhulo", portuguese: "Chipwitikizi", chichewa: "Chichewa",
  },
} as const;

const navigation: { key: PageKey; icon: typeof Shield; group: "main" | "tools" | "manage" }[] = [
  { key: "overview", icon: LayoutDashboard, group: "main" },
  { key: "assets", icon: ShieldCheck, group: "main" },
  { key: "network", icon: Network, group: "tools" },
  { key: "agent", icon: Fingerprint, group: "tools" },
  { key: "payments", icon: ArrowDownToLine, group: "tools" },
  { key: "api", icon: Code2, group: "tools" },
  { key: "wifi", icon: Wifi, group: "tools" },
  { key: "website", icon: Globe2, group: "tools" },
  { key: "android", icon: Smartphone, group: "tools" },
  { key: "social", icon: LockKeyhole, group: "tools" },
  { key: "server", icon: Server, group: "tools" },
  { key: "reports", icon: FileText, group: "manage" },
  { key: "alerts", icon: Bell, group: "manage" },
  { key: "settings", icon: Settings2, group: "manage" },
];

const chartData = [
  { day: "Seg", value: 30 }, { day: "Ter", value: 43 }, { day: "Qua", value: 37 },
  { day: "Qui", value: 62 }, { day: "Sex", value: 54 }, { day: "Sáb", value: 76 }, { day: "Dom", value: 68 },
];

const samples: Overview = {
  registered_users: 1284, security_tests: 342, protected_assets: 86, open_alerts: 3, completed_reports: 214,
  pending_approvals: 0, pending_analysts: 0, recent_activities: [],
};

function App({ previewOverride, setPreviewOverride }: { previewOverride?: boolean; setPreviewOverride?: (value: boolean) => void } = {}) {
  const [language, setLanguage] = useState<Language>("pt");
  const [session, setSession] = useState<Session | null>(null);
  const [authReady, setAuthReady] = useState(!isSupabaseConfigured);
  const [localPreview, setLocalPreview] = useState(false);
  const preview = previewOverride ?? localPreview;
  const setPreview = setPreviewOverride ?? setLocalPreview;
  const [mode, setMode] = useState<"login" | "signup" | "recovery" | "passwordUpdate">("login");
  const [page, setPage] = useState<PageKey>("overview");
  const [role, setRole] = useState<Role>("user");
  const [analystStatus, setAnalystStatus] = useState<"none" | "pending" | "approved" | "rejected">("none");
  const [profileName, setProfileName] = useState("");
  const [pendingAnalysts, setPendingAnalysts] = useState<{ user_id: string; display_name: string }[]>([]);
  const [pendingTests, setPendingTests] = useState<TestRequest[]>([]);
  const [overview, setOverview] = useState<Overview | null>(null);
  const [assets, setAssets] = useState<Asset[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [busy, setBusy] = useState(false);
  const [mobileNav, setMobileNav] = useState(false);
  const [modal, setModal] = useState<"asset" | "test" | null>(null);
  const [notice, setNotice] = useState<{ text: string; kind: "success" | "error" } | null>(null);
  const t = copy[language];

  const notify = useCallback((text: string, kind: "success" | "error" = "success") => {
    setNotice({ text, kind });
    window.setTimeout(() => setNotice(null), 4200);
  }, []);

  useEffect(() => {
    if (!supabase) return;
    let alive = true;
    supabase.auth.getSession().then(({ data, error }) => {
      if (error) notify(error.message, "error");
      if (alive) {
        setSession(data.session);
        setAuthReady(true);
      }
    });
    const { data } = supabase.auth.onAuthStateChange((event, nextSession) => {
      setSession(nextSession);
      if (event === "PASSWORD_RECOVERY") setMode("passwordUpdate");
      setAuthReady(true);
    });
    return () => {
      alive = false;
      data.subscription.unsubscribe();
    };
  }, [notify]);

  const loadDashboard = useCallback(async () => {
    if (!supabase || !session?.user) return;
    setLoadingData(true);
    const [profileResult, roleResult, overviewResult, assetResult, analystResult, testResult, authorizationResult] = await Promise.all([
      supabase.from("profiles").select("display_name").eq("id", session.user.id).maybeSingle(),
      supabase.from("roles").select("role, analyst_status").eq("user_id", session.user.id).maybeSingle(),
      supabase.rpc("dashboard_overview"),
      supabase.from("authorized_assets").select("id, name, asset_type, target_reference, status, created_at, owner_id").order("created_at", { ascending: false }).limit(30),
      role === "admin" ? supabase.from("roles").select("user_id").eq("role", "user").eq("analyst_status", "pending") : Promise.resolve({ data: [], error: null }),
      role === "admin" ? supabase.from("security_tests").select("id, asset_id, test_type, environment, requested_at").eq("status", "pending_approval").order("requested_at", { ascending: false }).limit(10) : Promise.resolve({ data: [], error: null }),
      role === "admin" ? supabase.from("authorization_records").select("asset_id, authorization_note") : Promise.resolve({ data: [], error: null }),
    ]);
    const failure = profileResult.error ?? roleResult.error ?? overviewResult.error ?? assetResult.error ?? analystResult.error ?? testResult.error ?? authorizationResult.error;
    if (failure) notify(failure.message, "error");
    if (profileResult.data) setProfileName(profileResult.data.display_name || session.user.email || "");
    if (roleResult.data) {
      setRole(roleResult.data.role as Role);
      setAnalystStatus(roleResult.data.analyst_status);
    }
    if (overviewResult.data) setOverview(overviewResult.data as Overview);
    if (assetResult.data) {
      const records = authorizationResult.data ?? [];
      setAssets((assetResult.data as Asset[]).map((asset) => ({
        ...asset,
        authorization_note: records.find((record) => record.asset_id === asset.id)?.authorization_note,
      })));
    }
    if (testResult.data) setPendingTests(testResult.data as TestRequest[]);
    if (analystResult.data?.length) {
      const ids = analystResult.data.map((entry) => entry.user_id);
      const profilesResult = await supabase.from("profiles").select("id, display_name").in("id", ids);
      if (profilesResult.error) notify(profilesResult.error.message, "error");
      else setPendingAnalysts(ids.map((user_id) => ({
        user_id,
        display_name: profilesResult.data?.find((profile) => profile.id === user_id)?.display_name || "Utilizador",
      })));
    } else {
      setPendingAnalysts([]);
    }
    setLoadingData(false);
  }, [notify, role, session?.user]);

  useEffect(() => { void loadDashboard(); }, [loadDashboard]);

  const submitAuth = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!supabase) return;
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") || "").trim();
    setBusy(true);
    if (mode === "passwordUpdate") {
      const { error } = await supabase.auth.updateUser({ password: String(form.get("password") || "") });
      setBusy(false);
      if (error) return notify(error.message, "error");
      setMode("login");
      notify("Palavra-passe atualizada com sucesso.");
      return;
    }
    if (mode === "signup") {
      const { data, error } = await supabase.auth.signUp({
          email,
          password: String(form.get("password") || ""),
          options: { data: { display_name: String(form.get("name") || "").trim() } },
      });
      setBusy(false);
      if (error) return notify(error.message, "error");
      notify(data.session ? "Conta criada com sucesso." : "Verifique o seu e-mail para confirmar o registo.");
      return;
    }
    if (mode === "recovery") {
      const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/` });
      setBusy(false);
      if (error) return notify(error.message, "error");
      notify("Se a conta existir, receberá uma ligação para redefinir a palavra-passe.");
      return;
    }
    const { error } = await supabase.auth.signInWithPassword({ email, password: String(form.get("password") || "") });
    setBusy(false);
    if (error) return notify(error.message, "error");
    notify("Sessão iniciada.");
  };

  const signOut = async () => {
    if (isPreview) {
      setPreview(false);
    } else if (supabase) {
      const { error } = await supabase.auth.signOut();
      if (error) notify(error.message, "error");
    }
    setPage("overview");
  };

  const navigate = (next: PageKey) => {
    setPage(next);
    setMobileNav(false);
  };

  const showApp = (preview || Boolean(session)) && mode !== "passwordUpdate";
  const metrics = overview ?? (preview ? samples : { registered_users: 0, security_tests: 0, protected_assets: 0, open_alerts: 0, completed_reports: 0, pending_approvals: 0, pending_analysts: 0, recent_activities: [] });
  const isPreview = preview && !session;

  if (!authReady) return <div className="app-loading"><LoaderCircle className="spin" size={25} /> <span>A ligar ao espaço de trabalho…</span></div>;
  if (!showApp) return <AuthScreen t={t} language={language} setLanguage={setLanguage} mode={mode} setMode={setMode} busy={busy} onSubmit={submitAuth} notify={notify} onPreview={() => setPreview(true)} />;

  const currentPage = t[page];
  const activity = isPreview
    ? [
        { action: "Verificação de integridade concluída", resource_type: "network", created_at: "2026-12-25T04:42:00Z" },
        { action: "Novo ativo adicionado ao inventário", resource_type: "asset", created_at: "2026-12-25T03:18:00Z" },
        { action: "Relatório mensal exportado", resource_type: "report", created_at: "2026-12-24T17:06:00Z" },
        { action: "Alerta de configuração resolvido", resource_type: "alert", created_at: "2026-12-24T14:32:00Z" },
      ]
    : overview?.recent_activities ?? [];

  return (
    <div className="app-shell">
      {mobileNav && <button className="mobile-scrim" aria-label="Fechar navegação" onClick={() => setMobileNav(false)} />}
      <aside className={`sidebar ${mobileNav ? "sidebar-open" : ""}`}>
        <div className="brand">
          <span className="brand-mark"><Shield size={21} strokeWidth={2.4} /></span>
          <span className="brand-copy"><strong>MAX <b>HACKING</b></strong><small>SECURITY OPERATIONS</small></span>
          <button className="mobile-close icon-button" onClick={() => setMobileNav(false)} aria-label="Fechar"><X size={18} /></button>
        </div>
        <div className="workspace-switcher">
          <div className="workspace-icon">M</div><span><b>MAX ADMIN</b><small>Workspace pessoal</small></span><ChevronDown size={15} />
        </div>
        <nav className="side-nav">
          {(["main", "tools", "manage"] as const).map((group) => (
            <div className="nav-group" key={group}>
              <p className="nav-label">{group === "main" ? "ESPAÇO DE TRABALHO" : group === "tools" ? "FERRAMENTAS" : "GESTÃO"}</p>
              {navigation.filter((item) => item.group === group).map(({ key, icon: Icon }) => (
                <button className={`nav-link ${page === key ? "active" : ""}`} key={key} onClick={() => navigate(key)}>
                  <Icon size={17} strokeWidth={1.8} /><span>{t[key]}</span>
                  {key === "alerts" && metrics.open_alerts > 0 && <i className="nav-count">{metrics.open_alerts}</i>}
                </button>
              ))}
            </div>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="secure-state"><span className="secure-dot" /><div><b>Ambiente protegido</b><small>{isPreview ? "Modo de pré-visualização" : "Conexão segura"}</small></div></div>
          <button className="user-chip" onClick={() => navigate("settings")}>
            <span className="avatar">{(profileName || "M").slice(0, 1).toUpperCase()}</span>
            <span className="user-meta"><b>{profileName || "MAX ADMIN"}</b><small>{roleLabel(role, t)}</small></span><ChevronDown size={15} />
          </button>
        </div>
      </aside>

      <main className="main-panel">
        <header className="topbar">
          <div className="topbar-left">
            <button className="mobile-menu icon-button" onClick={() => setMobileNav(true)} aria-label="Abrir navegação"><Menu size={20} /></button>
            <div className="breadcrumbs"><span>MAX HACKING</span><b>/</b><strong>{currentPage}</strong></div>
          </div>
          <div className="topbar-actions">
            <label className="search-box"><Search size={16} /><input aria-label={t.search} placeholder={`${t.search}...`} /><kbd>⌘ K</kbd></label>
            <button className="icon-button notification-button" onClick={() => navigate("alerts")} aria-label={t.alerts}><Bell size={18} />{metrics.open_alerts > 0 && <i />}</button>
            <span className="topbar-divider" />
            <button className="language-switch" onClick={() => setLanguage(language === "pt" ? "ny" : "pt")} aria-label={t.language}>
              <Globe2 size={15} /> {language.toUpperCase()} <ChevronDown size={13} />
            </button>
            <button className="icon-button signout-button" onClick={() => void signOut()} aria-label={t.logout}><LogOut size={17} /></button>
          </div>
        </header>

        <div className="page-content">
          {isPreview && <div className="preview-banner"><Sparkles size={15} /><span><b>{t.preview}:</b> {t.previewNotice}</span><button onClick={() => setPreview(false)}>{t.signIn}</button></div>}
          {!isSupabaseConfigured && !isPreview && (
            <div className="setup-banner"><Cloud size={18} /><span><b>{t.setupTitle}</b><small>{t.setupText}</small><code>{t.setupStep}</code></span><button onClick={() => setPreview(true)}>{t.preview}</button></div>
          )}
          {role === "security_analyst" && <div className="info-banner"><CircleHelp size={15} />{t.analystPending}</div>}
          {page === "overview" ? (
            <Dashboard
              t={t} metrics={metrics} activities={activity} loading={loadingData} preview={isPreview} assets={assets}
              pendingAdmin={role === "admin" && !isPreview ? assets.filter((asset) => asset.status === "pending") : []}
              pendingAnalysts={role === "admin" && !isPreview ? pendingAnalysts : []}
              pendingTests={role === "admin" && !isPreview ? pendingTests : []}
              onNewAsset={() => isPreview ? notify(t.setupTitle, "error") : setModal("asset")}
              onAssets={() => navigate("assets")}
              onReviewAnalyst={async (userId, decision) => {
                if (!supabase) return;
                const { error } = await supabase.rpc("review_security_analyst", { target_user_id: userId, decision });
                if (error) notify(error.message, "error");
                else { notify(decision === "approved" ? "Candidatura de analista aprovada." : "Candidatura rejeitada."); await loadDashboard(); }
              }}
              onReviewTest={async (testId, decision) => {
                if (!supabase) return;
                const { error } = await supabase.rpc("approve_security_test", { target_test_id: testId, decision });
                if (error) notify(error.message, "error");
                else { notify(decision === "approved" ? "Pedido de teste aprovado. Nenhum teste foi executado." : "Pedido de teste rejeitado."); await loadDashboard(); }
              }}
              tLabels={{ pending: t.pending, approve: t.approved, reject: t.rejected, recent: t.recent, seeAll: t.seeAll, access: t.quickAccess, simulated: t.simulated, authorized: t.authorized, simulationDesc: t.simulationDesc, authorizedDesc: t.authorizedDesc }}
              onQuick={(key) => navigate(key)}
            />
          ) : page === "assets" ? (
            <AssetsPage t={t} assets={assets} role={role} onAdd={() => isPreview ? notify(t.setupTitle, "error") : setModal("asset")} onTest={() => isPreview ? notify(t.setupTitle, "error") : setModal("test")} onReview={async (asset, decision) => {
              if (!supabase) return;
              const { error } = await supabase.rpc("review_asset_authorization", { target_asset_id: asset.id, decision });
              if (error) notify(error.message, "error");
              else { notify(decision === "approved" ? "Ativo autorizado." : "Pedido rejeitado."); await loadDashboard(); }
            }} />
          ) : page === "settings" ? (
            <SettingsPage t={t} language={language} setLanguage={setLanguage} profileName={profileName} role={role} analystStatus={analystStatus} onAnalystRequest={async () => {
              if (!supabase) return;
              const { error } = await supabase.rpc("request_security_analyst_review");
              if (error) notify(error.message, "error");
              else { notify("Candidatura enviada para revisão administrativa."); await loadDashboard(); }
            }} />
          ) : (
            <ModulePage t={t} page={page} onAssets={() => navigate("assets")} />
          )}
          <footer className="page-footer"><span>© 2026 MAX HACKING</span><span><ShieldCheck size={13} /> Security-first platform <i /> Owner: MAX ADMIN</span></footer>
        </div>
      </main>
      {modal && <ActionModal
        kind={modal} t={t} assets={assets} busy={busy} onClose={() => setModal(null)}
        onSubmit={async (event) => {
          event.preventDefault();
          if (!supabase) return;
          setBusy(true);
          const form = new FormData(event.currentTarget);
          const result = modal === "asset"
            ? await supabase.rpc("register_authorized_asset", {
                asset_name: String(form.get("name") || "").trim(),
                asset_kind: String(form.get("type") || ""),
                asset_target: String(form.get("target") || "").trim(),
                authorization_text: String(form.get("authorization") || "").trim(),
              })
            : await supabase.rpc("request_security_test", {
                target_asset_id: String(form.get("asset") || ""),
                requested_test_type: String(form.get("test_type") || ""),
                requested_environment: String(form.get("environment") || "simulated"),
              });
          setBusy(false);
          if (result.error) notify(result.error.message, "error");
          else {
            notify(modal === "asset" ? "Pedido enviado para aprovação administrativa." : t.approvalOnly);
            setModal(null);
            await loadDashboard();
          }
        }}
      />}
      {notice && <div role="status" className={`toast ${notice.kind}`}><span className="toast-icon">{notice.kind === "success" ? <Check size={16} /> : <ShieldAlert size={16} />}</span>{notice.text}<button onClick={() => setNotice(null)} aria-label="Fechar"><X size={15} /></button></div>}
    </div>
  );
}

function roleLabel(role: Role, t: Copy) {
  return role === "admin" ? t.admin : role === "security_analyst" ? t.analyst : t.user;
}

function AuthScreen({ t, language, setLanguage, mode, setMode, busy, onSubmit, notify, onPreview }: {
  t: Copy; language: Language; setLanguage: (language: Language) => void; mode: "login" | "signup" | "recovery" | "passwordUpdate";
  setMode: (mode: "login" | "signup" | "recovery" | "passwordUpdate") => void; busy: boolean; onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  notify: (text: string, kind?: "success" | "error") => void; onPreview: () => void;
}) {
  return (
    <div className="auth-shell">
      <div className="auth-backdrop" />
      <header className="auth-top"><div className="brand"><span className="brand-mark"><Shield size={21} /></span><span className="brand-copy"><strong>MAX <b>HACKING</b></strong><small>SECURITY OPERATIONS</small></span></div><button className="language-switch" onClick={() => setLanguage(language === "pt" ? "ny" : "pt")}><Globe2 size={15} /> {language.toUpperCase()} <ChevronDown size={13} /></button></header>
      <div className="auth-main">
        <section className="auth-story">
          <span className="eyebrow"><span className="secure-dot" /> SECURITY OPERATIONS PLATFORM</span>
          <h1>Proteção inteligente.<br /><span>Confiança em cada ligação.</span></h1>
          <p>Uma visão clara da sua postura de segurança. Monitorize, aprenda e proteja — sempre com autorização.</p>
          <div className="auth-proof">
            <div><ShieldCheck size={18} /><span><b>Autorização primeiro</b><small>Revisão administrativa para cada auditoria</small></span></div>
            <div><LockKeyhole size={18} /><span><b>Segurança por conceção</b><small>Dados protegidos por políticas ao nível da base de dados</small></span></div>
          </div>
        </section>
        <section className="auth-card">
          <div className="auth-card-heading"><span className="auth-card-icon"><Shield size={21} /></span><div><h2>{mode === "login" ? t.signIn : mode === "signup" ? t.signUp : mode === "passwordUpdate" ? "Definir nova palavra-passe" : t.sendReset}</h2><p>{mode === "recovery" ? "Vamos enviar uma ligação segura para o seu e-mail." : mode === "passwordUpdate" ? "Escolha uma nova palavra-passe para a sua conta." : "Aceda ao seu espaço de segurança."}</p></div></div>
          {!isSupabaseConfigured ? (
            <div className="auth-setup"><Cloud size={24} /><b>{t.setupTitle}</b><p>{t.setupText}</p><code>{t.setupStep}</code><button className="button-secondary full-width" onClick={() => notify(t.setupTitle, "error")}>{t.setupTitle}</button><div className="setup-separator"><span>PRÉ-VISUALIZAÇÃO</span></div><button className="button-primary full-width" onClick={onPreview}>{t.preview}</button></div>
          ) : (
            <form onSubmit={onSubmit} className="auth-form">
              {mode === "signup" && <label>{t.name}<input name="name" autoComplete="name" required minLength={2} placeholder="MAX ADMIN" /></label>}
              {mode !== "passwordUpdate" && <label>{t.email}<input type="email" name="email" autoComplete="email" required placeholder="nome@exemplo.com" /></label>}
              {mode !== "recovery" && <label>{mode === "passwordUpdate" ? "Nova palavra-passe" : t.password}<input type="password" name="password" autoComplete={mode === "signup" || mode === "passwordUpdate" ? "new-password" : "current-password"} required minLength={8} placeholder="Mínimo de 8 caracteres" /></label>}
              {mode === "login" && <button type="button" className="text-button forgot-button" onClick={() => setMode("recovery")}>{t.forgot}</button>}
              <button className="button-primary full-width" type="submit" disabled={busy}>{busy && <LoaderCircle size={16} className="spin" />}{mode === "login" ? t.signIn : mode === "signup" ? t.signUp : mode === "passwordUpdate" ? "Atualizar palavra-passe" : t.sendReset}<ArrowUpRight size={16} /></button>
              {(mode === "recovery" || mode === "passwordUpdate") && <button type="button" className="text-button centered-button" onClick={() => setMode("login")}>{t.backLogin}</button>}
              {mode !== "recovery" && <div className="auth-switch">{mode === "login" ? t.noAccount : t.hasAccount}<button type="button" className="text-button" onClick={() => setMode(mode === "login" ? "signup" : "login")}>{mode === "login" ? t.signUp : t.signIn}</button></div>}
              <p className="auth-terms"><LockKeyhole size={12} /> Autenticação segura com gestão de sessão Supabase.</p>
            </form>
          )}
        </section>
      </div>
      <footer className="auth-footer"><span>© 2026 MAX HACKING · MAX ADMIN</span><span><ShieldCheck size={13} /> Connect. Test. Protect.</span></footer>
    </div>
  );
}

function Dashboard({ t, metrics, activities, loading, preview, assets, pendingAdmin, pendingAnalysts, pendingTests, onNewAsset, onAssets, onReviewAnalyst, onReviewTest, tLabels, onQuick }: {
  t: Copy; metrics: Overview; activities: Overview["recent_activities"]; loading: boolean; preview: boolean; assets: Asset[];
  pendingAdmin: Asset[]; pendingAnalysts: { user_id: string; display_name: string }[]; pendingTests: TestRequest[]; onNewAsset: () => void; onAssets: () => void;
  onReviewAnalyst: (userId: string, decision: "approved" | "rejected") => void;
  onReviewTest: (testId: string, decision: "approved" | "rejected") => void;
  tLabels: { pending: string; approve: string; reject: string; recent: string; seeAll: string; access: string; simulated: string; authorized: string; simulationDesc: string; authorizedDesc: string };
  onQuick: (key: PageKey) => void;
}) {
  const cards = [
    { title: t.users, value: metrics.registered_users, delta: preview ? "+12.8%" : "Sem histórico", icon: Fingerprint, color: "blue", foot: preview ? "amostra demonstrativa" : "sem período comparativo" },
    { title: t.tests, value: metrics.security_tests, delta: preview ? "+8.2%" : "Sem histórico", icon: ShieldCheck, color: "violet", foot: preview ? "amostra demonstrativa" : "sem período comparativo" },
    { title: t.protected, value: metrics.protected_assets, delta: preview ? "+4.6%" : "Sem histórico", icon: HardDrive, color: "cyan", foot: preview ? "amostra demonstrativa" : "sem período comparativo" },
    { title: t.openAlerts, value: metrics.open_alerts, delta: "Requer atenção", icon: ShieldAlert, color: "amber", foot: "ativos a analisar" },
  ];
  const quickCards: { key: PageKey; title: string; icon: typeof Shield; text: string; badge?: string }[] = [
    { key: "network", title: t.network, icon: Network, text: tLabels.simulationDesc, badge: "OVERVIEW" },
    { key: "wifi", title: t.wifi, icon: Wifi, text: t.simulatedOnly, badge: "LEARN" },
    { key: "website", title: t.website, icon: Globe2, text: tLabels.authorizedDesc, badge: "GATED" },
    { key: "android", title: t.android, icon: Smartphone, text: t.simulatedOnly, badge: "LEARN" },
  ];
  return (
    <>
      <div className="welcome-row"><div><span className="eyebrow"><span className="live-dot" /> SECURITY OVERVIEW</span><h1>{t.greeting}, <span>MAX</span></h1><p>{t.subtitle}</p></div><div className="welcome-actions"><span className="date-chip"><Clock3 size={14} /> {new Date().toLocaleDateString("pt-PT", { day: "2-digit", month: "short", year: "numeric" })}</span><button className="button-primary" onClick={onNewAsset}><Plus size={16} /> {t.register}</button></div></div>
      {pendingAdmin.length > 0 && <section className="approval-banner"><div className="approval-icon"><FileCheck2 size={19} /></div><div><b>{t.approval}</b><small>{pendingAdmin.length} ativo(s) aguardam revisão de autorização.</small></div><button className="button-secondary compact" onClick={onAssets}>{t.review} <ArrowUpRight size={14} /></button></section>}
      {pendingAnalysts.length > 0 && <section className="panel analyst-review-panel"><div className="panel-heading"><div><h2>Candidaturas de analista</h2><p>Verifique a elegibilidade antes de conceder permissões de segurança.</p></div><span className="pending-count">{pendingAnalysts.length} PENDENTES</span></div><div className="analyst-list">{pendingAnalysts.map((applicant) => <div className="analyst-row" key={applicant.user_id}><span className="avatar">{applicant.display_name.slice(0, 1).toUpperCase()}</span><span><b>{applicant.display_name}</b><small>Solicita função de analista</small></span><button className="review-analyst-approve" onClick={() => onReviewAnalyst(applicant.user_id, "approved")} aria-label="Aprovar candidatura"><Check size={15} /></button><button className="review-analyst-reject" onClick={() => onReviewAnalyst(applicant.user_id, "rejected")} aria-label="Rejeitar candidatura"><X size={15} /></button></div>)}</div></section>}
      {pendingTests.length > 0 && <section className="panel analyst-review-panel"><div className="panel-heading"><div><h2>Pedidos de teste</h2><p>A aprovação não executa testes nem ativa ligações externas.</p></div><span className="pending-count">{pendingTests.length} PENDENTES</span></div><div className="analyst-list">{pendingTests.map((request) => <div className="analyst-row" key={request.id}><span className="activity-icon"><ShieldCheck size={15} /></span><span><b>{request.test_type.replaceAll("_", " ")}</b><small>{assets.find((asset) => asset.id === request.asset_id)?.name || "Ativo"} · {request.environment === "simulated" ? t.simulated : t.authorized}</small></span><button className="review-analyst-approve" onClick={() => onReviewTest(request.id, "approved")} aria-label="Aprovar pedido"><Check size={15} /></button><button className="review-analyst-reject" onClick={() => onReviewTest(request.id, "rejected")} aria-label="Rejeitar pedido"><X size={15} /></button></div>)}</div></section>}
      <div className="metrics-grid">
        {cards.map(({ title, value, delta, icon: Icon, color, foot }) => <article className={`metric-card metric-${color}`} key={title}><div className="metric-top"><span>{title}</span><span className="metric-icon"><Icon size={17} /></span></div><div className="metric-value">{loading ? <i className="skeleton-value" /> : value.toLocaleString()}</div><div className="metric-bottom"><span className={color === "amber" ? "metric-warning" : preview ? "metric-trend" : ""}>{color !== "amber" && preview && <ArrowUpRight size={13} />}{delta}</span><span>{foot}</span></div></article>)}
      </div>
      <div className="content-grid">
        <section className="panel network-panel">
          <div className="panel-heading"><div><h2>{t.networkOverview}</h2><p>Atividade de monitorização</p></div><button className="select-chip">{t.last7}<ChevronDown size={14} /></button></div>
          {preview ? <>
            <div className="network-status"><span className="status-icon"><Activity size={18} /></span><div><strong>Pré-visualização simulada</strong><span><i className="live-dot" /> Valores de demonstração</span></div><b>DEMO</b></div>
            <div className="chart-wrap"><ResponsiveContainer width="100%" height="100%"><AreaChart data={chartData} margin={{ top: 8, right: 5, bottom: 0, left: -25 }}><defs><linearGradient id="activityFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#2187ff" stopOpacity={0.25} /><stop offset="100%" stopColor="#2187ff" stopOpacity={0} /></linearGradient></defs><CartesianGrid vertical={false} stroke="#edf1f6" strokeDasharray="4 5" /><XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fill: "#929eae", fontSize: 11 }} dy={8} /><YAxis axisLine={false} tickLine={false} tick={{ fill: "#929eae", fontSize: 11 }} /><Tooltip contentStyle={{ border: "1px solid #e9eef5", borderRadius: 12, boxShadow: "0 10px 30px #14213d12", fontSize: 12 }} /><Area type="monotone" dataKey="value" name="Eventos simulados" stroke="#1478f2" strokeWidth={2.5} fill="url(#activityFill)" activeDot={{ r: 5, fill: "#1478f2", stroke: "#fff", strokeWidth: 3 }} /></AreaChart></ResponsiveContainer></div>
            <div className="chart-legend"><span><i className="legend-dot" /> Eventos simulados</span><span className="chart-legend-right">Dados de demonstração</span></div>
          </> : <div className="telemetry-empty"><span className="status-icon"><Activity size={18} /></span><strong>Sem ligação a telemetria</strong><p>O painel não está ligado a dispositivos ou redes. Os dados aparecerão aqui quando uma integração autorizada estiver configurada.</p></div>}
        </section>
        <section className="panel activity-panel">
          <div className="panel-heading"><div><h2>{t.recent}</h2><p>Eventos no espaço de trabalho</p></div><button className="link-button" onClick={onAssets}>{t.seeAll}<ArrowUpRight size={14} /></button></div>
          {activities.length ? <div className="activity-list">{activities.slice(0, 5).map((item, index) => <ActivityRow key={`${item.action}-${index}`} item={item} />)}</div> : <div className="empty-state"><div><Activity size={19} /></div><p>{t.activityEmpty}</p></div>}
          <button className="activity-footer" onClick={onAssets}>{t.seeAll} atividade <ArrowUpRight size={14} /></button>
        </section>
      </div>
      <section className="quick-section">
        <div className="section-heading"><div><h2>{t.quickAccess}</h2><p>Ferramentas de segurança e aprendizagem</p></div><button className="link-button" onClick={onAssets}>Ver todos os módulos <ArrowUpRight size={14} /></button></div>
        <div className="quick-grid">{quickCards.map(({ key, title, icon: Icon, text, badge }) => <button className="quick-card" key={key} onClick={() => onQuick(key)}><span className="quick-icon"><Icon size={19} /></span><span className="quick-badge">{badge}</span><b>{title}</b><small>{text}</small><span className="quick-arrow"><ArrowUpRight size={15} /></span></button>)}</div>
      </section>
      <div className="authorization-footnote"><ShieldCheck size={15} /><span>{t.authorizationNotice}</span><span className="demo-tag">{preview ? t.preview : "AUTORIZAÇÃO ATIVA"}</span></div>
    </>
  );
}

function ActivityRow({ item }: { item: Overview["recent_activities"][number] }) {
  const Icon = item.resource_type === "asset" || item.resource_type === "authorized_asset" ? HardDrive : item.resource_type === "security_test" ? ShieldCheck : item.resource_type === "report" ? FileText : item.resource_type === "alert" ? Bell : Activity;
  const date = new Date(item.created_at);
  return <div className="activity-row"><span className="activity-icon"><Icon size={15} /></span><div className="activity-copy"><b>{item.action.replaceAll("_", " ")}</b><small>{item.resource_type.replaceAll("_", " ")}</small></div><time>{Number.isNaN(date.getTime()) ? "" : date.toLocaleTimeString("pt-PT", { hour: "2-digit", minute: "2-digit" })}</time></div>;
}

function AssetsPage({ t, assets, role, onAdd, onTest, onReview }: { t: Copy; assets: Asset[]; role: Role; onAdd: () => void; onTest: () => void; onReview: (asset: Asset, decision: "approved" | "rejected") => void }) {
  const isAdmin = role === "admin";
  const approved = assets.filter((asset) => asset.status === "approved");
  return (
    <div className="subpage">
      <div className="welcome-row"><div><span className="eyebrow"><span className="live-dot" /> ASSET INVENTORY</span><h1>{t.assets}</h1><p>Registe apenas sistemas para os quais tem autorização explícita.</p></div><div className="welcome-actions"><button className="button-secondary" onClick={onTest} disabled={role === "user"}><ShieldCheck size={16} /> {t.requestTest}</button><button className="button-primary" onClick={onAdd}><Plus size={16} /> {t.register}</button></div></div>
      <div className="asset-notice"><LockKeyhole size={17} /><span><b>{t.authorizationNotice}</b><small>{t.approvalOnly}</small></span></div>
      {isAdmin && assets.some((asset) => asset.status === "pending") && <section className="panel asset-approval-panel"><div className="panel-heading"><div><h2>Revisão administrativa</h2><p>Verifique a autorização antes de aprovar um ativo.</p></div><span className="pending-count">{assets.filter((asset) => asset.status === "pending").length} PENDENTES</span></div></section>}
      <section className="panel asset-table-panel"><div className="panel-heading"><div><h2>Inventário de ativos</h2><p>{assets.length} ativos no seu espaço de trabalho</p></div><button className="select-chip">{t.allTypes}<ChevronDown size={14} /></button></div>
        {assets.length ? <div className="asset-table-wrap"><table className="asset-table"><thead><tr><th>ATIVO</th><th>TIPO</th><th>REFERÊNCIA</th><th>ESTADO</th>{isAdmin && <><th>DECLARAÇÃO DE AUTORIZAÇÃO</th><th>AÇÃO</th></>}</tr></thead><tbody>{assets.map((asset) => <tr key={asset.id}><td><span className="asset-name"><span className="asset-mini-icon"><AssetIcon type={asset.asset_type} /></span>{asset.name}</span></td><td>{assetTypeName(asset.asset_type, t)}</td><td className="asset-target">{asset.target_reference}</td><td><span className={`status-pill status-${asset.status}`}>{t[asset.status as keyof typeof t] || asset.status}</span></td>{isAdmin && <><td className="authorization-note">{asset.authorization_note || "—"}</td><td>{asset.status === "pending" ? <div className="review-actions"><button onClick={() => onReview(asset, "approved")} aria-label="Aprovar"><Check size={15} /></button><button onClick={() => onReview(asset, "rejected")} aria-label="Rejeitar"><X size={15} /></button></div> : "—"}</td></>}</tr>)}</tbody></table></div> : <div className="empty-state large-empty"><div><HardDrive size={20} /></div><p>{t.assetEmpty}</p><button className="button-secondary compact" onClick={onAdd}><Plus size={14} /> {t.register}</button></div>}
      </section>
      {approved.length > 0 && role === "security_analyst" && <section className="authorization-footnote"><ShieldCheck size={15} /><span>{approved.length} ativos aprovados disponíveis. Cada pedido de teste requer aprovação administrativa separada.</span></section>}
    </div>
  );
}

function AssetIcon({ type }: { type: string }) {
  if (type === "website") return <Globe2 size={16} />;
  if (type === "network") return <Network size={16} />;
  if (type === "application") return <Smartphone size={16} />;
  if (type === "server") return <Server size={16} />;
  return <HardDrive size={16} />;
}

function assetTypeName(type: string, t: Copy) {
  const names: Record<string, string> = { website: t.websiteType, network: t.networkType, application: t.applicationType, server: t.serverType, account: t.accountType, other: t.otherType };
  return names[type] ?? type;
}

function SettingsPage({ t, language, setLanguage, profileName, role, analystStatus, onAnalystRequest }: { t: Copy; language: Language; setLanguage: (language: Language) => void; profileName: string; role: Role; analystStatus: "none" | "pending" | "approved" | "rejected"; onAnalystRequest: () => void }) {
  return <div className="subpage"><div className="welcome-row"><div><span className="eyebrow">WORKSPACE SETTINGS</span><h1>{t.settings}</h1><p>Preferências e detalhes da sua conta.</p></div></div><div className="settings-grid"><section className="panel settings-card"><div className="panel-heading"><div><h2>{t.profile}</h2><p>Informação da conta ativa</p></div><span className="settings-big-icon"><Fingerprint size={20} /></span></div><div className="settings-field"><label>{t.name}</label><div>{profileName || "MAX ADMIN"}</div></div><div className="settings-field"><label>{t.email}</label><div>{isSupabaseConfigured ? "E-mail autenticado" : "Pré-visualização local"}</div></div><div className="settings-field"><label>FUNÇÃO</label><div>{roleLabel(role, t)}</div></div>{role === "user" && <div className="analyst-request"><p>{analystStatus === "pending" ? t.analystPending : "Candidate-se à função de analista de segurança."}</p><button className="button-secondary compact" disabled={analystStatus === "pending"} onClick={onAnalystRequest}>{analystStatus === "pending" ? t.pending : "Solicitar acesso de analista"}</button></div>}</section><section className="panel settings-card"><div className="panel-heading"><div><h2>{t.language}</h2><p>Idioma da interface</p></div><span className="settings-big-icon"><Globe2 size={20} /></span></div><button className={`language-option ${language === "pt" ? "selected" : ""}`} onClick={() => setLanguage("pt")}><span className="language-code">PT</span>{t.portuguese}{language === "pt" && <Check size={16} />}</button><button className={`language-option ${language === "ny" ? "selected" : ""}`} onClick={() => setLanguage("ny")}><span className="language-code">NY</span>{t.chichewa}{language === "ny" && <Check size={16} />}</button></section></div></div>;
}

function ModulePage({ t, page, onAssets }: { t: Copy; page: PageKey; onAssets: () => void }) {
  const module = navigation.find((item) => item.key === page);
  const Icon = module?.icon ?? Shield;
  const isEducation = page === "wifi" || page === "social" || page === "android";
  const isSensitive = page === "agent" || page === "payments" || page === "api" || page === "website" || page === "network" || page === "server";
  const notes: Partial<Record<PageKey, string>> = {
    network: "Veja a postura dos ativos de rede registados. Não existe descoberta de rede ou acesso a dispositivos nesta plataforma.",
    agent: "Auditorias de agente Movitel ficam limitadas a laboratórios simulados ou ativos próprios com autorização documentada. Nenhuma infraestrutura Movitel é acedida.",
    payments: "Módulo educativo: transações são apenas exemplos simulados em MWK. Não existe integração com sistemas de pagamento, depósitos ou levantamentos reais.",
    api: "A validação de API só pode ser solicitada para ativos aprovados. Nenhum endpoint é chamado por este painel.",
    wifi: "Aprenda a proteger redes próprias: use WPA3 ou WPA2-AES, desative WPS e mantenha o firmware atualizado.",
    website: "As verificações de websites dependem de autorização documentada e revisão administrativa. Não são executadas verificações externas.",
    android: "Sugestões: instale apenas apps de fontes confiáveis, revise permissões e mantenha atualizações do sistema ativas.",
    social: "Ative MFA, use palavras-passe únicas e reveja as sessões ativas das suas próprias contas.",
    server: "A monitorização aplica-se apenas a servidores próprios autorizados. Não existe ligação externa configurada.",
    reports: "Os relatórios disponíveis refletem apenas atividade persistida neste espaço de trabalho.",
    alerts: "Os alertas reais dependem de fontes de telemetria configuradas e não são gerados por esta pré-visualização.",
  };
  return <div className="subpage"><div className="welcome-row"><div><span className="eyebrow"><span className="live-dot" /> {isEducation ? "SECURITY AWARENESS" : "SECURITY MODULE"}</span><h1>{t[page]}</h1><p>{t.moduleBody}</p></div><span className="module-header-icon"><Icon size={20} /></span></div>
    <section className="module-hero"><div className="module-hero-icon"><Icon size={24} /></div><div className="module-hero-copy"><span className={isEducation ? "module-tag tag-education" : "module-tag"}>{isEducation ? t.simulatedOnly : isSensitive ? t.authorized : "WORKSPACE"}</span><h2>{t.moduleHeading}</h2><p>{notes[page] || t.moduleBody}</p></div><span className="module-lock"><LockKeyhole size={18} /> {isSensitive ? "APPROVAL GATED" : "SAFE MODE"}</span></section>
    <section className="module-cards"><div className="panel module-card"><span className="module-card-icon blue-icon"><BookOpen size={18} /></span><h3>{isEducation ? "Aprendizagem segura" : "Preparado para configuração"}</h3><p>{isEducation ? "Orientações preventivas sem interação com contas ou redes de terceiros." : t.noIntegration}</p></div><div className="panel module-card"><span className="module-card-icon green-icon"><ShieldCheck size={18} /></span><h3>{isEducation ? "Laboratório simulado" : "Revisão de autorização"}</h3><p>{isEducation ? "Experimente conceitos apenas em exemplos isolados." : "Registe um ativo e forneça prova de controlo para solicitar aprovação."}</p></div></section>
    {!isEducation && <div className="asset-cta"><div><b>Comece por registar um ativo autorizado</b><small>Todos os pedidos passam por uma revisão administrativa antes de qualquer teste.</small></div><button className="button-primary" onClick={onAssets}><HardDrive size={15} /> {t.assets}<ArrowUpRight size={15} /></button></div>}
  </div>;
}

function ActionModal({ kind, t, assets, busy, onClose, onSubmit }: { kind: "asset" | "test"; t: Copy; assets: Asset[]; busy: boolean; onClose: () => void; onSubmit: (event: FormEvent<HTMLFormElement>) => void }) {
  const approvedAssets = assets.filter((asset) => asset.status === "approved");
  return <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}><section className="action-modal" role="dialog" aria-modal="true" aria-labelledby="modal-title"><div className="modal-heading"><span className="modal-icon"><ShieldCheck size={19} /></span><div><h2 id="modal-title">{kind === "asset" ? t.addAsset : t.requestTest}</h2><p>{kind === "asset" ? "Envie os detalhes e a autorização para análise." : t.approvalOnly}</p></div><button className="icon-button" onClick={onClose} aria-label="Fechar"><X size={18} /></button></div>
    <form className="modal-form" onSubmit={onSubmit}>
      {kind === "asset" ? <>
        <label>{t.assetName}<input name="name" required minLength={2} maxLength={100} placeholder="Ex.: Website da empresa" /></label>
        <label>{t.assetType}<select name="type" defaultValue="website" required><option value="website">{t.websiteType}</option><option value="network">{t.networkType}</option><option value="application">{t.applicationType}</option><option value="server">{t.serverType}</option><option value="account">{t.accountType}</option><option value="other">{t.otherType}</option></select></label>
        <label>{t.target}<input name="target" required minLength={3} maxLength={500} placeholder="exemplo.mw ou identificador" /><small>Não inclua palavras-passe, tokens ou dados de acesso.</small></label>
        <label>{t.authorization}<textarea name="authorization" required minLength={10} maxLength={2000} rows={4} placeholder="Descreva a sua relação com o ativo e a autorização para o avaliar." /><small>O administrador irá validar esta declaração antes de qualquer teste.</small></label>
      </> : <>
        {approvedAssets.length ? <label>{t.chooseAsset}<select name="asset" required defaultValue=""><option value="" disabled>—</option>{approvedAssets.map((asset) => <option key={asset.id} value={asset.id}>{asset.name} · {asset.target_reference}</option>)}</select></label> : <div className="inline-warning"><ShieldAlert size={17} />{t.chooseAsset}. Registe um ativo e obtenha aprovação primeiro.</div>}
        <label>{t.testType}<select name="test_type" defaultValue="configuration_review"><option value="configuration_review">Revisão de configuração</option><option value="security_awareness">Avaliação educativa</option><option value="api_security_review">Revisão de segurança API</option><option value="website_security_review">Revisão de segurança web</option></select></label>
        <label>{t.testEnvironment}<select name="environment" defaultValue="simulated"><option value="simulated">{t.simulated}</option><option value="authorized">{t.authorized}</option></select><small>{t.approvalOnly}</small></label>
        <div className="inline-warning"><LockKeyhole size={16} />{t.authorizationNotice}</div>
      </>}
      <div className="modal-actions"><button type="button" className="button-secondary" onClick={onClose}>{t.cancel}</button><button type="submit" className="button-primary" disabled={busy || (kind === "test" && !approvedAssets.length)}>{busy ? <LoaderCircle size={15} className="spin" /> : <Check size={15} />}{t.submit}</button></div>
    </form>
  </section></div>;
}

export default App;
