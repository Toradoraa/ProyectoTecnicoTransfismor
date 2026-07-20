import "dotenv/config";
import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { createClient } from "@supabase/supabase-js";
import { DatabaseState, PartItem, Cabezal, PartUsageEvent, PartRestockEvent } from "./src/types.js";

const app = express();
const PORT = 3000;

app.use(express.json());

const DB_FILE = path.join(process.cwd(), "db-state.json");

// Predefined user accounts for local fallback mode
const USER_ACCOUNTS = [
  { id: "u_1", username: "aaron", password: "transfismor2026", fullName: "Aaróm Abel Cevallos", role: "Administrador" },
  { id: "u_2", username: "admin", password: "admin123", fullName: "Administrador General", role: "Administrador" },
  { id: "u_3", username: "bodega", password: "bodega123", fullName: "Lucas Torres (Bodeguero)", role: "Bodeguero" },
  { id: "u_4", username: "taller", password: "taller123", fullName: "Mario Briones (Jefe de Taller)", role: "Jefe de Bodega" },
  { id: "u_5", username: "consulta", password: "consulta123", fullName: "Roberto Alarcón (Auditor)", role: "Consulta" }
];

// Initial data representing the real "Transfismor" Heavy Transport fleet and inventory (for fallback)
const INITIAL_STATE: DatabaseState = {
  parts: [
    { id: "part_1", name: "Neumático Michelin 295/80 R22.5", sku: "MIC-295-80", category: "Llantas", stock: 6, minStock: 4, unit: "Unidades", unitCost: 450 },
    { id: "part_2", name: "Filtro de Aceite Original Volvo D13", sku: "FIL-VOL-FH13", category: "Filtros", stock: 14, minStock: 6, unit: "Unidades", unitCost: 45 },
    { id: "part_3", name: "Filtro de Aire Camión Scania", sku: "FIL-SCA-R", category: "Filtros", stock: 2, minStock: 6, unit: "Unidades", unitCost: 60 },
    { id: "part_4", name: "Pastillas de Freno Premium Delanteras", sku: "FRE-SCA-VOL", category: "Frenos", stock: 8, minStock: 4, unit: "Juegos", unitCost: 150 },
    { id: "part_5", name: "Aceite de Motor Sintético 15W40", sku: "LUB-SYN-15W40", category: "Lubricantes", stock: 35, minStock: 50, unit: "Galones", unitCost: 38 },
    { id: "part_6", name: "Alternador Bosch 24V 80A", sku: "EL-BOS-24V", category: "Sistema Eléctrico", stock: 1, minStock: 2, unit: "Unidades", unitCost: 320 },
    { id: "part_7", name: "Batería Heavy Duty 12V 180Ah", sku: "BAT-HD-180", category: "Sistema Eléctrico", stock: 4, minStock: 2, unit: "Unidades", unitCost: 180 },
    { id: "part_8", name: "Kit Embrague Completo LUK", sku: "EMB-LUK-SCA", category: "Motor", stock: 2, minStock: 1, unit: "Kits", unitCost: 950 }
  ],
  cabezales: [
    { id: "cab_1", placa: "GBA-3081", brand: "Volvo", model: "FH16 Heavy Cabin", year: 2021, driver: "Carlos Martínez", odometer: 324500, status: "Activo" },
    { id: "cab_2", placa: "GBA-4921", brand: "Scania", model: "R500 V8 Streamline", year: 2022, driver: "Alejandro Pérez", odometer: 189230, status: "Activo" },
    { id: "cab_3", placa: "GBA-9022", brand: "Iveco", model: "Hi-Way Stralis 460", year: 2019, driver: "Juan Benítez", odometer: 441090, status: "Taller" },
    { id: "cab_4", placa: "GBA-7104", brand: "Kenworth", model: "T680 Tractocamión", year: 2020, driver: "Héctor Villón", odometer: 280450, status: "En Ruta" }
  ],
  partUsages: [
    { id: "usage_1", partId: "part_2", partName: "Filtro de Aceite Original Volvo D13", sku: "FIL-VOL-FH13", quantity: 2, placaCabezal: "GBA-3081", driverName: "Mec. Luis Falconí", date: "2026-05-17", odometer: 322100, unitCost: 45 },
    { id: "usage_2", partId: "part_4", partName: "Pastillas de Freno Premium Delanteras", sku: "FRE-SCA-VOL", quantity: 1, placaCabezal: "GBA-4921", driverName: "Mec. Lucas Torres", date: "2026-05-19", odometer: 188400, unitCost: 150 }
  ],
  partRestocks: [
    { id: "restock_1", partId: "part_2", partName: "Filtro de Aceite Original Volvo D13", sku: "FIL-VOL-FH13", quantity: 10, date: "2026-05-15", userFullName: "Lucas Torres (Bodeguero)", origenEntrada: "Ingreso inicial de bodega" },
    { id: "restock_2", partId: "part_5", partName: "Aceite de Motor Sintético 15W40", sku: "LUB-SYN-15W40", quantity: 15, date: "2026-05-16", userFullName: "Lucas Torres (Bodeguero)", origenEntrada: "Ingreso inicial de bodega" }
  ]
};

