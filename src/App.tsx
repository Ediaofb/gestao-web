import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './auth/AuthProvider';
import { RotaComPermissao } from './auth/RotaComPermissao';
import { RotaProtegida } from './auth/RotaProtegida';
import { Layout } from './components/Layout';
import { MODULOS_EM_CONSTRUCAO } from './modules';
import { PdvPage } from './pages/pdv/PdvPage';
import { VendaDetalhePage } from './pages/pdv/VendaDetalhePage';
import { VendasPage } from './pages/pdv/VendasPage';
import { UsuarioDetalhePage } from './pages/admin/UsuarioDetalhePage';
import { UsuariosPage } from './pages/admin/UsuariosPage';
import { ClienteFormPage } from './pages/clientes/ClienteFormPage';
import { ClientesPage } from './pages/clientes/ClientesPage';
import { EstoquePage } from './pages/estoque/EstoquePage';
import { ProdutoFormPage } from './pages/estoque/ProdutoFormPage';
import { EmConstrucaoPage } from './pages/EmConstrucaoPage';
import { InicioPage } from './pages/InicioPage';
import { LoginPage } from './pages/LoginPage';
import { NaoEncontradoPage } from './pages/NaoEncontradoPage';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<LoginPage />} />

          {/* Tudo abaixo exige estar logado */}
          <Route element={<RotaProtegida />}>
            <Route element={<Layout />}>
              <Route index element={<InicioPage />} />

              {/* Administracao: exige poder visualizar o modulo ADMINISTRACAO */}
              <Route element={<RotaComPermissao modulo="ADMINISTRACAO" />}>
                <Route path="administracao" element={<Navigate to="/administracao/usuarios" replace />} />
                <Route path="administracao/usuarios" element={<UsuariosPage />} />
                <Route path="administracao/usuarios/:id" element={<UsuarioDetalhePage />} />
              </Route>

              {/* Estoque */}
              <Route element={<RotaComPermissao modulo="ESTOQUE" />}>
                <Route path="estoque" element={<EstoquePage />} />
                <Route path="estoque/novo" element={<ProdutoFormPage />} />
                <Route path="estoque/:id" element={<ProdutoFormPage />} />
              </Route>

              {/* Clientes */}
              <Route element={<RotaComPermissao modulo="CLIENTES" />}>
                <Route path="clientes" element={<ClientesPage />} />
                <Route path="clientes/novo" element={<ClienteFormPage />} />
                <Route path="clientes/:id" element={<ClienteFormPage />} />
              </Route>

              {/* PDV */}
              <Route element={<RotaComPermissao modulo="PDV" />}>
                <Route path="pdv" element={<PdvPage />} />
                <Route path="pdv/vendas" element={<VendasPage />} />
                <Route path="pdv/vendas/:id" element={<VendaDetalhePage />} />
              </Route>

              {/* Demais modulos: por enquanto so a tela "em construcao" */}
              {MODULOS_EM_CONSTRUCAO.map((modulo) => (
                <Route key={modulo.codigo} element={<RotaComPermissao modulo={modulo.codigo} />}>
                  <Route path={modulo.rota.slice(1)} element={<EmConstrucaoPage nome={modulo.nome} />} />
                </Route>
              ))}

              <Route path="*" element={<NaoEncontradoPage />} />
            </Route>
          </Route>
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
