import React, { useState } from "react";
import { 
  Package, 
  Search, 
  SlidersHorizontal, 
  Plus, 
  Trash2, 
  Edit, 
  ChevronRight, 
  Truck, 
  Clock, 
  Briefcase, 
  Minimize2, 
  Maximize2,
  AlertCircle
} from "lucide-react";
import { PartItem, Cabezal, PartRestockEvent } from "../types";

const generateAutoSku = (name: string, parts: PartItem[] = [], excludeId: string | null = null): string => {
  if (!name) return "";
  const clean = name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "") // remove accents
    .replace(/[^a-zA-Z0-9\s]/g, " ") // replace non-alphanumeric with space to keep slashes split nicely
    .toUpperCase()
    .trim();

  // Keep words with digits even if short (e.g. "1", "2")
  const words = clean
    .split(/\s+/)
    .filter(w => (w.length > 2 || /\d/.test(w)) && !["DEL", "CON", "PARA", "MAS", "POR", "UNA", "CONTR", "DE", "LA", "EL"].includes(w));

  if (words.length === 0) {
    return clean.slice(0, 8);
  }

  let baseSku = "";
  if (words.length === 1) {
    const single = words[0];
    baseSku = single.length <= 6 ? single : single.slice(0, 6);
  } else {
    baseSku = words.slice(0, 4).map(w => {
      if (/\d/.test(w)) {
        return w; // keep full digits
      }
      return w.slice(0, 3);
    }).join("-");
  }

  // Ensure uniqueness against existing parts
  let finalSku = baseSku;
  let counter = 1;
  while (parts.some(p => p.sku.toUpperCase() === finalSku.toUpperCase() && p.id !== excludeId)) {
    finalSku = `${baseSku}-${counter}`;
    counter++;
  }

  return finalSku;
};

interface PartsInventoryProps {
  parts: PartItem[];
  cabezales: Cabezal[];
  partRestocks?: PartRestockEvent[];
  currentUserRole?: string;
  onAddPart: (part: Omit<PartItem, "id">) => void;
  onUpdatePart: (part: PartItem) => void;
  onDeletePart: (partId: string) => void;
  onUsePart: (partId: string, quantity: number, vehicleId: string, driverName: string, odometer?: number) => void;
  onRestockPart: (partId: string, quantity: number) => void;
}

