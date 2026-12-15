import React, { createContext, useContext, useEffect, useState } from "react";

const ThemeContext = createContext();
const storageKey = "gadget-catalog-theme";

function readPreference() {
    try {
        const saved = localStorage.getItem(storageKey);
        return saved === "dark" || saved === "light" ? saved : null;
    } catch {
        return null;
    }
}

export function ThemeProvider({ children }) {
    const [preference, setPreference] = useState(readPreference);
    const [systemDark, setSystemDark] = useState(() => window.matchMedia("(prefers-color-scheme: dark)").matches);
    const theme = preference || (systemDark ? "dark" : "light");

    useEffect(() => {
        const media = window.matchMedia("(prefers-color-scheme: dark)");
        const onChange = event => setSystemDark(event.matches);
        const onStorage = event => {
            if(event.key === storageKey || event.key === null) setPreference(readPreference());
        };
        media.addEventListener("change", onChange);
        window.addEventListener("storage", onStorage);
        return () => {
            media.removeEventListener("change", onChange);
            window.removeEventListener("storage", onStorage);
        };
    }, []);

    useEffect(() => {
        document.documentElement.dataset.theme = theme;
    }, [theme]);

    const toggleTheme = () => {
        const next = theme === "dark" ? "light" : "dark";
        document.documentElement.dataset.theme = next;
        setPreference(next);
        try {
            localStorage.setItem(storageKey, next);
        } catch {
            // Keep the theme usable when browser storage is unavailable.
        }
    };

    return <ThemeContext.Provider value={{ theme, toggleTheme }}>{children}</ThemeContext.Provider>;
}

export const useTheme = () => useContext(ThemeContext);
