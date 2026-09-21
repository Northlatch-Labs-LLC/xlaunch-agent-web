import { useRoutes } from "react-router-dom";
import routes from "./config";

/** The site's routes, rendered inside the router App provides. */
export function AppRoutes() {
  return useRoutes(routes);
}
