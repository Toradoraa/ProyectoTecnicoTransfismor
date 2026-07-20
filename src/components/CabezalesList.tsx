import React, { useState } from "react";
import { 
  Truck, 
  Search, 
  Plus, 
  Calendar, 
  Wrench, 
  Milestone, 
  User, 
  Building, 
  Settings, 
  Trash2, 
  CheckCircle, 
  Clock, 
  Sparkles,
  Info,
  ChevronRight,
  Pencil,
  AlertCircle
} from "lucide-react";
import { Cabezal, PartItem, PartUsageEvent, UserAccount } from "../types";

interface CabezalesListProps {
  cabezales: Cabezal[];
  partUsages: PartUsageEvent[];
  parts: PartItem[];
  currentUser: UserAccount;
  onAddCabezal: (cab: Omit<Cabezal, "id">) => void;
  onUpdateCabezal: (cab: Cabezal) => void;
  onDeleteCabezal: (id: string) => void;
  onUsePart: (
    partId: string,
    quantity: number,
    placaCabezal: string,
    driverName: string,
    odometer: number
  ) => Promise<boolean>;

  onUpdateUsage: (
    usageId: string,
    data: {
      quantity: number;
      driverName: string;
      odometer: number;
      date: string;
    }
  ) => Promise<boolean>;

  onDeleteUsage: (usageId: string) => Promise<boolean>;
}