// --- LOCAL JSON FALLBACK CONTROLLER ---
function loadLocalDatabase(): DatabaseState {
  try {
    if (fs.existsSync(DB_FILE)) {
      const data = fs.readFileSync(DB_FILE, "utf-8");
      return JSON.parse(data) as DatabaseState;
    }
  } catch (error) {
    console.error("Error reading local db-state.json:", error);
  }
  return INITIAL_STATE;
}

function saveLocalDatabase(state: DatabaseState) {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(state, null, 2), "utf-8");
  } catch (error) {
    console.error("Error writing db-state.json:", error);
  }
}

let localDb = loadLocalDatabase();
saveLocalDatabase(localDb);

// --- SUPABASE CLIENT SETUP (Lazy & Safe) ---
let supabaseInstance: any = null;
let isSupabaseConfigured = false;

function getSupabaseClient() {
  if (!supabaseInstance) {
    const url = process.env.SUPABASE_URL || "";
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || "";

    if (url && serviceKey && url.startsWith("http")) {
      supabaseInstance = createClient(url, serviceKey, {
        auth: {
          persistSession: false,
          autoRefreshToken: false
        }
      });
      isSupabaseConfigured = true;
      console.log("⚡ Supabase Client initialized successfully with SERVICE_ROLE key.");
    } else {
      console.warn("⚠️ Supabase keys are missing. Fallback to local db-state.json file storage active.");
      isSupabaseConfigured = false;
    }
  }
  return supabaseInstance;
}

// Proactive initialization try
getSupabaseClient();

// --- CASE MAPPING COMPATIBILITY UTILITIES ---

function mapPartFromDb(row: any): PartItem {
  return {
    id: row.id,
    name: row.name,
    sku: row.sku,
    category: row.category,
    stock: Number(row.stock || 0),
    minStock: Number(row.min_stock || 0),
    unit: row.unit,
    unitCost: Number(row.unit_cost || 0)
  };
}

function mapPartToDb(part: Partial<PartItem>) {
  const mapped: any = {};
  if (part.id !== undefined) mapped.id = part.id;
  if (part.name !== undefined) mapped.name = part.name;
  if (part.sku !== undefined) mapped.sku = part.sku;
  if (part.category !== undefined) mapped.category = part.category;
  if (part.stock !== undefined) mapped.stock = Number(part.stock);
  if (part.minStock !== undefined) mapped.min_stock = Number(part.minStock);
  if (part.unit !== undefined) mapped.unit = part.unit;
  if (part.unitCost !== undefined) mapped.unit_cost = Number(part.unitCost);
  return mapped;
}


function mapCabezalFromDb(row: any): Cabezal {
  return {
    id: row.id,
    placa: row.placa,
    brand: row.brand,
    model: row.model,
    year: Number(row.year || 0),
    driver: row.driver || "",
    odometer: Number(row.odometer || 0),
    status: row.status
  };
}

