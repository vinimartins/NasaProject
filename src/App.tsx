import { GlobalStyle } from "./styles/global";
import { Header } from "./components/Header";
import { Dashboard } from "./components/Dashboard";
import { AsteroidProvider } from "./AsteroidContext";
import { StellarBackground } from "./components/StellarBackground";

export function App() {
  return (
    <AsteroidProvider>
      <StellarBackground />
      <Header />
      <Dashboard />
      <GlobalStyle />
    </AsteroidProvider>
  );
}
