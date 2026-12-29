import { useState } from "react";
import { Outlet } from "react-router";
import { AuthProvider } from "./contexts/AuthContext";
import Navbar from "./components/layout/navbar/Navbar";

function App() {
  // 圖表把已授權的看板名稱直接顯示在手機頂列，不另外查詢或快取名稱。
  const [mobileHeader, setMobileHeader] = useState<HTMLDivElement | null>(null);
  return (
    <AuthProvider>
      <Navbar mobileHeaderRef={setMobileHeader} />
      <Outlet context={mobileHeader} />
    </AuthProvider>
  );
}

export default App;
