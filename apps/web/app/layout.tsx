import type { Metadata } from 'next';
import './globals.css';
import { ThemeProvider } from '@/components/theme-provider';
import { Navbar } from '@/components/navbar';
import { AuthProvider } from '@/context/auth-context';
import { LanguageProvider } from '@/context/language-context';
import { AuthModal } from '@/components/auth-modal';

export const metadata: Metadata = {
  title: 'OTServList — Monitor e Ranking de Servidores Open Tibia em Tempo Real',
  description:
    'Encontre e monitore servidores Open Tibia (OTServ) ativos com métricas de ping em tempo real, contagem de jogadores, suporte a mobile e ranking dinâmico.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen bg-background font-sans antialiased selection:bg-blue-500/30 selection:text-blue-500">
        <ThemeProvider attribute="class" defaultTheme="dark" enableSystem>
          <LanguageProvider>
            <AuthProvider>
              <div className="relative flex min-h-screen flex-col">
                <Navbar />
                <main className="flex-1">{children}</main>
                <footer className="border-t border-border bg-card/50 py-8 text-center text-xs text-muted-foreground">
                  <div className="container px-4">
                    <p>© 2026 OTServList Platform. Monitoramento ativo via protocolo binário TCP 7171.</p>
                    <p className="mt-1">Tibia é uma marca registrada de CipSoft GmbH.</p>
                  </div>
                </footer>
              </div>
              <AuthModal />
            </AuthProvider>
          </LanguageProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
