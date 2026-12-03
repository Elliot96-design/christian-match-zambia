import { getCountryCodeFromLocation } from "./country-matching";

export const SUPPORTED_LOCALES = [
  "en", "fr", "es", "pt", "de", "it", "nl", "ar", "sw", "hi", "bn", "zh", "ja", "ko",
] as const;

export type SupportedLocale = (typeof SUPPORTED_LOCALES)[number];
export type TranslationKey =
  | "home" | "discover" | "chatroom" | "messages" | "profile" | "signOut" | "goBack"
  | "accountSettings" | "accountSettingsSub" | "privacySafety" | "privacySafetySub"
  | "helpSupport" | "helpSupportSub" | "language" | "languageDescription"
  | "chooseLanguage" | "autoDetected" | "manualSelection" | "save" | "saved"
  | "country" | "fallbackNotice";

export const LOCALE_LABELS: Record<SupportedLocale, string> = {
  en: "English",
  fr: "Français",
  es: "Español",
  pt: "Português",
  de: "Deutsch",
  it: "Italiano",
  nl: "Nederlands",
  ar: "العربية",
  sw: "Kiswahili",
  hi: "हिन्दी",
  bn: "বাংলা",
  zh: "中文",
  ja: "日本語",
  ko: "한국어",
};

const EN: Record<TranslationKey, string> = {
  home: "Home", discover: "Discover", chatroom: "Chatroom", messages: "Messages", profile: "Profile",
  signOut: "Sign out", goBack: "Go back", accountSettings: "Account Settings",
  accountSettingsSub: "Email, password, notifications", privacySafety: "Privacy & Safety",
  privacySafetySub: "Manage privacy, block and report", helpSupport: "Help & Support",
  helpSupportSub: "FAQs, contact support", language: "Language", languageDescription: "Choose the language used across Faithful Hearts",
  chooseLanguage: "Choose language", autoDetected: "Detected from your country", manualSelection: "Manual selection",
  save: "Save", saved: "Saved", country: "Country", fallbackNotice: "Some content remains in English until a full translation catalog is available.",
};

