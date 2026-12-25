import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import "./index.css";
import { boot } from "./lib/hot";

boot((form) =>
  createRoot(document.getElementById("root")!).render(
    <StrictMode>
      <App initialForm={form} />
    </StrictMode>,
  ),
);