function mapCabezalToDb(cab: Partial<Cabezal>) {
  const mapped: any = {};
  if (cab.id !== undefined) mapped.id = cab.id;
  if (cab.placa !== undefined) mapped.placa = cab.placa;
  if (cab.brand !== undefined) mapped.brand = cab.brand;
  if (cab.model !== undefined) mapped.model = cab.model;
  if (cab.year !== undefined) mapped.year = Number(cab.year);
  if (cab.driver !== undefined) mapped.driver = cab.driver;
  if (cab.odometer !== undefined) mapped.odometer = Number(cab.odometer);
  if (cab.status !== undefined) mapped.status = cab.status;
  return mapped;
}

function mapPartUsageFromDb(row: any): PartUsageEvent {
  return {
    id: row.id,
    partId: row.part_id,
    partName: row.part_name,
    sku: row.sku,
    quantity: Number(row.quantity || 0),
    placaCabezal: row.placa_cabezal || "",
    driverName: row.driver_name || "",
    date: row.date,
    odometer: Number(row.odometer || 0),
    unitCost: Number(row.unit_cost || 0)
  };
}

function mapPartUsageToDb(usage: Partial<PartUsageEvent>) {
  const mapped: any = {};
  if (usage.id !== undefined) mapped.id = usage.id;
  if (usage.partId !== undefined) mapped.part_id = usage.partId;
  if (usage.partName !== undefined) mapped.part_name = usage.partName;
  if (usage.sku !== undefined) mapped.sku = usage.sku;
  if (usage.quantity !== undefined) mapped.quantity = Number(usage.quantity);
  if (usage.placaCabezal !== undefined) mapped.placa_cabezal = usage.placaCabezal;
  if (usage.driverName !== undefined) mapped.driver_name = usage.driverName;
  if (usage.date !== undefined) mapped.date = usage.date;
  if (usage.odometer !== undefined) mapped.odometer = Number(usage.odometer);
  if (usage.unitCost !== undefined) mapped.unit_cost = Number(usage.unitCost);
  return mapped;
}

function mapPartRestockFromDb(row: any): PartRestockEvent {
  return {
    id: row.id,
    partId: row.part_id,
    partName: row.part_name,
    sku: row.sku,
    quantity: Number(row.quantity || 0),
    date: row.date,
    userFullName: row.user_full_name || "",
    origenEntrada: row.origen_entrada || ""
  };
}

function mapPartRestockToDb(restock: Partial<PartRestockEvent>) {
  const mapped: any = {};
  if (restock.id !== undefined) mapped.id = restock.id;
  if (restock.partId !== undefined) mapped.part_id = restock.partId;
  if (restock.partName !== undefined) mapped.part_name = restock.partName;
  if (restock.sku !== undefined) mapped.sku = restock.sku;
  if (restock.quantity !== undefined) mapped.quantity = Number(restock.quantity);
  if (restock.date !== undefined) mapped.date = restock.date;
  if (restock.userFullName !== undefined) mapped.user_full_name = restock.userFullName;
  if (restock.origenEntrada !== undefined) mapped.origen_entrada = restock.origenEntrada;
  return mapped;
}

// Helper to standardise endpoint errors
function handleEndpointError(error: any, res: any, context: string) {
  console.error(`Error in ${context}:`, error);
  res.status(500).json({ error: error.message || `Error interno del servidor en ${context}` });
}

// --- API ENDPOINT ROUTES ---

// 1. Auth Login Route (from profiles table, fallback to USER_ACCOUNTS)
app.post("/api/auth/login", async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) {
      return res.status(400).json({ success: false, error: "Usuario y contraseña requeridos." });
    }

    const supabase = getSupabaseClient();
    if (isSupabaseConfigured) {
      const { data: users, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("username", username.trim());

      if (error) throw error;

      const user = (users || []).find(
        (u: any) => u.username.toLowerCase() === username.toLowerCase() && u.password === password
      );

      if (user) {
        const userInfo = {
          id: user.id,
          username: user.username,
          fullName: user.full_name || user.user_full_name || user.fullName || "Usuario Transfismor",
          role: user.role || "Consulta"
        };
        return res.json({ success: true, user: userInfo });
      }
    } else {
      // Local fallback mode
      const user = USER_ACCOUNTS.find(
        u => u.username.toLowerCase() === username.trim().toLowerCase() && u.password === password
      );
      if (user) {
        const { password: _, ...userInfo } = user;
        return res.json({ success: true, user: userInfo });
      }
    }

    res.status(401).json({ success: false, error: "Credenciales incorrectas de Transfismor o perfil no registrado." });
  } catch (error: any) {
    handleEndpointError(error, res, "POST /api/auth/login");
  }
});

