import React from "react";
import { 
  Wrench, 
  Package, 
  AlertTriangle, 
  TrendingDown, 
  DollarSign, 
  Truck, 
  Calendar, 
  Plus, 
  ArrowRight,
  ShieldCheck,
  BookOpen,
  Layers,
  ArrowUpRight,
  ArrowDownRight
} from "lucide-react";
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  ResponsiveContainer, 
  PieChart, 
  Pie, 
  Cell, 
  Legend 
} from "recharts";
import { DatabaseState, PartItem } from "../types";

interface DashboardProps {
  state: DatabaseState;
  onNavigate: (tab: string) => void;
  onRestockPart: (partId: string, quantity: number, userFullName?: string, origenEntrada?: string) => void;
}

export default function Dashboard({ state, onNavigate, onRestockPart }: DashboardProps) {
  // Estadísticas generales
  const totalPartsStock = state.parts.reduce((sum, item) => sum + item.stock, 0);
  const outOfStockParts = state.parts.filter(p => p.stock === 0);
  
  // Lista reciente de entradas y salidas para el panel principal
  const recentMovements = [
    ...(state.partUsages || []).map(u => ({
      id: u.id,
      type: "salida" as const,
      partName: u.partName,
      sku: u.sku,
      quantity: u.quantity,
      date: u.date,
      destination: u.placaCabezal || "BODEGA-GENERAL"
    })),
    ...(state.partRestocks || []).map(r => ({
      id: r.id,
      type: "entrada" as const,
      partName: r.partName,
      sku: r.sku,
      quantity: r.quantity,
      date: r.date,
      destination: r.origenEntrada || "Inventario"
    }))
  ]
  .sort((a, b) => b.date.localeCompare(a.date))
  .slice(0, 4);
  
  // Datos para el gráfico por categoría
  const categoryData = state.parts.reduce((acc: { name: string; value: number }[], item) => {
    const existing = acc.find(c => c.name === item.category);
    if (existing) {
      existing.value += item.stock;
    } else {
      acc.push({ name: item.category, value: item.stock });
    }
    return acc;
  }, []);

  // Entrada rápida de 10 unidades para agilizar la demostración
  const handleQuickRestock = (partId: string) => {
    onRestockPart(partId, 10);
  };

  return (
    <div className="space-y-6" id="dashboard-tab">
      {/* Header section with Welcome and quick actions */}
      <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 font-display">Resumen General de Operaciones</h1>
          <p className="text-sm text-slate-500">Monitoreo de bodega de repuestos, stock disponible, kárdex histórico de transacciones y trazabilidad por cabezales.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button 
            onClick={() => onNavigate("Repuestos")} 
            className="px-4 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 transition rounded-xl flex items-center gap-2 shadow-sm shadow-indigo-100 cursor-pointer"
          >
            <Wrench className="w-4 h-4" />
            Gestionar Stock
          </button>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Metric 1 */}
        <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex items-start justify-between">
          <div className="space-y-2">
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Unidades Totales</p>
            <h3 className="text-2xl font-bold text-slate-800 font-display">
              {totalPartsStock.toLocaleString("es-CL")} <span className="text-sm font-normal text-slate-400">piezas</span>
            </h3>
            <span className="text-xs bg-emerald-50 text-emerald-600 px-2 py-0.5 rounded-full font-medium inline-flex items-center gap-1">
              Stock Físico en Inventario
            </span>
          </div>
          <div className="p-3 bg-slate-50 text-indigo-600 rounded-xl">
            <Layers className="w-6 h-6" />
          </div>
        </div>

        {/* Metric 2 */}
        <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex items-start justify-between">
          <div className="space-y-2">
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Repuestos Agotados</p>
            <h3 className="text-2xl font-bold text-slate-800 font-display">
              {outOfStockParts.length}
            </h3>
            <span className={`text-xs px-2 py-0.5 rounded-full font-medium inline-flex items-center gap-1 ${
              outOfStockParts.length > 0 ? "bg-red-50 text-red-655 text-red-600" : "bg-emerald-50 text-emerald-600"
            }`}>
              {outOfStockParts.length > 0 ? "Sin stock en percha" : "Todo disponible"}
            </span>
          </div>
          <div className={`p-3 rounded-xl ${outOfStockParts.length > 0 ? "bg-red-50 text-red-600 animate-pulse" : "bg-slate-50 text-slate-600"}`}>
            <AlertTriangle className="w-6 h-6" />
          </div>
        </div>

        {/* Metric 3 */}
        <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex items-start justify-between">
          <div className="space-y-2">
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Cabezales de Flota</p>
            <h3 className="text-2xl font-bold text-slate-800 font-display">
              {state.cabezales.length} <span className="text-sm font-normal text-slate-400">tractores</span>
            </h3>
            <span className="text-xs bg-blue-50 text-blue-600 px-2 py-0.5 rounded-full font-medium inline-flex items-center gap-1">
              Monitoreo por Patente (Placa)
            </span>
          </div>
          <div className="p-3 bg-slate-50 text-blue-600 rounded-xl">
            <Truck className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 gap-6">
        {/* Category Counts Bar Chart (Full Width) */}
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
          <div className="mb-4">
            <h3 className="text-md font-bold text-slate-800 font-display">Distribución de Repuestos (Stock)</h3>
            <p className="text-xs text-slate-400">Total de unidades físicas de repuestos registradas por categoría</p>
          </div>
          <div className="h-64">
            {categoryData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={categoryData}>
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} stroke="#64748b" />
                  <YAxis tick={{ fontSize: 11 }} stroke="#64748b" />
                  <Tooltip cursor={{ fill: '#f8fafc' }} />
                  <Bar dataKey="value" fill="#6366f1" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-slate-400 text-sm">
                No hay datos de repuestos disponibles.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Critical Stock Alerts list & Refuels */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Alerts list */}
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm lg:col-span-2">
          <div className="flex justify-between items-center mb-4">
            <div>
              <h3 className="text-md font-bold text-slate-800 font-display flex items-center gap-2">
                <AlertTriangle className="text-red-500 w-5 h-5" />
                Repuestos Sin Stock (Agotados)
              </h3>
              <p className="text-xs text-slate-400">Artículos con stock disponible de cero</p>
            </div>
            <button 
              onClick={() => onNavigate("Repuestos")}
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 flex items-center gap-1 cursor-pointer"
            >
              Ver Inventario <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          
          <div className="space-y-3 max-h-60 overflow-y-auto pr-1">
            {outOfStockParts.length > 0 ? (
              outOfStockParts.map((part) => (
                <div 
                  key={part.id} 
                  className="p-3 border border-slate-100 rounded-xl bg-slate-50 hover:bg-slate-5/80 transition flex items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-sm text-slate-800 truncate">{part.name}</p>
                    <div className="flex flex-wrap items-center gap-x-2 text-xs text-slate-400">
                      <span>SKU: {part.sku}</span>
                      <span>•</span>
                      <span className="text-slate-500 font-medium">{part.category}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-4 shrink-0">
                    <div className="text-right">
                      <p className="text-xs text-slate-400">Stock actual</p>
                      <p className="font-bold text-sm text-red-600">
                        {part.stock} <span className="text-xs font-normal text-slate-400">{part.unit}</span>
                      </p>
                    </div>
                    <button 
                      onClick={() => handleQuickRestock(part.id)}
                      className="p-2 border border-slate-200 bg-white hover:bg-slate-50 rounded-lg text-slate-600 transition cursor-pointer flex items-center gap-1"
                      title="Abastecer stock rápido (+10)"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span className="text-[10px] font-bold">+10</span>
                    </button>
                  </div>
                </div>
              ))
            ) : (
              <div className="py-8 text-center text-slate-400 text-sm border-2 border-dashed border-slate-100 rounded-2xl">
                ✓ Excelente. Todos los repuestos tienen unidades disponibles en percha.
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Movimientos Recientes Widget */}
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm flex flex-col justify-between">
          <div className="space-y-1">
            <div className="flex justify-between items-center">
              <h3 className="text-sm font-bold text-slate-850 font-display flex items-center gap-1.5">
                <Layers className="text-indigo-650 w-5 h-5" />
                Flujo de Movimientos
              </h3>
              <span className="bg-indigo-50 text-indigo-600 font-bold text-[8px] px-2 py-0.5 rounded-md uppercase">Kárdex Activo</span>
            </div>
            <p className="text-xs text-slate-400">Últimas transacciones reales de entradas y salidas registradas en la bodega.</p>
          </div>

          <div className="space-y-2.5 my-4 flex-1 flex flex-col justify-center">
            {recentMovements.length > 0 ? (
              recentMovements.map((movement) => (
                <div key={movement.id} className="flex items-center gap-2.5 p-2 bg-slate-50/70 rounded-xl border border-slate-100">
                  <div className={`p-1.5 rounded-lg shrink-0 ${
                    movement.type === "entrada" 
                      ? "bg-emerald-50 text-emerald-600" 
                      : "bg-red-50 text-red-500"
                  }`}>
                    {movement.type === "entrada" ? (
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    ) : (
                      <ArrowDownRight className="w-3.5 h-3.5" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-bold text-slate-800 truncate">{movement.partName}</p>
                    <p className="text-[10px] text-slate-400 font-medium flex items-center gap-1">
                      <span>{movement.date}</span>
                      <span>•</span>
                      <span className="font-semibold text-slate-500 truncate">
                        {movement.type === "entrada" ? `Prov: ${movement.destination}` : `Cabezal: ${movement.destination}`}
                      </span>
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <span className={`text-xs font-extrabold ${
                      movement.type === "entrada" ? "text-emerald-600" : "text-red-500"
                    }`}>
                      {movement.type === "entrada" ? `+${movement.quantity}` : `-${movement.quantity}`}
                    </span>
                  </div>
                </div>
              ))
            ) : (
              <div className="py-6 text-center text-slate-400 text-[11px]">
                Sin movimientos recientes registrados.
              </div>
            )}
          </div>

          <button 
            onClick={() => onNavigate("Movimientos")}
            className="w-full py-2 bg-indigo-50 hover:bg-indigo-120 text-indigo-755 font-bold rounded-xl text-xs transition cursor-pointer flex items-center justify-center gap-1.5 mt-1"
          >
            <span>Ver Todo el Historial</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
