import React, { useState } from "react";
import { Truck, Key, User, ArrowRight, BookOpen, UserCheck } from "lucide-react";
import { UserAccount } from "../types";

interface LoginProps {
  onLoginSuccess: (user: UserAccount) => void;
}

export default function Login({ onLoginSuccess }: LoginProps) {
  const [username, setUsername] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>("");

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username || !password) {
      setError("Por favor, ingrese su usuario y contraseña.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password })
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || "Usted ha ingresado un usuario o contraseña no válido.");
      }

      const data = await res.json();
      if (data.success && data.user) {
        onLoginSuccess(data.user);
      } else {
        throw new Error("Respuesta no válida del servidor.");
      }
    } catch (err: any) {
      console.error("Login client error:", err);
      setError(err.message || "Las credenciales son incorrectas para la base Transfismor.");
    } finally {
      setLoading(false);
    }
  };

  // Accesos rápidos para demostración académica
  const handleQuickLogin = async (userPreset: "aaron" | "bodega" | "taller" | "consulta") => {
    setLoading(true);
    setError("");
    const credentials = {
      aaron: { username: "aaron", pass: "transfismor2026" },
      bodega: { username: "bodega", pass: "bodega123" },
      taller: { username: "taller", pass: "taller123" },
      consulta: { username: "consulta", pass: "consulta123" }
    };

    const targetCred = credentials[userPreset];
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: targetCred.username, password: targetCred.pass })
      });

      if (res.ok) {
        const data = await res.json();
        if (data.success && data.user) {
          onLoginSuccess(data.user);
        }
      } else {
        throw new Error("No se pudo iniciar sesión con credenciales por defecto.");
      }
    } catch (err: any) {
      setError(err.message || "Fallo en el acceso rápido.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8 relative overflow-hidden"
      id="login-screen"
    >
      {/* Decoración de fondo */}
      <div className="absolute top-0 left-0 right-0 h-96 bg-gradient-to-b from-indigo-800/30 to-transparent pointer-events-none" />
      <div className="absolute -left-48 -bottom-48 w-96 h-96 bg-indigo-700/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -right-48 -top-48 w-96 h-96 bg-emerald-700/10 rounded-full blur-3xl pointer-events-none" />

      {/* Contenedor principal */}
      <div className="sm:mx-auto sm:w-full sm:max-w-md relative z-10">
        {/* Identificación académica */}
        <div className="flex justify-center mb-4">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-500/20 text-indigo-200 border border-indigo-400/40">
            <BookOpen className="w-3 h-3 text-indigo-200" />
            Propuesta de Proyecto Tecnico • UPS Guayaquil
          </span>
        </div>

        {/* Identidad del sistema */}
        <div className="flex flex-col items-center">
          <div className="p-3.5 bg-indigo-600 text-white rounded-3xl shadow-xl shadow-indigo-900/40 flex items-center justify-center border border-indigo-400/40">
            <Truck className="w-8 h-8 text-white" />
          </div>
          <h2 className="mt-4 text-center text-3xl font-black font-display text-slate-50 tracking-tight">
            TRANSFISMOR S.A.
          </h2>
          <p className="mt-1 text-center text-xs text-slate-300 font-light max-w-sm">
            Sistema Web Integral de Gestión de Inventarios y Control Operativo de Repuestos Pesados
          </p>
        </div>
      </div>

      {/* Tarjeta de login */}
      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md relative z-10">
        <div className="bg-slate-800/95 py-8 px-6 sm:px-10 shadow-2xl rounded-3xl border border-slate-600 transition-all">
          <div className="mb-6">
            <h3 className="text-sm font-bold text-slate-50 font-display">Ingreso al Sistema</h3>
            <p className="text-[11px] text-slate-300 font-light mt-0.5">
              Introduzca sus credenciales de taller o almacén para continuar
            </p>
          </div>

          <form className="space-y-5" onSubmit={handleFormSubmit}>
            <div>
              <label className="block text-xs font-semibold text-slate-200 tracking-wide mb-1.5" htmlFor="username">
                Usuario del Sistema
              </label>
              <div className="relative rounded-2xl shadow-xs">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-300">
                  <User className="w-4 h-4" />
                </div>
                <input
                  id="username"
                  name="username"
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="ej. aaron"
                  className="block w-full pl-10 pr-4 py-3 bg-slate-950 border border-slate-500 text-slate-50 text-xs rounded-2xl focus:ring-2 focus:ring-indigo-400 focus:border-indigo-400 outline-none transition placeholder:text-slate-400"
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between items-center mb-1.5">
                <label className="block text-xs font-semibold text-slate-200 tracking-wide" htmlFor="password">
                  Contraseña
                </label>
              </div>
              <div className="relative rounded-2xl shadow-xs">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-300">
                  <Key className="w-4 h-4" />
                </div>
                <input
                  id="password"
                  name="password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="block w-full pl-10 pr-4 py-3 bg-slate-950 border border-slate-500 text-slate-50 text-xs rounded-2xl focus:ring-2 focus:ring-indigo-400 focus:border-indigo-400 outline-none transition placeholder:text-slate-400"
                />
              </div>
            </div>

            {error && (
              <div className="p-3 bg-red-900/80 border border-red-400 rounded-xl text-red-100 text-[11px] leading-relaxed">
                {error}
              </div>
            )}

            <div>
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 bg-indigo-500 hover:bg-indigo-600 disabled:opacity-60 disabled:cursor-not-allowed text-white font-extrabold rounded-2xl text-xs transition cursor-pointer flex items-center justify-center gap-1.5 shadow-md shadow-indigo-950"
              >
                {loading ? (
                  <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <>
                    <span>Ingresar de Forma Segura</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>
          </form>

          {/* Usuarios de prueba para la demostración */}
          <div className="mt-8 pt-6 border-t border-slate-600">
            <span className="block text-[10px] text-center uppercase tracking-wider font-extrabold text-indigo-300 mb-3">
              Acceso Rápido para Pruebas / Calificación
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <button
                onClick={() => handleQuickLogin("aaron")}
                className="flex flex-col items-center justify-center p-2 bg-slate-900 hover:bg-slate-800 border border-slate-500 rounded-xl transition text-center cursor-pointer group"
              >
                <UserCheck className="w-4 h-4 text-emerald-300 group-hover:scale-110 transition" />
                <span className="text-[9px] font-bold text-slate-50 mt-1">Aaron A.</span>
                <span className="text-[8px] text-slate-300 mt-0.5">Admin</span>
              </button>

              <button
                onClick={() => handleQuickLogin("bodega")}
                className="flex flex-col items-center justify-center p-2 bg-slate-900 hover:bg-slate-800 border border-slate-500 rounded-xl transition text-center cursor-pointer group"
              >
                <UserCheck className="w-4 h-4 text-sky-300 group-hover:scale-110 transition" />
                <span className="text-[9px] font-bold text-slate-50 mt-1">L. Torres</span>
                <span className="text-[8px] text-slate-300 mt-0.5">Registro</span>
              </button>

              <button
                onClick={() => handleQuickLogin("taller")}
                className="flex flex-col items-center justify-center p-2 bg-slate-900 hover:bg-slate-800 border border-slate-500 rounded-xl transition text-center cursor-pointer group"
              >
                <UserCheck className="w-4 h-4 text-indigo-300 group-hover:scale-110 transition" />
                <span className="text-[9px] font-bold text-slate-50 mt-1">M. Briones</span>
                <span className="text-[8px] text-slate-300 mt-0.5">Taller</span>
              </button>

              <button
                onClick={() => handleQuickLogin("consulta")}
                className="flex flex-col items-center justify-center p-2 bg-slate-900 hover:bg-slate-800 border border-slate-500 rounded-xl transition text-center cursor-pointer group"
              >
                <UserCheck className="w-4 h-4 text-amber-300 group-hover:scale-110 transition" />
                <span className="text-[9px] font-bold text-slate-50 mt-1">R. Alarcón</span>
                <span className="text-[8px] text-slate-300 mt-0.5">Consulta</span>
              </button>
            </div>
          </div>

          {/* Información académica */}
          <div className="mt-6 text-center">
            <span className="text-[9px] text-slate-300 block">
              Autor: Cevallos Suarez Aaron Abel
            </span>
            <span className="text-[9px] text-slate-400 block font-light">
              Tutor: Jaime Carriel Jose Roberto MSc. • Sede Guayaquil
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}