// 2. State Fetch Endpoint (Supabase / local dual-mode)
app.get("/api/state", async (req, res) => {
  try {
    const supabase = getSupabaseClient();
    if (isSupabaseConfigured) {
      const [
        partsRes,
        cabezalesRes,
        usagesRes,
        restocksRes
      ] = await Promise.all([
        supabase.from("parts").select("*").order("name"),
        supabase.from("cabezales").select("*").order("placa"),
        supabase.from("part_usages").select("*").order("date", { ascending: false }),
        supabase.from("part_restocks").select("*").order("date", { ascending: false })
      ]);

      if (partsRes.error) throw partsRes.error;
      if (cabezalesRes.error) throw cabezalesRes.error;
      if (usagesRes.error) throw usagesRes.error;
      if (restocksRes.error) throw restocksRes.error;

      const state: DatabaseState = {
        parts: (partsRes.data || []).map(mapPartFromDb),
        cabezales: (cabezalesRes.data || []).map(mapCabezalFromDb),
        partUsages: (usagesRes.data || []).map(mapPartUsageFromDb),
        partRestocks: (restocksRes.data || []).map(mapPartRestockFromDb)
      };

      return res.json(state);
    } else {
      // Fallback local DB
      return res.json(localDb);
    }
  } catch (error: any) {
    handleEndpointError(error, res, "GET /api/state");
  }
});

// 3. Create Part
app.post("/api/parts", async (req, res) => {
  try {
    const item: Omit<PartItem, "id"> = req.body;
    const newPart: PartItem = {
      ...item,
      id: "part_" + Date.now().toString()
    };

    const supabase = getSupabaseClient();
    if (isSupabaseConfigured) {
      const { error: insertError } = await supabase
        .from("parts")
        .insert(mapPartToDb(newPart));

      if (insertError) throw insertError;

      if (Number(newPart.stock) > 0) {
        const entry: PartRestockEvent = {
          id: "restock_" + Date.now().toString(),
          partId: newPart.id,
          partName: newPart.name,
          sku: newPart.sku,
          quantity: Number(newPart.stock),
          date: new Date().toISOString().split("T")[0],
          userFullName: "Registro de Repuesto",
          origenEntrada: "Inventario Inicial"
        };
        await supabase.from("part_restocks").insert(mapPartRestockToDb(entry));
      }
    } else {
      // Fallback
      localDb.parts.push(newPart);
      if (Number(newPart.stock) > 0) {
        const entry: PartRestockEvent = {
          id: "restock_" + Date.now().toString(),
          partId: newPart.id,
          partName: newPart.name,
          sku: newPart.sku,
          quantity: Number(newPart.stock),
          date: new Date().toISOString().split("T")[0],
          userFullName: "Registro de Repuesto",
          origenEntrada: "Inventario Inicial"
        };
        localDb.partRestocks.unshift(entry);
      }
      saveLocalDatabase(localDb);
    }

    res.status(201).json(newPart);
  } catch (error: any) {
    handleEndpointError(error, res, "POST /api/parts");
  }
});

// 4. Update Part
app.put("/api/parts/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const updatedPart: Partial<PartItem> = req.body;

    const supabase = getSupabaseClient();
    if (isSupabaseConfigured) {
      const { data, error } = await supabase
        .from("parts")
        .update(mapPartToDb(updatedPart))
        .eq("id", id)
        .select();

      if (error) throw error;
      if (data && data.length > 0) {
        return res.json(mapPartFromDb(data[0]));
      } else {
        return res.status(404).json({ error: "Repuesto no encontrado" });
      }
    } else {
      // Fallback
      const index = localDb.parts.findIndex(p => p.id === id);
      if (index !== -1) {
        localDb.parts[index] = { ...localDb.parts[index], ...updatedPart };
        saveLocalDatabase(localDb);
        return res.json(localDb.parts[index]);
      } else {
        return res.status(404).json({ error: "Repuesto no encontrado" });
      }
    }
  } catch (error: any) {
    handleEndpointError(error, res, "PUT /api/parts/:id");
  }
});

