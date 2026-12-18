'use client';

import React from 'react';
import Link from 'next/link';
import { ThemeToggle } from './theme-toggle';
import { useAuth } from '../context/auth-context';
import { useLanguage, LANGUAGES } from '../context/language-context';
import { Server, PlusCircle, Image as ImageIcon, User, LogOut, LogIn, UserPlus, Smartphone } from 'lucide-react';

export function Navbar() {
  const { user, logout, openAuthModal } = useAuth();
  const { language, setLanguage, t } = useLanguage();

  return (
    <header className="sticky top-0 z-40 w-full border-b border-border bg-background/85 backdrop-blur-md">
      {/* Barra superior de idiomas e utilidades */}
      <div className="border-b border-border/50 bg-muted/40 py-1 text-[11px]">
        <div className="container flex items-center justify-between px-4 sm:px-8">
          <div className="flex items-center space-x-1.5 overflow-x-auto py-0.5 scrollbar-none">
            <span className="text-muted-foreground mr-1 hidden sm:inline">Idioma:</span>
            {LANGUAGES.map((lang) => (
              <button
                key={lang.code}
                onClick={() => setLanguage(lang.code)}
                className={`flex items-center space-x-1 rounded px-1.5 py-0.5 font-medium transition-all ${
                  language === lang.code
                    ? 'bg-blue-600/15 text-blue-500 font-bold'
                    : 'text-muted-foreground hover:bg-accent hover:text-foreground'
                }`}
                title={lang.name}
              >
                <span>{lang.flag}</span>
                <span className="hidden md:inline">{lang.name}</span>
              </button>
            ))}
          </div>

          <div className="flex items-center space-x-3 text-muted-foreground">
            {user ? (
              <div className="flex items-center space-x-2">
                <span className="text-[11px]">
                  {t('loggedInAs')}{' '}
                  <strong className="text-foreground font-semibold">{user.name}</strong>
                </span>
                <button
                  onClick={logout}
                  className="flex items-center space-x-1 text-red-400 hover:text-red-300 transition-colors ml-1"
                  title="Sair da conta"
                >
                  <LogOut className="h-3 w-3" />
                  <span className="hidden sm:inline">{t('logout')}</span>
                </button>
              </div>
            ) : (
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => openAuthModal('login')}
                  className="flex items-center space-x-1 hover:text-foreground transition-colors font-medium"
                >
                  <LogIn className="h-3 w-3 text-blue-500" />
                  <span>{t('login')}</span>
                </button>
                <span>•</span>
                <button
                  onClick={() => openAuthModal('register')}
                  className="flex items-center space-x-1 hover:text-foreground transition-colors font-medium"
                >
                  <UserPlus className="h-3 w-3 text-emerald-500" />
                  <span>{t('register')}</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Barra principal de navegação */}
      <div className="container flex h-16 items-center justify-between px-4 sm:px-8">
        <Link href="/" className="flex items-center space-x-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-blue-600 to-indigo-600 shadow-md">
            <Server className="h-5 w-5 text-white" />
          </div>
          <div className="flex flex-col">
            <span className="text-lg font-bold tracking-tight text-foreground">
              OT<span className="text-blue-500">Serv</span>List
            </span>
            <span className="text-[10px] uppercase font-semibold text-muted-foreground tracking-wider">
              Real-time Monitor
            </span>
          </div>
        </Link>

        <nav className="hidden lg:flex items-center space-x-6 text-sm font-medium">
          <Link href="/" className="text-foreground transition-colors hover:text-blue-500">
            {t('ranking')}
          </Link>
          <Link href="/?category=Tibia" className="text-muted-foreground transition-colors hover:text-foreground">
            Tibia
          </Link>
          <Link href="/?category=Pokemon" className="text-muted-foreground transition-colors hover:text-foreground">
            Pokemon
          </Link>
          <Link href="/?category=Dragonball" className="text-muted-foreground transition-colors hover:text-foreground">
            Dragonball
          </Link>
          <Link href="/?mobile=true" className="flex items-center space-x-1 text-muted-foreground transition-colors hover:text-foreground">
            <Smartphone className="h-4 w-4 text-emerald-500" />
            <span>{t('mobileOnly')}</span>
          </Link>
          <Link
            href="/dashboard/banners"
            className="flex items-center space-x-1 text-muted-foreground transition-colors hover:text-blue-500"
          >
            <ImageIcon className="h-4 w-4 text-amber-500" />
            <span>{t('banners')}</span>
          </Link>
        </nav>

        <div className="flex items-center space-x-3">
          <ThemeToggle />

          <Link
            href="/dashboard/banners"
            className="hidden sm:inline-flex lg:hidden items-center space-x-1.5 rounded-lg border border-border px-3 py-2 text-xs font-semibold text-foreground hover:bg-accent transition"
          >
            <ImageIcon className="h-4 w-4 text-amber-500" />
            <span>Banners</span>
          </Link>

          {user ? (
            <Link
              href="/dashboard/servers/new"
              className="inline-flex items-center space-x-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-blue-500 active:scale-95"
            >
              <PlusCircle className="h-4 w-4" />
              <span>{t('addServer')}</span>
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => openAuthModal('login')}
              className="inline-flex items-center space-x-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-blue-500 active:scale-95"
              title="Entre na sua conta para cadastrar e vincular seu servidor"
            >
              <PlusCircle className="h-4 w-4" />
              <span>{t('addServer')}</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
