import { GameProvider } from '@/contexts/GameContext';
import Game from '@/components/Game';

export default function HomePage() {
  return (
    <main>
      <GameProvider>
        <Game />
      </GameProvider>
    </main>
  );
}