// 5. Delete Part
app.delete("/api/parts/:id", async (req, res) => {
  try {
    const { id } = req.params;

    const supabase = getSupabaseClient();
    if (isSupabaseConfigured) {
      const { error } = await supabase
        .from("parts")
        .delete()
        .eq("id", id);

      if (error) throw error;
    } else {
      // Fallback
      const index = localDb.parts.findIndex(p => p.id === id);
      if (index !== -1) {
        localDb.parts.splice(index, 1);
        saveLocalDatabase(localDb);
      } else {
        return res.status(404).json({ error: "Repuesto no encontrado" });
      }
    }

    res.json({ success: true, message: "Repuesto eliminado" });
  } catch (error: any) {
    handleEndpointError(error, res, "DELETE /api/parts/:id");
  }
});

// 6. Use / Dispatch Part
app.post("/api/parts/:id/use", async (req, res) => {
  try {
    const { id } = req.params;
    const { quantity, placaCabezal, driverName, odometer } = req.body;
    const useQty = Number(quantity || 0);

    const supabase = getSupabaseClient();
    if (isSupabaseConfigured) {
      const { data: partData, error: partError } = await supabase
        .from("parts")
        .select("*")
        .eq("id", id)
        .single();

      if (partError || !partData) {
        return res.status(404).json({ error: "Repuesto no encontrado" });
      }

      const currentStock = Number(partData.stock || 0);
      if (currentStock < useQty) {
        return res.status(400).json({ error: `Stock insuficiente. Disponible: ${currentStock}` });
      }

      const updatedStock = currentStock - useQty;

      // Update Stock
      const { error: updatePartError } = await supabase
        .from("parts")
        .update({ stock: updatedStock })
        .eq("id", id);

      if (updatePartError) throw updatePartError;

      // Log Usage Log
      const usageEvent: PartUsageEvent = {
        id: "usage_" + Date.now().toString(),
        partId: partData.id,
        partName: partData.name,
        sku: partData.sku,
        quantity: useQty,
        placaCabezal: placaCabezal || "BODEGA-GENERAL",
        driverName: driverName || "Mecánico General",
        date: new Date().toISOString().split("T")[0],
        odometer: Number(odometer || 0),
        unitCost: Number(partData.unit_cost || 45)
      };

      const { error: usageError } = await supabase
        .from("part_usages")
        .insert(mapPartUsageToDb(usageEvent));

      if (usageError) throw usageError;

      // Update Cabezal Odometer and state
      if (placaCabezal && placaCabezal !== "BODEGA-GENERAL") {
        const { data: cabData, error: cabError } = await supabase
          .from("cabezales")
          .select("*")
          .ilike("placa", placaCabezal.trim());

        if (!cabError && cabData && cabData.length > 0) {
          const cabezal = cabData[0];
          const newOdometer = Number(odometer || 0);
          const cabUpdates: any = { status: "Activo" };
          if (newOdometer > Number(cabezal.odometer || 0)) {
            cabUpdates.odometer = newOdometer;
          }
          await supabase
            .from("cabezales")
            .update(cabUpdates)
            .eq("id", cabezal.id);
        }
      }

      res.json({
        success: true,
        part: mapPartFromDb({ ...partData, stock: updatedStock }),
        usageEvent
      });
    } else {
      // Fallback
      const part = localDb.parts.find(p => p.id === id);
      if (!part) {
        return res.status(404).json({ error: "Repuesto no encontrado" });
      }
      if (part.stock < useQty) {
        return res.status(400).json({ error: `Stock insuficiente. Disponible: ${part.stock}` });
      }

      part.stock -= useQty;

      const usageEvent: PartUsageEvent = {
        id: "usage_" + Date.now().toString(),
        partId: part.id,
        partName: part.name,
        sku: part.sku,
        quantity: useQty,
        placaCabezal: placaCabezal || "BODEGA-GENERAL",
        driverName: driverName || "Mecánico General",
        date: new Date().toISOString().split("T")[0],
        odometer: Number(odometer || 0),
        unitCost: part.unitCost || 45
      };

      localDb.partUsages.unshift(usageEvent);

      const cabezal = localDb.cabezales.find(c => c.placa.toUpperCase() === (placaCabezal || "").toUpperCase());
      if (cabezal) {
        if (Number(odometer) > cabezal.odometer) {
          cabezal.odometer = Number(odometer);
        }
        cabezal.status = "Activo";
      }

      saveLocalDatabase(localDb);
      res.json({ success: true, part, usageEvent });
    }
  } catch (error: any) {
    handleEndpointError(error, res, "POST /api/parts/:id/use");
  }
});


