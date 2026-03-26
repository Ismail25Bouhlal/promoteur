'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/lib/auth';
import { Building2, Mail, Lock, Eye, EyeOff, ArrowRight, ArrowLeft, User, Phone, Hash, CheckCircle2, ShieldCheck, RefreshCw } from 'lucide-react';
import toast from 'react-hot-toast';
import Link from 'next/link';

type Step = 1 | 2 | 3;

export default function RegisterPage() {
  const { register, verifyRegistration, resendVerificationCode } = useAuth();
  const [step, setStep] = useState<Step>(1);
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [isResending, setIsResending] = useState(false);

  // Company fields
  const [companyName, setCompanyName] = useState('');
  const [ice, setIce] = useState('');
  const [phone, setPhone] = useState('');

  // User fields
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [code, setCode] = useState('');
  const [pendingRegistrationId, setPendingRegistrationId] = useState('');
  const [expiresIn, setExpiresIn] = useState(0);

  useEffect(() => {
    if (step !== 3 || expiresIn <= 0) return;

    const timeoutId = setTimeout(() => {
      setExpiresIn((prev) => Math.max(prev - 1, 0));
    }, 1000);

    return () => clearTimeout(timeoutId);
  }, [step, expiresIn]);

  const validateStep1 = () => {
    if (!name.trim() || name.trim().length < 2) {
      toast.error('Le nom doit contenir au moins 2 caractères');
      return false;
    }
    if (!email.trim()) {
      toast.error('Veuillez saisir votre adresse email');
      return false;
    }
    if (password.length < 8) {
      toast.error('Le mot de passe doit contenir au moins 8 caractères');
      return false;
    }
    if (password !== confirmPassword) {
      toast.error('Les mots de passe ne correspondent pas');
      return false;
    }
    return true;
  };

  const handleNextStep = () => {
    if (validateStep1()) {
      setStep(2);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!companyName.trim()) {
      toast.error('Veuillez saisir le nom de votre société');
      return;
    }
    if (companyName.trim().length < 2) {
      toast.error('Le nom de la société doit contenir au moins 2 caractères');
      return;
    }
    if (!ice.trim() || ice.trim().length < 5) {
      toast.error('Le numéro ICE doit contenir au moins 5 caractères');
      return;
    }
    if (!phone.trim() || phone.trim().length < 8) {
      toast.error('Veuillez saisir un numéro de téléphone valide');
      return;
    }

    setIsLoading(true);
    try {
      const pending = await register({ companyName, ice, phone, name, email, password });
      setPendingRegistrationId(pending.pendingRegistrationId);
      setExpiresIn(pending.expiresInSeconds);
      setCode('');
      setStep(3);
      toast.success('Un code de verification a ete envoye par email');
    } catch (error: any) {
      toast.error(error.message || 'Erreur lors de la création du compte');
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifySubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!/^\d{4}$/.test(code)) {
      toast.error('Saisissez les 4 chiffres du code');
      return;
    }

    setIsLoading(true);
    try {
      await verifyRegistration(pendingRegistrationId, code);
      toast.success('Compte verifie et cree avec succes !');
    } catch (error: any) {
      toast.error(error.message || 'Code invalide ou expire');
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendCode = async () => {
    if (!pendingRegistrationId) return;

    setIsResending(true);
    try {
      const pending = await resendVerificationCode(pendingRegistrationId, email);
      setPendingRegistrationId(pending.pendingRegistrationId);
      setExpiresIn(pending.expiresInSeconds);
      toast.success('Nouveau code envoye');
    } catch (error: any) {
      toast.error(error.message || 'Impossible de renvoyer le code');
    } finally {
      setIsResending(false);
    }
  };

  const formattedTimer = `${Math.floor(expiresIn / 60)
    .toString()
    .padStart(2, '0')}:${(expiresIn % 60).toString().padStart(2, '0')}`;

  const passwordStrength = () => {
    if (!password) return { level: 0, label: '', color: '' };
    let score = 0;
    if (password.length >= 8) score++;
    if (/[A-Z]/.test(password)) score++;
    if (/[0-9]/.test(password)) score++;
    if (/[^A-Za-z0-9]/.test(password)) score++;

    if (score <= 1) return { level: 1, label: 'Faible', color: 'bg-red-500' };
    if (score === 2) return { level: 2, label: 'Moyen', color: 'bg-amber-500' };
    if (score === 3) return { level: 3, label: 'Bon', color: 'bg-blue-500' };
    return { level: 4, label: 'Excellent', color: 'bg-green-500' };
  };

  const strength = passwordStrength();

  return (
    <div className="min-h-screen flex">
      {/* Left Panel - Branding */}
      <div className="hidden lg:flex lg:w-1/2 relative bg-gradient-to-br from-primary-700 via-primary-800 to-primary-900 p-12 flex-col justify-between overflow-hidden">
        {/* Background decorations */}
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute -top-40 -right-40 w-80 h-80 rounded-full bg-primary-600/30 blur-3xl" />
          <div className="absolute top-1/2 -left-20 w-60 h-60 rounded-full bg-primary-500/20 blur-3xl" />
          <div className="absolute -bottom-40 right-20 w-96 h-96 rounded-full bg-primary-400/10 blur-3xl" />
          <div className="absolute inset-0 opacity-5" style={{
            backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)',
            backgroundSize: '40px 40px',
          }} />
        </div>

        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-12 h-12 bg-white/10 backdrop-blur-sm rounded-xl flex items-center justify-center border border-white/20">
              <Building2 className="w-7 h-7 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white">Promoteur</h1>
              <p className="text-primary-200 text-sm">Gestion Immobilière</p>
            </div>
          </div>
        </div>

        <div className="relative z-10 space-y-8">
          <div>
            <h2 className="text-4xl font-bold text-white leading-tight">
              Lancez votre gestion<br />
              immobilière<br />
              <span className="text-primary-300">dès aujourd&apos;hui.</span>
            </h2>
            <p className="text-primary-200 mt-4 text-lg max-w-md">
              Créez votre compte en quelques étapes et commencez à gérer vos projets immobiliers efficacement.
            </p>
          </div>

          {/* Steps indicator */}
          <div className="space-y-4 max-w-md">
            <div className={`flex items-center gap-4 rounded-xl p-4 border transition-all ${
              step === 1 
                ? 'bg-white/10 backdrop-blur-sm border-white/20' 
                : 'bg-white/5 border-white/10'
            }`}>
              <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 transition-all ${
                step === 1 ? 'bg-white text-primary-700' : 'bg-primary-500/30 text-white'
              }`}>
                {step > 1 ? <CheckCircle2 className="w-5 h-5" /> : <span className="text-sm font-bold">1</span>}
              </div>
              <div>
                <h3 className="text-white font-medium text-sm">Compte administrateur</h3>
                <p className="text-primary-300 text-xs">Vos identifiants de connexion</p>
              </div>
            </div>

            <div className={`flex items-center gap-4 rounded-xl p-4 border transition-all ${
              step === 2 
                ? 'bg-white/10 backdrop-blur-sm border-white/20' 
                : 'bg-white/5 border-white/10'
            }`}>
              <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 transition-all ${
                step === 2 ? 'bg-white text-primary-700' : 'bg-primary-500/30 text-primary-300'
              }`}>
                <span className="text-sm font-bold">2</span>
              </div>
              <div>
                <h3 className={`font-medium text-sm ${step === 2 ? 'text-white' : 'text-primary-300'}`}>Informations société</h3>
                <p className="text-primary-400 text-xs">Nom, ICE et coordonnées</p>
              </div>
            </div>

            <div className={`flex items-center gap-4 rounded-xl p-4 border transition-all ${
              step === 3
                ? 'bg-white/10 backdrop-blur-sm border-white/20'
                : 'bg-white/5 border-white/10'
            }`}>
              <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 transition-all ${
                step === 3 ? 'bg-white text-primary-700' : 'bg-primary-500/30 text-primary-300'
              }`}>
                <span className="text-sm font-bold">3</span>
              </div>
              <div>
                <h3 className={`font-medium text-sm ${step === 3 ? 'text-white' : 'text-primary-300'}`}>Verification email</h3>
                <p className="text-primary-400 text-xs">Saisissez le code a 4 chiffres</p>
              </div>
            </div>
          </div>
        </div>

        <div className="relative z-10">
          <p className="text-primary-300 text-sm">&copy; 2026 Promoteur SaaS. Tous droits réservés.</p>
        </div>
      </div>

      {/* Right Panel - Form */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-12 bg-gray-50">
        <div className="w-full max-w-md">
          {/* Mobile logo */}
          <div className="lg:hidden text-center mb-8">
            <div className="mx-auto w-14 h-14 bg-primary-600 rounded-2xl flex items-center justify-center mb-3 shadow-lg shadow-primary-600/30">
              <Building2 className="w-8 h-8 text-white" />
            </div>
            <h1 className="text-2xl font-bold text-gray-900">Promoteur</h1>
            <p className="text-gray-500 text-sm">Gestion Immobilière</p>
          </div>

          {/* Mobile step indicator */}
          <div className="lg:hidden flex items-center gap-2 mb-6">
            <div className={`flex-1 h-1.5 rounded-full transition-colors ${step >= 1 ? 'bg-primary-600' : 'bg-gray-200'}`} />
            <div className={`flex-1 h-1.5 rounded-full transition-colors ${step >= 2 ? 'bg-primary-600' : 'bg-gray-200'}`} />
            <div className={`flex-1 h-1.5 rounded-full transition-colors ${step >= 3 ? 'bg-primary-600' : 'bg-gray-200'}`} />
          </div>

          {/* Form header */}
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-gray-900">
              {step === 1 ? 'Créer votre compte' : step === 2 ? 'Informations société' : 'Verification email'}
            </h2>
            <p className="text-gray-500 mt-1">
              {step === 1
                ? 'Définissez vos identifiants de connexion'
                : step === 2
                ? 'Renseignez les informations de votre société'
                : 'Entrez le code de verification recu par email'}
            </p>
          </div>

          {/* Step 1: User Info */}
          {step === 1 && (
            <div className="space-y-5">
              <div>
                <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-1.5">
                  Nom complet <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                    <User className="h-4 w-4 text-gray-400" />
                  </div>
                  <input
                    id="name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="block w-full rounded-xl border border-gray-300 pl-10 pr-4 py-3 text-sm shadow-sm placeholder:text-gray-400 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20 transition-all"
                    placeholder="Votre nom complet"
                    required
                  />
                </div>
              </div>

              <div>
                <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1.5">
                  Adresse email <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                    <Mail className="h-4 w-4 text-gray-400" />
                  </div>
                  <input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="block w-full rounded-xl border border-gray-300 pl-10 pr-4 py-3 text-sm shadow-sm placeholder:text-gray-400 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20 transition-all"
                    placeholder="votre@email.com"
                    required
                  />
                </div>
              </div>

              <div>
                <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-1.5">
                  Mot de passe <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                    <Lock className="h-4 w-4 text-gray-400" />
                  </div>
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="block w-full rounded-xl border border-gray-300 pl-10 pr-12 py-3 text-sm shadow-sm placeholder:text-gray-400 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20 transition-all"
                    placeholder="Min. 8 caractères"
                    required
                    minLength={8}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-gray-400 hover:text-gray-600 transition-colors"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {/* Password strength bar */}
                {password && (
                  <div className="mt-2">
                    <div className="flex gap-1 mb-1">
                      {[1, 2, 3, 4].map((i) => (
                        <div
                          key={i}
                          className={`h-1 flex-1 rounded-full transition-colors ${
                            i <= strength.level ? strength.color : 'bg-gray-200'
                          }`}
                        />
                      ))}
                    </div>
                    <p className="text-xs text-gray-500">
                      Force: <span className="font-medium">{strength.label}</span>
                    </p>
                  </div>
                )}
              </div>

              <div>
                <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700 mb-1.5">
                  Confirmer le mot de passe <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                    <Lock className="h-4 w-4 text-gray-400" />
                  </div>
                  <input
                    id="confirmPassword"
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className={`block w-full rounded-xl border pl-10 pr-10 py-3 text-sm shadow-sm placeholder:text-gray-400 focus:outline-none focus:ring-2 transition-all ${
                      confirmPassword && confirmPassword !== password
                        ? 'border-red-300 focus:border-red-500 focus:ring-red-500/20'
                        : confirmPassword && confirmPassword === password
                        ? 'border-green-300 focus:border-green-500 focus:ring-green-500/20'
                        : 'border-gray-300 focus:border-primary-500 focus:ring-primary-500/20'
                    }`}
                    placeholder="Répétez le mot de passe"
                    required
                    minLength={8}
                  />
                  {confirmPassword && (
                    <div className="absolute inset-y-0 right-0 pr-3.5 flex items-center">
                      {confirmPassword === password ? (
                        <CheckCircle2 className="h-4 w-4 text-green-500" />
                      ) : (
                        <span className="text-xs text-red-500 font-medium">&#10007;</span>
                      )}
                    </div>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={handleNextStep}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-primary-600 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-primary-600/30 hover:bg-primary-700 hover:shadow-primary-700/30 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 transition-all"
              >
                Continuer
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Step 2: Company Info */}
          {step === 2 && (
            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label htmlFor="companyName" className="block text-sm font-medium text-gray-700 mb-1.5">
                  Nom de la société <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                    <Building2 className="h-4 w-4 text-gray-400" />
                  </div>
                  <input
                    id="companyName"
                    type="text"
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    className="block w-full rounded-xl border border-gray-300 pl-10 pr-4 py-3 text-sm shadow-sm placeholder:text-gray-400 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20 transition-all"
                    placeholder="Ex: Atlas Immobilier"
                    required
                  />
                </div>
              </div>

              <div>
                <label htmlFor="ice" className="block text-sm font-medium text-gray-700 mb-1.5">
                  Numéro ICE <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                    <Hash className="h-4 w-4 text-gray-400" />
                  </div>
                  <input
                    id="ice"
                    type="text"
                    value={ice}
                    onChange={(e) => setIce(e.target.value)}
                    className="block w-full rounded-xl border border-gray-300 pl-10 pr-4 py-3 text-sm shadow-sm placeholder:text-gray-400 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20 transition-all"
                    placeholder="Ex: 001234567000089"
                    required
                  />
                </div>
              </div>

              <div>
                <label htmlFor="phone" className="block text-sm font-medium text-gray-700 mb-1.5">
                  Téléphone <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                    <Phone className="h-4 w-4 text-gray-400" />
                  </div>
                  <input
                    id="phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="block w-full rounded-xl border border-gray-300 pl-10 pr-4 py-3 text-sm shadow-sm placeholder:text-gray-400 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20 transition-all"
                    placeholder="Ex: 0522-123456"
                    required
                  />
                </div>
              </div>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="flex items-center justify-center gap-2 rounded-xl border-2 border-gray-200 bg-white px-4 py-3 text-sm font-semibold text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 transition-all"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Retour
                </button>
                <button
                  type="submit"
                  disabled={isLoading}
                  className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-primary-600 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-primary-600/30 hover:bg-primary-700 hover:shadow-primary-700/30 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none"
                >
                  {isLoading ? (
                    <>
                      <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                      </svg>
                      Création en cours...
                    </>
                  ) : (
                    <>
                      Envoyer le code
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>
            </form>
          )}

          {step === 3 && (
            <form onSubmit={handleVerifySubmit} className="space-y-5">
              <div className="rounded-xl border border-blue-100 bg-blue-50 p-4">
                <p className="text-sm text-blue-900">
                  Un code a 4 chiffres a ete envoye a <span className="font-semibold">{email}</span>
                </p>
                <p className="text-xs text-blue-700 mt-1">Code valide pendant {formattedTimer}</p>
              </div>

              <div>
                <label htmlFor="verificationCode" className="block text-sm font-medium text-gray-700 mb-1.5">
                  Code de verification <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                    <ShieldCheck className="h-4 w-4 text-gray-400" />
                  </div>
                  <input
                    id="verificationCode"
                    type="text"
                    value={code}
                    onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 4))}
                    className="block w-full rounded-xl border border-gray-300 pl-10 pr-4 py-3 text-sm tracking-[0.5em] font-semibold shadow-sm placeholder:text-gray-400 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20 transition-all"
                    placeholder="0000"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={4}
                    required
                  />
                </div>
              </div>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="flex items-center justify-center gap-2 rounded-xl border-2 border-gray-200 bg-white px-4 py-3 text-sm font-semibold text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 transition-all"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Retour
                </button>
                <button
                  type="submit"
                  disabled={isLoading || code.length !== 4}
                  className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-primary-600 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-primary-600/30 hover:bg-primary-700 hover:shadow-primary-700/30 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none"
                >
                  {isLoading ? (
                    <>
                      <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                      </svg>
                      Verification...
                    </>
                  ) : (
                    <>
                      Verifier et creer le compte
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>

              <button
                type="button"
                onClick={handleResendCode}
                disabled={isResending}
                className="w-full flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isResending ? (
                  <>
                    <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                    Envoi en cours...
                  </>
                ) : (
                  <>
                    <RefreshCw className="w-4 h-4" />
                    Renvoyer le code
                  </>
                )}
              </button>
            </form>
          )}

          {/* Divider */}
          <div className="relative my-8">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-gray-200" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-gray-50 px-3 text-gray-400 font-medium">Déjà un compte ?</span>
            </div>
          </div>

          {/* Login link */}
          <Link
            href="/login"
            className="w-full flex items-center justify-center gap-2 rounded-xl border-2 border-gray-200 bg-white px-4 py-3 text-sm font-semibold text-gray-700 hover:border-primary-300 hover:text-primary-600 hover:bg-primary-50/50 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 transition-all"
          >
            <ArrowLeft className="w-4 h-4" />
            Se connecter
          </Link>
        </div>
      </div>
    </div>
  );
}
