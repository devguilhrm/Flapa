export const chaveTema = 'flapa-tema-escuro'
export const repositorioTemaLocal = {
  ler() {
    try {
      return localStorage.getItem(chaveTema) === 'true'
    } catch {
      return false
    }
  },
  salvar(escuro: boolean) {
    try {
      localStorage.setItem(chaveTema, String(escuro))
    } catch {
      /* A preferência de tema continua válida nesta sessão. */
    }
  },
}