export default function CabezalesList({
  cabezales,
  partUsages,
  parts,
  currentUser,
  onAddCabezal,
  onUpdateCabezal,
  onDeleteCabezal,
  onUsePart,
  onUpdateUsage,
  onDeleteUsage
}: CabezalesListProps) {
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [selectedCabId, setSelectedCabId] = useState<string>(cabezales[0]?.id || "");
  const [showAddModal, setShowAddModal] = useState<boolean>(false);
  const [showInstallModal, setShowInstallModal] = useState<boolean>(false);

  // Add cabezal state
  const [newPlaca, setNewPlaca] = useState<string>("");
  const [newBrand, setNewBrand] = useState<string>("Volvo");
  const [newModel, setNewModel] = useState<string>("");
  const [newYear, setNewYear] = useState<number>(2022);
  const [newDriver, setNewDriver] = useState<string>("");
  const [newOdometer, setNewOdometer] = useState<number>(150000);

  // Install part to cabezal state
  const [installPartId, setInstallPartId] = useState<string>("");
  const [installPartSearch, setInstallPartSearch] = useState<string>("");
  const [installQty, setInstallQty] = useState<number>(1);
  const [installOdometer, setInstallOdometer] = useState<number>(0);
  const [installMechanic, setInstallMechanic] = useState<string>(currentUser.fullName);
  const [installError, setInstallError] = useState<string>("");
  const [installSuccess, setInstallSuccess] = useState<string>("");

  // Editar / eliminar registros de instalación de repuestos
  const [editingUsage, setEditingUsage] = useState<PartUsageEvent | null>(null);
  const [editUsageQty, setEditUsageQty] = useState<number>(1);
  const [editUsageMechanic, setEditUsageMechanic] = useState<string>("");
  const [editUsageOdometer, setEditUsageOdometer] = useState<number>(0);
  const [editUsageDate, setEditUsageDate] = useState<string>("");

  // Permisos por rol
  const normalizedRole = (currentUser.role || "").toLowerCase();
  const isAdmin = normalizedRole.includes("administrador");
  const isJefeBodega = normalizedRole.includes("jefe de bodega") || normalizedRole.includes("jefe de taller");
  const isBodeguero = normalizedRole.includes("bodeguero");

  const canRegisterCabezal = isAdmin || isJefeBodega;
  const canInstallPart = isAdmin || isJefeBodega || isBodeguero;
  const canEditUsage = isAdmin || isJefeBodega;
  const canDeleteUsage = isAdmin;

  const activeCabezal = cabezales.find(c => c.id === selectedCabId) || cabezales[0];
  const filteredInstallParts = parts.filter((part) => {
  const text = `${part.name} ${part.sku} ${part.category}`.toLowerCase();
  return text.includes(installPartSearch.toLowerCase());
  });

const selectedInstallPart = parts.find((part) => part.id === installPartId);
  // Filtering Cabezales by Placa (License Plate) and Driver
  const filteredCabezales = cabezales.filter(cab => 
    cab.placa.toLowerCase().includes(searchTerm.toLowerCase()) ||
    cab.driver.toLowerCase().includes(searchTerm.toLowerCase()) ||
    cab.brand.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPlaca || !newModel || !newDriver) {
      alert("Por favor rellene todos los campos del Cabezal.");
      return;
    }
    onAddCabezal({
      placa: newPlaca.toUpperCase().trim(),
      brand: newBrand,
      model: newModel,
      year: Number(newYear),
      driver: newDriver,
      odometer: Number(newOdometer),
      status: "Activo"
    });
    // Reset values
    setNewPlaca("");
    setNewModel("");
    setNewDriver("");
    setNewYear(2022);
    setNewOdometer(150000);
    setShowAddModal(false);
  };

  const handleInstallSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setInstallError("");
    setInstallSuccess("");

    if (!canInstallPart) {
      setInstallError("Su rol no tiene permiso para instalar repuestos.");
      return;
    }

    if (!activeCabezal) {
      setInstallError("No hay un cabezal seleccionado.");
      return;
    }
    if (!installPartId) {
      setInstallError("Seleccione un repuesto de bodega de la lista.");
      return;
    }
    if (installQty <= 0) {
      setInstallError("La cantidad debe ser mayor a 0.");
      return;
    }

    const selectedPart = parts.find(p => p.id === installPartId);
    if (!selectedPart) {
      setInstallError("Repuesto no válido.");
      return;
    }

    if (selectedPart.stock < installQty) {
      setInstallError(`Stock insuficiente en Bodega. Solo quedan ${selectedPart.stock} ${selectedPart.unit} disponibles.`);
      return;
    }

    // Call callback to dispatch part from server
    const success = await onUsePart(
      installPartId,
      installQty,
      activeCabezal.placa,
      installMechanic || currentUser.fullName,
      installOdometer || activeCabezal.odometer
    );
    

          if (success) {
            setInstallSuccess(`¡Éxito! Repuesto "${selectedPart.name}" instalado en el Cabezal [${activeCabezal.placa}].`);
            setInstallPartId("");
            setInstallQty(1);
            // Auto close after 2s
            setTimeout(() => {
              setShowInstallModal(false);
              setInstallSuccess("");
            }, 2000);
          } else {
            setInstallError("Error crítico al procesar la salida de bodega del repuesto.");
          }
        };

  const handleStartEditUsage = (usage: PartUsageEvent) => {
        if (!canEditUsage) {
          alert("Su rol no tiene permiso para editar registros del Kardex.");
          return;
        }
        setEditingUsage(usage);
        setEditUsageQty(usage.quantity);
        setEditUsageMechanic(usage.driverName);
        setEditUsageOdometer(usage.odometer);
        setEditUsageDate(usage.date);
      };

      const handleEditUsageSubmit = async (e: React.FormEvent) => {
      e.preventDefault();

      if (!editingUsage) {
        alert("No hay registro seleccionado para editar.");
        return;
      }

      if (editUsageQty <= 0) {
        alert("La cantidad debe ser mayor a 0.");
        return;
      }

      try {
        const success = await onUpdateUsage(editingUsage.id, {
          quantity: editUsageQty,
          driverName: editUsageMechanic,
          odometer: editUsageOdometer,
          date: editUsageDate
        });

        if (success) {
          alert("Registro actualizado correctamente.");
          setEditingUsage(null);
        } else {
          alert("No se pudo actualizar el registro.");
        }
      } catch (error) {
        console.error("Error al guardar cambios del registro:", error);
        alert("Error al guardar los cambios. Revise la consola o el backend.");
      }
    };
  const handleDeleteUsage = async (usage: PartUsageEvent) => {
  if (!canDeleteUsage) {
    alert("Su rol no tiene permiso para eliminar registros del Kardex.");
    return;
  }

  const confirmDelete = window.confirm(
    `¿Está seguro de eliminar este registro?\n\n${usage.quantity} x ${usage.partName}\nPlaca: ${usage.placaCabezal}\n\nAl eliminarlo, el stock será restaurado automáticamente.`
  );

  if (!confirmDelete) return;

  await onDeleteUsage(usage.id);
};

  // Get chronological history of parts used for the selected cabezal
  const activeCabPlaca = activeCabezal?.placa || "";
  const filteredUsages = partUsages.filter(
    u => u.placaCabezal.toUpperCase() === activeCabPlaca.toUpperCase()
  );

  return (
    <div className="space-y-6" id="cabezales-tab">
      
      {/* Tab Header branding */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-100 shadow-xs">
        <div>
          <div className="flex items-center gap-2 text-indigo-650 font-bold text-xs uppercase tracking-wider">
            <Truck className="w-4.5 h-4.5" />
            Control por Placa del Cabezal
          </div>
          <h2 className="text-xl md:text-2xl font-black font-display text-slate-800 mt-1">
            Cabezales de Transfismor S.A.
          </h2>
          <p className="text-xs text-slate-450 mt-0.5">
            Identificación en tiempo real de entradas, salidas y compatibilidades por código de placa.
          </p>
        </div>

        {/* Action Button */}
        {canRegisterCabezal && (
          <button
            onClick={() => setShowAddModal(true)}
            className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl transition flex items-center gap-1.5 shadow-sm cursor-pointer self-start md:self-auto"
          >
            <Plus className="w-4 h-4" />
            Registrar Cabezal Pesado
          </button>
        )}
      </div>

      {/* Main Grid: Left Column, Selection List; Right Column, Installation Timeline/Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Side: Cabezales Selection card */}
        <div className="lg:col-span-1 space-y-4">
          <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm space-y-4">
            
            {/* Search Input */}
            <div className="relative rounded-xl shadow-xs">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                <Search className="w-4 h-4" />
              </div>
              <input
                type="text"
                placeholder="Buscar por placa o chofer..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 text-slate-700 text-xs rounded-xl focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>

            {/* List */}
            <div className="space-y-2 max-h-[460px] overflow-y-auto pr-1 scrollbar-thin">
              {filteredCabezales.length > 0 ? (
                filteredCabezales.map(cab => {
                  const isSelected = activeCabezal?.id === cab.id;
                  const usageCount = partUsages.filter(
                    u => u.placaCabezal.toUpperCase() === cab.placa.toUpperCase()
                  ).length;

                  return (
                    <button
                      key={cab.id}
                      onClick={() => {
                        setSelectedCabId(cab.id);
                        setInstallOdometer(cab.odometer);
                      }}
                      className={`w-full p-3.5 rounded-xl border text-left transition flex items-center justify-between gap-3 cursor-pointer ${
                        isSelected 
                          ? "bg-indigo-50/70 border-indigo-200 shadow-xs" 
                          : "bg-white border-slate-100 hover:bg-slate-50"
                      }`}
                    >
                      <div className="min-w-0">
                        {/* Upper row: brand and plaque as a glowing badge */}
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-mono bg-slate-900 text-slate-100 font-extrabold text-[10px] px-2 py-0.5 rounded-md border border-slate-800 tracking-wider">
                            {cab.placa}
                          </span>
                          <span className="text-[11px] font-bold text-slate-700">
                            {cab.brand} {cab.model}
                          </span>
                        </div>
                        
                        {/* Driver info */}
                        <div className="flex items-center gap-1 text-[11px] text-slate-400 mt-2 font-light">
                          <User className="w-3.5 h-3.5 text-slate-400" />
                          <span className="truncate">Chofer: {cab.driver}</span>
                        </div>
                      </div>

                      {/* Right Indicator badge */}
                      <div className="text-right shrink-0">
                        <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-md block text-center ${
                          cab.status === "Taller" 
                            ? "bg-red-50 text-red-600 border border-red-100" 
                            : cab.status === "En Ruta" 
                            ? "bg-blue-50 text-blue-600 border border-blue-100"
                            : "bg-emerald-50 text-emerald-600 border border-emerald-100"
                        }`}>
                          {cab.status}
                        </span>
                        <span className="text-[10px] font-mono text-slate-450 mt-1 block">
                          {cab.odometer.toLocaleString()} KM
                        </span>
                      </div>
                    </button>
                  );
                })
              ) : (
                <div className="text-center py-8 text-xs text-slate-400">
                  Ningún cabezal coincide con su búsqueda.
                </div>
              )}
            </div>
          </div>

          {/* Academic Info Box */}
          <div className="p-4 bg-indigo-50/50 hover:bg-indigo-50 border border-indigo-100 rounded-2xl flex gap-3 text-xs text-indigo-900 font-light leading-relaxed">
            <Info className="w-5 h-5 text-indigo-500 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-indigo-950">Indicador #2</p>
              <p className="text-[11px] text-indigo-900/85">
                Para vincular un repuesto a un cabezal, seleccione la unidad deseada y presione <b>"Instalar Repuesto"</b>. El sistema reducirá el stock de forma segura y creará el registro de mantenimiento mecánico.
              </p>
            </div>
          </div>
        </div>

        {/* Right Side: Details on Selected Cabezal & Timelines */}
        <div className="lg:col-span-2 space-y-6">
          {activeCabezal ? (
            <div className="space-y-6">
              
              {/* Detailed Technical Top Sheet */}
              <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-150 pb-4">
                  <div>
                    <div className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-slate-100 border border-slate-200 text-slate-800 rounded-md font-mono text-xs font-bold uppercase tracking-widest">
                      PLACA: {activeCabezal.placa}
                    </div>
                    <h3 className="text-lg font-bold font-display text-slate-800 mt-1.5">
                      {activeCabezal.brand} - {activeCabezal.model}
                    </h3>
                    <p className="text-xs text-slate-450">
                      Unidad pesada de Transfismor S.A. • Año de fabricación: {activeCabezal.year}
                    </p>
                  </div>

                  {/* Install button */}
                  <div className="flex items-center gap-2">
                    {canInstallPart ? (
                      <button
                        onClick={() => {
                          setInstallOdometer(activeCabezal.odometer);
                          setInstallPartSearch("");
                          setInstallPartId("");
                          setShowInstallModal(true);
                        }}
                        className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-xs transition flex items-center gap-1.5 cursor-pointer"
                      >
                        <Wrench className="w-4 h-4" />
                        Instalar Repuesto
                      </button>
                    ) : (
                      <span className="px-3 py-2 rounded-xl bg-amber-50 text-amber-700 border border-amber-200 text-xs font-bold">
                        Modo consulta
                      </span>
                    )}
                    
                    {isAdmin && (
                      <button
                        onClick={() => {
                          if (confirm(`¿Seguro que desea eliminar el cabezal placa ${activeCabezal.placa}?`)) {
                            onDeleteCabezal(activeCabezal.id);
                          }
                        }}
                        className="p-2 text-slate-350 hover:text-red-650 hover:bg-red-50 rounded-xl transition cursor-pointer"
                        title="Eliminar Cabezal"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                {/* KPI Metrics */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="p-3 bg-slate-50 border border-slate-100 rounded-xl">
                    <span className="text-[10px] text-slate-450 uppercase block font-medium">Odómetro de Control</span>
                    <span className="font-mono text-sm font-bold text-slate-800 flex items-center gap-1 mt-0.5">
                      <Milestone className="w-4 h-4 text-slate-400" />
                      {activeCabezal.odometer.toLocaleString()} KM
                    </span>
                  </div>

                  <div className="p-3 bg-slate-50 border border-slate-100 rounded-xl">
                    <span className="text-[10px] text-slate-450 uppercase block font-medium">Estatus de Operación</span>
                    <span className="text-xs font-bold text-slate-700 flex items-center gap-1 mt-1">
                      <span className={`w-2 h-2 rounded-full ${
                        activeCabezal.status === "Taller" ? "bg-red-500 animate-pulse" : activeCabezal.status === "En Ruta" ? "bg-blue-500 animate-pulse" : "bg-emerald-500"
                      }`} />
                      {activeCabezal.status}
                    </span>
                  </div>

                  <div className="p-3 bg-slate-50 border border-slate-100 rounded-xl col-span-2">
                    <span className="text-[10px] text-slate-450 uppercase block font-medium">Conductor Responsable</span>
                    <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5 mt-1">
                      <User className="w-4 h-4 text-indigo-500" />
                      {activeCabezal.driver}
                    </span>
                  </div>
                </div>
              </div>

              {/* Maintenance timeline for this plaque (Salidas / Instalaciones) */}
              <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-4">
                <div>
                  <h4 className="font-bold text-slate-800 text-sm font-display">
                    Kardex Histórico de Repuestos Instalados
                  </h4>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Historial cronológico de consumos y desgaste directo de piezas en el Cabezal [<b>{activeCabezal.placa}</b>]
                  </p>
                </div>

                {filteredUsages.length > 0 ? (
                  <div className="relative pl-6 border-l-2 border-slate-100 space-y-6 pt-2">
                    {filteredUsages.map(usage => (
                      <div key={usage.id} className="relative">
                        {/* Dot */}
                        <div className="absolute -left-[31px] top-1 w-4 h-4 rounded-full bg-indigo-100 border-2 border-indigo-650 flex items-center justify-center">
                          <div className="w-1.5 h-1.5 bg-indigo-650 rounded-full" />
                        </div>

                        {/* Event content */}
                        <div className="p-3.5 bg-slate-50/70 hover:bg-slate-50 border border-slate-100 rounded-2xl transition space-y-2 text-xs">
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5">
                            <span className="font-bold text-slate-800">
                              {usage.quantity} x {usage.partName}
                            </span>
                            <div className="flex items-center gap-2">
                              <span className="text-[10px] text-slate-400 font-mono flex items-center gap-1">
                                <Calendar className="w-3 h-3" />
                                {usage.date}
                              </span>

                              {canEditUsage && (
                                <button
                                  type="button"
                                  onClick={() => handleStartEditUsage(usage)}
                                  className="p-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-600 transition"
                                  title="Editar registro de instalación"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                              )}

                              {canDeleteUsage && (
                                <button
                                  type="button"
                                  onClick={() => handleDeleteUsage(usage)}
                                  className="p-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 transition"
                                  title="Eliminar registro de instalación"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </div>

                          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[11px] text-slate-500 font-light pt-1 border-t border-slate-100/60">
                            <div>
                              <span>Código SKU:</span>{" "}
                              <strong className="font-mono text-indigo-900">{usage.sku}</strong>
                            </div>
                            <div>
                              <span>Instalado por:</span>{" "}
                              <strong>{usage.driverName}</strong>
                            </div>
                            <div>
                              <span>Odómetro de recambio:</span>{" "}
                              <strong className="font-mono">{usage.odometer.toLocaleString()} KM</strong>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12 border-2 border-dashed border-slate-100 rounded-2xl bg-slate-50/50 space-y-2">
                    <Wrench className="w-10 h-10 text-slate-300 mx-auto" />
                    <h5 className="font-bold text-slate-700 text-xs">Sin mantenimientos registrados</h5>
                    <p className="text-[11px] text-slate-400 max-w-sm mx-auto">
                      No se han reportado salidas de bodega de repuestos para este cabezal aún. Puede registrar una instalación utilizando el botón superior.
                    </p>
                  </div>
                )}
              </div>

            </div>
          ) : (
            <div className="bg-slate-50 border-2 border-dashed border-slate-150 h-96 rounded-2xl flex flex-col items-center justify-center text-center p-6 space-y-2">
              <Truck className="w-12 h-12 text-slate-300" />
              <h4 className="font-bold text-slate-700 text-sm">Registre un Cabezal</h4>
              <p className="text-xs text-slate-450 max-w-sm">
                No hay cabezales activos de transporte todavía. Utilice el botón superior para ingresar la primera unidad y empezar el enlace de repuestos.
              </p>
            </div>
          )}
        </div>

      </div>

      {/* --- ADD CABEZAL MODAL --- */}
      {showAddModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fadeIn">
          <div className="bg-white max-w-2xl w-full rounded-3xl border border-slate-200 shadow-2xl p-7 relative max-h-[90vh] overflow-y-auto">
            <div className="mb-4">
              <h3 className="text-md font-bold font-display text-slate-800">
                Registrar Cabezal Pesado
              </h3>
              <p className="text-xs text-slate-450">
                Añada una nueva tracto-mula o remolque al sistema Transfismor S.A.
              </p>
            </div>

            <form onSubmit={handleAddSubmit} className="space-y-4">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                  Código de Placa (Cabezal)*
                </label>
                <input
                  type="text"
                  required
                  placeholder="ej. GBA-1234"
                  value={newPlaca}
                  onChange={(e) => setNewPlaca(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 text-slate-800 text-xs rounded-xl focus:ring-1 focus:ring-indigo-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                    Marca Constructor
                  </label>
                  <select
                    value={newBrand}
                    onChange={(e) => setNewBrand(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 text-slate-800 text-xs rounded-xl focus:ring-1 focus:ring-indigo-500 focus:outline-none"
                  >
                    <option value="Volvo">Volvo</option>
                    <option value="Scania">Scania</option>
                    <option value="Iveco">Iveco</option>
                    <option value="Kenworth">Kenworth</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                    Año Modelo
                  </label>
                  <input
                    type="number"
                    required
                    value={newYear}
                    onChange={(e) => setNewYear(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 text-slate-800 text-xs rounded-xl focus:ring-1 focus:ring-indigo-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                  Modelo Exacto (Tipo)*
                </label>
                <input
                  type="text"
                  required
                  placeholder="ej. FH16 Euro V"
                  value={newModel}
                  onChange={(e) => setNewModel(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 text-slate-800 text-xs rounded-xl focus:ring-1 focus:ring-indigo-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                    Chofer Asignado*
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="ej. Carlos Martínez"
                    value={newDriver}
                    onChange={(e) => setNewDriver(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 text-slate-800 text-xs rounded-xl focus:ring-1 focus:ring-indigo-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                    Kilometraje Inicial
                  </label>
                  <input
                    type="number"
                    required
                    value={newOdometer}
                    onChange={(e) => setNewOdometer(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 text-slate-800 text-xs rounded-xl focus:ring-1 focus:ring-indigo-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2.5 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 hover:bg-slate-100 text-slate-600 text-xs font-bold rounded-xl transition cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl transition cursor-pointer shadow-xs"
                >
                  Crear Unidad
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- INSTALL/SALIDA MODAL --- */}
      {showInstallModal && activeCabezal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fadeIn" id="install-modal">
          <div className="bg-white max-w-2xl w-full rounded-3xl border border-slate-200 shadow-2xl p-7 relative max-h-[90vh] overflow-y-auto">
            <div className="mb-4">
              <h3 className="text-md font-bold font-display text-slate-800 flex items-center gap-1.5">
                <Wrench className="w-5 h-5 text-indigo-650" />
                Instalar Repuesto
              </h3>
              <p className="text-xs text-slate-450 mt-0.5">
                Registrar la salida del repuesto de bodega e instalarlo en el cabezal con placa <strong className="text-slate-750 font-mono">{activeCabezal.placa}</strong>.
              </p>
            </div>

            <form onSubmit={handleInstallSubmit} className="space-y-4">
              
              {installError && (
                <div className="p-3 bg-red-50 border border-red-150-10 w-full rounded-xl text-red-650 text-xs flex gap-2 items-start">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{installError}</span>
                </div>
              )}

              {installSuccess && (
                <div className="p-3 bg-emerald-55/10 border border-emerald-150 w-full rounded-xl text-emerald-700 text-xs flex gap-2 items-start animate-pulse">
                  <CheckCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{installSuccess}</span>
                </div>
              )}

<div>
  <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
    Buscar y seleccionar repuesto*
  </label>

  <div className="relative mb-2">
    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
      <Search className="w-4 h-4" />
    </div>
    <input
      type="text"
      value={installPartSearch}
      onChange={(e) => setInstallPartSearch(e.target.value)}
      placeholder="Buscar por nombre, SKU o categoría..."
      className="w-full pl-9 pr-4 py-2.5 bg-slate-50 border border-slate-200 text-slate-800 text-xs rounded-xl focus:ring-1 focus:ring-indigo-500 focus:outline-none"
    />
  </div>

                <div className="max-h-48 overflow-y-auto border border-slate-200 rounded-xl bg-slate-50 divide-y divide-slate-200">
                  {filteredInstallParts.length > 0 ? (
                    filteredInstallParts.map((part) => (
                      <button
                        type="button"
                        key={part.id}
                        disabled={part.stock === 0}
                        onClick={() => setInstallPartId(part.id)}
                        className={`w-full text-left px-3 py-2.5 text-xs transition ${
                          installPartId === part.id
                            ? "bg-indigo-50 border-l-4 border-indigo-500"
                            : "hover:bg-white"
                        } ${part.stock === 0 ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}`}
                      >
                        <div className="flex justify-between gap-3">
                          <div>
                            <p className="font-bold text-slate-800">{part.name}</p>
                            <p className="text-[10px] text-slate-500">
                              SKU: {part.sku} • Categoría: {part.category}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="font-bold text-emerald-700">
                              Stock: {part.stock}
                            </p>
                            <p className="text-[10px] text-slate-400">{part.unit}</p>
                          </div>
                        </div>
                      </button>
                    ))
                  ) : (
                    <div className="px-3 py-4 text-center text-xs text-slate-400">
                      No se encontraron repuestos con ese criterio.
                    </div>
                  )}
                </div>

                {selectedInstallPart && (
                  <div className="mt-2 px-3 py-2 bg-emerald-50 border border-emerald-200 rounded-xl text-[11px] text-emerald-800">
                    Repuesto seleccionado: <strong>{selectedInstallPart.name}</strong> • Stock disponible:{" "}
                    <strong>{selectedInstallPart.stock}</strong>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                    Cantidad a Instalar*
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={installQty}
                    onChange={(e) => setInstallQty(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 text-slate-800 text-xs rounded-xl focus:ring-1 focus:ring-indigo-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                    Odómetro Actual (KM)*
                  </label>
                  <input
                    type="number"
                    required
                    min={activeCabezal.odometer}
                    value={installOdometer}
                    onChange={(e) => setInstallOdometer(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 text-slate-800 text-xs rounded-xl focus:ring-1 focus:ring-indigo-500 focus:outline-none"
                  />
                  <span className="text-[10px] text-slate-400 font-light mt-0.5 block">
                    Debe ser ≥ {activeCabezal.odometer.toLocaleString()} KM
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                  Mecánico Ejecutor / Solicitante
                </label>
                <input
                  type="text"
                  placeholder="ej. Luis Torres"
                  value={installMechanic}
                  onChange={(e) => setInstallMechanic(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 text-slate-800 text-xs rounded-xl focus:ring-1 focus:ring-indigo-500 focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2.5 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    setShowInstallModal(false);
                    setInstallPartSearch("");
                    setInstallPartId("");
                    setInstallQty(1);
                    setInstallError("");
                    setInstallSuccess("");
                  }}
                  className="px-4 py-2 hover:bg-slate-100 text-slate-600 text-xs font-bold rounded-xl transition cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl transition cursor-pointer shadow-xs"
                >
                  Instalar Repuesto
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- EDITAR REGISTRO DE INSTALACIÓN --- */}
      {editingUsage && (
        <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fadeIn">
          <div
            className="bg-white w-full rounded-3xl border border-slate-200 shadow-2xl p-6 relative"
            style={{ maxWidth: "560px" }}
          >
            <div className="mb-5">
              <h3 className="text-base font-black font-display text-slate-800 flex items-center gap-2">
                <Pencil className="w-4 h-4 text-blue-600" />
                Editar instalación de repuesto
              </h3>

              <p className="text-xs text-slate-500 mt-1">
                Modifique los datos del registro seleccionado.
              </p>
            </div>

            <div className="mb-4 p-3 bg-slate-50 border border-slate-200 rounded-2xl text-xs">
              <p className="font-bold text-slate-800">
                {editingUsage.partName}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                SKU: {editingUsage.sku} • Placa: {editingUsage.placaCabezal}
              </p>
            </div>

            <form onSubmit={handleEditUsageSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                    Cantidad instalada*
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={editUsageQty}
                    onChange={(e) => setEditUsageQty(Number(e.target.value))}
                    className="w-full px-3 py-2.5 bg-slate-50 border border-slate-300 text-slate-800 text-xs rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                    Fecha*
                  </label>
                  <input
                    type="date"
                    required
                    value={editUsageDate}
                    onChange={(e) => setEditUsageDate(e.target.value)}
                    className="w-full px-3 py-2.5 bg-slate-50 border border-slate-300 text-slate-800 text-xs rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                  Mecánico ejecutor / solicitante
                </label>
                <input
                  type="text"
                  value={editUsageMechanic}
                  onChange={(e) => setEditUsageMechanic(e.target.value)}
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-300 text-slate-800 text-xs rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                  Odómetro de recambio
                </label>
                <input
                  type="number"
                  min="0"
                  value={editUsageOdometer}
                  onChange={(e) => setEditUsageOdometer(Number(e.target.value))}
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-300 text-slate-800 text-xs rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div className="p-3 bg-amber-50 border border-amber-300 rounded-2xl text-[11px] text-amber-800">
                Si modifica la cantidad instalada, el sistema ajustará automáticamente el stock del repuesto.
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setEditingUsage(null)}
                  className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition cursor-pointer"
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  className="px-5 py-2.5 text-white text-xs font-bold rounded-xl transition cursor-pointer shadow-md"
                  style={{ backgroundColor: "#2563eb" }}
                >
                  Guardar cambios
                </button>
              </div>
            </form>
          </div>
        </div>
      )}


    </div>
  );
}
