import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App.jsx";
import PreviewHost from "./preview/PreviewHost.jsx";
import "./index.css";

const rootEl = document.getElementById("root");
const params =
  typeof window !== "undefined"
    ? new URLSearchParams(window.location.search)
    : new URLSearchParams();
const usePreviewHost =
  params.get("mode") !== "app" &&
  (rootEl?.dataset?.previewHost === "true" || params.get("preview") === "1");

ReactDOM.createRoot(rootEl).render(
  <React.StrictMode>
    {usePreviewHost ? <PreviewHost /> : <App />}
  </React.StrictMode>
);
