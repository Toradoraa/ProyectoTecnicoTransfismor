export interface PartItem {
  id: string;
  name: string;
  sku: string;
  category: "Llantas" | "Motor" | "Frenos" | "Filtros" | "Lubricantes" | "Sistema Eléctrico" | "Carrocería" | "Suministros";
  stock: number;
  minStock: number;
  unit: string;
  unitCost: number;
}

export interface Cabezal {
  id: string;
  placa: string;
  brand: string;
  model: string;
  year: number;
  driver: string;
  odometer: number;
  status: "Activo" | "Taller" | "En Ruta";
}

export interface PartUsageEvent {
  id: string;
  partId: string;
  partName: string;
  sku: string;
  quantity: number;
  placaCabezal: string;
  driverName: string;
  date: string;
  odometer: number;
  unitCost?: number;
}

export interface UserAccount {
  id: string;
  username: string;
  fullName: string;
  role: "Administrador" | "Jefe de Taller" | "Bodeguero" | "Consulta";
}

export interface PartRestockEvent {
  id: string;
  partId: string;
  partName: string;
  sku: string;
  quantity: number;
  date: string;
  userFullName?: string;
  origenEntrada?: string;
}

export interface DatabaseState {
  parts: PartItem[];
  cabezales: Cabezal[];
  partUsages: PartUsageEvent[];
  partRestocks: PartRestockEvent[];
}
