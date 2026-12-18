'use client';

import React, { useState, useEffect } from 'react';
import { ServerDTO } from '@otservlist/shared';
import { useAuth } from '../context/auth-context';
import { X, CheckCircle2, Copy, Check, QrCode, Zap, ShieldCheck, Lock, AlertCircle, Heart } from 'lucide-react';

interface PixModalProps {
  server: ServerDTO | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

const PLANS = [
  { id: 'boost_7d', name: 'Bronze (7 Dias)', price: 'R$ 19,90', points: '+500 pts', days: 7, isOwnerOnly: false },
  { id: 'boost_15d', name: 'Prata (15 Dias)', price: 'R$ 34,90', points: '+1.200 pts', days: 15, isOwnerOnly: false },
  { id: 'boost_30d', name: 'Ouro (30 Dias)', price: 'R$ 59,90', points: '+3.000 pts', days: 30, popular: true, isOwnerOnly: false },
  { id: 'banner_30d', name: 'Supremo + Banner (30 Dias)', price: 'R$ 99,90', points: '+6.000 pts', days: 30, isOwnerOnly: true },
];

export function PixModal({ server, isOpen, onClose, onSuccess }: PixModalProps) {
  const { user, token, openAuthModal } = useAuth();
  const [selectedPlan, setSelectedPlan] = useState('boost_30d');
  const [loading, setLoading] = useState(false);
  const [paymentData, setPaymentData] = useState<any | null>(null);
  const [copied, setCopied] = useState(false);
  const [isPaid, setIsPaid] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Verifica se o usuário atual é o dono do servidor
  const isOwner = Boolean(user && server && (server as any).owner_id === user.id);

  useEffect(() => {
    if (!isOpen) {
      setPaymentData(null);
      setIsPaid(false);
      setCopied(false);
      setErrorMsg(null);
    }
  }, [isOpen]);

  // Polling para checar se o PIX foi pago
  useEffect(() => {
    if (!paymentData || isPaid) return;

    const interval = setInterval(async () => {
      try {
        const res = await fetch(`/api/v1/payments/${paymentData.paymentId}/status`);
        const json = await res.json();
        if (json.success && json.data.status === 'approved') {
          setIsPaid(true);
          clearInterval(interval);
          setTimeout(() => {
            onSuccess();
            onClose();
          }, 3000);
        }
      } catch {
        // Ignora erros momentâneos de polling
      }
    }, 3000);

    return () => clearInterval(interval);
  }, [paymentData, isPaid, onSuccess, onClose]);

  if (!isOpen || !server) return null;

  const handleCopyCode = () => {
    if (!paymentData?.pixCopiaECola) return;
    navigator.clipboard.writeText(paymentData.pixCopiaECola);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleGeneratePix = async () => {
    if (!token) {
      openAuthModal('login');
      return;
    }

    if (selectedPlan === 'banner_30d' && !isOwner) {
      setErrorMsg('O plano Supremo com Banner é restrito ao proprietário deste servidor. Escolha Bronze, Prata ou Ouro para apoiar.');
      return;
    }

    setLoading(true);
    setErrorMsg(null);

    try {
      const res = await fetch('/api/v1/payments/pix', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          serverId: server.id,
          planId: selectedPlan,
        }),
      });

      const json = await res.json();
      if (json.success) {
        setPaymentData(json.data);
      } else {
        setErrorMsg(json.error || 'Erro ao gerar cobrança PIX');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Erro de conexão ao gerar PIX');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm animate-in fade-in">
      <div className="relative w-full max-w-lg rounded-2xl border border-border bg-card p-6 shadow-2xl">
        {/* Botão Fechar */}
        <button
          onClick={onClose}
          className="absolute right-4 top-4 rounded-lg p-1.5 text-muted-foreground transition hover:bg-accent hover:text-foreground"
        >
          <X className="h-5 w-5" />
        </button>

        {isPaid ? (
          /* Tela de Sucesso */
          <div className="py-8 text-center space-y-4">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-500">
              <CheckCircle2 className="h-10 w-10 animate-bounce" />
            </div>
            <h3 className="text-xl font-bold text-foreground">Apoio Confirmado com Sucesso!</h3>
            <p className="text-sm text-muted-foreground">
              O Boost para <strong>{server.name}</strong> foi ativado. Você subiu no ranking de apoiadores do mês!
            </p>
          </div>
        ) : !paymentData ? (
          /* Seleção de Plano */
          <div className="space-y-5">
            <div>
              <div className="inline-flex items-center space-x-1.5 rounded-full bg-amber-500/10 px-3 py-1 text-xs font-semibold text-amber-500">
                <Heart className="h-3.5 w-3.5 fill-amber-500/20" />
                <span>Apoio Comunitário & Boost</span>
              </div>
              <h2 className="mt-2 text-xl font-bold text-foreground">
                Impulsionar <span className="text-blue-500">{server.name}</span>
              </h2>
              <p className="text-xs text-muted-foreground">
                Qualquer jogador ou apoiador pode doar boosts de ranking para este servidor! Planos com banner são exclusivos para o dono.
              </p>
            </div>

            {errorMsg && (
              <div className="flex items-center space-x-2 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-400">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {PLANS.map((plan) => {
                const disabled = plan.isOwnerOnly && !isOwner;
                return (
                  <div
                    key={plan.id}
                    onClick={() => {
                      if (!disabled) {
                        setSelectedPlan(plan.id);
                        setErrorMsg(null);
                      }
                    }}
                    className={`rounded-xl border p-3 transition-all ${
                      disabled
                        ? 'opacity-50 cursor-not-allowed border-border/50 bg-muted/20'
                        : selectedPlan === plan.id
                        ? 'cursor-pointer border-blue-500 bg-blue-500/5 ring-1 ring-blue-500 shadow-sm'
                        : 'cursor-pointer border-border bg-background hover:border-border/80'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-foreground">{plan.name}</span>
                      {plan.isOwnerOnly ? (
                        <span className="flex items-center space-x-1 rounded bg-purple-500/20 px-1.5 py-0.5 text-[9px] font-bold text-purple-400">
                          <Lock className="h-2.5 w-2.5" />
                          <span>Dono</span>
                        </span>
                      ) : plan.popular ? (
                        <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[9px] font-bold text-amber-500">
                          Mais Popular
                        </span>
                      ) : null}
                    </div>
                    <div className="mt-2 flex items-baseline justify-between">
                      <span className="text-base font-extrabold text-foreground">{plan.price}</span>
                      <span className="text-xs font-semibold text-emerald-500">{plan.points}</span>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="rounded-xl bg-muted/50 p-3 text-xs text-muted-foreground flex items-center space-x-2">
              <ShieldCheck className="h-4 w-4 text-emerald-500 shrink-0" />
              <span>Aprovação instantânea via PIX com Webhook em tempo real.</span>
            </div>

            <button
              onClick={handleGeneratePix}
              disabled={loading}
              className="w-full rounded-xl bg-blue-600 py-3 text-sm font-bold text-white shadow-md transition hover:bg-blue-500 disabled:opacity-50"
            >
              {loading
                ? 'Gerando QR Code PIX...'
                : !user
                ? 'Fazer Login e Gerar PIX'
                : 'Continuar para Pagamento PIX'}
            </button>
          </div>
        ) : (
          /* Exibição do QR Code e Copia e Cola */
          <div className="space-y-4 text-center">
            <h3 className="text-lg font-bold text-foreground">Escaneie o QR Code PIX</h3>
            <p className="text-xs text-muted-foreground">
              Abra o app do seu banco e aponte a câmera ou utilize o código Copia e Cola abaixo.
            </p>

            <div className="mx-auto flex h-48 w-48 items-center justify-center rounded-xl border border-border bg-white p-3 shadow-inner">
              <div className="flex flex-col items-center justify-center space-y-2 text-slate-800">
                <QrCode className="h-32 w-32" />
                <span className="text-[10px] font-mono font-bold text-slate-500">
                  {paymentData.amountFormatted || 'PIX Dinâmico'}
                </span>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-semibold text-muted-foreground">Código PIX (Copia e Cola):</label>
              <div className="flex items-center space-x-2">
                <input
                  type="text"
                  readOnly
                  value={paymentData.pixCopiaECola}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs font-mono text-muted-foreground truncate"
                />
                <button
                  onClick={handleCopyCode}
                  className="inline-flex shrink-0 items-center space-x-1 rounded-lg bg-blue-600 px-3 py-2 text-xs font-bold text-white transition hover:bg-blue-500"
                >
                  {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                  <span>{copied ? 'Copiado!' : 'Copiar'}</span>
                </button>
              </div>
            </div>

            <div className="flex items-center justify-center space-x-2 text-xs text-amber-500 animate-pulse pt-2">
              <span className="h-2 w-2 rounded-full bg-amber-500" />
              <span>Aguardando confirmação do banco em tempo real...</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
