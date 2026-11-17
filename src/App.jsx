import { useEffect } from "react";
import { useDispatch } from "react-redux";
import AppRoutes from "./routes/AppRoutes";
import { logout } from "./app/slices/authSlice";

/** Punto de composición de la app. El árbol de rutas vive en routes/AppRoutes. */
function App() {
  const dispatch = useDispatch();

  useEffect(() => {
    const handleAuthExpired = () => {
      dispatch(logout());
    };
    window.addEventListener("fas:auth:expired", handleAuthExpired);
    return () => window.removeEventListener("fas:auth:expired", handleAuthExpired);
  }, [dispatch]);

  return <AppRoutes />;
}

export default App;
