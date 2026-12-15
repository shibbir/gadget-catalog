import React from "react";
import { Icon } from "semantic-ui-react";
import { useTheme } from "../ThemeProvider";

export default function ThemeToggle() {
    const { theme, toggleTheme } = useTheme();
    const label = theme === "dark" ? "Switch to light mode" : "Switch to dark mode";

    return (
        <button
            type="button"
            className="theme-toggle"
            onClick={toggleTheme}
            aria-label={label}
            aria-pressed={theme === "dark"}
            title={label}
        >
            <Icon name={theme === "dark" ? "sun" : "moon"}/>
        </button>
    );
}
