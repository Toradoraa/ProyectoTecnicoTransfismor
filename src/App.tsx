import React, { useState, useEffect } from "react";
import { 
  Wrench, 
  Package, 
  Sparkles, 
  BarChart3, 
  AlertTriangle, 
  Settings, 
  CheckCircle,
  Truck,
  Layers,
  User,
  LogOut,
  BookOpen,
  Activity
} from "lucide-react";
import { DatabaseState, PartItem, Cabezal, UserAccount } from "./types";
import Dashboard from "./components/Dashboard";
import PartsInventory from "./components/PartsInventory";
import MovementsLog from "./components/MovementsLog";
import CabezalesList from "./components/CabezalesList";
import Login from "./components/Login";
import ConsumptionReport from "./components/ConsumptionReport";

export default function App() {
  const [activeTab, setActiveTab] = useState<string>("Dashboard");
  const [state, setState] = useState<DatabaseState | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>("");

  // Estado del usuario autenticado con respaldo en localStorage
  const [currentUser, setCurrentUser] = useState<UserAccount | null>(() => {
    try {
      const cached = localStorage.getItem("transfismor_user");
      return cached ? JSON.parse(cached) : null;
    } catch {
      return null;
    }
  });

  const handleLoginSuccess = (user: UserAccount) => {
    setCurrentUser(user);
    localStorage.setItem("transfismor_user", JSON.stringify(user));
  };

  const handleLogout = () => {
    setCurrentUser(null);
    localStorage.removeItem("transfismor_user");
    setActiveTab("Dashboard");
  };

  // Carga del estado general desde la API Express
  const loadStateFromApi = async () => {
    try {
      const res = await fetch("/api/state");
      if (!res.ok) {
        throw new Error("No se pudo obtener el estado del servidor de inventario.");
      }
      const data: DatabaseState = await res.json();
      setState(data);
      setError("");
    } catch (err: any) {
      console.error("Error al cargar estado de inventario:", err);
      setError("Error al conectar con la base de datos de transporte. ¿El servidor Express está activo?");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStateFromApi();
  }, []);

  // Funciones auxiliares para consumir la API

  const handleAddPart = async (newPart: Omit<PartItem, "id">) => {
    try {
      const res = await fetch("/api/parts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newPart)
      });
      if (res.ok) {
        await loadStateFromApi();
      } else {
        alert("Error al registrar repuesto.");
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleUpdatePart = async (updatedPart: PartItem) => {
    try {
      const res = await fetch(`/api/parts/${updatedPart.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updatedPart)
      });
      if (res.ok) {
        await loadStateFromApi();
      } else {
        alert("Error al actualizar repuesto.");
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeletePart = async (partId: string) => {
    try {
      const res = await fetch(`/api/parts/${partId}`, {
        method: "DELETE"
      });
      if (res.ok) {
        await loadStateFromApi();
      } else {
        alert("Error al eliminar repuesto.");
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Registro de salida de repuesto asociado a la placa del cabezal
  const handleUsePart = async (
    partId: string, 
    quantity: number, 
    placaCabezal: string, 
    driverName: string, 
    odometer?: number
  ): Promise<boolean> => {
    try {
      const payload = {
        quantity,
        placaCabezal,
        driverName,
        odometer: odometer || 0
      };
      

      const res = await fetch(`/api/parts/${partId}/use`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        await loadStateFromApi();
        return true;
      } else {
        const data = await res.json();
        alert(`Error al egresar: ${data.error || "No se pudo realizar el despacho."}`);
        return false;
      }
    } catch (err) {
      console.error(err);
      return false;
    }
  };

  const handleUpdateUsage = async (
    usageId: string,
    data: {
      quantity: number;
      driverName: string;
      odometer: number;
      date: string;
    }
  ): Promise<boolean> => {
    try {
      const res = await fetch(`/api/part-usages/${usageId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data)
      });

      const responseData = await res.json();

      if (res.ok) {
        await loadStateFromApi();
        return true;
      }

      alert(responseData.error || "Error al actualizar el registro de instalación.");
      return false;
    } catch (err) {
      console.error("Error al actualizar registro:", err);
      alert("Error de conexión al actualizar el registro.");
      return false;
    }
  };

  const handleDeleteUsage = async (usageId: string): Promise<boolean> => {
    try {
      const res = await fetch(`/api/part-usages/${usageId}`, {
        method: "DELETE"
      });

      const responseData = await res.json();

      if (res.ok) {
        await loadStateFromApi();
        return true;
      }

      alert(responseData.error || "Error al eliminar el registro de instalación.");
      return false;
    } catch (err) {
      console.error("Error al eliminar registro:", err);
      alert("Error de conexión al eliminar el registro.");
      return false;
    }
  };

const handleRestockPart = async (partId: string, quantity: number) => {
  try {
    const res = await fetch(`/api/parts/${partId}/restock`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        quantity,
        userFullName: currentUser?.fullName || "Usuario del sistema",
        origenEntrada: "Ingreso manual de bodega"
      })
    });

    const data = await res.json();

    if (res.ok) {
      await loadStateFromApi();
    } else {
      console.error("Error al abastecer repuesto:", data);
      alert(data.error || "Error al abastecer repuesto.");
    }
  } catch (err) {
    console.error("Error de conexión al abastecer repuesto:", err);
    alert("Error de conexión con el servidor al abastecer repuesto.");
  }
};

  // Funciones de gestión de cabezales
  const handleAddCabezal = async (newCab: Omit<Cabezal, "id">) => {
    try {
      const res = await fetch("/api/cabezales", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newCab)
      });
      if (res.ok) {
        await loadStateFromApi();
      } else {
        alert("Error al registrar Cabezal.");
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleUpdateCabezal = async (updatedCab: Cabezal) => {
    try {
      const res = await fetch(`/api/cabezales/${updatedCab.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updatedCab)
      });
      if (res.ok) {
        await loadStateFromApi();
      } else {
        alert("Error al actualizar Cabezal.");
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteCabezal = async (cabId: string) => {
    try {
      const res = await fetch(`/api/cabezales/${cabId}`, {
        method: "DELETE"
      });
      if (res.ok) {
        await loadStateFromApi();
      } else {
        alert("Error al eliminar Cabezal.");
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Si no existe sesión activa, se muestra la pantalla de acceso
  if (!currentUser) {
    return <Login onLoginSuccess={handleLoginSuccess} />;
  }

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 text-slate-600 gap-4">
        <div className="p-4 bg-white rounded-2xl border border-slate-100 shadow-sm flex items-center justify-center">
          <div className="w-8 h-8 border-3 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
        </div>
        <p className="text-sm font-semibold font-display tracking-tight text-slate-500 animate-pulse">
          Iniciando Plataforma de Inventario de Transporte...
        </p>
      </div>
    );
  }

  if (error || !state) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 px-4">
        <div className="max-w-md w-full bg-white p-6 rounded-3xl border border-slate-105 shadow-lg text-center space-y-4">
          <div className="w-12 h-12 bg-red-50 text-red-600 rounded-full flex items-center justify-center mx-auto">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <h3 className="font-bold text-slate-800 text-lg">Error de Inicialización</h3>
          <p className="text-sm text-slate-500">{error || "No se cargaron los datos de la flota en base."}</p>
          <button 
            onClick={loadStateFromApi}
            className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs transition cursor-pointer"
          >
            Reintentar Conexión
          </button>
        </div>
      </div>
    );
  }

  const outOfStockPartsCount = state.parts.filter(p => p.stock === 0).length;

  return (
    <div className="min-h-screen bg-slate-50/50 flex flex-col">
      {/* Barra superior de navegación */}
      <header className="bg-white border-b border-slate-100 sticky top-0 z-50 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 md:px-8 py-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          
          {/* Identidad del sistema */}
          <div className="flex items-center justify-between lg:justify-start gap-4 w-full lg:w-auto">
            <div className="flex items-center gap-3 min-w-[190px] shrink-0">
              <div className="w-12 h-12 bg-white rounded-2xl shadow-md border border-slate-100 overflow-hidden flex items-center justify-center shrink-0">
                <img
                  src="/transfismor-logo.jpeg"
                  alt="Logo de Transfismor"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="min-w-0">
                <h1 className="text-sm md:text-base font-extrabold text-slate-800 font-display tracking-tight leading-none whitespace-nowrap">
                  TRANSFISMOR
                </h1>
                <p className="text-[10px] text-slate-400 font-semibold mt-1 whitespace-nowrap">
                  Gestión de inventario
                </p>
              </div>
            </div>

            {/* Usuario activo en pantallas pequeñas */}
            <div className="flex items-center gap-2 lg:hidden">
              <span className="text-[10px] bg-slate-100 text-slate-700 font-bold px-2 py-1 rounded-md max-w-[100px] truncate">
                {currentUser.username}
              </span>
              <button 
                onClick={handleLogout}
                className="p-1.5 bg-slate-100 hover:bg-red-50 text-slate-500 hover:text-red-650 rounded-lg transition"
                title="Cerrar Sesión"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Navegación principal */}
          <nav className="flex-1 min-w-0 flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0 scrollbar-none w-full">
            {[
              { id: "Dashboard", icon: BarChart3, label: "Resumen de Flota" },
              { id: "Repuestos", icon: Wrench, label: "Repuestos y Stock", badge: outOfStockPartsCount },
              { id: "Cabezales", icon: Truck, label: "Flota Cabezales" },
              { id: "Movimientos", icon: Layers, label: "Historial de Entradas/Salidas" },
              { id: "Consumos", icon: Activity, label: "Consumos" }
            ].map(tab => {
              const TabIcon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-3 py-2 rounded-xl text-xs font-bold transition inline-flex items-center gap-2 cursor-pointer shrink-0 whitespace-nowrap ${
                    isActive 
                      ? "bg-indigo-50 text-indigo-600 shadow-xs border border-indigo-100" 
                      : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                  }`}
                >
                  <TabIcon className="w-4 h-4" />
                  <span>{tab.label}</span>
                  {tab.badge && tab.badge > 0 ? (
                    <span className="bg-amber-500 text-white rounded-full px-1.5 py-0.2 text-[9px] font-bold">
                      {tab.badge}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </nav>

          {/* Perfil de usuario en escritorio */}
          <div className="hidden lg:flex items-center gap-3 bg-slate-50 pl-3 pr-2 py-1.5 rounded-xl border border-slate-100">
            <div className="text-right">
              <span className="block text-xs font-bold text-slate-800 leading-none">
                {currentUser.fullName}
              </span>
              <span className="text-[9px] text-indigo-600 font-extrabold uppercase mt-0.5 block leading-none">
                {currentUser.role}
              </span>
            </div>
            
            <div className="w-px h-6 bg-slate-200" />

            <button 
              onClick={handleLogout}
              className="p-1.5 text-slate-400 hover:text-red-650 hover:bg-red-50 rounded-lg transition cursor-pointer flex items-center justify-center"
              title="Cerrar Sesión del Portal"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>

        </div>
      </header>

      {/* Contenedor principal de trabajo */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 md:px-8 py-8">
        
        {activeTab === "Dashboard" && (
          <Dashboard 
            state={state} 
            onNavigate={setActiveTab}
            onRestockPart={handleRestockPart}
          />
        )}
        {activeTab === "Repuestos" && (
          <PartsInventory 
            parts={state.parts}
            cabezales={state.cabezales || []}
            partRestocks={state.partRestocks || []}
            currentUserRole={currentUser.role}
            onAddPart={handleAddPart}
            onUpdatePart={handleUpdatePart}
            onDeletePart={handleDeletePart}
            onUsePart={(pId, qty, placa, driver) => handleUsePart(pId, qty, placa, driver)}
            onRestockPart={handleRestockPart}
          />
        )}
        {activeTab === "Cabezales" && (
          <CabezalesList
            cabezales={state.cabezales || []}
            partUsages={state.partUsages || []}
            parts={state.parts}
            currentUser={currentUser}
            onAddCabezal={handleAddCabezal}
            onUpdateCabezal={handleUpdateCabezal}
            onDeleteCabezal={handleDeleteCabezal}
            onUsePart={handleUsePart}
            onUpdateUsage={handleUpdateUsage}
            onDeleteUsage={handleDeleteUsage} 
          />
        )}
        {activeTab === "Movimientos" && (
          <MovementsLog 
            state={state}
            currentUser={currentUser}
            onRestockPart={handleRestockPart}
          />
        )}
        {activeTab === "Consumos" && (
          <ConsumptionReport 
            state={state}
          />
        )}
      </main>

      {/* Pie de página académico */}
      <footer className="bg-white border-t border-slate-100 py-6 text-center text-xs text-slate-400 font-light mt-12">
        <div className="max-w-7xl mx-auto px-4 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="text-left space-y-0.5">
            <p className="font-bold text-slate-600">Transfismor S.A. • Gestión de Bodega de Repuestos Pesados</p>
            <p className="text-[10px]">Proyecto de Grado — Universidad Politécnica Salesiana, Guayaquil, 2026.</p>
          </div>
          <div className="flex gap-4">
            <span className="flex items-center gap-1">
              <CheckCircle className="w-3.5 h-3.5 text-emerald-500" />
              Sincronización de Base de Datos Activa
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