// 6.1. Update Part Usage / Editar instalación de repuesto
app.put("/api/part-usages/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const { quantity, driverName, odometer, date } = req.body;

    const newQty = Number(quantity || 0);
    if (!id) {
      return res.status(400).json({ error: "ID del registro no recibido." });
    }

    if (newQty <= 0) {
      return res.status(400).json({ error: "La cantidad debe ser mayor a 0." });
    }

    const supabase = getSupabaseClient();

    if (isSupabaseConfigured) {
      const { data: usageData, error: usageError } = await supabase
        .from("part_usages")
        .select("*")
        .eq("id", id)
        .single();

      if (usageError || !usageData) {
        return res.status(404).json({ error: "Registro de instalación no encontrado." });
      }

      const oldUsage = mapPartUsageFromDb(usageData);
      const oldQty = Number(oldUsage.quantity || 0);
      const difference = newQty - oldQty;

      const { data: partData, error: partError } = await supabase
        .from("parts")
        .select("*")
        .eq("id", oldUsage.partId)
        .single();

      if (partError || !partData) {
        return res.status(404).json({ error: "Repuesto asociado no encontrado." });
      }

      const currentStock = Number(partData.stock || 0);
      const updatedStock = currentStock - difference;

      if (updatedStock < 0) {
        return res.status(400).json({
          error: `Stock insuficiente para ajustar el registro. Disponible actual: ${currentStock}`
        });
      }

      const { error: updatePartError } = await supabase
        .from("parts")
        .update({ stock: updatedStock })
        .eq("id", oldUsage.partId);

      if (updatePartError) throw updatePartError;

      const updatedUsage: Partial<PartUsageEvent> = {
        quantity: newQty,
        driverName: driverName || oldUsage.driverName,
        odometer: Number(odometer || oldUsage.odometer),
        date: date || oldUsage.date
      };

      const { data: updatedRows, error: updateUsageError } = await supabase
        .from("part_usages")
        .update(mapPartUsageToDb(updatedUsage))
        .eq("id", id)
        .select();

      if (updateUsageError) throw updateUsageError;

      return res.json({
        success: true,
        message: "Registro actualizado correctamente.",
        usageEvent: updatedRows && updatedRows.length > 0 ? mapPartUsageFromDb(updatedRows[0]) : null,
        updatedStock
      });
    }

    const usageIndex = localDb.partUsages.findIndex(u => u.id === id);
    if (usageIndex === -1) {
      return res.status(404).json({ error: "Registro de instalación no encontrado." });
    }

    const oldUsage = localDb.partUsages[usageIndex];
    const part = localDb.parts.find(p => p.id === oldUsage.partId);

    if (!part) {
      return res.status(404).json({ error: "Repuesto asociado no encontrado." });
    }

    const oldQty = Number(oldUsage.quantity || 0);
    const difference = newQty - oldQty;
    const updatedStock = Number(part.stock || 0) - difference;

    if (updatedStock < 0) {
      return res.status(400).json({
        error: `Stock insuficiente para ajustar el registro. Disponible actual: ${part.stock}`
      });
    }

    part.stock = updatedStock;

    localDb.partUsages[usageIndex] = {
      ...oldUsage,
      quantity: newQty,
      driverName: driverName || oldUsage.driverName,
      odometer: Number(odometer || oldUsage.odometer),
      date: date || oldUsage.date
    };

    saveLocalDatabase(localDb);

    return res.json({
      success: true,
      message: "Registro actualizado correctamente.",
      usageEvent: localDb.partUsages[usageIndex],
      updatedStock
    });
  } catch (error: any) {
    handleEndpointError(error, res, "PUT /api/part-usages/:id");
  }
});

