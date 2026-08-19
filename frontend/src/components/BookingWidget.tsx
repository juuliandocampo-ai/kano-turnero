import React, { useState, useEffect } from 'react';
import type { TimeSlot } from '../services/api';
import { fetchAvailableSlots, createBooking } from '../services/api';

type ServiceType = 'Masajes' | 'Reiki' | 'Sesión conjunta';

export default function BookingWidget() {
  // Estados principales del flujo
  const [servicio, setServicio] = useState<ServiceType | null>(null);
  const [fecha, setFecha] = useState<string>('');
  const [slots, setSlots] = useState<TimeSlot[]>([]);
  const [selectedSlot, setSelectedSlot] = useState<TimeSlot | null>(null);

  // Formulario del cliente
  const [nombre, setNombre] = useState('');
  const [telefono, setTelefono] = useState('');
  const [email, setEmail] = useState('');
  const [aceptaCondiciones, setAceptaCondiciones] = useState(false);

  // Estados de control de la UI
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successData, setSuccessData] = useState<any>(null);

  // Obtener fecha mínima (hoy en huso horario local) para deshabilitar fechas pasadas en el input
  const getMinDateStr = () => {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  // Buscar slots cuando cambia la fecha o el servicio
  useEffect(() => {
    if (!fecha || !servicio) {
      setSlots([]);
      return;
    }

    const loadSlots = async () => {
      setLoadingSlots(true);
      setErrorMessage(null);
      setSelectedSlot(null);
      try {
        const availableSlots = await fetchAvailableSlots(fecha, servicio);
        setSlots(availableSlots);
      } catch (err: any) {
        setErrorMessage(err.message || 'Ocurrió un error al obtener la disponibilidad.');
        setSlots([]);
      } finally {
        setLoadingSlots(false);
      }
    };

    loadSlots();
  }, [fecha, servicio]);

  // Manejar el cambio de fecha (validando fines de semana si es necesario)
  const handleDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedDate = e.target.value;
    if (!selectedDate) {
      setFecha('');
      return;
    }

    const day = new Date(selectedDate + 'T00:00:00').getDay();
    // Solo permitir Lunes (1), Miércoles (3) y Viernes (5)
    const diasPermitidos = [1, 3, 5];
    if (!diasPermitidos.includes(day)) {
      setErrorMessage('Los turnos solo están disponibles los días Lunes, Miércoles y Viernes.');
      setFecha('');
      return;
    }

    setErrorMessage(null);
    setFecha(selectedDate);
  };

  // Crear la reserva
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!servicio || !fecha || !selectedSlot || !nombre || !telefono || !email) {
      setErrorMessage('Por favor, completa todos los campos del formulario.');
      return;
    }

    setSubmitting(true);
    setErrorMessage(null);
    try {
      const response = await createBooking({
        nombre,
        telefono,
        email,
        servicio,
        start: selectedSlot.start,
      });
      setSuccessData(response);
    } catch (err: any) {
      setErrorMessage(err.message || 'Hubo un inconveniente al confirmar tu reserva. Inténtalo de nuevo.');
    } finally {
      setSubmitting(false);
    }
  };

  // Resetear el flujo para una nueva reserva
  const resetForm = () => {
    setServicio(null);
    setFecha('');
    setSlots([]);
    setSelectedSlot(null);
    setNombre('');
    setTelefono('');
    setEmail('');
    setSuccessData(null);
    setErrorMessage(null);
    setAceptaCondiciones(false);
  };

  return (
    <div className="max-w-2xl mx-auto my-8 p-6 sm:p-10 bg-white/60 backdrop-blur-sm rounded-3xl shadow-xl border border-kano-card/50 transition-all duration-300 font-body text-kano-blue-dark tracking-tight">

      {/* Encabezado — Logo */}
      <div className="text-center mb-8">
        <img
          src="/logo.png"
          alt="Kano Espacio de Bienestar"
          className="mx-auto h-20 w-auto object-contain mb-6"
        />
      </div>

      {/* Flujo de Éxito */}
      {successData ? (
        <div className="text-center p-8 bg-kano-card/40 rounded-2xl border border-kano-lavender/40 animate-fadeIn space-y-6">
          <div className="w-16 h-16 bg-kano-lavender/30 text-kano-blue-dark rounded-full flex items-center justify-center mx-auto text-2xl font-bold">
            ✓
          </div>
          <div>
            <h3 className="text-2xl font-title font-semibold text-kano-blue-dark">¡Reserva Registrada!</h3>
            <p className="text-kano-blue-light mt-1 text-sm font-body">
              ¡Gracias por elegirnos! 🤍
            </p>
          </div>

          {/* Datos del Turno */}
          <div className="p-5 bg-white/80 rounded-xl shadow-sm inline-block text-left border border-kano-card text-sm space-y-1.5 w-full max-w-md">
            <p className="text-kano-blue-dark"><strong>Servicio:</strong> {servicio}</p>
            <p className="text-kano-blue-dark"><strong>Cliente:</strong> {nombre}</p>
            <p className="text-kano-blue-dark"><strong>Horario:</strong> {selectedSlot?.label} hs</p>
            <p className="text-kano-blue-dark"><strong>Fecha:</strong> {fecha}</p>
          </div>

          {/* Información de Seña y Pago */}
          <div className="p-5 bg-kano-card/60 rounded-xl border border-kano-lavender/40 text-left text-xs leading-relaxed space-y-3 max-w-md mx-auto text-kano-blue-dark">
            <p className="font-medium">
              Tu turno quedará reservado por <strong>2 horas</strong>. Para confirmarlo, necesitamos que nos envíes el comprobante de la seña por WhatsApp al 1173611250 dentro de ese plazo. Pasado este tiempo sin comprobante, el turno vuelve a quedar disponible.
            </p>
            <p className="font-semibold text-kano-blue-dark bg-kano-lavender/20 p-2.5 rounded-lg text-center text-xs">
              La seña tiene un valor de $6.000 y se descuenta del valor total del servicio.
            </p>
            <div className="bg-white/90 p-3.5 rounded-lg border border-kano-card/80 space-y-1 font-mono text-[11px] text-kano-blue-dark">
              <p><strong>CBU:</strong> 0070371830004022190283</p>
              <p><strong>ALIAS:</strong> kanobienestar</p>
              <p><strong>BANCO:</strong> Galicia</p>
              <p><strong>TITULAR:</strong> Karina Elizabeth Chamorro</p>
            </div>
            <p className="text-kano-blue-light text-[11px]">
              ⚠️ Si cancelás sin aviso o llegás con más de 20 minutos de demora, la seña no se reintegra.
            </p>
            <p className="text-center font-title font-semibold text-sm text-kano-blue-dark pt-1">
              ¡Te esperamos! ✨
            </p>
          </div>

          <div>
            <button
              onClick={resetForm}
              className="px-6 py-3 bg-kano-lavender hover:bg-kano-lavender/80 text-kano-blue-dark font-bold rounded-xl shadow-md transition-all duration-200"
            >
              Realizar otra reserva
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-8">

          {/* PASO 1: Selección de Servicio */}
          <div className="space-y-3">
            <label className="block font-mono text-kano-blue-light text-sm tracking-widest uppercase">
              1. Selecciona el Servicio
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <button
                type="button"
                onClick={() => { setServicio('Masajes'); setSelectedSlot(null); }}
                className={`p-6 rounded-2xl border text-left transition-all duration-300 ease-in-out hover:-translate-y-0.5 ${servicio === 'Masajes'
                    ? 'bg-kano-card border-kano-lavender ring-1 ring-kano-lavender shadow-sm'
                    : 'border-kano-blue-light/20 bg-white/50 hover:bg-kano-card/30 hover:border-kano-blue-light/40'
                  }`}
              >
                <div className="flex justify-between items-center">
                  <span className="text-3xl">💆‍♀️</span>
                  <div className={`w-5 h-5 rounded-full border flex items-center justify-center transition-all ${servicio === 'Masajes' ? 'border-kano-lavender bg-kano-lavender' : 'border-kano-blue-light/30 bg-white'}`}>
                    {servicio === 'Masajes' && <span className="w-1.5 h-1.5 bg-kano-blue-dark rounded-full"></span>}
                  </div>
                </div>
                <h4 className="text-lg font-title font-semibold text-kano-blue-dark mt-4">Masajes</h4>
                <p className="text-kano-blue-light text-xs mt-1 leading-relaxed">Sesiones de relajación y descontracturante corporal (45 min + preparación).</p>
              </button>

              <button
                type="button"
                onClick={() => { setServicio('Reiki'); setSelectedSlot(null); }}
                className={`p-6 rounded-2xl border text-left transition-all duration-300 ease-in-out hover:-translate-y-0.5 ${servicio === 'Reiki'
                    ? 'bg-kano-card border-kano-lavender ring-1 ring-kano-lavender shadow-sm'
                    : 'border-kano-blue-light/20 bg-white/50 hover:bg-kano-card/30 hover:border-kano-blue-light/40'
                  }`}
              >
                <div className="flex justify-between items-center">
                  <span className="text-3xl">✨</span>
                  <div className={`w-5 h-5 rounded-full border flex items-center justify-center transition-all ${servicio === 'Reiki' ? 'border-kano-lavender bg-kano-lavender' : 'border-kano-blue-light/30 bg-white'}`}>
                    {servicio === 'Reiki' && <span className="w-1.5 h-1.5 bg-kano-blue-dark rounded-full"></span>}
                  </div>
                </div>
                <h4 className="text-lg font-title font-semibold text-kano-blue-dark mt-4">Reiki</h4>
                <p className="text-kano-blue-light text-xs mt-1 leading-relaxed">Sesión de armonización y equilibrio energético (45 min + preparación).</p>
              </button>

              <button
                type="button"
                onClick={() => { setServicio('Sesión conjunta'); setSelectedSlot(null); }}
                className={`p-6 rounded-2xl border text-left transition-all duration-300 ease-in-out hover:-translate-y-0.5 ${servicio === 'Sesión conjunta'
                    ? 'bg-kano-card border-kano-lavender ring-1 ring-kano-lavender shadow-sm'
                    : 'border-kano-blue-light/20 bg-white/50 hover:bg-kano-card/30 hover:border-kano-blue-light/40'
                  }`}
              >
                <div className="flex justify-between items-center">
                  <span className="text-3xl">🧘‍♀️🧘‍♂️</span>
                  <div className={`w-5 h-5 rounded-full border flex items-center justify-center transition-all ${servicio === 'Sesión conjunta' ? 'border-kano-lavender bg-kano-lavender' : 'border-kano-blue-light/30 bg-white'}`}>
                    {servicio === 'Sesión conjunta' && <span className="w-1.5 h-1.5 bg-kano-blue-dark rounded-full"></span>}
                  </div>
                </div>
                <h4 className="text-lg font-title font-semibold text-kano-blue-dark mt-4">Sesión conjunta</h4>
                <p className="text-kano-blue-light text-xs mt-1 leading-relaxed">Experiencia integral combinando ambas disciplinas (90 min).</p>
              </button>
            </div>
          </div>

          {/* PASO 2: Selección de Fecha */}
          {servicio && (
            <div className="space-y-3 pt-6 border-t border-kano-card transition-all duration-500 animate-fadeIn">
              <label className="block font-mono text-kano-blue-light text-sm tracking-widest uppercase">
                2. Elige la Fecha
              </label>
              <input
                type="date"
                min={getMinDateStr()}
                value={fecha}
                onChange={handleDateChange}
                onClick={(e) => {
                  try { (e.currentTarget as HTMLInputElement).showPicker(); } catch (_) { }
                }}
                className="w-full p-3.5 rounded-xl border border-kano-blue-light/20 shadow-sm focus:outline-none focus:ring-2 focus:ring-kano-lavender focus:border-transparent text-kano-blue-dark font-body font-medium text-sm transition-all bg-white/60 cursor-pointer"
              />
            </div>
          )}

          {/* PASO 3: Selección de Horarios */}
          {fecha && servicio && (
            <div className="space-y-3 pt-6 border-t border-kano-card transition-all duration-500 animate-fadeIn">
              <label className="block font-mono text-kano-blue-light text-sm tracking-widest uppercase">
                3. Selecciona una Hora Disponible
              </label>

              {loadingSlots ? (
                <div className="flex items-center justify-center py-8 space-x-2 text-kano-blue-light">
                  <svg className="animate-spin h-5 w-5 mr-3" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"></path>
                  </svg>
                  <span className="text-sm font-medium font-body">Buscando turnos libres...</span>
                </div>
              ) : slots.length === 0 ? (
                <div className="text-center p-6 bg-red-50 text-red-700 rounded-xl border border-red-100 text-sm">
                  No hay turnos disponibles para la fecha seleccionada. Por favor, selecciona otro día.
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {slots.map((slot) => {
                    const isSelected = selectedSlot?.start === slot.start;
                    return (
                      <button
                        key={slot.start}
                        type="button"
                        onClick={() => setSelectedSlot(slot)}
                        className={`py-3 px-4 rounded-xl text-sm font-semibold border transition-all duration-200 ${isSelected
                            ? 'bg-kano-lavender text-kano-blue-dark font-bold border-kano-lavender shadow-md'
                            : 'bg-white/60 text-kano-blue-dark border-kano-blue-light/20 hover:border-kano-lavender hover:bg-kano-lavender/20'
                          }`}
                      >
                        {slot.label.split(' - ')[0]} hs
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* PASO 4: Formulario de Datos del Cliente */}
          {selectedSlot && (
            <div className="space-y-4 pt-6 border-t border-kano-card transition-all duration-500 animate-fadeIn">
              <label className="block font-mono text-kano-blue-light text-sm tracking-widest uppercase">
                4. Completa tus Datos de Contacto
              </label>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-kano-blue-light mb-1 font-body">Nombre Completo</label>
                  <input
                    type="text"
                    required
                    value={nombre}
                    onChange={(e) => setNombre(e.target.value)}
                    placeholder="Ej. María López"
                    className="w-full p-3 rounded-xl border border-kano-blue-light/20 shadow-sm focus:outline-none focus:ring-2 focus:ring-kano-lavender focus:border-transparent text-kano-blue-dark text-sm bg-white/60 font-body"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-kano-blue-light mb-1 font-body">Teléfono Móvil</label>
                  <input
                    type="tel"
                    required
                    value={telefono}
                    onChange={(e) => setTelefono(e.target.value)}
                    placeholder="Ej. +54 9 11 1234-5678"
                    className="w-full p-3 rounded-xl border border-kano-blue-light/20 shadow-sm focus:outline-none focus:ring-2 focus:ring-kano-lavender focus:border-transparent text-kano-blue-dark text-sm bg-white/60 font-body"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-kano-blue-light mb-1 font-body">Correo Electrónico</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Ej. maria@correo.com"
                  className="w-full p-3 rounded-xl border border-kano-blue-light/20 shadow-sm focus:outline-none focus:ring-2 focus:ring-kano-lavender focus:border-transparent text-kano-blue-dark text-sm bg-white/60 font-body"
                />
              </div>
            </div>
          )}

          {/* Disclaimer Médico */}
          {selectedSlot && (
            <div className="space-y-3 pt-6 border-t border-kano-card transition-all duration-500 animate-fadeIn">
              <div className="p-4 bg-kano-card/30 rounded-xl border border-kano-lavender/30">
                <p className="text-kano-blue-light text-xs leading-relaxed">
                  Por tu bienestar, si estás embarazada, tuviste una cirugía reciente, tenés lesiones en la piel, problemas cardíacos, marcapasos, osteoporosis, problemas circulatorios o estás en tratamiento anticoagulante, movilidad reducida, fiebre o algún cuadro infeccioso activo, escribinos antes de reservar. Veamos juntas si es posible avanzar con la sesión. No se realizan sesiones a menores de 18 años.
                </p>
                <label className="flex items-center gap-2 mt-3 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={aceptaCondiciones}
                    onChange={(e) => setAceptaCondiciones(e.target.checked)}
                    className="w-4 h-4 rounded border-kano-blue-light/30 text-kano-lavender focus:ring-kano-lavender accent-kano-lavender cursor-pointer"
                  />
                  <span className="text-kano-blue-dark text-xs font-semibold font-body">
                    He leído y comprendo estas condiciones
                  </span>
                </label>
              </div>
            </div>
          )}

          {/* Mensaje de Error global */}
          {errorMessage && (
            <div className="p-4 bg-red-50 text-red-700 rounded-xl text-sm border border-red-100 transition-all">
              {errorMessage}
            </div>
          )}

          {/* Botón de Confirmación */}
          {selectedSlot && (
            <button
              type="submit"
              disabled={submitting || !aceptaCondiciones}
              className={`w-full py-3.5 px-6 rounded-xl font-bold text-base shadow-md transition-all duration-200 ${submitting || !aceptaCondiciones
                  ? 'bg-kano-blue-light/40 text-kano-blue-dark/50 cursor-not-allowed shadow-none'
                  : 'bg-kano-lavender hover:bg-kano-lavender/80 text-kano-blue-dark hover:shadow-lg'
                }`}
            >
              {submitting ? (
                <span className="flex items-center justify-center space-x-2">
                  <svg className="animate-spin h-5 w-5 text-kano-blue-dark" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"></path>
                  </svg>
                  <span>Procesando...</span>
                </span>
              ) : (
                'Confirmar Reserva'
              )}
            </button>
          )}

        </form>
      )}

    </div>
  );
}
