import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { CookieLogo } from '@/components/CookieLogo';
import Link from 'next/link';

export default function AboutPage() {
    return (
        <div className="flex items-center justify-center min-h-svh bg-background p-4">
            <Card className="w-full max-w-2xl text-center shadow-2xl border">
                <CardHeader className="items-center">
                    <div className="p-4 rounded-full bg-primary/10 text-primary mb-4">
                        <CookieLogo className="h-24 w-24" />
                    </div>
                    <CardTitle className="font-headline text-3xl">Over Pensioenfonds Sim</CardTitle>
                    <CardDescription className="text-sm">Een simulatiespel over pensioenfondsbestuur</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                    <div className="text-left space-y-4 text-muted-foreground text-sm">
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
                                Heeft u feedback, vragen of suggesties om het spel te verbeteren? We horen het graag! Stuur een e-mail naar <a href="mailto:feedback@pensioenfondssim.nl" className="text-primary underline">feedback@pensioenfondssim.nl</a>.
                            </p>
                        </div>
                    </div>

                    <div className="flex flex-wrap justify-center gap-4">
                        <Button size="lg" asChild variant="outline">
                            <Link href="/">
                                Terug naar het Spel
                            </Link>
                        </Button>
                        <Button size="lg" asChild>
                            <Link href="/donate">
                                Steun de Ontwikkeling
                            </Link>
                        </Button>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