// 6.2. Delete Part Usage / Eliminar instalación de repuesto
app.delete("/api/part-usages/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const supabase = getSupabaseClient();

    if (isSupabaseConfigured) {
      const { data: usageData, error: usageError } = await supabase
        .from("part_usages")
        .select("*")
        .eq("id", id)
        .single();

      if (usageError || !usageData) {
        return res.status(404).json({ error: "Registro de instalación no encontrado." });
      }

      const usage = mapPartUsageFromDb(usageData);

      const { data: partData, error: partError } = await supabase
        .from("parts")
        .select("*")
        .eq("id", usage.partId)
        .single();

      if (partError || !partData) {
        return res.status(404).json({ error: "Repuesto asociado no encontrado." });
      }

      const restoredStock = Number(partData.stock || 0) + Number(usage.quantity || 0);

      const { error: updatePartError } = await supabase
        .from("parts")
        .update({ stock: restoredStock })
        .eq("id", usage.partId);

      if (updatePartError) throw updatePartError;

      const { error: deleteError } = await supabase
        .from("part_usages")
        .delete()
        .eq("id", id);

      if (deleteError) throw deleteError;

      return res.json({
        success: true,
        message: "Registro eliminado correctamente y stock restaurado.",
        restoredStock
      });
    }

    const usageIndex = localDb.partUsages.findIndex(u => u.id === id);
    if (usageIndex === -1) {
      return res.status(404).json({ error: "Registro de instalación no encontrado." });
    }

    const usage = localDb.partUsages[usageIndex];
    const part = localDb.parts.find(p => p.id === usage.partId);

    if (part) {
      part.stock = Number(part.stock || 0) + Number(usage.quantity || 0);
    }

    localDb.partUsages.splice(usageIndex, 1);
    saveLocalDatabase(localDb);

    return res.json({
      success: true,
      message: "Registro eliminado correctamente y stock restaurado."
    });
  } catch (error: any) {
    handleEndpointError(error, res, "DELETE /api/part-usages/:id");
  }
});

// 7. Restock / Reabastecer Part
app.post("/api/parts/:id/restock", async (req, res) => {
  try {
    const { id } = req.params;
    const { quantity, userFullName, origenEntrada } = req.body;
    const restockQty = Number(quantity || 0);

    if (restockQty <= 0) {
      return res.status(400).json({ error: "La cantidad a abastecer debe ser mayor a 0." });
    }

    const supabase = getSupabaseClient();
    if (isSupabaseConfigured) {
      const { data: partData, error: partError } = await supabase
        .from("parts")
        .select("*")
        .eq("id", id)
        .single();

      if (partError || !partData) {
        return res.status(404).json({ error: "Repuesto no encontrado" });
      }

      const updatedStock = Number(partData.stock || 0) + restockQty;

      const { error: updatePartError } = await supabase
        .from("parts")
        .update({ stock: updatedStock })
        .eq("id", id);

      if (updatePartError) throw updatePartError;

      const entry: PartRestockEvent = {
        id: "restock_" + Date.now().toString(),
        partId: partData.id,
        partName: partData.name,
        sku: partData.sku,
        quantity: restockQty,
        date: new Date().toISOString().split("T")[0],
        userFullName: userFullName || "Lucas Torres (Bodeguero)",
        origenEntrada: origenEntrada || "Ingreso manual de bodega"
      };

      const { error: restockError } = await supabase
        .from("part_restocks")
        .insert(mapPartRestockToDb(entry));

      if (restockError) throw restockError;

      res.json({
        success: true,
        part: mapPartFromDb({ ...partData, stock: updatedStock }),
        restockEvent: entry
      });
    } else {
      // Fallback
      const part = localDb.parts.find(p => p.id === id);
      if (!part) {
        return res.status(404).json({ error: "Repuesto no encontrado" });
      }
      part.stock += restockQty;

      const entry: PartRestockEvent = {
        id: "restock_" + Date.now().toString(),
        partId: part.id,
        partName: part.name,
        sku: part.sku,
        quantity: restockQty,
        date: new Date().toISOString().split("T")[0],
        userFullName: userFullName || "Lucas Torres (Bodeguero)",
        origenEntrada: origenEntrada || "Ingreso manual de bodega"
      };

      localDb.partRestocks.unshift(entry);
      saveLocalDatabase(localDb);

      res.json({ success: true, part, restockEvent: entry });
    }
  } catch (error: any) {
    handleEndpointError(error, res, "POST /api/parts/:id/restock");
  }
});

