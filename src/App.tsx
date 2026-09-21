import { BrowserRouter } from "react-router-dom";
import { AppRoutes } from "./router";
import { SessionProvider } from "./lib/session";

function App() {
  return (
    <SessionProvider>
      <BrowserRouter basename={__BASE_PATH__}>
        <AppRoutes />
      </BrowserRouter>
    </SessionProvider>
  );
}

export default App;
