"use client";

import React, { useState, useEffect } from 'react';
import { useGame } from '@/contexts/GameContext';
import { useAuth } from '@/firebase';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword, updateProfile, signInAnonymously } from 'firebase/auth';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { CookieLogo } from '@/components/CookieLogo';
import { Wrench, UserRound, Trophy, Info } from 'lucide-react';
import Link from 'next/link';

export default function AuthScreen() {
  const { setUser } = useGame();
  const auth = useAuth();
  const { toast } = useToast();
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      if (isLogin) {
        const result = await signInWithEmailAndPassword(auth, email, password);
        setUser(result.user);
      } else {
        const result = await createUserWithEmailAndPassword(auth, email, password);
        await updateProfile(result.user, { displayName });
        setUser(result.user);
      }
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Authenticatie Fout",
        description: error.message,
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleGuestSignIn = async () => {
    setIsLoading(true);
    try {
      const result = await signInAnonymously(auth);
      setUser(result.user);
      toast({ title: "Welkom als gast!", description: "U kunt nu anoniem een simulatie starten." });
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Gast-toegang mislukt",
        description: error.message,
      });
    } finally {
      setIsLoading(false);
    }
  };

  if (!mounted) {
    return null;
  }

  return (
    <div className="flex items-center justify-center min-h-svh bg-background p-4 relative">
      <Card className="w-full max-w-md shadow-2xl overflow-hidden">
        <CardHeader className="text-center">
          <div className="flex justify-center mb-4">
            <CookieLogo className="h-16 w-16" />
          </div>
          <CardTitle className="text-2xl font-bold">
            {isLogin ? 'Inloggen bij Pensioenfonds Sim' : 'Nieuw account aanmaken'}
          </CardTitle>
          <CardDescription>
            {isLogin ? 'Log in om je team te beheren en te spelen.' : 'Maak een account aan om te starten.'}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <form onSubmit={handleAuth} className="space-y-4">
            {!isLogin && (
              <div className="space-y-1">
                <Label htmlFor="displayName">Naam</Label>
                <Input id="displayName" value={displayName} onChange={(e) => setDisplayName(e.target.value)} required />
              </div>
            )}
            <div className="space-y-1">
              <Label htmlFor="email">E-mailadres</Label>
              <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </div>
            <div className="space-y-1">
              <Label htmlFor="password">Wachtwoord</Label>
              <Input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
            </div>
            <Button type="submit" className="w-full" disabled={isLoading}>
              {isLoading ? 'Bezig...' : isLogin ? 'Inloggen' : 'Registreren'}
            </Button>
          </form>
          
          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-background px-2 text-muted-foreground">Of</span>
            </div>
          </div>

          <Button variant="outline" className="w-full" onClick={handleGuestSignIn} disabled={isLoading}>
            <UserRound className="mr-2 h-4 w-4" />
            Speel als Gast (Anoniem)
          </Button>

          <div className="text-center">
            <Button variant="link" onClick={() => setIsLogin(!isLogin)} className="text-xs">
              {isLogin ? 'Nog geen account? Registreer hier' : 'Al een account? Log hier in'}
            </Button>
          </div>

          <div className="pt-6 border-t mt-2 flex flex-wrap justify-center gap-1">
            <Button asChild variant="ghost" size="sm" className="h-8 px-2 text-[10px] text-muted-foreground hover:text-foreground">
              <Link href="/leaderboard">
                <Trophy className="h-3 w-3 mr-1 text-amber-500" />
                Topscores
              </Link>
            </Button>
            <Button asChild variant="ghost" size="sm" className="h-8 px-2 text-[10px] text-muted-foreground hover:text-foreground">
              <Link href="/about">
                <Info className="h-3 w-3 mr-1" />
                Over de app
              </Link>
            </Button>
            <Button asChild variant="ghost" size="sm" className="h-8 px-2 text-[10px] text-muted-foreground hover:text-foreground">
              <Link href="/admin">
                <Wrench className="h-3 w-3 mr-1" />
                Editor
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
