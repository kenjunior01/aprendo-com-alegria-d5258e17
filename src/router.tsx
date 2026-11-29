import { createRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";
import { RouterErrorFallback } from "./components/RouterErrorFallback";

export const getRouter = () => {
  const router = createRouter({
    routeTree,
    context: {},
    scrollRestoration: true,
    // Pré-carrega o chunk da rota mal o dedo toca/hover num link — as
    // navegações dentro do jogo (app → lição) ficam instantâneas.
    defaultPreload: "intent",
    defaultPreloadDelay: 50,
    defaultPreloadStaleTime: 0,
    defaultErrorComponent: RouterErrorFallback,
  });

  return router;
};
