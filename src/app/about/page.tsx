import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { CookieLogo } from '@/components/CookieLogo';
import { Gift, ExternalLink } from 'lucide-react';
import Link from 'next/link';

export default function AboutPage() {
    return (
        <div className="flex items-center justify-center min-h-svh bg-background p-4">
            <Card className="w-full max-w-2xl shadow-2xl border">
                <CardHeader className="items-center text-center">
                    <div className="p-4 rounded-full bg-primary/10 text-primary mb-4">
                        <CookieLogo className="h-24 w-24" />
                    </div>
                    <CardTitle className="font-headline text-3xl">Over Pensioenfonds Sim</CardTitle>
                    <CardDescription className="text-sm">Een simulatiespel over pensioenfondsbestuur</CardDescription>
                </CardHeader>
                <CardContent className="space-y-8 divide-y divide-border">
                    <div className="text-left space-y-4 text-muted-foreground text-sm pt-0">
                        <p className="font-semibold text-foreground text-base">Disclaimer</p>
                        <p>
                            Pensioenfonds Sim is een onafhankelijk ontwikkeld simulatiespel en is op geen enkele wijze verbonden aan, of goedgekeurd door, enige officiële financiële instelling, toezichthouder, pensioenfonds of andere organisatie.
                        </p>
                        <p>
                            De in dit spel gepresenteerde scenario's, personages, financiële data en gebeurtenissen zijn volledig fictief en uitsluitend bedoeld voor educatieve en amusementsdoeleinden. Elke gelijkenis met bestaande personen, organisaties of situaties berust op louter toeval.
                        </p>
                        <p>
                            Dit spel vormt geen financieel, juridisch of beleggingsadvies. De keuzes en uitkomsten binnen de simulatie zijn vereenvoudigde weergaven van complexe realiteiten en dienen niet als basis te worden gebruikt voor daadwerkelijke financiële beslissingen.
                        </p>
                        <p>
                            Het doel van Pensioenfonds Sim is om op een laagdrempelige manier het bewustzijn en de interesse te vergroten voor de uitdagingen en verantwoordelijkheden die komen kijken bij het besturen van een pensioenfonds.
                        </p>

                        <div className="pt-4">
                            <p className="font-semibold text-foreground text-base">Feedback</p>
                            <p>
                                Heeft u feedback, vragen of suggesties om het spel te verbeteren? We horen het graag! Stuur een e-mail naar <a href="mailto:the-creator-of@happyappy.nl" className="text-primary underline">the-creator-of@happyappy.nl</a>.
                            </p>
                        </div>
                    </div>

                     <div className="pt-8 text-center">
                        <div className="inline-block p-4 rounded-full bg-primary/10 text-primary mb-4">
                            <Gift className="h-12 w-12" />
                        </div>
                        <h3 className="font-headline text-2xl font-semibold">Steun de Ontwikkeling</h3>
                        <p className="text-sm text-muted-foreground mb-6">Help Pensioenfonds Sim groeien</p>
                        
                        <p className="text-muted-foreground text-sm max-w-xl mx-auto mb-6">
                            We houden deze game met plezier voor iedereen gratis beschikbaar ter wille van de sector. Het in de lucht houden, met name door de kosten van de vele AI-verzoeken, is echter kostbaar. Uw donatie, groot of klein, is daarom essentieel om de simulatie draaiende te houden en verder te kunnen ontwikkelen.
                        </p>
                        
                        <Card className="p-6 bg-muted/30 max-w-xs mx-auto">
                            <CardHeader className="p-0 items-center mb-4">
                               <CardTitle className="text-xl">Noud Huisman</CardTitle>
                            </CardHeader>
                            <CardContent className="p-0">
                                <div className="flex flex-col items-center justify-center gap-2">
                                    <Button asChild size="lg" className="w-full">
                                        <Link href="https://paypal.me/noudhuisman" target="_blank" rel="noopener noreferrer">
                                            Doneer via PayPal
                                            <ExternalLink />
                                        </Link>
                                    </Button>
                                    <p className="text-muted-foreground text-xs pt-1">U wordt doorgestuurd naar de beveiligde website van PayPal.</p>
                                </div>
                            </CardContent>
                        </Card>

                        <p className="text-xs text-muted-foreground pt-4">
                           "Een keertje spelen voor een euro, of vijf piekies en je bent helemaal ok!"
                        </p>
                    </div>

                    <div className="flex flex-wrap justify-center gap-4 pt-8">
                        <Button size="lg" asChild>
                            <Link href="/">
                                Terug naar het Spel
                            </Link>
                        </Button>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}