export default function PartsInventory({ 
  parts, 
  cabezales = [],
  partRestocks = [],
  currentUserRole,
  onAddPart, 
  onUpdatePart, 
  onDeletePart, 
  onUsePart, 
  onRestockPart 
}: PartsInventoryProps) {
  const normalizedRole = (currentUserRole || "").toLowerCase();
  const isAdmin = normalizedRole.includes("administrador");
  const isJefeBodega = normalizedRole.includes("jefe de bodega") || normalizedRole.includes("jefe de taller");
  const isBodeguero = normalizedRole.includes("bodeguero");
  const isReadOnly = normalizedRole.includes("consulta");

  const canManageParts = isAdmin || isJefeBodega;
  const canUsePart = isAdmin || isJefeBodega || isBodeguero;
  const canRestockPart = isAdmin || isJefeBodega || isBodeguero;
  const canDeletePart = isAdmin;
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [editingPart, setEditingPart] = useState<PartItem | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [showUseForm, setShowUseForm] = useState<string | null>(null); // holds partId of which stock is being released
  const [showRestockForm, setShowRestockForm] = useState<string | null>(null); // holds partId of which stock is being supplied

  // Usage form state
  const [useQty, setUseQty] = useState(1);
  const [useVehicle, setUseVehicle] = useState("");
  const [useDriver, setUseDriver] = useState("");
  const [useError, setUseError] = useState("");

  // Restock form state
  const [restockQty, setRestockQty] = useState<number>(5);
  const [restockError, setRestockError] = useState<string>("");

  // New Part / Edit form state
  const [formName, setFormName] = useState("");
  const [formSku, setFormSku] = useState("");
  const [formCategory, setFormCategory] = useState<PartItem["category"]>("Motor");
  const [formStock, setFormStock] = useState(1);
  const [formMinStock, setFormMinStock] = useState(0);
  const [formUnit, setFormUnit] = useState("Unidades");
  const [formUnitCost, setFormUnitCost] = useState<number>(25);
  const [formError, setFormError] = useState("");
  const [deletingPartId, setDeletingPartId] = useState<string | null>(null);

  const categories: PartItem["category"][] = [
    "Llantas", "Motor", "Frenos", "Filtros", "Lubricantes", "Sistema Eléctrico", "Carrocería", "Suministros"
  ];

  // Filters logic
  const filteredParts = parts.filter(part => {
    const matchesSearch = 
      part.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      part.sku.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === "All" || part.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const selectedRestockPart = showRestockForm ? parts.find(p => p.id === showRestockForm) : null;
  const selectedPartRestocks = partRestocks
    .filter(r => r.partId === showRestockForm)
    .slice(0, 8);
  const recentRestocks = partRestocks.slice(0, 6);

  // Handle open Add Mode
  const openAddMode = () => {
    setEditingPart(null);
    setFormName("");
    setFormSku("");
    setFormCategory("Motor");
    setFormStock(1);
    setFormMinStock(0);
    setFormUnit("Unidades");
    setFormUnitCost(25);
    setFormError("");
    setShowAddForm(true);
    setShowUseForm(null);
    setShowRestockForm(null);
  };

  // Handle open Edit Mode
  const openEditMode = (part: PartItem) => {
    setEditingPart(part);
    setFormName(part.name);
    setFormSku(part.sku);
    setFormCategory(part.category);
    setFormStock(part.stock);
    setFormMinStock(part.minStock);
    setFormUnit(part.unit);
    setFormUnitCost(part.unitCost || 25);
    setFormError("");
    setShowAddForm(true);
    setShowUseForm(null);
    setShowRestockForm(null);
  };

  // Submit Part Add/Edit Form
  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");
    if (!formName || !formSku) {
      setFormError("Por favor ingrese Nombre y SKU.");
      return;
    }

    // Ensure final uniqueness check
    let uniqueSku = formSku.toUpperCase().trim();
    let counter = 1;
    const excludeId = editingPart ? editingPart.id : null;
    while (parts.some(p => p.sku.toUpperCase() === uniqueSku && p.id !== excludeId)) {
      uniqueSku = `${formSku.toUpperCase().trim()}-${counter}`;
      counter++;
    }

    const payload = {
      name: formName,
      sku: uniqueSku,
      category: formCategory,
      stock: Number(formStock),
      minStock: 0, // Stock mínimo is removed, set to 0 default
      unit: formUnit,
      unitCost: Number(formUnitCost || 0)
    };

    if (editingPart) {
      onUpdatePart({
        ...payload,
        id: editingPart.id
      });
    } else {
      onAddPart(payload);
    }
    setShowAddForm(false);
    setEditingPart(null);
  };

  // Dispatch Usage for Maintenance
  const handleUseSubmit = (e: React.FormEvent, partId: string) => {
    e.preventDefault();
    setUseError("");
    const part = parts.find(p => p.id === partId);
    if (!part) return;

    if (useQty <= 0) {
      setUseError("La cantidad debe ser mayor a cero.");
      return;
    }
    if (useQty > part.stock) {
      setUseError(`Stock insuficiente. Disponible: ${part.stock} ${part.unit}`);
      return;
    }
    if (!useVehicle) {
      setUseError("Ingrese código o patente de vehículo.");
      return;
    }

    onUsePart(partId, useQty, useVehicle, useDriver || "Taller Mecánico General");
    setShowUseForm(null);
    setUseQty(1);
    setUseVehicle("");
    setUseDriver("");
  };

  // Handle restock form submit
  const handleRestockSubmit = (e: React.FormEvent, partId: string) => {
    e.preventDefault();
    setRestockError("");
    const part = parts.find(p => p.id === partId);
    if (!part) return;

    if (restockQty <= 0) {
      setRestockError("La cantidad a abastecer debe ser mayor a cero.");
      return;
    }

    onRestockPart(partId, restockQty);
    setShowRestockForm(null);
    setRestockQty(5);
  };

  return (
    <div className="space-y-6" id="parts-inventory-tab">
      {/* Top action layout */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
        <div>
          <h2 className="text-xl font-bold text-slate-800 font-display">Inventario de Repuestos Flota</h2>
          <p className="text-sm text-slate-500">Control de refacciones, filtros, lubricantes y neumáticos compatibles para transporte.</p>
        </div>
        {canManageParts ? (
          <button 
            onClick={openAddMode}
            className="px-4 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 transition rounded-xl flex items-center justify-center gap-2 shadow-sm cursor-pointer shrink-0"
          >
            <Plus className="w-4.5 h-4.5" />
            Registrar Nuevo Repuesto
          </button>
        ) : (
          <span className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-50 text-amber-700 border border-amber-200 text-xs font-bold shrink-0">
            {isReadOnly ? "Modo Consulta (Lectura)" : "Registro restringido por rol"}
          </span>
        )}
      </div>

      {/* Filter Toolbar */}
      <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm flex flex-col md:flex-row gap-4 items-center">
        <div className="relative w-full md:flex-1">
          <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
            <Search className="w-4 h-4" />
          </span>
          <input 
            type="text" 
            placeholder="Buscar por repuesto o SKU..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
          />
        </div>
        
        <div className="flex flex-wrap gap-1.5 w-full md:w-auto">
          <button 
            onClick={() => setSelectedCategory("All")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
              selectedCategory === "All" 
                ? "bg-indigo-50 text-indigo-600 border border-indigo-100" 
                : "text-slate-600 border border-slate-100 hover:bg-slate-50"
            }`}
          >
            Todos
          </button>
          {categories.map(cat => (
            <button 
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                selectedCategory === cat 
                  ? "bg-indigo-50 text-indigo-600 border border-indigo-100" 
                  : "text-slate-600 border border-slate-100 hover:bg-slate-50"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Grid of Spare Parts / Table */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Parts list */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
            <div className="p-4 bg-slate-50/50 border-b border-slate-100 flex justify-between items-center text-xs font-bold text-slate-500 tracking-wider">
              <span>REPUESTO / SKU</span>
              <span className="text-right">STOCK EN BODEGA</span>
            </div>
            
            <div className="divide-y divide-slate-100">
              {filteredParts.length > 0 ? (
                filteredParts.map(part => {
                  const isOut = part.stock === 0;
                  return (
                    <div key={part.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-5/50 transition">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            isOut ? "bg-red-100 text-red-800 animate-pulse" : "bg-emerald-100 text-emerald-800"
                          }`}>
                            {isOut ? "AGOTADO / COMPLETO" : part.category}
                          </span>
                          <span className="text-xs font-semibold text-slate-400 font-mono">SKU: {part.sku}</span>
                        </div>
                        <h4 className="font-semibold text-slate-800 text-sm leading-snug">{part.name}</h4>
                      </div>

                      <div className="flex items-center justify-between sm:justify-end gap-6 border-t sm:border-0 pt-3 sm:pt-0">
                        <div className="text-right">
                          <p className={`text-sm font-extrabold ${isOut ? "text-red-650 text-red-600" : "text-slate-800"}`}>
                            {part.stock} <span className="text-xs font-normal text-slate-400">{part.unit}</span>
                          </p>
                        </div>

                        {isReadOnly ? (
                          <div className="flex items-center gap-1 text-[10px] text-amber-655 bg-amber-50/70 border border-amber-200/50 py-1 px-2.5 rounded-lg font-bold">
                            Lectura Autorizada
                          </div>
                        ) : (
                          <div className="flex items-center gap-1.5">
                            {canDeletePart && deletingPartId === part.id ? (
                              <div className="flex items-center gap-1.5 bg-red-50 border border-red-205 p-1 rounded-lg animate-fadeIn text-[11px] font-semibold text-red-700">
                                <span>¿Eliminar?</span>
                                <button
                                  onClick={() => {
                                    onDeletePart(part.id);
                                    setDeletingPartId(null);
                                  }}
                                  className="px-2 py-1 bg-red-650 bg-red-600 hover:bg-red-700 text-white rounded font-bold text-[10px] cursor-pointer"
                                >
                                  Sí
                                </button>
                                <button
                                  onClick={() => setDeletingPartId(null)}
                                  className="px-2 py-1 bg-white hover:bg-slate-100 text-slate-600 border border-slate-205 rounded font-bold text-[10px] cursor-pointer"
                                >
                                  No
                                </button>
                              </div>
                            ) : (
                              <>
                                {canUsePart && (
                                  <button 
                                    onClick={() => {
                                      setShowUseForm(part.id);
                                      setShowRestockForm(null);
                                      setShowAddForm(false);
                                      setUseError("");
                                      setUseQty(1);
                                      setUseVehicle("");
                                    }}
                                    className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-lg transition cursor-pointer flex items-center gap-1"
                                    title="Despachar para uso en camión"
                                  >
                                    <Truck className="w-3.5 h-3.5 text-slate-500" />
                                    Usar
                                  </button>
                                )}
                                
                                {canRestockPart && (
                                  <button 
                                    onClick={() => {
                                      setShowRestockForm(part.id);
                                      setShowUseForm(null);
                                      setShowAddForm(false);
                                      setRestockError("");
                                      setRestockQty(5);
                                    }}
                                    className="px-2.5 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-bold rounded-lg transition cursor-pointer"
                                    title="Carga de stock recibido"
                                  >
                                    + Abastecer
                                  </button>
                                )}

                                {canManageParts && (
                                  <button 
                                    onClick={() => {
                                      openEditMode(part);
                                      setShowRestockForm(null);
                                      setShowUseForm(null);
                                    }}
                                    className="p-1.5 hover:bg-slate-100 rounded text-slate-500 transition cursor-pointer"
                                    title="Editar propiedades"
                                  >
                                    <Edit className="w-4 h-4" />
                                  </button>
                                )}

                                {canDeletePart && (
                                  <button 
                                    onClick={() => setDeletingPartId(part.id)}
                                    className="p-1.5 hover:bg-red-50 text-red-500 rounded transition cursor-pointer"
                                    title="Eliminar registro"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                )}
                              </>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="p-8 text-center text-slate-400 text-sm">
                  No se encontraron repuestos con los filtros aplicados.
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Dynamic Sidebar: Forms panel */}
        <div className="space-y-6">
          {/* Release for maintenance Form */}
          {showUseForm && (
            <div className="bg-white p-5 rounded-2xl border border-emerald-100 shadow-sm space-y-4 animate-fadeIn">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
                  <Truck className="text-emerald-600 w-4.5 h-4.5" />
                  Salida de Repuesto a Taller
                </h3>
                <button 
                  onClick={() => setShowUseForm(null)}
                  className="text-slate-400 hover:text-slate-600 text-xs cursor-pointer font-bold"
                >
                  Cerrar
                </button>
              </div>

              <div className="text-xs text-slate-600 bg-slate-50 p-2.5 rounded-lg">
                <p className="font-semibold">{parts.find(p => p.id === showUseForm)?.name}</p>
                <p className="text-slate-400 mt-1">Disponible: {parts.find(p => p.id === showUseForm)?.stock} {parts.find(p => p.id === showUseForm)?.unit}</p>
              </div>

              <form onSubmit={(e) => handleUseSubmit(e, showUseForm)} className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1">CANTIDAD A SUMINISTRAR</label>
                  <input 
                    type="number" 
                    min="1"
                    value={useQty}
                    onChange={(e) => setUseQty(Number(e.target.value))}
                    className="w-full p-2 border border-slate-200 rounded-lg text-xs"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1">CABEZAL DESTINATARIO (PLACA)</label>
                  <select
                    value={useVehicle}
                    onChange={(e) => {
                      setUseVehicle(e.target.value);
                      const matchingCab = cabezales.find(c => c.placa === e.target.value);
                      if (matchingCab) {
                        setUseDriver(matchingCab.driver);
                      }
                    }}
                    className="w-full p-2 border border-slate-200 rounded-lg text-xs"
                    required
                  >
                    <option value="">-- Seleccionar Placa Cabezal --</option>
                    {cabezales.map(cab => (
                      <option key={cab.id} value={cab.placa}>
                        {cab.placa} ({cab.brand} {cab.model} - {cab.driver})
                      </option>
                    ))}
                    <option value="BODEGA-GENERAL">BODEGA / USO GENERAL (S/N PLACA)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1">MECÁNICO / CHOFER (RESPONSABLE)</label>
                  <input 
                    type="text" 
                    placeholder="ej: Lucas Torres"
                    value={useDriver}
                    onChange={(e) => setUseDriver(e.target.value)}
                    className="w-full p-2 border border-slate-200 rounded-lg text-xs"
                    required
                  />
                </div>

                {useError && (
                  <div className="p-2 bg-red-50 text-red-600 rounded text-xs flex items-center gap-1.5">
                    <AlertCircle className="w-4 h-4 inline shrink-0" />
                    <span>{useError}</span>
                  </div>
                )}

                <button 
                  type="submit"
                  className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs transition cursor-pointer"
                >
                  Confirmar Egreso Bodega
                </button>
              </form>
            </div>
          )}

          {/* Add / Edit registry Form */}
          {showAddForm && (
            <div className="bg-white p-5 rounded-2xl border border-indigo-100 shadow-sm space-y-4">
              <div className="flex items-center justify-between border-b border-indigo-50 pb-3">
                <h3 className="font-bold text-slate-800 text-sm font-display">
                  {editingPart ? "Editar Registro" : "Nuevo Repuesto Flota"}
                </h3>
                <button 
                  onClick={() => setShowAddForm(false)}
                  className="text-xs text-slate-400 hover:text-slate-600 font-bold"
                >
                  Cancelar
                </button>
              </div>

              <form onSubmit={handleFormSubmit} className="space-y-3 text-xs">
                <div className="relative">
                  <label className="block font-bold text-slate-500 mb-1">Nombre Comercial del Repuesto</label>
                  <input 
                    type="text" 
                    placeholder="ej: Filtro de Aire"
                    value={formName}
                    onChange={(e) => {
                      const val = e.target.value;
                      setFormName(val);
                      if (!editingPart) {
                        setFormSku(generateAutoSku(val, parts));
                      }
                    }}
                    className="w-full p-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                    required
                  />
                  
                  {/* Suggestions Popover for duplicates avoidance */}
                  {formName.trim().length > 0 && (
                    (() => {
                      const matchedParts = parts
                        .filter(p => p.name.toLowerCase().includes(formName.toLowerCase()))
                        .slice(0, 6);

                      if (matchedParts.length === 0) return null;

                      return (
                        <div className="absolute z-30 left-0 right-0 bg-white border border-slate-200 rounded-xl shadow-xl mt-1 overflow-hidden divide-y divide-slate-100">
                          <div className="bg-slate-55/70 p-2 text-[9px] text-slate-400 font-extrabold uppercase tracking-wider px-3 flex justify-between items-center bg-slate-50">
                            <span>Artículos Coincidentes Registrados</span>
                            <span className="text-indigo-600 font-normal normal-case">Presione para Autocompletar</span>
                          </div>
                          <div className="max-h-48 overflow-y-auto divide-y divide-slate-100">
                            {matchedParts.map(p => (
                              <button
                                key={p.id}
                                type="button"
                                onClick={() => {
                                  setFormName(p.name);
                                  setFormSku(p.sku);
                                  setFormCategory(p.category);
                                  setFormUnit(p.unit);
                                }}
                                className="w-full text-left px-3 py-2 hover:bg-indigo-50/50 transition flex items-center justify-between text-xs"
                              >
                                <div className="space-y-0.5 min-w-0 pr-3">
                                  <p className="font-semibold text-slate-800 truncate">{p.name}</p>
                                  <p className="text-[10px] text-slate-400 font-mono">SKU: {p.sku}</p>
                                </div>
                                <span className="bg-indigo-100 text-indigo-700 text-[9px] font-bold px-2 py-0.5 rounded-full shrink-0">
                                  {p.category}
                                </span>
                              </button>
                            ))}
                          </div>
                        </div>
                      );
                    })()
                  )}
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-500 mb-1">SKU Código</label>
                    <input 
                      type="text" 
                      placeholder="FIL-SCA-01"
                      value={formSku}
                      onChange={(e) => setFormSku(e.target.value)}
                      className="w-full p-2 border border-slate-200 rounded-lg font-mono uppercase"
                      required
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-500 mb-1">Categoría</label>
                    <select 
                      value={formCategory}
                      onChange={(e) => setFormCategory(e.target.value as PartItem["category"])}
                      className="w-full p-2 border border-slate-200 rounded-lg"
                    >
                      {categories.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-bold text-slate-500 mb-1">Stock Físico</label>
                    <input 
                      type="number" 
                      min="0"
                      value={formStock}
                      onChange={(e) => setFormStock(Number(e.target.value))}
                      className="w-full p-2 border border-slate-200 rounded-lg text-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-500 mb-1">Unidad de Medida</label>
                    <input 
                      type="text" 
                      placeholder="Unidades"
                      value={formUnit}
                      onChange={(e) => setFormUnit(e.target.value)}
                      className="w-full p-2 border border-slate-200 rounded-lg text-slate-800"
                    />
                  </div>
                </div>

                {formError && (
                  <div className="p-2 bg-red-50 text-red-650 rounded text-xs flex items-center gap-1.5">
                    <span className="font-bold text-red-700">{formError}</span>
                  </div>
                )}

                <button 
                  type="submit"
                  className="w-full py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl transition cursor-pointer"
                >
                  {editingPart ? "Guardar Cambios" : "Guardar Repuesto en Sistema"}
                </button>
              </form>
            </div>
          )}

          {/* Sidebar block for Restock */}
          {showRestockForm && (
            <div className="bg-white p-5 rounded-2xl border border-emerald-100 shadow-sm space-y-4 animate-fadeIn">
              <div className="flex items-center justify-between border-b border-indigo-50 pb-3">
                <h3 className="font-bold text-slate-800 text-sm font-display flex items-center gap-2">
                  <Package className="text-emerald-600 w-4.5 h-4.5" />
                  Abastecer / Entrada de Stock
                </h3>
                <button 
                  onClick={() => setShowRestockForm(null)}
                  className="text-xs text-slate-400 hover:text-slate-600 font-bold"
                >
                  Cancelar
                </button>
              </div>

              <div className="text-xs text-slate-600 bg-slate-50 p-3 rounded-xl">
                <p className="font-bold text-slate-800">{selectedRestockPart?.name}</p>
                <p className="text-[11px] font-mono mt-0.5 text-slate-400">SKU: {selectedRestockPart?.sku}</p>
                <p className="text-[11px] text-slate-500 mt-1">Disponible: <strong className="text-indigo-600">{selectedRestockPart?.stock} {selectedRestockPart?.unit}</strong></p>
              </div>

              <form onSubmit={(e) => handleRestockSubmit(e, showRestockForm)} className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1">CANTIDAD A SUMAR</label>
                  <input 
                    type="number" 
                    min="1"
                    value={restockQty}
                    onChange={(e) => setRestockQty(Number(e.target.value))}
                    className="w-full p-2 border border-slate-200 rounded-lg text-xs"
                    required
                  />
                </div>

                {restockError && (
                  <div className="p-2 bg-red-50 text-red-650 rounded text-xs">
                    <span>{restockError}</span>
                  </div>
                )}

                <button 
                  type="submit"
                  className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs transition cursor-pointer"
                >
                  Confirmar Entrada de Stock
                </button>
              </form>

              <div className="border-t border-emerald-50 pt-3 space-y-2">
                <h4 className="font-bold text-slate-700 text-xs flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-emerald-600" />
                  Historial de abastecimientos del repuesto
                </h4>
                {selectedPartRestocks.length > 0 ? (
                  <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                    {selectedPartRestocks.map(restock => (
                      <div key={restock.id} className="p-2.5 bg-emerald-50/50 border border-emerald-100 rounded-xl text-[11px] text-slate-600">
                        <div className="flex justify-between gap-2">
                          <strong className="text-emerald-700">+ {restock.quantity} unidades</strong>
                          <span className="font-mono text-slate-400">{restock.date}</span>
                        </div>
                        <p className="mt-1">Registrado por: <strong>{restock.userFullName || "Usuario del sistema"}</strong></p>
                        <p>Origen: <strong>{restock.origenEntrada || "Ingreso manual de bodega"}</strong></p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-[11px] text-slate-400 bg-slate-50 border border-slate-100 rounded-xl p-3">
                    No existen abastecimientos registrados para este repuesto.
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Últimos abastecimientos */}
          <div className="bg-white border border-slate-100 p-4 rounded-2xl space-y-3 shadow-sm">
            <h4 className="font-bold text-slate-800 text-xs flex items-center gap-1.5">
              <Package className="w-4 h-4 text-emerald-600" />
              Últimos abastecimientos registrados
            </h4>
            {recentRestocks.length > 0 ? (
              <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                {recentRestocks.map(restock => (
                  <div key={restock.id} className="p-2.5 bg-slate-50 border border-slate-100 rounded-xl text-[11px] text-slate-600">
                    <div className="flex justify-between gap-2">
                      <strong className="text-slate-800 truncate">{restock.partName}</strong>
                      <span className="text-emerald-700 font-bold">+{restock.quantity}</span>
                    </div>
                    <p className="font-mono text-slate-400 mt-0.5">SKU: {restock.sku} • {restock.date}</p>
                    <p className="mt-1">Registrado por: <strong>{restock.userFullName || "Usuario del sistema"}</strong></p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500 leading-relaxed font-light">
                Todavía no se han registrado entradas de stock.
              </p>
            )}
          </div>

          {/* Quick Informative Card */}
          <div className="bg-slate-50 border border-slate-100 p-4 rounded-2xl space-y-2">
            <h4 className="font-bold text-slate-800 text-xs flex items-center gap-1.5">
              <Package className="w-4 h-4 text-emerald-600" />
              Sistema de stock
            </h4>
            <p className="text-xs text-slate-500 leading-relaxed font-light">
              Las entradas aumentan el stock disponible y las salidas lo descuentan automáticamente, manteniendo trazabilidad de bodega.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
