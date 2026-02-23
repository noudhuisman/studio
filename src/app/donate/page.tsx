import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Gift } from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';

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
                        Vindt u deze simulatie leuk en leerzaam? Overweeg een kleine bijdrage om de doorontwikkeling te ondersteunen. Uw donatie helpt om het spel nog beter en uitgebreider te maken.
                    </p>
                    
                    <Card className="p-6 bg-muted/30">
                        <CardHeader className="p-0 items-center mb-4">
                           <CardTitle className="text-2xl">Noud Huisman</CardTitle>
                        </CardHeader>
                        <CardContent className="p-0">
                            <div className="bg-white rounded-lg p-4 w-full max-w-[280px] mx-auto flex items-center justify-center">
                                 <Image
                                    src="https://www.paypal.com/qrcodes/managed/v1/qr/aa09bd05-31fa-4c4d-aa5d-c6e13583c1af"
                                    alt="PayPal Donatie QR Code"
                                    width={250}
                                    height={250}
                                    className="rounded-md"
                                />
                            </div>
                             <p className="text-xl font-medium mt-4 text-muted-foreground">
                                Scannen. Betalen. Klaar.
                            </p>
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
