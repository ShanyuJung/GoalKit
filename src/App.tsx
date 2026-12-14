import { Outlet } from "react-router";
import { AuthProvider } from "./contexts/AuthContext";
import Navbar from "./components/layout/navbar/Navbar";
import { createGlobalStyle } from "styled-components";

const GlobalStyle = createGlobalStyle`
  * {
    box-sizing: border-box;
  }

  :root {
    --ink: #192139;
    --muted: #58647b;
    --line: #dce1ed;
    --canvas: #f5f7fc;
    --accent: #5043cf;
    --shadow: 0 2px 5px #1721490d;
  }

  button, input, textarea, select { font-family: inherit; }
  :focus-visible { outline: 3px solid #7569f2; outline-offset: 2px; }

  body {
    color: var(--ink);
    background: var(--canvas);
    margin: 0;
    font-family: 'Poppins',-apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', 'Oxygen',
      'Ubuntu', 'Cantarell', 'Fira Sans', 'Droid Sans', 'Helvetica Neue',
      sans-serif;
    -webkit-font-smoothing: antialiased;
    -moz-osx-font-smoothing: grayscale;
  }


  #root {
    min-height: calc(100vh - 70px);
    margin-top: 70px;
    padding: 0px ;
    position: relative;
  }
`;

function App() {
  return (
    <>
      <GlobalStyle />
      <AuthProvider>
        <Navbar />
        <Outlet />
      </AuthProvider>
    </>
  );
}

export default App;
