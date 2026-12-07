import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider }       from './hooks/useAuth.jsx';
import { CartProvider }       from './hooks/useCart.jsx';
import ProtectedRoute         from './components/ProtectedRoute.jsx';
import LoginPage              from './pages/LoginPage.jsx';
import ForgotPasswordPage     from './pages/ForgotPasswordPage.jsx';
import ChangePasswordPage     from './pages/ChangePasswordPage.jsx';
import DashboardPage          from './pages/DashboardPage.jsx';
import ProductosPage          from './pages/ProductosPage.jsx';
import ClientesPage           from './pages/ClientesPage.jsx';
import CarritoPage            from './pages/CarritoPage.jsx';
import EmpleadosPage          from './pages/EmpleadosPage.jsx';
import UsuariosPage           from './pages/UsuariosPage.jsx';
import VentasPage             from './pages/VentasPage.jsx';
import ComprasPage            from './pages/ComprasPage.jsx';
import MiCuentaPage           from './pages/MiCuentaPage.jsx';
import CartaPage from './pages/CartaPage.jsx';
import ProveedoresPage from './pages/ProveedoresPage.jsx';
import PortafolioPage from './pages/PortafolioPage.jsx';
import NotasPage from './pages/NotasPage.jsx';
import CartaNavidenaPage from './pages/CartaNavidenaPage.jsx';
import PlantillaNavidenaPage from './pages/PlantillaNavidenaPage.jsx';


export default function App() {
  return (
    <AuthProvider>
      <CartProvider>
        <Routes>
          <Route path="/"                element={<Navigate to="/login" replace />} />
          <Route path="/login"           element={<LoginPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/change-password" element={<ChangePasswordPage />} />
          <Route path="/dashboard"       element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
          <Route path="/productos"       element={<ProtectedRoute><ProductosPage /></ProtectedRoute>} />
          <Route path="/clientes"        element={<ProtectedRoute><ClientesPage /></ProtectedRoute>} />
          <Route path="/carrito"         element={<ProtectedRoute><CarritoPage /></ProtectedRoute>} />
          <Route path="/carta"           element={<ProtectedRoute><CartaPage /></ProtectedRoute>} />
          <Route path="/carta-navidena" element={<ProtectedRoute roles={['admin', 'vendedor']}><CartaNavidenaPage /></ProtectedRoute>} />
          <Route path="/configuracion/plantillas-navidenas" element={<ProtectedRoute roles={['admin']}><PlantillaNavidenaPage /></ProtectedRoute>} />
          <Route path="/empleados"       element={<ProtectedRoute roles={['admin']}><EmpleadosPage /></ProtectedRoute>} />
          <Route path="/usuarios"        element={<ProtectedRoute roles={['admin']}><UsuariosPage /></ProtectedRoute>} />
          <Route path="/ventas"          element={<ProtectedRoute roles={['admin']}><VentasPage /></ProtectedRoute>} />
          <Route path="/compras"         element={<ProtectedRoute><ComprasPage /></ProtectedRoute>} />
          <Route path="/mi-cuenta"       element={<ProtectedRoute><MiCuentaPage /></ProtectedRoute>} />
          <Route path="/notas"           element={<ProtectedRoute><NotasPage /></ProtectedRoute>} />
          <Route path="/portafolio"      element={<ProtectedRoute><PortafolioPage /></ProtectedRoute>} />
         <Route path="/proveedores" element={<ProtectedRoute><ProveedoresPage /></ProtectedRoute>} />
         <Route path="/ventas"    element={<ProtectedRoute roles={['admin']}><VentasPage /></ProtectedRoute>} />
<Route path="/empleados" element={<ProtectedRoute roles={['admin']}><EmpleadosPage /></ProtectedRoute>} />
<Route path="/usuarios"  element={<ProtectedRoute roles={['admin']}><UsuariosPage /></ProtectedRoute>} />


          <Route path="*"                element={<Navigate to="/login" replace />} />
        </Routes>
      </CartProvider>
    </AuthProvider>
  );
}
