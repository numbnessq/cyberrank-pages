import { createContext, useContext } from "react";
import { lessons } from "./course";
export const Catalog = createContext(lessons);
export const useCatalog = () => useContext(Catalog);
