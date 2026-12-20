import { GlobalStyle } from "./styles/global";
import { Header } from "./components/Header";
import { Dashboard } from "./components/Dashboard";
import { AsteroidProvider } from "./AsteroidContext";
import { StellarBackground } from "./components/StellarBackground";
import { PreferencesProvider } from "./preferences";

export function App() {
  return (
    <PreferencesProvider>
    <AsteroidProvider>
      <StellarBackground />
      <Header />
      <Dashboard />
      <GlobalStyle />
    </AsteroidProvider>
    </PreferencesProvider>
  );
}
