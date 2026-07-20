import React, { useState, useMemo } from "react";
import { 
  TrendingUp, 
  Wrench, 
  Truck, 
  Calendar, 
  ArrowRight, 
  Download, 
  BarChart3,
  Search,
  ChevronRight,
  Filter,
  FileCheck2,
  AlertCircle,
  Hash,
  Activity,
  Award
} from "lucide-react";
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  Cell,
  PieChart,
  Pie,
  Legend
} from "recharts";
import { DatabaseState, Cabezal, PartUsageEvent, PartItem } from "../types";

interface ConsumptionReportProps {
  state: DatabaseState;
}

export default function ConsumptionReport({ state }: ConsumptionReportProps) {
  const { cabezales = [], partUsages = [], parts = [] } = state;
  
  // Search state
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCabezalPlaca, setSelectedCabezalPlaca] = useState<string | null>(null);

  // 1. Calculate Physical Usage and Frequency Metrics
  const usagesWithDetails = useMemo(() => {
    return partUsages.map(usage => {
      const matchingPart = parts.find(p => p.id === usage.partId);
      return {
        ...usage,
        category: matchingPart?.category || "Suministros",
        unit: matchingPart?.unit || "Unidades"
      };
    });
  }, [partUsages, parts]);

  // Cabezal aggregations (units of parts and maintenance frequency)
  const consumptionByCabezal = useMemo(() => {
    const metrics: Record<string, {
      placa: string;
      brand: string;
      model: string;
      driver: string;
      totalUnits: number;
      maintenanceEvents: number;
      partFrequencies: Record<string, number>;
      mostUsedPartName: string;
    }> = {};

    // Initialize all registered cabezales with zero consumption
    cabezales.forEach(cab => {
      metrics[cab.placa.toUpperCase()] = {
        placa: cab.placa,
        brand: cab.brand,
        model: cab.model,
        driver: cab.driver,
        totalUnits: 0,
        maintenanceEvents: 0,
        partFrequencies: {},
        mostUsedPartName: "Ninguno"
      };
    });

    // Aggregate counts and calculate most used part per truck
    usagesWithDetails.forEach(usage => {
      const plate = (usage.placaCabezal || "").toUpperCase().trim();
      
      // Auto-create registry for historical or bodega entries not in the active fleet list
      if (!metrics[plate]) {
        metrics[plate] = {
          placa: plate || "Otras Salidas",
          brand: "Despacho General",
          model: "Mantenimiento",
          driver: usage.driverName || "Mecánico",
          totalUnits: 0,
          maintenanceEvents: 0,
          partFrequencies: {},
          mostUsedPartName: "Ninguno"
        };
      }

      metrics[plate].totalUnits += usage.quantity;
      metrics[plate].maintenanceEvents += 1;
      
      const partName = usage.partName;
      metrics[plate].partFrequencies[partName] = (metrics[plate].partFrequencies[partName] || 0) + usage.quantity;
    });

    // Determine the most used part name for each truck
    Object.values(metrics).forEach(m => {
      let maxQty = 0;
      let topPart = "Ninguno";
      Object.entries(m.partFrequencies).forEach(([name, qty]) => {
        if (qty > maxQty) {
          maxQty = qty;
          topPart = `${name} (${qty} u.)`;
        }
      });
      m.mostUsedPartName = topPart;
    });

    return Object.values(metrics).sort((a, b) => b.totalUnits - a.totalUnits);
  }, [cabezales, usagesWithDetails]);

  // Overall grand metrics
  const grandTotalUnits = useMemo(() => {
    return usagesWithDetails.reduce((sum, u) => sum + u.quantity, 0);
  }, [usagesWithDetails]);

  const totalMaintenanceEvents = usagesWithDetails.length;

  // Calculate top used individual parts overall
  const mostUsedPartsOverall = useMemo(() => {
    const freq: Record<string, { name: string; sku: string; category: string; count: number }> = {};
    usagesWithDetails.forEach(u => {
      if (!freq[u.partId]) {
        freq[u.partId] = { name: u.partName, sku: u.sku, category: u.category, count: 0 };
      }
      freq[u.partId].count += u.quantity;
    });
    return Object.values(freq).sort((a, b) => b.count - a.count);
  }, [usagesWithDetails]);

  // Count by category
  const consumptionByCategory = useMemo(() => {
    const cats: Record<string, number> = {};
    usagesWithDetails.forEach(u => {
      cats[u.category] = (cats[u.category] || 0) + u.quantity;
    });
    return Object.entries(cats)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
  }, [usagesWithDetails]);

  // Filtered list for display
  const filteredConsumptionByCabezal = consumptionByCabezal.filter(item => {
    return (
      item.placa.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.brand.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.driver.toLowerCase().includes(searchTerm.toLowerCase())
    );
  });

  // KPI metadata
  const stats = useMemo(() => {
    const topTruck = consumptionByCabezal.length > 0 ? consumptionByCabezal[0] : null;
    const topPartOverall = mostUsedPartsOverall.length > 0 ? mostUsedPartsOverall[0] : null;
    const topCategoryOverall = consumptionByCategory.length > 0 ? consumptionByCategory[0] : null;
    
    const activeTrucksCount = consumptionByCabezal.filter(c => c.totalUnits > 0).length;
    const avgUnitsPerTruck = activeTrucksCount > 0 ? (grandTotalUnits / activeTrucksCount) : 0;

    return {
      topSpenderPlaca: topTruck && topTruck.totalUnits > 0 ? topTruck.placa : "Ninguno",
      topSpenderUnits: topTruck ? topTruck.totalUnits : 0,
      topPartName: topPartOverall ? `${topPartOverall.name}` : "Ninguno",
      topPartQty: topPartOverall ? topPartOverall.count : 0,
      topPartSku: topPartOverall ? topPartOverall.sku : "",
      topCategoryName: topCategoryOverall ? topCategoryOverall.name : "N/A",
      topCategoryQty: topCategoryOverall ? topCategoryOverall.value : 0,
      avgUnitsPerTruck
    };
  }, [consumptionByCabezal, mostUsedPartsOverall, consumptionByCategory, grandTotalUnits]);

  // Recharts Chart datasets
  const truckChartDataset = useMemo(() => {
    return consumptionByCabezal
      .slice(0, 10) // top 10 Spenders of parts
      .map(item => ({
        Placa: item.placa,
        "Unidades Consumidas": item.totalUnits,
        "Veces en Taller": item.maintenanceEvents
      }));
  }, [consumptionByCabezal]);

  const categoryChartDataset = useMemo(() => {
    return consumptionByCategory.map(item => ({
      name: item.name,
      value: item.value
    }));
  }, [consumptionByCategory]);

  const selectedCabezalUsages = useMemo(() => {
    if (!selectedCabezalPlaca) return [];
    return usagesWithDetails.filter(u => u.placaCabezal.toUpperCase() === selectedCabezalPlaca.toUpperCase());
  }, [selectedCabezalPlaca, usagesWithDetails]);

  // Export CSV WITHOUT prices - only quantities, frequency, parts and drivers
  const handleExportCSV = () => {
    const headers = "Placa,Marca,Modelo,Mecánico_o_Chofer,Total_Repuestos_Instalados,Eventos_de_Mantenimiento,Repuesto_Mas_Frecuente\n";
    const rows = consumptionByCabezal.map(c => 
      `"${c.placa}","${c.brand}","${c.model}","${c.driver}",${c.totalUnits},${c.maintenanceEvents},"${c.mostUsedPartName.replace(/"/g, '""')}"`
    ).join("\n");
    
    const blob = new Blob([headers + rows], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.setAttribute("download", `Reporte_Trancito_Rotacion_Repuestos_Transfismor_${new Date().toISOString().split("T")[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Page Header */}
      <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-xs flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-slate-800 font-display flex items-center gap-2">
            <Activity className="text-indigo-600 w-5.5 h-5.5" />
            Control de Consumo e Historial de Desgaste de Flota
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Análisis de rotación física, piezas instaladas y frecuencia de cambio por placa de tractor/cabezal (Sin Valores Monetarios)
          </p>
        </div>
        <div className="flex gap-2.5">
          <button
            onClick={handleExportCSV}
            className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl text-xs flex items-center gap-2 transition cursor-pointer shadow-xs"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Exportar Rotación de Bodega</span>
          </button>
        </div>
      </div>

      {/* non-monetary KPI Overviews grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {/* KPI 1: Total Units Dispatched */}
        <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex items-start justify-between">
          <div className="space-y-2">
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Total Repuestos Despachados</p>
            <h3 className="text-2xl font-bold text-slate-800 font-display">
              {grandTotalUnits} <span className="text-xs text-slate-400 font-sans font-normal">piezas</span>
            </h3>
            <span className="text-[10px] px-2 py-0.5 rounded-full font-bold inline-flex bg-indigo-50 text-indigo-600">
              {totalMaintenanceEvents} órdenes o tareas de egreso
            </span>
          </div>
          <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl">
            <Hash className="w-5.5 h-5.5" />
          </div>
        </div>

        {/* KPI 2: Highest Consuming Cabezal */}
        <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex items-start justify-between">
          <div className="space-y-2">
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Cabezal de Mayor Consumo</p>
            <h3 className="text-xl font-bold text-slate-800 font-display truncate max-w-[160px]">
              {stats.topSpenderPlaca}
            </h3>
            <span className="text-[10px] text-slate-500 font-medium block">
              Instaladas: <strong className="text-indigo-600 font-mono font-bold">{stats.topSpenderUnits} unidades</strong>
            </span>
          </div>
          <div className="p-3 bg-indigo-50 text-slate-600 rounded-xl">
            <Truck className="w-5.5 h-5.5" />
          </div>
        </div>

        {/* KPI 3: Average installation per cabezal */}
        <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex items-start justify-between">
          <div className="space-y-2">
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Promedio de Cambio / Camión</p>
            <h3 className="text-2xl font-semibold text-slate-800 font-display">
              {stats.avgUnitsPerTruck.toFixed(1)} <span className="text-xs text-slate-400 font-sans font-normal">piezas</span>
            </h3>
            <span className="text-[10px] text-slate-400">Entre vehículos con tareas</span>
          </div>
          <div className="p-3 bg-purple-50 text-purple-600 rounded-xl">
            <TrendingUp className="w-5.5 h-5.5" />
          </div>
        </div>

        {/* KPI 4: Top product used overall */}
        <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex items-start justify-between">
          <div className="space-y-2">
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Repuesto de Mayor Rotación</p>
            <h3 className="text-[13px] font-extrabold text-slate-800 leading-tight truncate max-w-[165px]" title={stats.topPartName}>
              {stats.topPartName}
            </h3>
            <span className="text-[10px] text-slate-400 tracking-tight">
              Egresadas: <strong className="text-teal-600">{stats.topPartQty} unidades</strong>
            </span>
          </div>
          <div className="p-3 bg-teal-50 text-teal-600 rounded-xl">
            <Award className="w-5.5 h-5.5" />
          </div>
        </div>
      </div>

      {/* Charts & Graphs Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left: Cabezales bar chart of physical quantity */}
        <div className="lg:col-span-2 bg-white p-5 rounded-3xl border border-slate-100 shadow-sm space-y-4">
          <div>
            <h3 className="font-bold text-slate-800 text-sm font-display">
              Unidades de Repuesto Instaladas por Cabezal (Top 10 Vehículos)
            </h3>
            <p className="text-[11px] text-slate-400">Total acumulado de repuestos físicos despachados al chofer/mecánico</p>
          </div>

          <div className="h-68 w-full">
            {truckChartDataset.reduce((sum, d) => sum + d["Unidades Consumidas"], 0) > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={truckChartDataset}
                  margin={{ top: 10, right: 10, left: -25, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis 
                    dataKey="Placa" 
                    tick={{ fill: '#64748b', fontSize: 10, fontWeight: 600 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis 
                    tick={{ fill: '#64748b', fontSize: 10 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{ background: '#0f172a', border: 'none', borderRadius: '12px', color: '#fff' }}
                    labelStyle={{ fontWeight: 'bold', color: '#38bdf8', fontSize: '11px' }}
                    itemStyle={{ color: '#fff', fontSize: '11px' }}
                    formatter={(value: any, name: string) => [`${value} unidades`, name]}
                  />
                  <Bar dataKey="Unidades Consumidas" radius={[6, 6, 0, 0]} maxBarSize={45}>
                    {truckChartDataset.map((entry, index) => {
                      const colors = ['#6366f1', '#4f46e5', '#3b82f6', '#06b6d4', '#0d9488', '#2dd4bf'];
                      return <Cell key={`cell-${index}`} fill={colors[index % colors.length]} />;
                    })}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-slate-400 font-light border-2 border-dashed border-slate-100 rounded-2xl gap-2">
                <AlertCircle className="w-8 h-8 text-slate-300" />
                <p className="text-xs">No hay egresos cargados para generar estadísticas.</p>
              </div>
            )}
          </div>
        </div>

        {/* Right: Category Wear Allocation */}
        <div className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm space-y-4 flex flex-col justify-between">
          <div>
            <h3 className="font-bold text-slate-800 text-sm font-display">
              Rotación por Categoría de Repuestos
            </h3>
            <p className="text-[11px] text-slate-400">Suministro de partes clasificado por frecuencia física de consumo</p>
          </div>

          <div className="space-y-3.5 my-3 flex-1 overflow-y-auto max-h-56 pr-1">
            {consumptionByCategory.length > 0 ? (
              consumptionByCategory.map((cat, idx) => {
                const percent = grandTotalUnits > 0 ? ((cat.value / grandTotalUnits) * 100) : 0;
                // Assign high contrast beautiful clean color steps
                const colors = ["bg-indigo-600", "bg-sky-500", "bg-teal-500", "bg-emerald-500", "bg-yellow-500", "bg-slate-400"];
                const colorClass = colors[idx % colors.length];

                return (
                  <div key={cat.name} className="space-y-1">
                    <div className="flex justify-between items-center text-xs">
                      <span className="font-bold text-slate-700">{cat.name}</span>
                      <span className="font-semibold text-slate-500 font-mono">
                        {cat.value} u. <span className="text-[10px] text-slate-400">({percent.toFixed(1)}%)</span>
                      </span>
                    </div>
                    <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                      <div 
                        className={`h-full rounded-full ${colorClass}`} 
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="text-center py-10 text-xs text-slate-400">
                Ninguna categoría registrada.
              </div>
            )}
          </div>

          <div className="bg-slate-50 p-3 rounded-2xl border border-slate-100">
            <p className="text-[10px] text-slate-500 leading-snug">
              ℹ️ <strong>Mantenimiento Predictivo:</strong> Las categorías "Llantas" y "Filtros" representan históricamente la mayor parte del flujo continuo en camiones de carga Transfismor.
            </p>
          </div>
        </div>

      </div>

      {/* Main Table and Details Split */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left 2 Cols: Tables of Cabezal physical wear details */}
        <div className="lg:col-span-2 bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="p-5 border-b border-indigo-50 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/50">
            <div>
              <h3 className="font-bold text-slate-800 text-sm font-display">Tasa de Consumo de la Flota Activa</h3>
              <p className="text-[11px] text-slate-400">Cantidad física total de repuestos y pieza más consumida por placa</p>
            </div>
            <div className="relative w-full sm:w-60">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                placeholder="Filtrar por placa o chofer..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-4 py-1.5 border border-slate-200 rounded-xl text-xs bg-white text-slate-800 focus:outline-indigo-550"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-indigo-50 text-[10px] font-bold text-slate-400 tracking-wider bg-slate-50/30">
                  <th className="py-3.5 px-5">CABEZAL / DETALLES</th>
                  <th className="py-3.5 px-4 text-center">Tareas de Reparación</th>
                  <th className="py-3.5 px-4 text-center">Unidades Usadas</th>
                  <th className="py-3.5 px-4 text-right">Repuesto más Frecuente</th>
                  <th className="py-3.5 px-5 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredConsumptionByCabezal.length > 0 ? (
                  filteredConsumptionByCabezal.map(cab => {
                    const hasUnits = cab.totalUnits > 0;
                    return (
                      <tr 
                        key={cab.placa} 
                        className={`hover:bg-slate-50/50 transition cursor-pointer ${
                          selectedCabezalPlaca === cab.placa ? "bg-indigo-50/40" : ""
                        }`}
                        onClick={() => setSelectedCabezalPlaca(cab.placa)}
                      >
                        <td className="py-4 px-5">
                          <div className="flex items-center gap-3">
                            <span className="p-2 bg-indigo-50 text-indigo-600 rounded-xl font-bold font-mono tracking-tight text-[11px] border border-indigo-100 shrink-0">
                              {cab.placa}
                            </span>
                            <div>
                              <p className="font-bold text-slate-800 text-xs leading-none">{cab.brand} {cab.model}</p>
                              <p className="text-slate-400 text-[9px] mt-1">Conductor: <strong className="text-slate-500">{cab.driver}</strong></p>
                            </div>
                          </div>
                        </td>
                        <td className="py-4 px-4 text-center font-bold text-slate-700 font-mono">
                          {cab.maintenanceEvents}
                        </td>
                        <td className="py-4 px-4 text-center font-extrabold font-mono text-sm">
                          {hasUnits ? (
                            <span className="text-indigo-600">{cab.totalUnits} u.</span>
                          ) : (
                            <span className="text-slate-400 font-normal">0 u.</span>
                          )}
                        </td>
                        <td className="py-4 px-4 text-right font-medium text-slate-600">
                          {cab.mostUsedPartName}
                        </td>
                        <td className="py-4 px-5 text-right" onClick={(e) => e.stopPropagation()}>
                          <button
                            onClick={() => setSelectedCabezalPlaca(cab.placa)}
                            className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-lg text-[10px] inline-flex items-center gap-0.5 cursor-pointer transition"
                          >
                            <span>Ver Usos</span>
                            <ChevronRight className="w-3 h-3" />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={5} className="py-12 text-center text-slate-400 bg-white">
                      No se registraron vehículos que coincidan con la búsqueda.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right 1 Col: Dispatch card log for selected cabezal */}
        <div className="space-y-6">
          
          {selectedCabezalPlaca ? (
            <div className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm space-y-4 animate-slideIn">
              <div className="flex items-center justify-between border-b border-indigo-50 pb-3">
                <div>
                  <h3 className="font-bold text-slate-800 text-sm font-display flex items-center gap-2">
                    <FileCheck2 className="text-indigo-600 w-4.5 h-4.5" />
                    Historial de Desgaste: {selectedCabezalPlaca}
                  </h3>
                  <p className="text-[10px] text-slate-400">Desglose físico de percha por camión</p>
                </div>
                <button 
                  onClick={() => setSelectedCabezalPlaca(null)}
                  className="text-xs text-slate-400 hover:text-slate-600 font-bold"
                >
                  Cerrar
                </button>
              </div>

              {/* Head stats summaries for selected vehicle */}
              {(() => {
                const summary = consumptionByCabezal.find(c => c.placa.toUpperCase() === selectedCabezalPlaca.toUpperCase());
                return (
                  <div className="grid grid-cols-2 gap-2 text-center bg-slate-50 p-2.5 rounded-2xl">
                    <div className="border-r border-slate-200">
                      <p className="text-[9px] text-slate-400 uppercase tracking-wider font-extrabold">Repuestos Instalados</p>
                      <p className="text-sm font-extrabold text-indigo-750 text-indigo-600 font-mono mt-0.5">
                        {summary?.totalUnits || 0} piezas
                      </p>
                    </div>
                    <div>
                      <p className="text-[9px] text-slate-400 uppercase tracking-wider font-extrabold">Visitas a Taller</p>
                      <p className="text-sm font-extrabold text-slate-800 font-mono mt-0.5">
                        {summary?.maintenanceEvents || 0} veces
                      </p>
                    </div>
                  </div>
                );
              })()}

              <div className="space-y-2.5 max-h-[460px] overflow-y-auto pr-1">
                {selectedCabezalUsages.length > 0 ? (
                  selectedCabezalUsages.map((usage) => (
                    <div 
                      key={usage.id} 
                      className="p-3 border border-slate-100 rounded-xl bg-slate-50/70 hover:bg-slate-55 transition space-y-1.5"
                    >
                      <div className="flex items-start justify-between gap-1.5">
                        <div className="space-y-0.5">
                          <p className="font-bold text-slate-800 text-xs leading-snug">{usage.partName}</p>
                          <p className="text-[9.5px] text-slate-400 font-mono">SKU: {usage.sku} | Cat: {usage.category}</p>
                        </div>
                        <span className="text-[10px] font-bold text-slate-800 font-mono bg-white px-1.5 py-0.5 rounded border border-slate-200 shrink-0">
                          {usage.quantity} {usage.unit}
                        </span>
                      </div>

                      <div className="flex items-center justify-between border-t border-slate-100 pt-2 text-[9.5px] text-slate-500">
                        <span className="flex items-center gap-1 font-mono">
                          <Calendar className="w-3 h-3 text-slate-400" />
                          {usage.date}
                        </span>
                        <span className="truncate max-w-[130px]" title={usage.driverName}>Mec: <strong>{usage.driverName}</strong></span>
                      </div>

                      {usage.odometer > 0 && (
                        <div className="bg-white px-2 py-0.5 rounded text-[9px] font-mono text-indigo-600 border border-indigo-50/50 inline-block font-bold">
                          Kilometraje: {usage.odometer.toLocaleString()} km
                        </div>
                      )}
                    </div>
                  ))
                ) : (
                  <div className="py-12 text-center text-slate-400 text-xs border border-dashed border-slate-200 rounded-2xl animate-pulse">
                    No se registran egresos de bodega instalados en este cabezal aún.
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm text-center py-20 space-y-4">
              <div className="w-12 h-12 bg-indigo-50 text-indigo-500 rounded-full flex items-center justify-center mx-auto">
                <Wrench className="w-5.5 h-5.5 animate-bounce text-indigo-600" />
              </div>
              <div>
                <h4 className="font-bold text-slate-800 text-sm">Seleccione un Cabezal</h4>
                <p className="text-xs text-slate-400 mt-1.5 max-w-[200px] mx-auto leading-relaxed">
                  Haga clic en un cabezal de la tabla para ver el registro detallado de las partes que se le instalaron y su fecha de instalación.
                </p>
              </div>
            </div>
          )}

          {/* Quick Informational Box */}
          <div className="bg-indigo-950 text-white p-5 rounded-3xl space-y-3 shadow-md relative overflow-hidden">
            <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-300">
              Rotación del Inventario Pesado
            </h4>
            <p className="text-[11px] text-indigo-150 leading-relaxed font-light">
              Este reporte mapea la vida útil física de los consumibles del transporte pesado. Monitorear qué piezas se usan más frecuentemente facilita adelantarse a las compras de bodega y previene paros de camiones en ruta por desgaste de frenos o filtros saturados.
            </p>
          </div>

        </div>

      </div>
    </div>
  );
}
