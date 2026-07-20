import React, { useState } from "react";
import { 
  ArrowDownRight, 
  ArrowUpRight, 
  Database, 
  Search, 
  Truck, 
  Calendar, 
  User, 
  Plus, 
  CheckCircle2, 
  AlertTriangle, 
  Filter, 
  Tag, 
  Archive, 
  MapPin,
  Lock,
  DollarSign
} from "lucide-react";
import { DatabaseState, PartItem, PartUsageEvent, PartRestockEvent, UserAccount } from "../types";

interface MovementsLogProps {
  state: DatabaseState;
  currentUser: UserAccount;
  onRestockPart: (partId: string, quantity: number, userFullName: string, origenEntrada: string) => Promise<void>;
}

export default function MovementsLog({ state, currentUser, onRestockPart }: MovementsLogProps) {
  const [activeSubTab, setActiveSubTab] = useState<"stock" | "entradas" | "salidas">("stock");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [selectedDateFilter, setSelectedDateFilter] = useState<string>("");
  const [selectedPlacaFilter, setSelectedPlacaFilter] = useState<string>("All");
  
  // Estado del modal de entrada de stock
  const [showRestockModal, setShowRestockModal] = useState<boolean>(false);
  const [selectedPartId, setSelectedPartId] = useState<string>("");
  const [restockQty, setRestockQty] = useState<number>(1);
  const [origenEntrada, setOrigenEntrada] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Verificación de rol de consulta
  const isReadOnly = currentUser.role === "Consulta";

  // Categorías disponibles
  const categories = ["All", "Llantas", "Motor", "Frenos", "Filtros", "Lubricantes", "Sistema Eléctrico", "Carrocería", "Suministros"];

  // Filtro de repuestos en stock general
  const filteredParts = state.parts.filter(part => {
    const matchesSearch = 
      part.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
      part.sku.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === "All" || part.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  // Filtro de entradas
  const filteredRestocks = (state.partRestocks || []).filter(item => {
    const part = state.parts.find(p => p.id === item.partId);
    const pName = part ? part.name : item.partName || "";
    const pSku = part ? part.sku : item.sku || "";
    
    const matchesSearch = 
      pName.toLowerCase().includes(searchQuery.toLowerCase()) || 
      pSku.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (item.origenEntrada || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
      (item.userFullName || "").toLowerCase().includes(searchQuery.toLowerCase());
      
    const matchesDate = !selectedDateFilter || item.date.includes(selectedDateFilter);
    return matchesSearch && matchesDate;
  });

  // Filtro de salidas
  const filteredUsages = (state.partUsages || []).filter(item => {
    const part = state.parts.find(p => p.id === item.partId);
    const pName = part ? part.name : item.partName || "";
    const pSku = part ? part.sku : item.sku || "";
    
    const matchesSearch = 
      pName.toLowerCase().includes(searchQuery.toLowerCase()) || 
      pSku.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.driverName.toLowerCase().includes(searchQuery.toLowerCase());
      
    const matchesDate = !selectedDateFilter || item.date.includes(selectedDateFilter);
    const matchesPlaca = selectedPlacaFilter === "All" || item.placaCabezal === selectedPlacaFilter;
    
    return matchesSearch && matchesDate && matchesPlaca;
  });

  const handleOpenRestock = (partId: string) => {
    if (isReadOnly) return;
    setSelectedPartId(partId);
    setRestockQty(5);
    setOrigenEntrada("");
    setShowRestockModal(true);
  };

  const handleRestockSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isReadOnly) return;
    if (!selectedPartId || restockQty <= 0) return;

    setIsSubmitting(true);
    try {
      await onRestockPart(selectedPartId, Number(restockQty), currentUser.fullName, origenEntrada || "Ingreso manual de bodega");
      setShowRestockModal(false);
      setSelectedPartId("");
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6" id="movements-log-tab">
      
      {/* Header section with User Role Indicator */}
      <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-1 px-2.5 rounded-md text-[10px] font-extrabold bg-indigo-50 text-indigo-750 uppercase tracking-widest">
              NORMAS IEEE 830 - CONTROL DE INTEGRIDAD
            </span>
            {isReadOnly ? (
              <span className="inline-flex items-center gap-1 bg-amber-55 text-amber-700 text-[10px] font-bold px-2 py-0.5 rounded-md border border-amber-200">
                <Lock className="w-3 h-3" /> Solo Consulta (Lectura)
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-700 text-[10px] font-bold px-2 py-0.5 rounded-md">
                <CheckCircle2 className="w-3 h-3" /> Modo Registro Activo ({currentUser.role})
              </span>
            )}
          </div>
          <h2 className="text-xl font-bold text-slate-800 font-display mt-1">Control Transaccional de Inventarios</h2>
          <p className="text-xs text-slate-400">
            Historial centralizado de ingresos de mercadería, egresos de componentes con placa de cabezal asignada y balance del stock general.
          </p>
        </div>
      </div>

      {/* Main filter, search and inner tab header */}
      <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 border-b border-slate-100 pb-4">
          {/* Inner Sub-navigation tabs */}
          <div className="flex bg-slate-50 p-1 rounded-xl w-fit border border-slate-100 shrink-0">
            <button
              onClick={() => {
                setActiveSubTab("stock");
                setSearchQuery("");
              }}
              className={`px-4 py-2 text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 cursor-pointer ${
                activeSubTab === "stock"
                  ? "bg-white text-indigo-650 shadow-xs ring-1 ring-black/5"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              <Database className="w-3.5 h-3.5" />
              Todo el Stock en General
            </button>
            <button
              onClick={() => {
                setActiveSubTab("entradas");
                setSearchQuery("");
              }}
              className={`px-4 py-2 text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 cursor-pointer ${
                activeSubTab === "entradas"
                  ? "bg-white text-emerald-650 shadow-xs ring-1 ring-black/5"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              <ArrowUpRight className="w-3.5 h-3.5" />
              Entradas (Ingresos)
            </button>
            <button
              onClick={() => {
                setActiveSubTab("salidas");
                setSearchQuery("");
              }}
              className={`px-4 py-2 text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 cursor-pointer ${
                activeSubTab === "salidas"
                  ? "bg-white text-red-650 shadow-xs ring-1 ring-black/5"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              <ArrowDownRight className="w-3.5 h-3.5" />
              Salidas (por Placa Cabezal)
            </button>
          </div>

          {/* Quick Stats Banner inside */}
          <div className="flex items-center gap-4 text-xs font-medium text-slate-500 self-end lg:self-auto">
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-indigo-500" />
              Modelos: <strong className="text-slate-800">{state.parts.length}</strong>
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              Entradas registradas: <strong className="text-slate-800">{(state.partRestocks || []).length}</strong>
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-red-500" />
              Salidas despachadas: <strong className="text-slate-800">{(state.partUsages || []).length}</strong>
            </span>
          </div>
        </div>

        {/* Filters Controls Row */}
        <div className="flex flex-col md:flex-row gap-3">
          {/* Real-time search bar */}
          <div className="relative flex-1">
            <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
              <Search className="w-4 h-4" />
            </span>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                activeSubTab === "stock" 
                  ? "Buscar repuestos por nombre o SKU..." 
                  : activeSubTab === "entradas" 
                  ? "Buscar ingresos por repuesto o proveedor..."
                  : "Buscar salidas por repuesto o chofer/mecánico..."
              }
              className="w-full pl-9 pr-4 py-2 border border-slate-150 text-xs text-slate-750 rounded-xl bg-slate-50 placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:bg-white"
            />
          </div>

          <div className="flex flex-wrap md:flex-nowrap gap-3 items-center">
            {/* Filter by Date */}
            {(activeSubTab === "entradas" || activeSubTab === "salidas") && (
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] text-slate-400 font-bold uppercase shrink-0">Filtrar Fecha:</span>
                <input
                  type="date"
                  value={selectedDateFilter}
                  onChange={(e) => setSelectedDateFilter(e.target.value)}
                  className="px-2.5 py-1.5 border border-slate-150 text-xs text-slate-700 bg-slate-50 rounded-xl focus:outline-none focus:bg-white focus:ring-1 focus:ring-indigo-500 shrink-0"
                />
                {selectedDateFilter && (
                  <button 
                    onClick={() => setSelectedDateFilter("")}
                    className="text-xs text-red-500 hover:text-red-700 font-medium shrink-0 bg-red-50 px-2 py-0.5 rounded-md"
                    title="Limpiar fecha"
                  >
                    Borrar
                  </button>
                )}
              </div>
            )}

            {/* Filter by Plate (only for salidas) */}
            {activeSubTab === "salidas" && (
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] text-slate-400 font-bold uppercase shrink-0">Filtrar Placa:</span>
                <select
                  value={selectedPlacaFilter}
                  onChange={(e) => setSelectedPlacaFilter(e.target.value)}
                  className="px-2.5 py-1.5 border border-slate-150 text-xs text-slate-700 bg-slate-50 rounded-xl focus:outline-none focus:bg-white focus:ring-1 focus:ring-indigo-500 shrink-0 max-w-[150px]"
                >
                  <option value="All">Todas las Placas</option>
                  {Array.from(new Set((state.partUsages || []).map(u => u.placaCabezal))).filter(Boolean).map(placa => (
                    <option key={placa} value={placa}>{placa}</option>
                  ))}
                  <option value="BODEGA-GENERAL">BODEGA-GENERAL</option>
                </select>
              </div>
            )}
          </div>

          {/* Catalog category selector - only shown on Total Stock Tab */}
          {activeSubTab === "stock" && (
            <div className="flex items-center gap-1.5 whitespace-nowrap overflow-x-auto pb-1 md:pb-0 scrollbar-none">
              <Filter className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <div className="flex gap-1.5">
                {categories.map(cat => (
                  <button
                    key={cat}
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-2.5 py-1 text-[10px] font-bold rounded-lg transition shrink-0 cursor-pointer ${
                      selectedCategory === cat
                        ? "bg-indigo-600 text-white"
                        : "bg-slate-50 text-slate-600 hover:bg-slate-100"
                    }`}
                  >
                    {cat === "All" ? "Ver Todo" : cat}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* RENDER DYNAMIC TAB VIEWS */}
      
      {/* 1. STOCK GENERAL TAB */}
      {activeSubTab === "stock" && (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 text-slate-400 uppercase font-bold text-[9px] tracking-wider border-b border-slate-100">
                  <th className="py-3.5 px-5">Repuesto / SKU</th>
                  <th className="py-3.5 px-4">Categoría</th>
                  <th className="py-3.5 px-4 text-center">Estado del Stock</th>
                  {!isReadOnly && <th className="py-3.5 px-5 text-center">Acciones</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
                {filteredParts.length === 0 ? (
                  <tr>
                    <td colSpan={isReadOnly ? 3 : 4} className="py-12 text-center text-slate-400 space-y-1 bg-slate-50/50">
                      <Archive className="w-8 h-8 text-slate-300 mx-auto" />
                      <p className="font-semibold">No se encontraron repuestos en bodega</p>
                      <p className="text-[10px]">Pruebe a cambiar el filtro de categoría o texto</p>
                    </td>
                  </tr>
                ) : (
                  filteredParts.map(part => {
                    const isUnderMin = part.stock <= part.minStock;
                    const isOut = part.stock === 0;
                    return (
                      <tr key={part.id} className="hover:bg-slate-55/40 transition">
                        {/* Repuesto */}
                        <td className="py-4 px-5">
                          <div className="font-bold text-slate-800">{part.name}</div>
                          <div className="text-[10px] text-slate-400 flex items-center gap-1.5 font-mono mt-0.5">
                            <Tag className="w-3 h-3 text-slate-350" />
                            SKU: {part.sku}
                          </div>
                        </td>
                        
                        {/* Category */}
                        <td className="py-4 px-4">
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-650">
                            {part.category}
                          </span>
                        </td>

                        {/* Stock Level status alert */}
                        <td className="py-4 px-4 text-center">
                          <div className="inline-flex flex-col items-center">
                            <span className={`text-xs font-bold px-3 py-0.5 rounded-full ${
                              isOut 
                                ? "bg-red-50 text-red-650" 
                                : isUnderMin 
                                ? "bg-amber-50 text-amber-600" 
                                : "bg-emerald-50 text-emerald-600"
                            }`}>
                              {part.stock} {part.unit || "uds."}
                            </span>
                            <span className="text-[9px] text-slate-400 mt-1">
                              Mínimo: {part.minStock} {part.unit || "uds."}
                            </span>
                          </div>
                        </td>

                        {/* Actions for restocking directly */}
                        {!isReadOnly && (
                          <td className="py-4 px-5 text-center">
                            <button
                              onClick={() => handleOpenRestock(part.id)}
                              className="px-2.5 py-1 text-[10px] font-extrabold bg-indigo-50 hover:bg-indigo-120 hover:text-indigo-850 text-indigo-755 rounded-lg border border-indigo-150 transition cursor-pointer flex items-center gap-1 mx-auto"
                            >
                              <Plus className="w-3 h-3" />
                              Reabastecer
                            </button>
                          </td>
                        )}
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 2. ENTRADAS (INGRESOS) HISTORIAL TAB */}
      {activeSubTab === "entradas" && (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="bg-slate-50/55 p-4 border-b border-slate-100 flex justify-between items-center">
            <span className="text-xs font-bold text-indigo-950">Historial de Entradas de Stock</span>
            <p className="text-[10px] text-slate-400">Total de eventos: {(state.partRestocks || []).length}</p>
          </div>
          
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 text-slate-400 uppercase font-bold text-[9px] tracking-wider border-b border-slate-100">
                  <th className="py-3.5 px-5">Fecha</th>
                  <th className="py-3.5 px-4">Articulo y SKU</th>
                  <th className="py-3.5 px-4 text-center">Cantidad Ingresada</th>
                  <th className="py-3.5 px-4">Origen de Entrada</th>
                  <th className="py-3.5 px-5">Operador que Registra</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
                {filteredRestocks.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-12 text-center text-slate-400 space-y-1 bg-slate-50/50">
                      <ArrowUpRight className="w-8 h-8 text-emerald-400 mx-auto" />
                      <p className="font-semibold">No se encontraron registros de entradas</p>
                      <p className="text-[10px]">Introduzca un término de búsqueda alternativo</p>
                    </td>
                  </tr>
                ) : (
                  filteredRestocks.map(item => {
                    const partDetail = state.parts.find(p => p.id === item.partId);
                    return (
                      <tr key={item.id} className="hover:bg-slate-55/40 transition">
                        {/* Fecha */}
                        <td className="py-4 px-5 font-mono text-slate-500">
                          <span className="flex items-center gap-1.5">
                            <Calendar className="w-3.5 h-3.5 text-slate-400" />
                            {item.date}
                          </span>
                        </td>

                        {/* Articulo */}
                        <td className="py-4 px-4">
                          <span className="font-bold text-slate-800">{item.partName || partDetail?.name}</span>
                          <span className="block text-[10px] text-slate-400 font-mono">SKU: {item.sku || partDetail?.sku}</span>
                        </td>

                        {/* Cantidad */}
                        <td className="py-4 px-4 text-center font-bold">
                          <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-700 font-extrabold px-2.5 py-0.5 rounded-full text-xs">
                            +{item.quantity} {partDetail?.unit || "uds."}
                          </span>
                        </td>

                        {/* Origen de entrada */}
                        <td className="py-4 px-4">
                          <span className="font-medium text-slate-700">{item.origenEntrada || "Ingreso manual de bodega"}</span>
                        </td>

                        {/* Operador de Registro */}
                        <td className="py-4 px-5">
                          <span className="flex items-center gap-1.5 text-slate-600 font-medium">
                            <User className="w-3.5 h-3.5 text-indigo-500" />
                            {item.userFullName || "Bodeguero Turno"}
                          </span>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 3. SALIDAS (EGRESOS) TAB CON CABEZAL */}
      {activeSubTab === "salidas" && (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="bg-slate-50/55 p-4 border-b border-slate-100 flex justify-between items-center">
            <span className="text-xs font-bold text-indigo-950">Bitácora Homologada de Salidas y Asignación de Cabezales</span>
            <p className="text-[10px] text-slate-400">Total de egresos: {(state.partUsages || []).length}</p>
          </div>
          
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 text-slate-400 uppercase font-bold text-[9px] tracking-wider border-b border-slate-100">
                  <th className="py-3.5 px-5">Fecha</th>
                  <th className="py-3.5 px-4 col-span-2">Pieza Despachada y SKU</th>
                  <th className="py-3.5 px-4 text-center">Cant.</th>
                  <th className="py-3.5 px-4">Destino (Placa Cabezal)</th>
                  <th className="py-3.5 px-4">Responsable (Mecánico / Chofer)</th>
                  <th className="py-3.5 px-5 text-right">Mantenimiento (KM)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
                {filteredUsages.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-400 space-y-1 bg-slate-50/50">
                      <ArrowDownRight className="w-8 h-8 text-amber-500 mx-auto" />
                      <p className="font-semibold">No se encontraron registros de egresos</p>
                      <p className="text-[10px]">Introduzca un SKU o placa de cabezal (ej. GBA) para filtrar</p>
                    </td>
                  </tr>
                ) : (
                  filteredUsages.map(item => {
                    const partDetail = state.parts.find(p => p.id === item.partId);
                    return (
                      <tr key={item.id} className="hover:bg-slate-55/40 transition">
                        {/* Fecha */}
                        <td className="py-4 px-5 font-mono text-slate-500">
                          <span className="flex items-center gap-1.5">
                            <Calendar className="w-3.5 h-3.5 text-slate-400" />
                            {item.date}
                          </span>
                        </td>

                        {/* Articulo */}
                        <td className="py-4 px-4">
                          <span className="font-bold text-slate-800">{item.partName || partDetail?.name}</span>
                          <span className="block text-[10px] text-slate-400 font-mono">SKU: {item.sku || partDetail?.sku}</span>
                        </td>

                        {/* Cantidad Egreso */}
                        <td className="py-4 px-4 text-center font-bold">
                          <span className="bg-red-50 text-red-650 font-extrabold px-2 py-0.5 rounded-md text-xs">
                            -{item.quantity}
                          </span>
                        </td>

                        {/* Placa Cabezal Destino */}
                        <td className="py-4 px-4">
                          <span className="inline-flex items-center gap-1.5 bg-indigo-50/70 border border-indigo-100 text-indigo-750 font-bold px-2 py-1 rounded-lg">
                            <Truck className="w-3.5 h-3.5 text-indigo-600" />
                            {item.placaCabezal || "BODEGA-GENERAL"}
                          </span>
                        </td>

                        {/* Chofer u Operador */}
                        <td className="py-4 px-4">
                          <span className="flex items-center gap-1.5 text-slate-650 font-medium">
                            <User className="w-3.5 h-3.5 text-slate-400" />
                            {item.driverName}
                          </span>
                        </td>

                        {/* Odometre en instalacion */}
                        <td className="py-4 px-5 text-right font-mono text-slate-500">
                          {item.odometer ? `${item.odometer.toLocaleString()} KM` : "---"}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* RESTOCK DIALOG / MODAL (locked behind query only role) */}
      {showRestockModal && !isReadOnly && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl max-w-md w-full shadow-2xl border border-slate-100 overflow-hidden text-sm">
            <div className="bg-indigo-600 p-5 text-white flex justify-between items-center">
              <div>
                <h3 className="font-bold font-display text-base">Registrar Entrada de Repuesto</h3>
                <p className="text-[11px] text-indigo-100">Registro interno de ingreso de stock</p>
              </div>
              <button 
                onClick={() => setShowRestockModal(false)}
                className="p-1 rounded-full text-indigo-100 hover:text-white"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleRestockSubmit} className="p-6 space-y-4">
              {/* Part Selected Indicator */}
              <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-100">
                <span className="text-[10px] text-slate-400 font-mono block">REF. CODIGO SELECCIONADO</span>
                <span className="font-bold text-slate-800 text-xs block mt-0.5">
                  {state.parts.find(p => p.id === selectedPartId)?.name}
                </span>
                <span className="text-[11px] text-slate-500 font-medium">
                  SKU: {state.parts.find(p => p.id === selectedPartId)?.sku} • Stock Actual: {state.parts.find(p => p.id === selectedPartId)?.stock}
                </span>
              </div>

              {/* Quantity input */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Cantidad a Ingresar
                </label>
                <input
                  type="number"
                  min="1"
                  required
                  value={restockQty}
                  onChange={(e) => setRestockQty(Number(e.target.value))}
                  className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-xs bg-slate-50 focus:bg-white focus:outline-none focus:ring-1 focus:ring-indigo-600"
                />
              </div>

              {/* Origen de entrada */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Origen del Ingreso
                </label>
                <select
                  value={origenEntrada}
                  onChange={(e) => setOrigenEntrada(e.target.value)}
                  className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-xs bg-slate-50 focus:bg-white focus:outline-none focus:ring-1 focus:ring-indigo-600"
                >
                  <option value="">-- Seleccionar origen --</option>
                  <option value="Ingreso manual de bodega">Ingreso manual de bodega</option>
                  <option value="Reposición interna">Reposición interna</option>
                  <option value="Inventario inicial">Inventario inicial</option>
                  <option value="Ajuste de stock">Ajuste de stock</option>
                </select>
              </div>

              {/* Action Buttons */}
              <div className="pt-3 flex gap-2 justify-end">
                <button
                  type="button"
                  onClick={() => setShowRestockModal(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-500 hover:bg-slate-55 rounded-xl transition cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2.5 bg-indigo-650 hover:bg-indigo-750 text-white font-bold rounded-xl text-xs transition cursor-pointer flex items-center justify-center gap-1"
                >
                  {isSubmitting ? (
                    <span className="w-4.5 h-4.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <>
                      <span>Registrar Entrada</span>
                      <ArrowUpRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
