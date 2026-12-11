import {
  consultarSessao,
  encerrarSessao,
  entrarSessao,
} from '../../modules/acessos/sessao/application/gerenciarSessao'
import { repositorioSessaoSeed } from '../../modules/acessos/sessao/infrastructure/repositorioSessaoSeed'
export const operacoesSessao = {
  consultar: () => consultarSessao(repositorioSessaoSeed),
  entrar: (email: string, senha: string) => entrarSessao(repositorioSessaoSeed, email, senha),
  sair: () => encerrarSessao(repositorioSessaoSeed),
}
