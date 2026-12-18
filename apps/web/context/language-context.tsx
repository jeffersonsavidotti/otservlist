'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';

export type Language = 'pt' | 'en' | 'pl' | 'es' | 'se' | 'de';

export interface LanguageOption {
  code: Language;
  name: string;
  flag: string;
}

export const LANGUAGES: LanguageOption[] = [
  { code: 'pt', name: 'Português', flag: '🇧🇷' },
  { code: 'en', name: 'English', flag: '🇬🇧' },
  { code: 'pl', name: 'Polski', flag: '🇵🇱' },
  { code: 'es', name: 'Español', flag: '🇪🇸' },
  { code: 'se', name: 'Svenska', flag: '🇸🇪' },
  { code: 'de', name: 'Deutsch', flag: '🇩🇪' },
];

const TRANSLATIONS: Record<Language, Record<string, string>> = {
  pt: {
    home: 'Início',
    servers: 'Servidores',
    addServer: 'Adicionar Servidor',
    banners: 'Banners & Divulgação',
    ranking: 'Ranking',
    supporters: 'Apoiadores',
    login: 'Entrar',
    register: 'Criar Conta',
    logout: 'Sair',
    loggedInAs: 'Logado como:',
    myServers: 'Meus Servidores',
    advertise: 'Publicidade',
    searchPlaceholder: 'Buscar servidor por nome, IP ou mapa...',
    allCategories: 'Todas as Categorias',
    allVersions: 'Todas as Versões',
    allCountries: 'Todos os Países',
    mobileOnly: 'Mobile',
    webOnly: 'Web Client',
    totalOnline: 'Jogadores Online',
    activeServers: 'Servidores Ativos',
    tierMythic: 'Apoiador Mítico',
    tierGold: 'Apoiador Ouro',
    tierSilver: 'Apoiador Prata',
    tierBronze: 'Apoiador Bronze',
  },
  en: {
    home: 'Home',
    servers: 'Servers',
    addServer: 'Add Server',
    banners: 'Banners & Ads',
    ranking: 'Ranking',
    supporters: 'Supporters',
    login: 'Login',
    register: 'Register',
    logout: 'Logout',
    loggedInAs: 'Logged in as:',
    myServers: 'My Servers',
    advertise: 'Advertise',
    searchPlaceholder: 'Search server by name, host or map...',
    allCategories: 'All Categories',
    allVersions: 'All Versions',
    allCountries: 'All Countries',
    mobileOnly: 'Mobile',
    webOnly: 'Web Client',
    totalOnline: 'Online Players',
    activeServers: 'Active Servers',
    tierMythic: 'Mythic Supporter',
    tierGold: 'Gold Supporter',
    tierSilver: 'Silver Supporter',
    tierBronze: 'Bronze Supporter',
  },
  pl: {
    home: 'Strona Główna',
    servers: 'Serwery',
    addServer: 'Dodaj Serwer',
    banners: 'Banery i Reklama',
    ranking: 'Ranking',
    supporters: 'Wspierający',
    login: 'Zaloguj',
    register: 'Zarejestruj',
    logout: 'Wyloguj',
    loggedInAs: 'Zalogowany jako:',
    myServers: 'Moje Serwery',
    advertise: 'Reklama',
    searchPlaceholder: 'Szukaj serwera po nazwie, IP lub mapie...',
    allCategories: 'Wszystkie Kategorie',
    allVersions: 'Wszystkie Wersje',
    allCountries: 'Wszystkie Kraje',
    mobileOnly: 'Mobilne',
    webOnly: 'Klient Web',
    totalOnline: 'Graczy Online',
    activeServers: 'Aktywne Serwery',
    tierMythic: 'Mityczny Wspierający',
    tierGold: 'Złoty Wspierający',
    tierSilver: 'Srebrny Wspierający',
    tierBronze: 'Brązowy Wspierający',
  },
  es: {
    home: 'Inicio',
    servers: 'Servidores',
    addServer: 'Añadir Servidor',
    banners: 'Banners y Anuncios',
    ranking: 'Clasificación',
    supporters: 'Patrocinadores',
    login: 'Iniciar Sesión',
    register: 'Registrarse',
    logout: 'Cerrar Sesión',
    loggedInAs: 'Conectado como:',
    myServers: 'Mis Servidores',
    advertise: 'Publicidad',
    searchPlaceholder: 'Buscar servidor por nombre, IP o mapa...',
    allCategories: 'Todas las Categorías',
    allVersions: 'Todas las Versiones',
    allCountries: 'Todos los Países',
    mobileOnly: 'Móvil',
    webOnly: 'Cliente Web',
    totalOnline: 'Jugadores en Línea',
    activeServers: 'Servidores Activos',
    tierMythic: 'Patrocinador Mítico',
    tierGold: 'Patrocinador Oro',
    tierSilver: 'Patrocinador Plata',
    tierBronze: 'Patrocinador Bronce',
  },
  se: {
    home: 'Hem',
    servers: 'Servrar',
    addServer: 'Lägg till Server',
    banners: 'Banners & Reklam',
    ranking: 'Topplista',
    supporters: 'Supportrar',
    login: 'Logga in',
    register: 'Registrera',
    logout: 'Logga ut',
    loggedInAs: 'Inloggad som:',
    myServers: 'Mina Servrar',
    advertise: 'Annonsera',
    searchPlaceholder: 'Sök server på namn, IP eller karta...',
    allCategories: 'Alla Kategorier',
    allVersions: 'Alla Versioner',
    allCountries: 'Alla Länder',
    mobileOnly: 'Mobil',
    webOnly: 'Webbklient',
    totalOnline: 'Onlinespelare',
    activeServers: 'Aktiva Servrar',
    tierMythic: 'Mytisk Supporter',
    tierGold: 'Guld Supporter',
    tierSilver: 'Silver Supporter',
    tierBronze: 'Brons Supporter',
  },
  de: {
    home: 'Startseite',
    servers: 'Server',
    addServer: 'Server Hinzufügen',
    banners: 'Banner & Werbung',
    ranking: 'Rangliste',
    supporters: 'Unterstützer',
    login: 'Anmelden',
    register: 'Registrieren',
    logout: 'Abmelden',
    loggedInAs: 'Angemeldet als:',
    myServers: 'Meine Server',
    advertise: 'Werbung',
    searchPlaceholder: 'Server nach Name, IP oder Karte suchen...',
    allCategories: 'Alle Kategorien',
    allVersions: 'Alle Versionen',
    allCountries: 'Alle Länder',
    mobileOnly: 'Mobil',
    webOnly: 'Web-Client',
    totalOnline: 'Online-Spieler',
    activeServers: 'Aktive Server',
    tierMythic: 'Mythischer Förderer',
    tierGold: 'Gold-Förderer',
    tierSilver: 'Silber-Förderer',
    tierBronze: 'Bronze-Förderer',
  },
};

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<Language>('pt');

  useEffect(() => {
    const saved = localStorage.getItem('otservlist_lang') as Language;
    if (saved && TRANSLATIONS[saved]) {
      setLanguageState(saved);
    }
  }, []);

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    localStorage.setItem('otservlist_lang', lang);
  };

  const t = (key: string): string => {
    return TRANSLATIONS[language]?.[key] || TRANSLATIONS['pt']?.[key] || key;
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage deve ser utilizado dentro de LanguageProvider');
  }
  return context;
}
