import React from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import { registerOffline } from "./pwa";
import "./style.css";
import "./garden.css";
createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
registerOffline();
