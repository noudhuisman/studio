import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Gift, ExternalLink } from 'lucide-react';
import Link from 'next/link';

export default function DonatePage() {
    return (
        <div className="flex items-center justify-center min-h-svh bg-background p-4">
            <Card className="w-full max-w-md text-center shadow-2xl border">
                <CardHeader className="items-center">
                    <div className="p-4 rounded-full bg-primary/10 text-primary mb-4">
                        <Gift className="h-16 w-16" />
                    </div>
                    <CardTitle className="font-headline text-3xl">Steun de Ontwikkeling</CardTitle>
                    <CardDescription className="text-sm">Help Pensioenfonds Sim groeien</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                    <p className="text-muted-foreground text-sm">
                        We houden deze game met plezier voor iedereen gratis beschikbaar ter wille van de sector. Het in de lucht houden, met name door de kosten van de vele AI-verzoeken, is echter kostbaar. Uw donatie, groot of klein, is daarom essentieel om de simulatie draaiende te houden en verder te kunnen ontwikkelen.
                    </p>
                    
                    <Card className="p-6 bg-muted/30">
                        <CardHeader className="p-0 items-center mb-4">
                           <CardTitle className="text-2xl">Noud Huisman</CardTitle>
                        </CardHeader>
                        <CardContent className="p-0">
                            <div className="flex flex-col items-center justify-center gap-2">
                                <Button asChild size="lg" className="w-full max-w-xs">
                                    <Link href="https://paypal.me/noudhuisman" target="_blank" rel="noopener noreferrer">
                                        Doneer via PayPal
                                        <ExternalLink />
                                    </Link>
                                </Button>
                                <p className="text-muted-foreground text-xs pt-1">U wordt doorgestuurd naar de beveiligde website van PayPal.</p>
                            </div>
                        </CardContent>
                    </Card>

                    <p className="text-xs text-muted-foreground pt-2">
                       "Een keertje spelen voor een euro, of vijf piekies en je bent helemaal ok!"
                    </p>

                    <div className="flex gap-4 justify-center">
                        <Button size="lg" asChild variant="outline">
                            <Link href="/about">
                                Terug
                            </Link>
                        </Button>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
