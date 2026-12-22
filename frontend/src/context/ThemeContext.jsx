
import {
  createContext,
  useContext,
  useEffect,
  useState
} from "react";

const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(
    () => localStorage.getItem("ims_theme") || "light"
  );

  const [direction, setDirection] = useState(
    () => localStorage.getItem("ims_direction") || "ltr"
  );

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    document.documentElement.setAttribute("dir", direction);

    localStorage.setItem("ims_theme", theme);
    localStorage.setItem("ims_direction", direction);
  }, [theme, direction]);

  const toggleTheme = () => {
    setTheme(prev => prev === "light" ? "dark" : "light");
  };

  const toggleDirection = () => {
    setDirection(prev => prev === "ltr" ? "rtl" : "ltr");
  };

  return (
    <ThemeContext.Provider
      value={{
        theme,
        direction,
        setTheme,
        setDirection,
        toggleTheme,
        toggleDirection
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);

  if (!context) {
    throw new Error("useTheme must be used inside ThemeProvider");
  }

  return context;
}
