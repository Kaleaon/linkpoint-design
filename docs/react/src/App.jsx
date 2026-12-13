import { AppProvider } from "./context/AppContext.jsx";
import { ThemeProvider } from "./context/ThemeContext.jsx";
import { FocusStackProvider } from "./context/FocusStackContext.jsx";
import DeviceFrame from "./components/DeviceFrame.jsx";
import LiveRegionAnnouncer from "./components/LiveRegionAnnouncer.jsx";
import { GlobalErrorBoundary } from "./components/StateBlock.jsx";

export default function App() {
  return (
    <AppProvider>
      <FocusStackProvider>
        <ThemeProvider>
          <LiveRegionAnnouncer />
          <GlobalErrorBoundary>
            <DeviceFrame />
          </GlobalErrorBoundary>
        </ThemeProvider>
      </FocusStackProvider>
    </AppProvider>
  );
}
