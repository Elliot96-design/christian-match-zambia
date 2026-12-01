import { useState, useEffect, type JSX } from "react";
import AdminShell from "@/components/AdminShell";
import { trpc } from "@/lib/trpc";
import { Save, RefreshCw, BookOpen, Home, Navigation, Info, DollarSign, History, Download, ChevronLeft, ChevronRight } from "lucide-react";
import { toast } from "sonner";

export default function SystemsAdmin() {
  const [activeSection, setActiveSection] = useState<"welcome" | "home" | "navigation" | "bible" | "fx">("welcome");

  const { data: settings, isLoading, refetch } = trpc.admin.appSettings.useQuery();
  const [fxPage, setFxPage] = useState(1);
  const { data: fxAudit } = trpc.admin.fxRateAudit.useQuery({ page: fxPage, pageSize: 10 }, { refetchInterval: 30_000 });
  const { refetch: refetchFxExport } = trpc.admin.exportFxRateAudit.useQuery(undefined, { enabled: false });
  const updateMutation = trpc.admin.updateSetting.useMutation({
    onSuccess: () => { toast.success("Setting saved"); refetch(); },
    onError: (e: { message: string }) => toast.error(e.message),
  });

  // Local form state
  const [welcomeTitle, setWelcomeTitle] = useState("");
  const [welcomeSubtitle, setWelcomeSubtitle] = useState("");
  const [welcomeTagline, setWelcomeTagline] = useState("");
  const [homeGreeting, setHomeGreeting] = useState("");
  const [homeSubGreeting, setHomeSubGreeting] = useState("");
  const [bibleVerse, setBibleVerse] = useState("");
  const [bibleRef, setBibleRef] = useState("");
  const [navHome, setNavHome] = useState("");
  const [navDiscover, setNavDiscover] = useState("");
  const [navChatroom, setNavChatroom] = useState("");
  const [navMessages, setNavMessages] = useState("");
  const [navProfile, setNavProfile] = useState("");
  const [zmwPerUsd, setZmwPerUsd] = useState("25");

  useEffect(() => {
    if (!settings) return;
    const get = (key: string, def: string) => settings.find(s => s.settingKey === key)?.settingValue ?? def;
    setWelcomeTitle(get("welcome_title", "Faithful Hearts"));
    setWelcomeSubtitle(get("welcome_subtitle", "FAITH. LOVE. PURPOSE."));
    setWelcomeTagline(get("welcome_tagline", "Find godly connections that lead to purpose and love."));
    setHomeGreeting(get("home_greeting", "Good morning,"));
    setHomeSubGreeting(get("home_sub_greeting", "Let your faith guide your heart."));
    setBibleVerse(get("bible_verse_text", "Trust in the Lord with all your heart and lean not on your own understanding; in all your ways submit to Him, and He will make your paths straight."));
    setBibleRef(get("bible_verse_ref", "Proverbs 3:5-6 (NIV)"));
    setNavHome(get("nav_home", "Home"));
    setNavDiscover(get("nav_discover", "Discover"));
    setNavChatroom(get("nav_chatroom", "Chatroom"));
    setNavMessages(get("nav_messages", "Messages"));
    setNavProfile(get("nav_profile", "Profile"));
    setZmwPerUsd(get("fx_zmw_per_usd", "25"));
  }, [settings]);

  const save = (key: string, value: string) => updateMutation.mutate({ key, value });

  const exportFxCsv = async () => {
    const { data: result } = await refetchFxExport();
    if (!result?.length) { toast.info("No FX audit records to export"); return; }
    const rows = [["id", "zmw_per_usd", "changed_by", "changed_at"], ...result.map((entry) => [entry.id, entry.zmwPerUsd, entry.changedBy ?? "", new Date(entry.changedAt).toISOString()])];
    const csv = rows.map((row) => row.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "faithful-hearts-fx-audit.csv";
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const sections = [
    { id: "welcome" as const, label: "Welcome Screen", icon: <Info className="w-4 h-4" /> },
    { id: "home" as const, label: "Home Screen", icon: <Home className="w-4 h-4" /> },
    { id: "navigation" as const, label: "Bottom Navigation", icon: <Navigation className="w-4 h-4" /> },
    { id: "bible" as const, label: "Daily Bible Verse", icon: <BookOpen className="w-4 h-4" /> },
    { id: "fx" as const, label: "Currency & Pricing", icon: <DollarSign className="w-4 h-4" /> },
  ];

  const FieldRow = ({ label, value, onChange, onSave, multiline = false }: {
    label: string; value: string; onChange: (v: string) => void; onSave: () => void; multiline?: boolean;
  }): JSX.Element => (
    <div className="mb-4">
      <label className="text-white/60 text-xs font-medium block mb-1.5">{label}</label>
      <div className="flex gap-2">
        {multiline ? (
          <textarea
            value={value}
            onChange={e => onChange(e.target.value)}
            rows={3}
            className="flex-1 bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white text-sm placeholder-white/30 outline-none resize-none focus:border-orange-500/50"
          />
        ) : (
          <input
            type="text"
            value={value}
            onChange={e => onChange(e.target.value)}
            className="flex-1 bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white text-sm placeholder-white/30 outline-none focus:border-orange-500/50"
          />
        )}
        <button
          onClick={onSave}
          disabled={updateMutation.isPending}
          className="px-3 py-2 rounded-lg bg-orange-600/80 hover:bg-orange-600 text-white text-xs font-semibold flex items-center gap-1 transition-colors disabled:opacity-60 flex-shrink-0"
        >
          <Save className="w-3.5 h-3.5" />
          Save
        </button>
      </div>
    </div>
  );

  return (
    <AdminShell panelId="systems" title="Systems & Settings" subtitle="Edit text and labels across the app">
      {/* Section tabs */}
      <div className="flex flex-wrap gap-2 mb-6">
        {sections.map(s => (
          <button
            key={s.id}
            onClick={() => setActiveSection(s.id)}
            className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
              activeSection === s.id
                ? "bg-orange-600 text-white"
                : "text-white/60 hover:text-white border border-white/10"
            }`}
          >
            {s.icon}
            {s.label}
          </button>
        ))}
        <button
          onClick={() => refetch()}
          className="ml-auto flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-white/60 border border-white/10 hover:text-white transition-colors"
        >
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>

      {isLoading ? (
        <div className="text-white/40 text-sm text-center py-8">Loading settings...</div>
      ) : (
        <div className="rounded-xl border border-white/10 p-5" style={{ background: "rgba(255,255,255,0.03)" }}>
          {activeSection === "welcome" && (
            <>
              <h3 className="text-white font-semibold text-sm mb-4">Welcome Screen Text</h3>
              <FieldRow label="App Title" value={welcomeTitle} onChange={setWelcomeTitle} onSave={() => save("welcome_title", welcomeTitle)} />
              <FieldRow label="Subtitle (tagline under logo)" value={welcomeSubtitle} onChange={setWelcomeSubtitle} onSave={() => save("welcome_subtitle", welcomeSubtitle)} />
              <FieldRow label="Discover tagline" value={welcomeTagline} onChange={setWelcomeTagline} onSave={() => save("welcome_tagline", welcomeTagline)} multiline />
            </>
          )}

          {activeSection === "home" && (
            <>
              <h3 className="text-white font-semibold text-sm mb-4">Home Screen Text</h3>
              <FieldRow label="Greeting prefix (e.g. Good morning,)" value={homeGreeting} onChange={setHomeGreeting} onSave={() => save("home_greeting", homeGreeting)} />
              <FieldRow label="Sub-greeting (below username)" value={homeSubGreeting} onChange={setHomeSubGreeting} onSave={() => save("home_sub_greeting", homeSubGreeting)} />
            </>
          )}

          {activeSection === "navigation" && (
            <>
              <h3 className="text-white font-semibold text-sm mb-4">Bottom Navigation Labels</h3>
              <FieldRow label="Home tab label" value={navHome} onChange={setNavHome} onSave={() => save("nav_home", navHome)} />
              <FieldRow label="Discover tab label" value={navDiscover} onChange={setNavDiscover} onSave={() => save("nav_discover", navDiscover)} />
              <FieldRow label="Chatroom tab label" value={navChatroom} onChange={setNavChatroom} onSave={() => save("nav_chatroom", navChatroom)} />
              <FieldRow label="Messages tab label" value={navMessages} onChange={setNavMessages} onSave={() => save("nav_messages", navMessages)} />
              <FieldRow label="Profile tab label" value={navProfile} onChange={setNavProfile} onSave={() => save("nav_profile", navProfile)} />
            </>
          )}

          {activeSection === "bible" && (
            <>
              <h3 className="text-white font-semibold text-sm mb-4">Daily Bible Verse</h3>
              <FieldRow label="Verse text" value={bibleVerse} onChange={setBibleVerse} onSave={() => save("bible_verse_text", bibleVerse)} multiline />
              <FieldRow label="Reference (e.g. Proverbs 3:5-6 NIV)" value={bibleRef} onChange={setBibleRef} onSave={() => save("bible_verse_ref", bibleRef)} />
              <p className="text-white/30 text-xs mt-2">Changes will appear on the Home screen immediately after saving.</p>
            </>
          )}

          {activeSection === "fx" && (
            <>
              <h3 className="text-white font-semibold text-sm mb-4">Localized Currency</h3>
              <FieldRow label="ZMW per USD" value={zmwPerUsd} onChange={setZmwPerUsd} onSave={() => save("fx_zmw_per_usd", zmwPerUsd)} />
              <p className="text-white/40 text-xs mt-2">Use a positive market rate, for example 25 means 1 USD = K25. Other-country checkout screens read this setting live; Zambia members continue to see kwacha.</p>
              <div className="mt-6 border-t border-white/10 pt-5">
                <div className="flex items-center gap-2 mb-3"><History className="w-4 h-4 text-orange-400" /><h4 className="text-white font-semibold text-sm">FX-rate audit history</h4></div>
                <div className="flex items-center justify-between mb-2"><span className="text-white/40 text-xs">{fxAudit?.total ?? 0} recorded changes</span><button onClick={exportFxCsv} className="flex items-center gap-1 rounded-lg border border-white/10 px-2 py-1 text-xs text-white/70 hover:text-white"><Download className="w-3 h-3" /> Export CSV</button></div>
                {fxAudit?.items?.length ? <div className="max-h-56 overflow-y-auto space-y-2">{fxAudit.items.map((entry) => <div key={entry.id} className="flex items-center justify-between rounded-lg bg-white/5 px-3 py-2 text-xs"><span className="text-white">K{entry.zmwPerUsd} / USD</span><span className="text-white/40">{new Date(entry.changedAt).toLocaleString()}</span></div>)}</div> : <p className="text-white/40 text-xs">No FX changes have been recorded yet.</p>}
                {!!fxAudit?.totalPages && <div className="mt-3 flex items-center justify-between"><button disabled={fxPage <= 1} onClick={() => setFxPage((page) => Math.max(1, page - 1))} className="rounded-lg border border-white/10 p-1 text-white/70 disabled:opacity-30"><ChevronLeft className="w-4 h-4" /></button><span className="text-xs text-white/50">Page {fxPage} of {fxAudit.totalPages}</span><button disabled={fxPage >= fxAudit.totalPages} onClick={() => setFxPage((page) => page + 1)} className="rounded-lg border border-white/10 p-1 text-white/70 disabled:opacity-30"><ChevronRight className="w-4 h-4" /></button></div>}
              </div>
            </>
          )}
        </div>
      )}
    </AdminShell>
  );
}