// 8. Cabezales (Get / Create / Update / Delete)
app.get("/api/cabezales", async (req, res) => {
  try {
    const supabase = getSupabaseClient();
    if (isSupabaseConfigured) {
      const { data, error } = await supabase
        .from("cabezales")
        .select("*")
        .order("placa");

      if (error) throw error;
      res.json((data || []).map(mapCabezalFromDb));
    } else {
      res.json(localDb.cabezales);
    }
  } catch (error: any) {
    handleEndpointError(error, res, "GET /api/cabezales");
  }
});

app.post("/api/cabezales", async (req, res) => {
  try {
    const cab: Omit<Cabezal, "id"> = req.body;
    const newCabezal: Cabezal = {
      ...cab,
      id: "cab_" + Date.now().toString(),
      placa: (cab.placa || "").toUpperCase().trim()
    };

    const supabase = getSupabaseClient();
    if (isSupabaseConfigured) {
      const { error } = await supabase
        .from("cabezales")
        .insert(mapCabezalToDb(newCabezal));

      if (error) throw error;
    } else {
      localDb.cabezales.push(newCabezal);
      saveLocalDatabase(localDb);
    }

    res.status(201).json(newCabezal);
  } catch (error: any) {
    handleEndpointError(error, res, "POST /api/cabezales");
  }
});

app.put("/api/cabezales/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const updatedCab: Partial<Cabezal> = req.body;

    if (updatedCab.placa) {
      updatedCab.placa = updatedCab.placa.toUpperCase().trim();
    }

    const supabase = getSupabaseClient();
    if (isSupabaseConfigured) {
      const { data, error } = await supabase
        .from("cabezales")
        .update(mapCabezalToDb(updatedCab))
        .eq("id", id)
        .select();

      if (error) throw error;
      if (data && data.length > 0) {
        res.json(mapCabezalFromDb(data[0]));
      } else {
        res.status(404).json({ error: "Cabezal no encontrado" });
      }
    } else {
      const index = localDb.cabezales.findIndex(c => c.id === id);
      if (index !== -1) {
        localDb.cabezales[index] = { ...localDb.cabezales[index], ...updatedCab };
        saveLocalDatabase(localDb);
        res.json(localDb.cabezales[index]);
      } else {
        res.status(404).json({ error: "Cabezal no encontrado" });
      }
    }
  } catch (error: any) {
    handleEndpointError(error, res, "PUT /api/cabezales/:id");
  }
});

app.delete("/api/cabezales/:id", async (req, res) => {
  try {
    const { id } = req.params;

    const supabase = getSupabaseClient();
    if (isSupabaseConfigured) {
      const { error } = await supabase
        .from("cabezales")
        .delete()
        .eq("id", id);

      if (error) throw error;
    } else {
      const index = localDb.cabezales.findIndex(c => c.id === id);
      if (index !== -1) {
        localDb.cabezales.splice(index, 1);
        saveLocalDatabase(localDb);
      } else {
        return res.status(404).json({ error: "Cabezal no encontrado" });
      }
    }

    res.json({ success: true, message: "Cabezal de transporte eliminado" });
  } catch (error: any) {
    handleEndpointError(error, res, "DELETE /api/cabezales/:id");
  }
});

// Setup Vite & static server middleware
async function start() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running at http://0.0.0.0:${PORT}`);
  });
}

start().catch((err) => {
  console.error("Failed to start server:", err);
});
