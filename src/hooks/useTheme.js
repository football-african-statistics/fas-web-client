import { useSelector, useDispatch } from "react-redux";
import { useCallback, useEffect } from "react";
import { selectTheme, setTheme as setThemeAction, toggleTheme as toggleThemeAction } from "../app/slices/uiSlice";
import { THEMES, applyDocumentTheme, persistTheme } from "../lib/theme";

/**
 * Convenience hook around the theme slice. Reads/writes the active dark/light
 * theme through Redux and keeps <html data-theme> + localStorage in sync,
 * mirroring how useAuth wraps the auth slice.
 */
export const useTheme = () => {
  const dispatch = useDispatch();
  const theme = useSelector(selectTheme);

  useEffect(() => {
    applyDocumentTheme(theme);
    persistTheme(theme);
  }, [theme]);

  const setTheme = useCallback((next) => dispatch(setThemeAction(next)), [dispatch]);
  const toggleTheme = useCallback(() => dispatch(toggleThemeAction()), [dispatch]);

  return { theme, isDark: theme === THEMES.DARK, setTheme, toggleTheme };
};

export default useTheme;
