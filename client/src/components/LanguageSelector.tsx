import { useLocale } from "@/contexts/LocaleContext";
import { Check, Languages, Loader2 } from "lucide-react";
import { toast } from "sonner";

export default function LanguageSelector() {
  const {
    locale,
    source,
    countryCode,
    locales,
    localeLabels,
    isSaving,
    setLocale,
    useCountryLocale,
    t,
  } = useLocale();

  const handleChange = async (value: string) => {
    try {
      if (value === "auto") await useCountryLocale();
      else await setLocale(value as typeof locale);
      toast.success(t("saved"));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to save language preference");
    }
  };

  return (
    <div className="mx-4 mt-5 rounded-2xl bg-white p-4" style={{ border: "1px solid oklch(0.92 0.03 290)" }}>
      <div className="flex items-start gap-3">
        <div className="w-9 h-9 rounded-full flex items-center justify-center" style={{ background: "oklch(0.94 0.04 290)" }}>
          <Languages className="w-4.5 h-4.5" style={{ color: "oklch(0.45 0.18 290)" }} />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-gray-800">{t("language")}</p>
          <p className="text-xs text-gray-400 mt-0.5">{t("languageDescription")}</p>
          <div className="flex items-center gap-2 mt-3">
            <select
              value={source === "country" ? "auto" : locale}
              onChange={(event) => void handleChange(event.target.value)}
              disabled={isSaving}
              className="flex-1 rounded-xl border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-700 outline-none focus:border-purple-400"
              aria-label={t("chooseLanguage")}
            >
              <option value="auto">{t("autoDetected")}{countryCode ? ` (${countryCode})` : ""}</option>
              {locales.map((item) => <option key={item} value={item}>{localeLabels[item]}</option>)}
            </select>
            {isSaving ? <Loader2 className="w-4 h-4 animate-spin text-purple-500" /> : <Check className="w-4 h-4 text-green-500" />}
          </div>
          <p className="text-[11px] text-gray-400 mt-2">{source === "country" ? t("autoDetected") : t("manualSelection")}</p>
        </div>
      </div>
    </div>
  );
}
