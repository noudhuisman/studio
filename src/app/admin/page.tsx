
'use client';

import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Terminal, Users, Trash2, UserPlus, ShieldAlert, Lock, Timer, Calendar, Infinity } from 'lucide-react';
import Link from 'next/link';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useFirestore, useCollection, useMemoFirebase, useUser } from '@/firebase';
import { collection, doc, deleteDoc, updateDoc, deleteField } from 'firebase/firestore';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';

// Import the raw JSON data for Content Editor
import scenariosData from '@/lib/predefined-scenarios.json';
import riskReportsData from '@/lib/predefined-risk-reports.json';
import regulatoryAnswersData from '@/lib/predefined-regulatory-answers.json';

// Type assertion for the imported JSON
const answerMap: Record<string, string[]> = regulatoryAnswersData;

const ALLOWED_ADMIN_EMAILS = [
  'noud.huisman@apg.nl',
  'remco.rijntjes@apg.nl',
  'freke.manschot@apg.nl'
];

function AdminPage() {
  const { toast } = useToast();
  const db = useFirestore();
  const { user } = useUser();
  const [mounted, setMounted] = useState(false);

  // Content Editor State
  const [scenarioTexts, setScenarioTexts] = useState<string[]>([]);
  const [localRiskReports, setLocalRiskReports] = useState<any[]>([]);
  const [localAnswers, setLocalAnswers] = useState<Record<string, string>>({});

  // Team Management State
  const [selectedUserToAdd, setSelectedUserToAdd] = useState<Record<string, string>>({});

  // Auth check
  const isAuthorized = user?.email && ALLOWED_ADMIN_EMAILS.includes(user.email.toLowerCase());

  // Firestore Data - Only query if user is authorized to avoid permission errors
  const teamsQuery = useMemoFirebase(() => (db && isAuthorized ? collection(db, 'teams') : null), [db, isAuthorized]);
  const { data: teams, isLoading: isLoadingTeams } = useCollection(teamsQuery);

  const usersQuery = useMemoFirebase(() => (db && isAuthorized ? collection(db, 'users') : null), [db, isAuthorized]);
  const { data: allUsers } = useCollection(usersQuery);

  // Set mounted and initialize local state from static data
  useEffect(() => {
    setMounted(true);
    setScenarioTexts((scenariosData as any[]).map(s => JSON.stringify(s, null, 2)));
    setLocalRiskReports(riskReportsData);
    
    const initialAnswers: Record<string, any> = {};
    Object.entries(answerMap).forEach(([q, a]) => {
        initialAnswers[q] = a;
    });
    setLocalAnswers(initialAnswers);
  }, []);

  // --- Team Management Logic ---

  const handleDeleteTeam = async (teamId: string) => {
    if (!db || !confirm('Weet u zeker dat u dit team en alle bijbehorende data wilt verwijderen?')) return;
    try {
      await deleteDoc(doc(db, 'teams', teamId));
      toast({ title: "Team verwijderd", description: `Team ${teamId} is succesvol gewist.` });
    } catch (e) {
      toast({ variant: 'destructive', title: "Fout", description: "Kon team niet verwijderen." });
    }
  };

  const handleUpdateTimerMode = async (teamId: string, mode: 'minutes' | 'daily' | 'none') => {
    if (!db) return;
    try {
        const teamRef = doc(db, 'teams', teamId);
        await updateDoc(teamRef, { timerMode: mode });
        toast({ title: "Timer modus bijgewerkt", description: `Modus ingesteld op ${mode === 'daily' ? 'Middernacht deadline' : mode === 'none' ? 'Geen limiet' : 'Vaste minuten'}.` });
    } catch (e) {
        toast({ variant: 'destructive', title: "Fout", description: "Kon timer modus niet bijwerken." });
    }
  };

  const handleUpdateTimer = async (teamId: string, mins: string) => {
    if (!db) return;
    try {
        const teamRef = doc(db, 'teams', teamId);
        await updateDoc(teamRef, { defaultTimerMins: parseInt(mins) });
        toast({ title: "Timer bijgewerkt", description: `Standaardtijd ingesteld op ${mins} minuten.` });
    } catch (e) {
        toast({ variant: 'destructive', title: "Fout", description: "Kon timer niet bijwerken." });
    }
  };

  const handleRemoveMember = async (teamId: string, userId: string) => {
    if (!db) return;
    try {
      const teamRef = doc(db, 'teams', teamId);
      await updateDoc(teamRef, {
        [`members.${userId}`]: deleteField(),
        [`memberProfiles.${userId}`]: deleteField()
      });
      toast({ title: "Lid verwijderd", description: "De gebruiker is uit het team gezet." });
    } catch (e) {
      toast({ variant: 'destructive', title: "Fout", description: "Kon lid niet verwijderen." });
    }
  };

  const handleAddMemberByDropdown = async (teamId: string) => {
    const userId = selectedUserToAdd[teamId];
    if (!db || !userId || !allUsers) return;
    
    const userToFind = allUsers.find(u => u.id === userId);
    if (!userToFind) return;

    try {
      const teamRef = doc(db, 'teams', teamId);
      await updateDoc(teamRef, {
        [`members.${userId}`]: true,
        [`memberProfiles.${userId}`]: {
          displayName: userToFind.displayName || 'Anoniem',
          email: userToFind.email
        }
      });
      
      await updateDoc(doc(db, 'users', userId), {
        teamId: teamId
      });

      toast({ title: "Lid toegevoegd", description: `${userToFind.displayName} is nu onderdeel van het team.` });
      setSelectedUserToAdd({ ...selectedUserToAdd, [teamId]: '' });
    } catch (e) {
      toast({ variant: 'destructive', title: "Fout", description: "Kon lid niet direct toevoegen." });
    }
  };

  // --- Content Editor Logic ---

  const getScenarioTitle = (text: string) => {
    try {
      return JSON.parse(text).eventDescription || "Ongeldig scenario";
    } catch {
      return "Ongeldig scenario (JSON-fout)";
    }
  };

  const handleGenericSave = (content: string, name: string) => {
    try {
      JSON.parse(content);
      toast({
        title: `${name} Gevalideerd`,
        description: 'De JSON-structuur is correct. Kopieer deze inhoud naar de bronbestanden.',
      });
    } catch (error) {
      toast({
        variant: 'destructive',
        title: `Fout in ${name}`,
        description: 'De inhoud is geen geldige JSON.',
      });
    }
  };

  const handleSaveScenarios = () => {
    try {
      scenarioTexts.forEach((text) => JSON.parse(text));
      const finalJsonString = `[${scenarioTexts.join(',')}]`;
      handleGenericSave(finalJsonString, 'Scenario\'s');
    } catch (e) {
      toast({ variant: 'destructive', title: 'Fout in Scenario\'s', description: 'Eén of meer scenario\'s bevatten ongeldige JSON.' });
    }
  };

  if (!mounted) return null;

  if (!isAuthorized) {
    return (
        <div className="flex items-center justify-center min-h-svh bg-background p-4">
            <Card className="w-full max-w-md text-center">
                <CardHeader>
                    <div className="flex justify-center mb-4">
                        <div className="p-3 rounded-full bg-destructive/10 text-destructive">
                            <Lock size={32} />
                        </div>
                    </div>
                    <CardTitle>Toegang Geweigerd</CardTitle>
                    <CardDescription>U heeft geen toestemming om de editor te gebruiken.</CardDescription>
                </CardHeader>
                <CardContent className="pt-4">
                    <Button asChild className="w-full">
                        <Link href="/">Terug naar het Spel</Link>
                    </Button>
                </CardContent>
            </Card>
        </div>
    );
  }

  return (
    <div className="container mx-auto p-4 md:p-6 bg-background min-h-svh">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold">PensioenMeester Editor</h1>
          <p className="text-muted-foreground">Beheer de spelinhoud en actieve teams.</p>
        </div>
        <Button asChild variant="outline">
          <Link href="/">Terug naar het Spel</Link>
        </Button>
      </div>

      <Alert variant="destructive" className="mb-6 border-amber-500 text-amber-700 [&>svg]:text-amber-700">
        <Terminal className="h-4 w-4" />
        <AlertTitle>Modus: Prototype Beheer</AlertTitle>
        <AlertDescription>
          Wijzigingen in de JSON-secties moeten handmatig in de code worden doorgevoerd. Teamwijzigingen worden <strong>direct</strong> verwerkt in de database.
        </AlertDescription>
      </Alert>

      <Tabs defaultValue="teams" className="w-full">
        <TabsList className="grid w-full grid-cols-2 mb-8">
          <TabsTrigger value="content">Spelinhoud (JSON)</TabsTrigger>
          <TabsTrigger value="teams">Teambeheer (Live)</TabsTrigger>
        </TabsList>

        <TabsContent value="teams" className="space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Users className="h-5 w-5 text-primary" />
                <CardTitle>Actieve Teams ({teams?.length || 0})</CardTitle>
              </div>
              <CardDescription>Overzicht van alle geregistreerde teams en hun leden.</CardDescription>
            </CardHeader>
            <CardContent>
              {isLoadingTeams ? (
                <div className="py-8 text-center text-muted-foreground">Teams worden geladen...</div>
              ) : teams?.length === 0 ? (
                <div className="py-8 text-center text-muted-foreground">Geen teams gevonden.</div>
              ) : (
                <div className="grid gap-6">
                  {teams?.map((team) => (
                    <Card key={team.id} className="border-2">
                      <CardHeader className="bg-muted/30 pb-4">
                        <div className="flex justify-between items-start">
                          <div className="space-y-1">
                            <CardTitle className="text-lg">{team.name}</CardTitle>
                            <CardDescription className="font-mono text-xs">ID: {team.id} | Modus: {team.scenarioMode}</CardDescription>
                          </div>
                          <Button variant="ghost" size="icon" className="text-destructive hover:bg-destructive/10" onClick={() => handleDeleteTeam(team.id)}>
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </CardHeader>
                      <CardContent className="pt-6 space-y-6">
                        <div className="grid md:grid-cols-2 gap-6">
                            <div className="space-y-4">
                                <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Spelinstellingen</Label>
                                <div className="space-y-4">
                                    <div className="p-3 rounded border bg-card shadow-sm space-y-3">
                                        <div className="flex items-center gap-2">
                                            <Timer className="h-4 w-4 text-primary" />
                                            <Label className="text-xs font-bold">Timer Type</Label>
                                        </div>
                                        <RadioGroup 
                                            value={team.timerMode || 'minutes'} 
                                            onValueChange={(val) => handleUpdateTimerMode(team.id, val as any)}
                                            className="grid grid-cols-1 sm:grid-cols-3 gap-2"
                                        >
                                            <div className="flex items-center space-x-2 border p-2 rounded cursor-pointer hover:bg-muted/50">
                                                <RadioGroupItem value="minutes" id={`timer-min-${team.id}`} />
                                                <Label htmlFor={`timer-min-${team.id}`} className="text-[10px] cursor-pointer">Minuten</Label>
                                            </div>
                                            <div className="flex items-center space-x-2 border p-2 rounded cursor-pointer hover:bg-muted/50">
                                                <RadioGroupItem value="daily" id={`timer-day-${team.id}`} />
                                                <Label htmlFor={`timer-day-${team.id}`} className="text-[10px] cursor-pointer">Dagelijks</Label>
                                            </div>
                                            <div className="flex items-center space-x-2 border p-2 rounded cursor-pointer hover:bg-muted/50">
                                                <RadioGroupItem value="none" id={`timer-none-${team.id}`} />
                                                <Label htmlFor={`timer-none-${team.id}`} className="text-[10px] cursor-pointer">Geen limiet</Label>
                                            </div>
                                        </RadioGroup>
                                    </div>

                                    {(team.timerMode === 'minutes' || !team.timerMode) && (
                                        <div className="flex items-center gap-4 p-3 rounded border bg-card shadow-sm">
                                            <Timer className="h-5 w-5 text-primary" />
                                            <div className="flex-1 space-y-1">
                                                <Label className="text-[10px] font-bold">Ronde-tijd (Minuten)</Label>
                                                <Select 
                                                    value={(team.defaultTimerMins || 5).toString()} 
                                                    onValueChange={(val) => handleUpdateTimer(team.id, val)}
                                                >
                                                    <SelectTrigger className="h-8 text-xs">
                                                        <SelectValue />
                                                    </SelectTrigger>
                                                    <SelectContent>
                                                        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 15, 20, 30, 60].map(m => (
                                                            <SelectItem key={m} value={m.toString()}>{m} minuten</SelectItem>
                                                        ))}
                                                    </SelectContent>
                                                </Select>
                                            </div>
                                        </div>
                                    )}
                                    
                                    {team.timerMode === 'daily' && (
                                        <div className="flex items-center gap-3 p-3 rounded border bg-amber-50 border-amber-200">
                                            <Calendar className="h-5 w-5 text-amber-600" />
                                            <p className="text-[10px] text-amber-800 leading-tight">
                                                <strong>Dagelijkse modus actief:</strong> De deadline voor elke ronde is middernacht (00:00) van de huidige dag.
                                            </p>
                                        </div>
                                    )}

                                    {team.timerMode === 'none' && (
                                        <div className="flex items-center gap-3 p-3 rounded border bg-blue-50 border-blue-200">
                                            <Infinity className="h-5 w-5 text-blue-600" />
                                            <p className="text-[10px] text-blue-800 leading-tight">
                                                <strong>Geen tijdslimiet:</strong> Er loopt geen klok en het bestuur kan onbeperkt de tijd nemen voor een besluit.
                                            </p>
                                        </div>
                                    )}
                                </div>
                            </div>

                            <div className="space-y-3">
                                <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Teamleden ({Object.keys(team.memberProfiles || {}).length})</Label>
                                <div className="grid gap-2">
                                    {Object.entries(team.memberProfiles || {}).map(([uid, profile]: [string, any]) => (
                                    <div key={uid} className="flex items-center justify-between p-2 rounded border bg-card text-sm">
                                        <div className="flex flex-col">
                                        <span className="font-semibold">{profile.displayName}</span>
                                        <span className="text-[10px] text-muted-foreground">{profile.email}</span>
                                        </div>
                                        <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-destructive" onClick={() => handleRemoveMember(team.id, uid)}>
                                        <Trash2 className="h-3 w-3" />
                                        </Button>
                                    </div>
                                    ))}
                                </div>
                            </div>
                        </div>

                        <div className="pt-4 border-t">
                          <div className="space-y-2">
                            <Label className="text-xs font-semibold">Lid Toevoegen uit Database</Label>
                            <div className="flex gap-2">
                              <Select 
                                value={selectedUserToAdd[team.id] || ''} 
                                onValueChange={(val) => setSelectedUserToAdd({...selectedUserToAdd, [team.id]: val})}
                              >
                                <SelectTrigger className="text-xs h-9">
                                  <SelectValue placeholder="Kies een gebruiker" />
                                </SelectTrigger>
                                <SelectContent>
                                  {allUsers?.filter(u => !team.members?.[u.id] && u.email !== 'gast@pm.sim').map(userItem => (
                                    <SelectItem key={userItem.id} value={userItem.id}>
                                      {userItem.displayName} ({userItem.email})
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                              <Button size="sm" variant="secondary" onClick={() => handleAddMemberByDropdown(team.id)}>
                                <UserPlus className="h-3 w-3 mr-1" /> Toevoegen
                              </Button>
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="content" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Vaste Maandelijkse Scenario's</CardTitle>
              <CardDescription>Bewerk de inhoud van <code>predefined-scenarios.json</code>.</CardDescription>
            </CardHeader>
            <CardContent>
              <Accordion type="single" collapsible className="w-full">
                {scenarioTexts.map((scenarioText, index) => (
                  <AccordionItem value={`scenario-${index}`} key={index}>
                    <AccordionTrigger>{`Scenario ${index + 1}: ${getScenarioTitle(scenarioText)}`}</AccordionTrigger>
                    <AccordionContent>
                      <Textarea
                        value={scenarioText}
                        onChange={(e) => {
                          const newTexts = [...scenarioTexts];
                          newTexts[index] = e.target.value;
                          setScenarioTexts(newTexts);
                        }}
                        rows={15}
                        className="font-mono text-xs bg-muted/30"
                      />
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
              <Button onClick={handleSaveScenarios} className="mt-4">Valideer JSON</Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Toezichthouder Antwoorden</CardTitle>
              <CardDescription>Bewerk de opties in <code>predefined-regulatory-answers.json</code>.</CardDescription>
            </CardHeader>
            <CardContent>
              <Accordion type="single" collapsible className="w-full">
                {Object.entries(localAnswers).map(([question, answers], index) => (
                  <AccordionItem value={`answer-${index}`} key={index}>
                    <AccordionTrigger className="text-left">{question}</AccordionTrigger>
                    <AccordionContent className="space-y-4 pt-4">
                      {Array.isArray(answers) && answers.map((answer, ansIndex) => (
                        <div key={ansIndex} className="space-y-1">
                          <Label className="text-[10px] font-bold">Optie {ansIndex + 1}</Label>
                          <Textarea
                            value={answer}
                            onChange={(e) => {
                              const updated = { ...localAnswers };
                              const qAnswers = [...(updated[question] as unknown as any[])];
                              qAnswers[ansIndex] = e.target.value;
                              updated[question] = qAnswers as any;
                              setLocalAnswers(updated);
                            }}
                            rows={3}
                            className="text-sm bg-muted/30"
                          />
                        </div>
                      ))}
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
              <Button onClick={() => handleGenericSave(JSON.stringify(localAnswers, null, 2), 'Antwoorden')} className="mt-4">Valideer JSON</Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

export default AdminPage;
