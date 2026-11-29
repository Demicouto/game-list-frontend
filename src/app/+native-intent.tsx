// O retorno gamelist://steam é tratado por SteamSection via openAuthSessionAsync;
// aqui só impedimos o roteador de abrir uma rota inexistente.
export function redirectSystemPath({ path }: { path: string; initial: boolean }): string | null {
  try {
    return /^(?:[a-z][a-z0-9+.-]*:\/\/|\/)?steam(?:[/?#]|$)/i.test(path) ? null : path;
  } catch {
    return path; // lançar aqui derruba o app
  }
}
