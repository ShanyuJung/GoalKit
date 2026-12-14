import { Outlet } from "react-router";
import { AuthProvider } from "./contexts/AuthContext";
import Navbar from "./components/layout/navbar/Navbar";

function App() {
  return (
    <AuthProvider>
      <Navbar />
      <Outlet />
    </AuthProvider>
  );
}

export default App;
