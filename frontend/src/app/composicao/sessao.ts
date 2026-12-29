import { limparOcultacoesDaConsulta } from '../../modules/inspecoes/registros/infrastructure/registros-removidos-local'
import {
  consultarSessao,
  encerrarSessao,
  entrarSessao,
} from '../../modules/acessos/sessao/application/gerenciarSessao'
import { repositorioSessaoSeed } from '../../modules/acessos/sessao/infrastructure/repositorioSessaoSeed'
import { criarSessaoOperacional } from '../../modules/acessos/sessao/application/selecionar-ator'
import { repositorioSessaoOperacional } from '../../modules/acessos/sessao/infrastructure/sessao-operacional'
export const modoDemonstracao = () => import.meta.env.VITE_DATA_MODE === 'demo'
export const sessaoOperacional = criarSessaoOperacional(repositorioSessaoOperacional)
export const operacoesSessao = {
  consultar: () =>
    modoDemonstracao() ? consultarSessao(repositorioSessaoSeed) : sessaoOperacional.consultar(),
  entrar: (email: string, senha: string) =>
    modoDemonstracao()
      ? entrarSessao(repositorioSessaoSeed, email, senha)
      : sessaoOperacional.entrar(email, senha),
  sair: () => {
    limparOcultacoesDaConsulta()
    return modoDemonstracao() ? encerrarSessao(repositorioSessaoSeed) : sessaoOperacional.sair()
  },
}
