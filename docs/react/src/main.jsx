import React from "react";
import ReactDOM from "react-dom/client";
import { KthemeProvider } from "@ktheme/react";
import App from "./App.jsx";
import "./index.css";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    {/*
      First-paint theme only: the default palette is ink, so the pin is
      its registry id (ink-terminal-modern), not navy-gold (D154: the
      navy-gold pin split-brained the default view). The live value is
      driven after mount by the palette -> provider bridge in
      context/ThemeContext.jsx (D232 / W20); this prop never changes.
    */}
    <KthemeProvider themeId="ink-terminal-modern">
      <App />
    </KthemeProvider>
  </React.StrictMode>
);