const TRANSLATIONS: Partial<Record<SupportedLocale, Partial<Record<TranslationKey, string>>>> = {
  fr: { home: "Accueil", discover: "Découvrir", chatroom: "Salon de discussion", messages: "Messages", profile: "Profil", signOut: "Se déconnecter", goBack: "Retour", accountSettings: "Paramètres du compte", accountSettingsSub: "E-mail, mot de passe, notifications", privacySafety: "Confidentialité et sécurité", privacySafetySub: "Gérer la confidentialité, les blocages et les signalements", helpSupport: "Aide et assistance", helpSupportSub: "FAQ, contacter l'assistance", language: "Langue", languageDescription: "Choisissez la langue de Faithful Hearts", chooseLanguage: "Choisir une langue", autoDetected: "Détectée depuis votre pays", manualSelection: "Sélection manuelle", save: "Enregistrer", saved: "Enregistré", country: "Pays", fallbackNotice: "Certains contenus restent en anglais jusqu'à la disponibilité d'un catalogue complet." },
  es: { home: "Inicio", discover: "Descubrir", chatroom: "Sala de chat", messages: "Mensajes", profile: "Perfil", signOut: "Cerrar sesión", goBack: "Volver", accountSettings: "Configuración de la cuenta", accountSettingsSub: "Correo, contraseña y notificaciones", privacySafety: "Privacidad y seguridad", privacySafetySub: "Gestionar privacidad, bloqueos y reportes", helpSupport: "Ayuda y soporte", helpSupportSub: "Preguntas frecuentes y contacto", language: "Idioma", languageDescription: "Elige el idioma de Faithful Hearts", chooseLanguage: "Elegir idioma", autoDetected: "Detectado por tu país", manualSelection: "Selección manual", save: "Guardar", saved: "Guardado", country: "País", fallbackNotice: "Parte del contenido permanece en inglés hasta que haya un catálogo completo." },
  pt: { home: "Início", discover: "Descobrir", chatroom: "Sala de conversa", messages: "Mensagens", profile: "Perfil", signOut: "Sair", goBack: "Voltar", accountSettings: "Configurações da conta", accountSettingsSub: "E-mail, senha e notificações", privacySafety: "Privacidade e segurança", privacySafetySub: "Gerenciar privacidade, bloqueios e denúncias", helpSupport: "Ajuda e suporte", helpSupportSub: "Perguntas frequentes e contato", language: "Idioma", languageDescription: "Escolha o idioma do Faithful Hearts", chooseLanguage: "Escolher idioma", autoDetected: "Detectado pelo seu país", manualSelection: "Seleção manual", save: "Salvar", saved: "Salvo", country: "País", fallbackNotice: "Alguns conteúdos permanecem em inglês até que um catálogo completo esteja disponível." },
  de: { home: "Startseite", discover: "Entdecken", chatroom: "Chatraum", messages: "Nachrichten", profile: "Profil", signOut: "Abmelden", goBack: "Zurück", accountSettings: "Kontoeinstellungen", accountSettingsSub: "E-Mail, Passwort, Benachrichtigungen", privacySafety: "Datenschutz und Sicherheit", privacySafetySub: "Datenschutz, Sperren und Meldungen verwalten", helpSupport: "Hilfe und Support", helpSupportSub: "FAQ und Support kontaktieren", language: "Sprache", languageDescription: "Wähle die Sprache von Faithful Hearts", chooseLanguage: "Sprache wählen", autoDetected: "Aus deinem Land erkannt", manualSelection: "Manuelle Auswahl", save: "Speichern", saved: "Gespeichert", country: "Land", fallbackNotice: "Einige Inhalte bleiben auf Englisch, bis ein vollständiger Übersetzungskatalog verfügbar ist." },
  it: { home: "Home", discover: "Scopri", chatroom: "Chat", messages: "Messaggi", profile: "Profilo", signOut: "Esci", goBack: "Indietro", accountSettings: "Impostazioni account", accountSettingsSub: "Email, password e notifiche", privacySafety: "Privacy e sicurezza", privacySafetySub: "Gestisci privacy, blocchi e segnalazioni", helpSupport: "Aiuto e supporto", helpSupportSub: "FAQ e contatta il supporto", language: "Lingua", languageDescription: "Scegli la lingua di Faithful Hearts", chooseLanguage: "Scegli lingua", autoDetected: "Rilevata dal tuo paese", manualSelection: "Selezione manuale", save: "Salva", saved: "Salvato", country: "Paese", fallbackNotice: "Alcuni contenuti restano in inglese finché non sarà disponibile un catalogo completo." },
  sw: { home: "Nyumbani", discover: "Gundua", chatroom: "Chumba cha mazungumzo", messages: "Ujumbe", profile: "Wasifu", signOut: "Ondoka", goBack: "Rudi", accountSettings: "Mipangilio ya akaunti", accountSettingsSub: "Barua pepe, nenosiri na arifa", privacySafety: "Faragha na usalama", privacySafetySub: "Dhibiti faragha, vizuizi na ripoti", helpSupport: "Msaada na usaidizi", helpSupportSub: "Maswali yanayoulizwa na mawasiliano", language: "Lugha", languageDescription: "Chagua lugha ya Faithful Hearts", chooseLanguage: "Chagua lugha", autoDetected: "Imebainishwa kutokana na nchi yako", manualSelection: "Chaguo la mwenyewe", save: "Hifadhi", saved: "Imehifadhiwa", country: "Nchi", fallbackNotice: "Baadhi ya maudhui yamesalia kwa Kiingereza hadi orodha kamili ya tafsiri ipatikane." },
  ar: { home: "الرئيسية", discover: "اكتشف", chatroom: "غرفة الدردشة", messages: "الرسائل", profile: "الملف الشخصي", signOut: "تسجيل الخروج", goBack: "رجوع", accountSettings: "إعدادات الحساب", accountSettingsSub: "البريد وكلمة المرور والإشعارات", privacySafety: "الخصوصية والأمان", privacySafetySub: "إدارة الخصوصية والحظر والبلاغات", helpSupport: "المساعدة والدعم", helpSupportSub: "الأسئلة الشائعة والتواصل مع الدعم", language: "اللغة", languageDescription: "اختر لغة Faithful Hearts", chooseLanguage: "اختر اللغة", autoDetected: "تم اكتشافها من بلدك", manualSelection: "اختيار يدوي", save: "حفظ", saved: "تم الحفظ", country: "البلد", fallbackNotice: "ستبقى بعض المحتويات بالإنجليزية حتى يتوفر كتالوج ترجمة كامل." },
  zh: { home: "首页", discover: "发现", chatroom: "聊天室", messages: "消息", profile: "个人资料", signOut: "退出登录", goBack: "返回", accountSettings: "账户设置", accountSettingsSub: "邮箱、密码和通知", privacySafety: "隐私与安全", privacySafetySub: "管理隐私、屏蔽和举报", helpSupport: "帮助与支持", helpSupportSub: "常见问题和联系客服", language: "语言", languageDescription: "选择 Faithful Hearts 使用的语言", chooseLanguage: "选择语言", autoDetected: "根据你的国家检测", manualSelection: "手动选择", save: "保存", saved: "已保存", country: "国家", fallbackNotice: "完整翻译目录可用前，部分内容会保持英文。" },
  ja: { home: "ホーム", discover: "見つける", chatroom: "チャットルーム", messages: "メッセージ", profile: "プロフィール", signOut: "ログアウト", goBack: "戻る", accountSettings: "アカウント設定", accountSettingsSub: "メール、パスワード、通知", privacySafety: "プライバシーと安全", privacySafetySub: "プライバシー、ブロック、報告を管理", helpSupport: "ヘルプとサポート", helpSupportSub: "よくある質問とサポートへの連絡", language: "言語", languageDescription: "Faithful Hearts の言語を選択", chooseLanguage: "言語を選択", autoDetected: "国から検出", manualSelection: "手動選択", save: "保存", saved: "保存しました", country: "国", fallbackNotice: "完全な翻訳カタログが利用できるまで、一部の内容は英語で表示されます。" },
  ko: { home: "홈", discover: "찾기", chatroom: "채팅방", messages: "메시지", profile: "프로필", signOut: "로그아웃", goBack: "뒤로", accountSettings: "계정 설정", accountSettingsSub: "이메일, 비밀번호, 알림", privacySafety: "개인정보 및 안전", privacySafetySub: "개인정보, 차단 및 신고 관리", helpSupport: "도움말 및 지원", helpSupportSub: "자주 묻는 질문 및 지원 문의", language: "언어", languageDescription: "Faithful Hearts 언어 선택", chooseLanguage: "언어 선택", autoDetected: "국가에서 감지됨", manualSelection: "직접 선택", save: "저장", saved: "저장됨", country: "국가", fallbackNotice: "전체 번역 카탈로그가 제공될 때까지 일부 콘텐츠는 영어로 표시됩니다." },
};

