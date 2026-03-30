/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import Papa from 'papaparse';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  LineChart, Line, PieChart, Pie, Cell
} from 'recharts';
import { 
  Upload, FileText, MapPin, Calendar, Users, AlertCircle, 
  ChevronRight, BarChart3, PieChart as PieChartIcon, Activity,
  LogOut, Settings, MessageSquare, Lock, Search, Filter
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { format, isValid } from 'date-fns';
import { es } from 'date-fns/locale';
import { cn, safeFormatDate, parseSpanishDate } from './lib/utils';
import { TrafficViolation, DashboardStats } from './types';

import MapSection from './components/MapSection';

const COLORS = ['#3b82f6', '#10b981', '#f472b6', '#fbbf24', '#8b5cf6', '#ec4899', '#06b6d4', '#f97316'];

export default function App() {
  const [data, setData] = useState<TrafficViolation[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedProvince, setSelectedProvince] = useState<string>('Todas');
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [selectedType, setSelectedType] = useState<string | null>(null);
  const [selectedViolation, setSelectedViolation] = useState<TrafficViolation | null>(null);

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsLoading(true);
    setError(null);

    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        if (results.errors.length > 0) {
          setError('Error al procesar el archivo CSV. Verifique el formato.');
          setIsLoading(false);
          return;
        }

        const parsedData = results.data as TrafficViolation[];
        if (parsedData.length === 0) {
          setError('El archivo CSV está vacío.');
        } else {
          setData(parsedData);
        }
        setIsLoading(false);
      },
      error: (err) => {
        setError(`Error: ${err.message}`);
        setIsLoading(false);
      }
    });
  };

  const filteredData = useMemo(() => {
    return data.filter(item => {
      const matchesSearch = 
        (item.D_INFRACCION?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
        (item.ACTA?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
        (item.DISTRITO?.toLowerCase() || '').includes(searchTerm.toLowerCase());
      
      const matchesProvince = selectedProvince === 'Todas' || item.PROVINCIA === selectedProvince;
      const matchesDate = !selectedDate || item.FECHA === selectedDate;
      const matchesType = !selectedType || item.D_INFRACCION === selectedType;
      const matchesViolation = !selectedViolation || item.ID_REGISTRO === selectedViolation.ID_REGISTRO;
      
      return matchesSearch && matchesProvince && matchesDate && matchesType && matchesViolation;
    });
  }, [data, searchTerm, selectedProvince, selectedDate, selectedType, selectedViolation]);

  const stats = useMemo((): DashboardStats | null => {
    if (filteredData.length === 0) return null;

    const provincesMap = new Map<string, number>();
    const districtsMap = new Map<string, number>();
    const typesMap = new Map<string, number>();
    const datesMap = new Map<string, number>();
    const uniquePersonas = new Set<string>();

    filteredData.forEach(item => {
      if (item.PROVINCIA) provincesMap.set(item.PROVINCIA, (provincesMap.get(item.PROVINCIA) || 0) + 1);
      if (item.DISTRITO) districtsMap.set(item.DISTRITO, (districtsMap.get(item.DISTRITO) || 0) + 1);
      if (item.D_INFRACCION) typesMap.set(item.D_INFRACCION, (typesMap.get(item.D_INFRACCION) || 0) + 1);
      if (item.ID_PERSONA_DNI) uniquePersonas.add(item.ID_PERSONA_DNI);
      if (item.FECHA) datesMap.set(item.FECHA, (datesMap.get(item.FECHA) || 0) + 1);
    });

    const sortedProvinces = Array.from(provincesMap.entries())
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);

    const sortedDistricts = Array.from(districtsMap.entries())
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 10);

    const sortedTypes = Array.from(typesMap.entries())
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 8);

    const sortedDates = Array.from(datesMap.entries())
      .map(([date, count]) => ({ date, count }))
      .sort((a, b) => {
        const dateA = parseSpanishDate(a.date);
        const dateB = parseSpanishDate(b.date);
        if (!dateA) return 1;
        if (!dateB) return -1;
        return dateA.getTime() - dateB.getTime();
      });

    return {
      totalViolations: filteredData.length,
      uniquePersonas: uniquePersonas.size,
      provincesCount: provincesMap.size,
      districtsCount: districtsMap.size,
      violationsByProvince: sortedProvinces,
      violationsByDistrito: sortedDistricts,
      violationsByType: sortedTypes,
      violationsByDate: sortedDates
    };
  }, [filteredData]);

  const provinces = useMemo(() => {
    const p = Array.from(new Set(data.map(item => item.PROVINCIA).filter(Boolean)));
    return ['Todas', ...p.sort()];
  }, [data]);

  const allViolationTypes = useMemo(() => {
    return Array.from(new Set(data.map(item => item.D_INFRACCION).filter(Boolean))).sort();
  }, [data]);

  const resetData = () => {
    setData([]);
    setSearchTerm('');
    setSelectedProvince('Todas');
    setSelectedDate(null);
    setSelectedType(null);
    setSelectedViolation(null);
    setError(null);
  };

  const clearFilters = () => {
    setSearchTerm('');
    setSelectedProvince('Todas');
    setSelectedDate(null);
    setSelectedType(null);
    setSelectedViolation(null);
  };

  const isFiltered = searchTerm !== '' || selectedProvince !== 'Todas' || selectedDate !== null || selectedType !== null || selectedViolation !== null;

  return (
    <div className="min-h-screen bg-[#121212] text-slate-100 font-sans p-4 sm:p-6 lg:p-8">
      {/* Top Navigation Bar - Pill Style from Image */}
      <header className="max-w-7xl mx-auto mb-8 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-[#2d2d2d] border border-white/10 flex items-center justify-center text-lg font-bold shadow-lg">
            SM
          </div>
          <nav className="hidden md:flex bg-[#1e1e1e] border border-white/5 rounded-full px-6 py-2 items-center gap-6 shadow-xl">
            <button className="flex items-center gap-2 text-sm font-medium text-white">
              <Activity className="w-4 h-4 text-blue-500" />
              Dashboard
            </button>
            <MessageSquare className="w-4 h-4 text-slate-400 hover:text-white cursor-pointer transition-colors" />
            <BarChart3 className="w-4 h-4 text-slate-400 hover:text-white cursor-pointer transition-colors" />
            <Settings className="w-4 h-4 text-slate-400 hover:text-white cursor-pointer transition-colors" />
            <Lock className="w-4 h-4 text-slate-400 hover:text-white cursor-pointer transition-colors" />
          </nav>
        </div>

        <div className="flex items-center gap-4">
          <div className="hidden sm:flex items-center gap-2 bg-[#1e1e1e] border border-white/5 rounded-full px-4 py-1.5 text-xs font-medium text-slate-400">
            <Calendar className="w-3 h-3" />
            Hoy: {format(new Date(), 'dd MMM', { locale: es })}
          </div>
          <button 
            onClick={data.length > 0 ? resetData : undefined}
            className="flex items-center gap-2 bg-[#1e1e1e] hover:bg-[#252525] border border-white/5 rounded-full px-5 py-2 text-sm font-medium transition-all shadow-lg group"
          >
            <LogOut className="w-4 h-4 text-slate-400 group-hover:text-red-400" />
            <span>{data.length > 0 ? 'Limpiar' : 'Salir'}</span>
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto">
        <AnimatePresence mode="wait">
          {data.length === 0 ? (
            <motion.div 
              key="upload-view"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="max-w-2xl mx-auto mt-12"
            >
              <div className="bg-[#1e1e1e] rounded-[2rem] border border-white/5 shadow-2xl overflow-hidden p-12 text-center">
                <div className="w-20 h-20 bg-blue-500/10 text-blue-500 rounded-full flex items-center justify-center mx-auto mb-8">
                  <Upload className="w-10 h-10" />
                </div>
                <h2 className="text-3xl font-bold text-white mb-4">Cargar Datos de Infracciones</h2>
                <p className="text-slate-400 mb-10 text-lg">
                  Sube un archivo CSV con los registros de la región San Martín para generar el análisis.
                </p>
                
                <label className="relative group cursor-pointer block">
                  <div className={cn(
                    "border-2 border-dashed border-white/10 rounded-3xl p-16 transition-all",
                    "group-hover:border-blue-500/50 group-hover:bg-blue-500/5",
                    isLoading && "opacity-50 cursor-not-allowed"
                  )}>
                    <input 
                      type="file" 
                      accept=".csv" 
                      onChange={handleFileUpload} 
                      className="hidden" 
                      disabled={isLoading}
                    />
                    <div className="flex flex-col items-center">
                      {isLoading ? (
                        <div className="flex flex-col items-center">
                          <div className="w-10 h-10 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mb-4"></div>
                          <span className="text-sm font-medium text-slate-400">Procesando...</span>
                        </div>
                      ) : (
                        <>
                          <FileText className="w-12 h-12 text-slate-500 mb-4 group-hover:text-blue-500 transition-colors" />
                          <span className="text-xl font-semibold text-white">Seleccionar CSV</span>
                          <span className="text-sm text-slate-500 mt-2">Arrastra y suelta aquí</span>
                        </>
                      )}
                    </div>
                  </div>
                </label>

                {error && (
                  <div className="mt-8 p-4 bg-red-500/10 border border-red-500/20 rounded-2xl flex items-center gap-3 text-red-400 text-sm">
                    <AlertCircle className="w-5 h-5 flex-shrink-0" />
                    <p>{error}</p>
                  </div>
                )}
              </div>
            </motion.div>
          ) : (
            <motion.div 
              key="dashboard-view"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-6"
            >
                {/* Filters Bar */}
                <div className="bg-[#1e1e1e] p-4 rounded-3xl border border-white/5 shadow-xl flex flex-col md:flex-row gap-4 items-center">
                  <div className="relative flex-1 w-full">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                    <input 
                      type="text"
                      placeholder="Buscar infracción..."
                      list="violation-suggestions"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="w-full pl-12 pr-4 py-3 bg-[#121212] border border-white/5 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500/50 transition-all text-sm text-white"
                    />
                    <datalist id="violation-suggestions">
                      {allViolationTypes.map(type => (
                        <option key={type} value={type} />
                      ))}
                    </datalist>
                  </div>
                  <div className="flex items-center gap-3 w-full md:w-auto">
                    <div className="bg-[#121212] border border-white/5 rounded-2xl px-4 py-3 flex items-center gap-3 min-w-[200px]">
                      <Filter className="w-4 h-4 text-slate-500" />
                      <select 
                        value={selectedProvince}
                        onChange={(e) => setSelectedProvince(e.target.value)}
                        className="bg-transparent focus:outline-none text-sm text-white cursor-pointer w-full"
                      >
                        {provinces.map(p => (
                          <option key={p} value={p} className="bg-[#1e1e1e]">{p}</option>
                        ))}
                      </select>
                    </div>
                    {isFiltered && (
                      <button 
                        onClick={clearFilters}
                        className="p-3 bg-red-500/10 text-red-500 rounded-2xl border border-red-500/20 hover:bg-red-500/20 transition-all"
                        title="Limpiar filtros"
                      >
                        <LogOut className="w-4 h-4 rotate-180" />
                      </button>
                    )}
                  </div>
                </div>

              {/* Stats Grid - Matching Image Style */}
              {stats && (
                <>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    <MetricCard 
                      title="Total Infracciones" 
                      value={stats.totalViolations.toLocaleString()} 
                      icon={<FileText className="w-5 h-5" />}
                      color="blue"
                      percentage={85}
                    />
                    <MetricCard 
                      title="Infractores" 
                      value={stats.uniquePersonas.toLocaleString()} 
                      icon={<Users className="w-5 h-5" />}
                      color="green"
                      percentage={55}
                    />
                    <MetricCard 
                      title="Provincias" 
                      value={stats.provincesCount.toString()} 
                      icon={<MapPin className="w-5 h-5" />}
                      color="pink"
                      percentage={65}
                    />
                    <MetricCard 
                      title="Distritos" 
                      value={stats.districtsCount.toString()} 
                      icon={<MapPin className="w-5 h-5" />}
                      color="orange"
                      percentage={45}
                    />
                  </div>

                  {/* Main Charts Area */}
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Left Column: Bar Chart */}
                    <div className="lg:col-span-1 bg-[#1e1e1e] p-8 rounded-[2rem] border border-white/5 shadow-xl">
                      <div className="flex items-center justify-between mb-8">
                        <h3 className="text-lg font-bold text-white">Infracciones por Día</h3>
                        <BarChart3 className="w-5 h-5 text-slate-500" />
                      </div>
                      <div className="h-[300px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart 
                            data={stats.violationsByDate.slice(-7)}
                            onClick={(data: any) => {
                              if (data && data.activePayload) {
                                const date = data.activePayload[0].payload.date;
                                setSelectedDate(selectedDate === date ? null : date);
                              }
                            }}
                          >
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.05)" />
                            <XAxis 
                              dataKey="date" 
                              tick={{ fontSize: 10, fill: '#64748b' }} 
                              tickFormatter={(val) => safeFormatDate(val, 'EE')}
                              axisLine={false}
                              tickLine={false}
                            />
                            <YAxis hide />
                            <Tooltip 
                              contentStyle={{ backgroundColor: '#1e1e1e', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.1)', color: '#fff' }}
                              itemStyle={{ color: '#fff' }}
                            />
                            <Bar 
                              dataKey="count" 
                              fill="#3b82f6" 
                              radius={[4, 4, 0, 0]} 
                              barSize={20}
                              cursor="pointer"
                            />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </div>

                    {/* Middle Column: Large Pie/Donut Chart */}
                    <div className="lg:col-span-1 bg-[#1e1e1e] p-8 rounded-[2rem] border border-white/5 shadow-xl flex flex-col items-center justify-center">
                      <h3 className="text-lg font-bold text-white mb-8 self-start">Top Infracciones</h3>
                      <div className="relative w-full h-[300px]">
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie
                              data={stats.violationsByType}
                              cx="50%"
                              cy="50%"
                              innerRadius={70}
                              outerRadius={100}
                              paddingAngle={8}
                              dataKey="value"
                              onClick={(data: any) => {
                                if (data && data.name) {
                                  setSelectedType(selectedType === data.name ? null : data.name);
                                }
                              }}
                              cursor="pointer"
                            >
                              {stats.violationsByType.map((entry, index) => (
                                <Cell 
                                  key={`cell-${index}`} 
                                  fill={COLORS[index % COLORS.length]} 
                                  stroke={selectedType === entry.name ? '#fff' : 'none'} 
                                  strokeWidth={2}
                                />
                              ))}
                            </Pie>
                            <Tooltip 
                              contentStyle={{ backgroundColor: '#1e1e1e', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.1)', color: '#fff' }}
                            />
                          </PieChart>
                        </ResponsiveContainer>
                        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-center">
                          <span className="text-3xl font-bold text-white">{stats.totalViolations}</span>
                          <p className="text-[10px] text-slate-500 uppercase tracking-widest font-bold">Total</p>
                        </div>
                      </div>
                      <div className="grid grid-cols-3 gap-4 w-full mt-8">
                        {stats.violationsByType.slice(0, 3).map((item, idx) => (
                          <div key={idx} className="text-center">
                            <div className="w-2 h-2 rounded-full mx-auto mb-2" style={{ backgroundColor: COLORS[idx] }} />
                            <p className="text-[10px] text-slate-400 truncate px-2">{item.name}</p>
                            <p className="text-sm font-bold text-white">{Math.round((item.value / stats.totalViolations) * 100)}%</p>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Right Column: Province List / Map Placeholder */}
                    <div className="lg:col-span-1 bg-[#1e1e1e] p-8 rounded-[2rem] border border-white/5 shadow-xl">
                      <h3 className="text-lg font-bold text-white mb-8">Distribución Regional</h3>
                      <div className="space-y-6">
                        {stats.violationsByProvince.slice(0, 5).map((p, idx) => (
                          <div key={idx} className="space-y-2">
                            <div className="flex justify-between text-sm">
                              <span className="text-slate-400 font-medium">{p.name}</span>
                              <span className="text-white font-bold">{p.value}</span>
                            </div>
                            <div className="h-1.5 w-full bg-[#121212] rounded-full overflow-hidden">
                              <motion.div 
                                initial={{ width: 0 }}
                                animate={{ width: `${(p.value / stats.violationsByProvince[0].value) * 100}%` }}
                                className="h-full bg-blue-500 rounded-full"
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                      <div className="mt-12 p-6 bg-[#121212] rounded-3xl border border-white/5 text-center">
                        <MapPin className="w-8 h-8 text-slate-600 mx-auto mb-3" />
                        <p className="text-xs text-slate-500 uppercase tracking-widest font-bold">Región San Martín</p>
                      </div>
                    </div>
                  </div>

                  {/* Map Section */}
                  <div className="bg-[#1e1e1e] p-8 rounded-[2rem] border border-white/5 shadow-xl overflow-hidden">
                    <div className="flex items-center justify-between mb-8">
                      <div className="flex items-center gap-3">
                        <div className="p-2.5 rounded-xl bg-blue-500/10 text-blue-500">
                          <MapPin className="w-5 h-5" />
                        </div>
                        <div>
                          <h3 className="text-lg font-bold text-white">Mapa de Incidentes</h3>
                          <p className="text-xs text-slate-500 uppercase tracking-widest font-bold">Visualización Geográfica San Martín</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 px-4 py-2 bg-[#121212] rounded-full border border-white/5 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                        <Activity className="w-3 h-3 text-blue-500" />
                        Puntos Activos
                      </div>
                    </div>
                    <MapSection 
                      data={filteredData} 
                      onPointClick={(item) => setSelectedViolation(selectedViolation?.ID_REGISTRO === item.ID_REGISTRO ? null : item)}
                      selectedViolation={selectedViolation}
                    />
                  </div>

                  {/* Bottom Table Area */}
                  <div className="bg-[#1e1e1e] rounded-[2rem] border border-white/5 shadow-xl overflow-hidden">
                    <div className="p-8 border-b border-white/5 flex items-center justify-between">
                      <h3 className="text-lg font-bold text-white">Registros Recientes</h3>
                      <button className="text-xs font-bold text-blue-500 uppercase tracking-widest hover:text-blue-400 transition-colors">Ver Todo</button>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="bg-[#1a1a1a]">
                            <th className="px-8 py-5 text-[10px] font-bold text-slate-500 uppercase tracking-widest">Acta</th>
                            <th className="px-8 py-5 text-[10px] font-bold text-slate-500 uppercase tracking-widest">Infracción</th>
                            <th className="px-8 py-5 text-[10px] font-bold text-slate-500 uppercase tracking-widest">Fecha</th>
                            <th className="px-8 py-5 text-[10px] font-bold text-slate-500 uppercase tracking-widest">Estado</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/5">
                          {filteredData.slice(0, 5).map((item, idx) => (
                            <tr key={idx} className="hover:bg-white/[0.02] transition-colors">
                              <td className="px-8 py-5">
                                <span className="text-sm font-bold text-white">#{item.ACTA}</span>
                              </td>
                              <td className="px-8 py-5">
                                <p className="text-sm text-slate-400 truncate max-w-[200px]">{item.D_INFRACCION}</p>
                              </td>
                              <td className="px-8 py-5">
                                <span className="text-sm text-slate-400">{safeFormatDate(item.FECHA)}</span>
                              </td>
                              <td className="px-8 py-5">
                                <span className={cn(
                                  "px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest",
                                  idx % 2 === 0 ? "bg-emerald-500/10 text-emerald-500" : "bg-amber-500/10 text-amber-500"
                                )}>
                                  {idx % 2 === 0 ? 'Procesado' : 'Pendiente'}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}

function MetricCard({ 
  title, 
  value, 
  icon, 
  color, 
  percentage 
}: { 
  title: string; 
  value: string; 
  icon: React.ReactNode; 
  color: 'blue' | 'green' | 'pink' | 'orange';
  percentage: number;
}) {
  const colors = {
    blue: "text-blue-500 stroke-blue-500",
    green: "text-emerald-500 stroke-emerald-500",
    pink: "text-pink-500 stroke-pink-500",
    orange: "text-amber-500 stroke-amber-500"
  };

  return (
    <div className="bg-[#1e1e1e] p-6 rounded-[2rem] border border-white/5 shadow-xl hover:bg-[#252525] transition-all group">
      <div className="flex items-center gap-6">
        {/* Circular Progress from Image */}
        <div className="relative w-16 h-16 flex-shrink-0">
          <svg className="w-full h-full -rotate-90" viewBox="0 0 36 36">
            <circle
              cx="18"
              cy="18"
              r="16"
              fill="none"
              className="stroke-white/5"
              strokeWidth="3"
            />
            <motion.circle
              cx="18"
              cy="18"
              r="16"
              fill="none"
              className={colors[color]}
              strokeWidth="3"
              strokeDasharray="100"
              initial={{ strokeDashoffset: 100 }}
              animate={{ strokeDashoffset: 100 - percentage }}
              strokeLinecap="round"
            />
          </svg>
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-[10px] font-bold text-white">
            {percentage}%
          </div>
        </div>

        <div className="flex flex-col">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-2xl font-bold text-white">{value}</span>
            <div className="flex items-center text-[10px] text-emerald-500 font-bold">
              <Activity className="w-2 h-2 mr-1" />
              +2%
            </div>
          </div>
          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">{title}</span>
        </div>
      </div>
    </div>
  );
}
