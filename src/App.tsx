import { BootDial } from './components/BootDial';
import { AppRoot } from './app/AppRoot';
import { StoreProvider } from './store/StoreProvider';

function App() {
  return (
    <StoreProvider>
      <BootDial />
      <AppRoot />
    </StoreProvider>
  );
}

export default App;