export function isSupportedLocale(value: string): value is SupportedLocale {
  return (SUPPORTED_LOCALES as readonly string[]).includes(value);
}

export function translate(locale: SupportedLocale, key: TranslationKey): string {
  return TRANSLATIONS[locale]?.[key] ?? EN[key];
}

/** Resolve a practical default for every country code, with English as the honest fallback. */
export function getDefaultLocaleForCountryCode(countryCode?: string | null): SupportedLocale {
  const code = countryCode?.toUpperCase();
  if (!code) return "en";
  const explicit: Record<string, SupportedLocale> = {
    ZM: "en", KE: "sw", TZ: "sw", UG: "en", RW: "en", BI: "fr", CD: "fr", CG: "fr",
    SN: "fr", CI: "fr", CM: "fr", GH: "en", NG: "en", ZA: "en", BW: "en", NA: "en",
    MZ: "pt", AO: "pt", BR: "pt", PT: "pt", ES: "es", MX: "es", AR: "es", CO: "es",
    CL: "es", PE: "es", DE: "de", AT: "de", CH: "de", FR: "fr", BE: "fr", IT: "it",
    NL: "nl", SA: "ar", AE: "ar", EG: "ar", MA: "ar", IN: "hi", BD: "bn", CN: "zh",
    TW: "zh", HK: "zh", JP: "ja", KR: "ko",
  };
  return explicit[code] ?? "en";
}

export function getDefaultLocaleForLocation(location?: string | null): { locale: SupportedLocale; countryCode: string | null } {
  const countryCode = getCountryCodeFromLocation(location);
  return { countryCode, locale: getDefaultLocaleForCountryCode(countryCode) };
}
