'use client';

import React, { useEffect, useState } from 'react';
import { useFirestore } from '@/firebase';
import { collection, collectionGroup, query, where, orderBy, getDocs, limit } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ArrowLeft, Trophy, ShieldOff, Award, Loader2, AlertTriangle, ExternalLink } from 'lucide-react';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { format } from 'date-fns';
import { nl } from 'date-fns/locale';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

interface ScoreEntry {
  id: string;
  teamId: string;
  teamName: string;
  finalScore: number;
  status: string;
  completedAt: any;
}

export default function LeaderboardPage() {
  const db = useFirestore();
  const [scores, setScores] = useState<ScoreEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [indexError, setIndexError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchScores() {
      if (!db) return;
      setIsLoading(true);
      try {
        // 1. Haal alle bestaande teams op om 'verweesde' sessies te filteren
        let existingTeamIds = new Set<string>();
        try {
          const teamsSnap = await getDocs(collection(db, 'teams'));
          teamsSnap.docs.forEach(doc => existingTeamIds.add(doc.id));
        } catch (e) {
          // Als we teams niet kunnen uitlezen (bijv. door regels), gaan we door zonder filter
          console.warn("Orphan filter overgeslagen wegens ontbrekende rechten.");
        }

        // 2. Query de afgeronde sessies
        const sessionsRef = collectionGroup(db, 'gameSessions');
        const q = query(
          sessionsRef,
          where('status', 'in', ['Completed', 'GameOver']),
          orderBy('finalScore', 'desc'),
          limit(200)
        );
        
        const snapshot = await getDocs(q);
        const results = snapshot.docs
          .map(doc => ({
            id: doc.id,
            ...doc.data()
          }))
          // Filter alleen als we de teams lijst succesvol hebben opgehaald
          .filter((s: any) => existingTeamIds.size === 0 || existingTeamIds.has(s.teamId))
          .slice(0, 50) as ScoreEntry[];
        
        setScores(results);
        setIndexError(null);
      } catch (error: any) {
        console.error("Fout bij ophalen ranglijst:", error);
        if (error.message?.includes('index')) {
            setIndexError(error.message);
        }
      } finally {
        setIsLoading(false);
      }
    }

    fetchScores();
  }, [db]);

  const indexUrl = indexError?.match(/https:\/\/console\.firebase\.google\.com[^\s]*/)?.[0];

  return (
    <div className="min-h-svh bg-background p-4 md:p-8">
      <div className="max-w-4xl mx-auto space-y-8">
        <header className="flex items-center justify-between">
          <div className="space-y-1">
            <h1 className="text-3xl font-bold tracking-tight">Topscores</h1>
            <p className="text-muted-foreground">Prestaties van alle pensioenfondsbesturen.</p>
          </div>
          <Button asChild variant="outline">
            <Link href="/">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Terug
            </Link>
          </Button>
        </header>

        {indexError && (
            <Alert variant="destructive" className="border-amber-500 bg-amber-50 text-amber-900 [&>svg]:text-amber-600">
                <AlertTriangle className="h-4 w-4" />
                <AlertTitle className="font-bold">Index Vereist</AlertTitle>
                <AlertDescription className="space-y-3">
                    <p>Firestore heeft een index nodig om deze lijst te kunnen tonen. Klik op de link hieronder om deze direct aan te maken in de Firebase Console:</p>
                    {indexUrl && (
                        <Button variant="outline" size="sm" asChild className="bg-white border-amber-200 hover:bg-amber-100 text-amber-900">
                            <a href={indexUrl} target="_blank" rel="noopener noreferrer">
                                <ExternalLink className="mr-2 h-3 w-3" /> Maak Index Aan
                            </a>
                        </Button>
                    )}
                </AlertDescription>
            </Alert>
        )}

        <Card className="shadow-lg border-2">
          <CardHeader className="bg-muted/30">
            <div className="flex items-center gap-3">
              <Trophy className="h-8 w-8 text-accent fill-accent" />
              <div>
                <CardTitle>Ranglijst</CardTitle>
                <CardDescription>Teams die de simulatie hebben afgerond.</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="flex flex-col items-center justify-center p-12 space-y-4">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
                <p className="text-sm text-muted-foreground">Scores worden verzameld...</p>
              </div>
            ) : !indexError && scores.length === 0 ? (
              <div className="p-12 text-center text-muted-foreground">
                Er zijn nog geen afgeronde spellen gevonden. Wees de eerste!
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-12 text-center">#</TableHead>
                    <TableHead>Team</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Datum</TableHead>
                    <TableHead className="text-right">Eindscore</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {scores.map((score, index) => (
                    <TableRow key={score.id} className={index < 3 ? "bg-accent/5" : ""}>
                      <TableCell className="text-center font-bold">
                        {index === 0 ? "🥇" : index === 1 ? "🥈" : index === 2 ? "🥉" : index + 1}
                      </TableCell>
                      <TableCell className="font-semibold">{score.teamName || "Onbekend Team"}</TableCell>
                      <TableCell>
                        {score.status === 'Completed' ? (
                          <Badge variant="default" className="bg-primary hover:bg-primary/90">
                            <Award className="mr-1 h-3 w-3" /> Succesvol
                          </Badge>
                        ) : (
                          <Badge variant="destructive">
                            <ShieldOff className="mr-1 h-3 w-3" /> Toezicht
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {score.completedAt?.toDate ? format(score.completedAt.toDate(), 'd MMM yyyy', { locale: nl }) : '-'}
                      </TableCell>
                      <TableCell className="text-right font-mono font-bold text-lg">
                        {score.finalScore}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        <div className="text-center">
          <p className="text-sm text-muted-foreground">
            Scores worden alleen opgenomen als het spel volledig is afgerond.
          </p>
        </div>
      </div>
    </div>
  );
}