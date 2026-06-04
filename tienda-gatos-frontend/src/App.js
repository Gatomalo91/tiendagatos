import React, { useEffect, useState } from 'react';
import './App.css';

function App() {
  const [productos, setProductos] = useState([]);
  const [carrito, setCarrito] = useState([]);
  const [mostrarCarrito, setMostrarCarrito] = useState(false);

  // ESTADOS PARA AUTENTICACIÓN
  const [usuario, setUsuario] = useState(null);
  const [mostrarAuth, setMostrarAuth] = useState(false);
  const [esLogin, setEsLogin] = useState(true);

  // ESTADOS PARA LOS FORMULARIOS (LOGIN / REGISTRO)
  const [formData, setFormData] = useState({
    nombre: '', rut: '', direccion: '', telefono: '', correo: '', password: ''
  });
  const [errorAuth, setErrorAuth] = useState('');

  // ESTADOS PARA EDICIÓN DE PERFIL
  const [mostrarPerfil, setMostrarPerfil] = useState(false);
  const [perfilData, setPerfilData] = useState({ nombre: '', direccion: '', telefono: '' });
  const [mensajePerfil, setMensajePerfil] = useState({ texto: '', tipo: '' });

  // ESTADO PARA LA NAVEGACIÓN Y FILTROS
  const [categoriaSeleccionada, setCategoriaSeleccionada] = useState('todos');

  // ESTADOS PARA LA RULETA DE PREMIOS
  const [mostrarRuleta, setMostrarRuleta] = useState(false);
  const [girando, setGirando] = useState(false);
  const [anguloGrados, setAnguloGrados] = useState(0);
  const [premioGanado, setPremioGanado] = useState(null);
  const [yaGiroRuleta, setYaGiroRuleta] = useState(false);

  // Lista de premios oficiales de la ruleta
  const premios = [
    { texto: '10% Desc.', color: '#FCE7A6' },
    { texto: 'Envío Gratis', color: '#D1E4F9' },
    { texto: 'Snack Gratis', color: '#C3EAE3' },
    { texto: '5% Desc.', color: '#FCD3D3' },
    { texto: 'Juguete Sorpresa', color: '#E8ECEF' },
    { texto: 'Cupón $5.000', color: '#FFEBB5' }
  ];

  // EFECTO PARA PERSISTENCIA DE SESIÓN Y RULETA
  useEffect(() => {
    const usuarioGuardado = localStorage.getItem('michi_usuario');
    if (usuarioGuardado) {
      const datosUser = JSON.parse(usuarioGuardado);
      setUsuario(datosUser);
      setPerfilData({
        nombre: datosUser.nombre,
        direccion: datosUser.direccion,
        telefono: datosUser.telefono
      });

      // Validar si este usuario específico ya jugó a la ruleta
      const estadoRuleta = localStorage.getItem(`ruleta_${datosUser.id}`);
      if (estadoRuleta) {
        setYaGiroRuleta(true);
        setPremioGanado(estadoRuleta);
      }
    }
  }, []);

  // 1. OBTENER PRODUCTOS DE LA API
  const obtenerProductos = async () => {
    try {
      const response = await fetch('http://localhost:3000/productos');
      const data = await response.json();
      setProductos(data);
    } catch (error) {
      console.error("Error conectando al backend:", error);
    }
  };

  useEffect(() => { obtenerProductos(); }, []);

  // 2. LÓGICA DEL CARRITO
  const agregarAlCarrito = (producto) => {
    setCarrito([...carrito, producto]);
  };

  const eliminarDelCarrito = (indexAEliminar) => {
    setCarrito(carrito.filter((_, index) => index !== indexAEliminar));
  };

  const totalCompra = carrito.reduce((acc, item) => acc + Number(item.price), 0);

  // 3. MANEJO DE INPUTS
  const handleInputChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handlePerfilChange = (e) => {
    setPerfilData({ ...perfilData, [e.target.name]: e.target.value });
  };

  const cerrarSesion = () => {
    setUsuario(null);
    setMostrarPerfil(false);
    setYaGiroRuleta(false);
    setPremioGanado(null);
    localStorage.removeItem('michi_usuario');
  };

  // 4. ENVÍO DE FORMULARIOS (LOGIN / REGISTRO)
  const manejarAuth = async (e) => {
    e.preventDefault();
    setErrorAuth('');
    const url = esLogin ? 'http://localhost:3000/login' : 'http://localhost:3000/registrar';
    
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Algo salió mal');
      }

      if (esLogin) {
        setUsuario(data.usuario);
        localStorage.setItem('michi_usuario', JSON.stringify(data.usuario));
        setPerfilData({
          nombre: data.usuario.nombre,
          direccion: data.usuario.direccion,
          telefono: data.usuario.telefono
        });

        // Cargar el estado de la ruleta del usuario que inicia sesión
        const estadoRuleta = localStorage.getItem(`ruleta_${data.usuario.id}`);
        if (estadoRuleta) {
          setYaGiroRuleta(true);
          setPremioGanado(estadoRuleta);
        }

        setMostrarAuth(false);
        setFormData({ nombre: '', rut: '', direccion: '', telefono: '', correo: '', password: '' });
      } else {
        alert("¡Registro exitoso! Inicia sesión.");
        setEsLogin(true);
      }
    } catch (err) {
      setErrorAuth(err.message);
    }
  };

  // 4.1 ACTUALIZAR PERFIL (PUT)
  const manejarActualizarPerfil = async (e) => {
    e.preventDefault();
    setMensajePerfil({ texto: '', tipo: '' });

    try {
      const response = await fetch(`http://localhost:3000/usuarios/${usuario.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(perfilData)
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'No se pudo actualizar el perfil');
      }

      setUsuario(data.usuario);
      localStorage.setItem('michi_usuario', JSON.stringify(data.usuario));
      setMensajePerfil({ text: "¡Perfil actualizado con éxito! 🐾", tipo: 'exito' });
      setTimeout(() => setMensajePerfil({ texto: '', tipo: '' }), 3000);
    } catch (err) {
      setMensajePerfil({ texto: err.message, tipo: 'error' });
    }
  };

  // 4.2 LÓGICA PARA GIRAR LA RULETA
  const lanzarRuleta = () => {
    if (girando || yaGiroRuleta) return;

    setGirando(true);
    const indicePremio = Math.floor(Math.random() * premios.length);
    const gradosPorSegmento = 60;
    const compensacionFlecha = 90; 
    const giroAdicional = 3600 + (indicePremio * gradosPorSegmento) + (gradosPorSegmento / 2) - compensacionFlecha;
    
    setAnguloGrados(giroAdicional);

    setTimeout(() => {
      setGirando(false);
      const premioObtenido = premios[indicePremio].texto;
      setPremioGanado(premioObtenido);
      setYaGiroRuleta(true);

      if (usuario) {
        localStorage.setItem(`ruleta_${usuario.id}`, premioObtenido);
      } else {
        localStorage.setItem('ruleta_invitado', premioObtenido);
      }
    }, 4000); 
  };

  // 5. ENVIAR PEDIDO POR WHATSAPP
  const enviarWhatsApp = () => {
    const listaProductos = carrito.map(item => `- ${item.name} ($${item.price?.toLocaleString('es-CL')})`).join('%0A');
    const miTelefono = "56952171685";
    
    let infoDespacho = "";
    if (usuario) {
      infoDespacho = `%0A%0A*Datos de Despacho:*%0A- Nombre: ${usuario.nombre}%0A- RUT: ${usuario.rut}%0A- Dirección: ${usuario.direccion}%0A- Teléfono: ${usuario.telefono}%0A- Correo: ${usuario.correo}`;
    } else {
      infoDespacho = `%0A%0A⚠️ *Nota:* Comprado como cliente invitado (Sin registrar).`;
    }

    let textoPremio = premioGanado ? `%0A%0A🎁 *Premio Aplicado:* ${premioGanado}` : "";

    const mensaje = `¡Hola Purr-fect C-A-T-O! 🐾%0A%0AQuiero el siguiente pedido:%0A${listaProductos}%0A%0A*Total: $${totalCompra.toLocaleString('es-CL')}*${textoPremio}${infoDespacho}`;
    window.open(`https://wa.me/${miTelefono}?text=${mensaje}`, '_blank');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FDFBF7] text-[#1E3A5F] antialiased">
      
      {/* BANNER 1: DESPACHO GRATIS POR BLUE EXPRESS (DINÁMICO) */}
      <div className="bg-orange-400 text-white text-center py-2 px-4 text-xs font-black tracking-wider uppercase transition-all shadow-inner">
        {totalCompra >= 50000 ? (
          <span>🎉 ¡Felicidades! Tienes Despacho GRATIS por 🚚 Blue Express</span>
        ) : (
          <span>🚚 Despacho GRATIS por Blue Express en compras sobre $50.000 <span className="text-amber-100 font-medium lowercase">(te faltan ${(50000 - totalCompra).toLocaleString('es-CL')} pesos)</span></span>
        )}
      </div>

      {/* NAVBAR */}
      <nav className="bg-white border-b border-gray-100 sticky top-0 z-50 px-8 py-4 shadow-sm flex justify-between items-center">
        <div className="flex items-center gap-2 cursor-pointer" onClick={() => setCategoriaSeleccionada('todos')}>
          <span className="text-3xl">🐱</span>
          <div className="flex flex-col leading-none">
            <span className="text-[#1E3A5F] font-black text-xl tracking-tight">PURR-FECT</span>
            <span className="text-orange-400 font-extrabold text-lg tracking-widest">C-A-T-O</span>
          </div>
        </div>

        <div className="hidden md:flex items-center gap-6 font-bold text-sm tracking-wide text-[#1E3A5F]">
          <button onClick={() => setCategoriaSeleccionada('todos')} className="hover:text-orange-400 transition">GATOS</button>
          <button onClick={() => setCategoriaSeleccionada('dormir')} className="hover:text-orange-400 transition">DORMIR</button>
          <button onClick={() => setCategoriaSeleccionada('jugar')} className="hover:text-orange-400 transition">JUGAR</button>
          <button onClick={() => setCategoriaSeleccionada('comer')} className="hover:text-orange-400 transition">COMER</button>
          <button onClick={() => setCategoriaSeleccionada('bienestar')} className="hover:text-orange-400 transition">BIENESTAR</button>
          <button onClick={() => setMostrarRuleta(true)} className="text-orange-500 hover:text-orange-600 transition flex items-center gap-1 animate-pulse">🎯 INICIAR RULETA</button>
        </div>

        <div className="flex items-center gap-4">
          <button 
            onClick={() => setMostrarCarrito(true)}
            className="bg-orange-400 hover:bg-orange-500 text-white px-5 py-2.5 rounded-full text-xs font-black tracking-wider flex items-center gap-1 shadow-md transition"
          >
            MI CARRITO ({carrito.length})
          </button>

          {usuario ? (
            <div className="flex items-center gap-2">
              <button 
                onClick={() => { setMostrarPerfil(true); setMensajePerfil({ texto: '', tipo: '' }); }}
                className="w-9 h-9 bg-gray-100 hover:bg-orange-100 rounded-full flex items-center justify-center text-sm transition"
              >
                👤
              </button>
              <button onClick={cerrarSesion} className="text-xs text-red-400 hover:underline">Salir</button>
            </div>
          ) : (
            <button 
              onClick={() => { setMostrarAuth(true); setErrorAuth(''); }}
              className="w-9 h-9 bg-gray-100 hover:bg-gray-200 rounded-full flex items-center justify-center text-sm transition"
            >
              👤
            </button>
          )}
          <span className="text-gray-400 text-lg cursor-pointer hover:text-[#1E3A5F]">🔍</span>
        </div>
      </nav>

      {/* CUERPO PRINCIPAL */}
      <div className="w-full max-w-7xl mx-auto px-6 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* COLUMNA IZQUIERDA */}
        <div className="lg:col-span-8 space-y-12">
          
          {/* BANNER HERO PRINCIPAL */}
          <div className="relative bg-[#E8ECEF] rounded-3xl overflow-hidden min-h-[420px] flex items-center p-8 md:p-12 shadow-sm">
            <div className="absolute inset-0 z-0">
              <img 
                src="https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?q=80&w=1000&auto=format&fit=crop" 
                className="w-full h-full object-cover object-center opacity-90" 
                alt="Michi" 
              />
              <div className="absolute inset-0 bg-gradient-to-r from-white/40 via-transparent to-transparent"></div>
            </div>

            <div className="relative z-10 max-w-md space-y-4">
              <h2 className="text-[#1E3A5F] text-4xl md:text-5xl font-black tracking-tight leading-tight uppercase">
                Dale a tu gato el lujo que merece
              </h2>
              {premioGanado && (
                <div className="bg-orange-500 text-white font-black text-xs px-4 py-2 rounded-xl inline-block shadow-md">
                  🎉 ¡Premio activo: {premioGanado}!
                </div>
              )}
              <p className="text-[#1E3A5F]/80 text-sm font-semibold">
                Diseño, calidad y felicidad en cada accesorio.
              </p>
              <button 
                onClick={() => setMostrarRuleta(true)}
                className="bg-orange-400 hover:bg-orange-500 text-white font-black text-xs tracking-widest px-6 py-3 rounded-full shadow-lg transition uppercase"
              >
                Girar Ruleta de Premios 🎁
              </button>
            </div>
          </div>

          {/* DIV INTERMEDIO: SECCIÓN EXCLUSIVA PARA NUEVOS USUARIOS */}
          {!usuario && (
            <div className="relative rounded-3xl overflow-hidden min-h-[220px] flex items-center p-8 shadow-md border border-amber-100">
              <div className="absolute inset-0 z-0">
                <img 
                  src="https://images.unsplash.com/photo-1533743983669-94fa5c4338ec?q=80&w=1000&auto=format&fit=crop" 
                  className="w-full h-full object-cover object-center" 
                  alt="Gatito jugando" 
                />
                <div className="absolute inset-0 bg-gradient-to-r from-[#1E3A5F]/95 via-[#1E3A5F]/80 to-transparent"></div>
              </div>

              <div className="relative z-10 w-full flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="max-w-md space-y-2 text-left">
                  <span className="bg-orange-400 text-white font-black text-[10px] tracking-widest px-3 py-1 rounded-full uppercase">
                    ¡Oportunidad Purr-fecta! 🐾
                  </span>
                  <h3 className="text-white text-2xl font-black tracking-tight uppercase">
                    Nuevos Usuarios: 10% Descuento
                  </h3>
                  <p className="text-white/80 text-xs font-medium leading-relaxed">
                    Únete hoy a nuestra comunidad. Crea tu cuenta en un par de clics y obtén un <strong>10% de descuento en el total</strong> de tu primera compra.
                  </p>
                </div>
                
                <div className="flex-shrink-0">
                  <button 
                    onClick={() => { setEsLogin(false); setMostrarAuth(true); }}
                    className="w-full md:w-auto bg-orange-400 hover:bg-orange-500 text-white font-black text-xs tracking-wider px-6 py-4 rounded-2xl uppercase transition shadow-lg hover:scale-105 transform duration-200"
                  >
                    Nuevos Usuarios 10% Descuento 👤
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* SECCIÓN EXPLORA POR CATEGORÍA */}
          <div className="space-y-6 text-center lg:text-left">
            <h3 className="text-[#1E3A5F] text-xl font-black tracking-wider uppercase text-center">Explora por Categoría</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
              
              <div className="bg-[#D1E4F9] rounded-full p-6 flex flex-col items-center justify-between text-center aspect-square shadow-sm max-w-[220px] mx-auto">
                <div className="w-24 h-24 rounded-full overflow-hidden bg-white/60 p-2">
                  <img src="https://images.unsplash.com/photo-1545249390-6bdfa286032f?w=150" className="w-full h-full object-cover rounded-full" alt="Descanso"/>
                </div>
                <div className="space-y-2">
                  <span className="text-xs font-black tracking-tight text-[#1E3A5F] block uppercase leading-tight">Descanso con estilo</span>
                  <button onClick={() => setCategoriaSeleccionada('dormir')} className="bg-[#A4C4EB] text-white text-[10px] font-black px-4 py-1.5 rounded-full uppercase hover:bg-orange-400 transition">Ver más</button>
                </div>
              </div>

              <div className="bg-[#FCE7A6] rounded-full p-6 flex flex-col items-center justify-between text-center aspect-square shadow-sm max-w-[220px] mx-auto">
                <div className="w-24 h-24 rounded-full overflow-hidden bg-white/60 p-2">
                  <img src="https://images.unsplash.com/photo-1573865526739-10659fec78a5?w=150" className="w-full h-full object-cover rounded-full" alt="Diversión"/>
                </div>
                <div className="space-y-2">
                  <span className="text-xs font-black tracking-tight text-[#1E3A5F] block uppercase leading-tight">Diversión garantizada</span>
                  <button onClick={() => setCategoriaSeleccionada('jugar')} className="bg-[#E5C973] text-white text-[10px] font-black px-4 py-1.5 rounded-full uppercase hover:bg-orange-400 transition">Ver más</button>
                </div>
              </div>

              <div className="bg-[#C3EAE3] rounded-full p-6 flex flex-col items-center justify-between text-center aspect-square shadow-sm max-w-[220px] mx-auto">
                <div className="w-24 h-24 rounded-full overflow-hidden bg-white/60 p-2">
                  <img src="https://images.unsplash.com/photo-1608848461950-0fe51dfc41cb?w=150" className="w-full h-full object-cover rounded-full" alt="Bienestar"/>
                </div>
                <div className="space-y-2">
                  <span className="text-xs font-black tracking-tight text-[#1E3A5F] block uppercase leading-tight">Bienestar y cuidado</span>
                  <button onClick={() => setCategoriaSeleccionada('bienestar')} className="bg-[#99D2C6] text-white text-[10px] font-black px-4 py-1.5 rounded-full uppercase hover:bg-orange-400 transition">Ver más</button>
                </div>
              </div>

            </div>
          </div>

          {/* TESTIMONIOS */}
          <div className="space-y-6 pt-4">
            <h3 className="text-[#1E3A5F] text-xl font-black tracking-wider uppercase text-center">¡Lo que dicen nuestros clientes!</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm space-y-3">
                <img src="https://images.unsplash.com/photo-1533738363-b7f9aef128ce?w=300" className="w-full h-32 object-cover rounded-xl" alt="Testimonio"/>
                <p className="text-xs text-gray-500 italic leading-relaxed">"Excelente calidad en los rascadores. Mis gatitos pasan horas jugando allí."</p>
                <span className="text-[10px] font-bold text-orange-400 block">⭐ Camila R. (Santiago)</span>
              </div>
              <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm space-y-3">
                <img src="https://images.unsplash.com/photo-1519052537078-e6302a4968d4?w=300" className="w-full h-32 object-cover rounded-xl" alt="Testimonio"/>
                <p className="text-xs text-gray-500 italic leading-relaxed">"La fuente de agua tecnológica cambió la vida de mi gato flojo."</p>
                <span className="text-[10px] font-bold text-orange-400 block">⭐ Francisco G. (Chiguayante)</span>
              </div>
              <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm space-y-3">
                <img src="https://images.unsplash.com/photo-1543466835-00a7907e9de1?w=300" className="w-full h-32 object-cover rounded-xl" alt="Testimonio"/>
                <p className="text-xs text-gray-500 italic leading-relaxed">"Muy buena atención y los collares inteligentes son súper cómodos."</p>
                <span className="text-[10px] font-bold text-orange-400 block">⭐ Andrea M. (Rancagua)</span>
              </div>
            </div>
          </div>

        </div>

        {/* COLUMNA DERECHA: PRODUCTOS */}
        <div className="lg:col-span-4 bg-white border border-gray-100 rounded-3xl p-6 shadow-sm h-fit space-y-6">
          <div className="text-center border-b border-gray-100 pb-4">
            <h3 className="text-[#1E3A5F] text-lg font-black tracking-tight uppercase">Productos Destacados</h3>
            <p className="text-xs text-gray-400">Filtrando por: {categoriaSeleccionada.toUpperCase()}</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-6">
            {productos
              .filter(p => categoriaSeleccionada === 'todos' || p.category === categoriaSeleccionada)
              .map((p) => (
                <div key={p.id} className="bg-[#FDFBF7] border border-gray-100 rounded-2xl p-4 flex flex-col justify-between space-y-3 transition hover:shadow-md">
                  <div className="h-40 w-full overflow-hidden rounded-xl bg-gray-100">
                    <img src={`https://loremflickr.com/400/400/cat,rascador,${p.id}`} className="w-full h-full object-cover" alt={p.name} />
                  </div>
                  <div>
                    <h4 className="text-xs font-black text-[#1E3A5F] tracking-tight leading-tight uppercase">{p.name}</h4>
                    <p className="text-gray-400 text-[10px] line-clamp-2 leading-relaxed font-light">{p.description}</p>
                  </div>
                  <div className="flex justify-between items-center pt-2 border-t border-gray-100">
                    <span className="text-sm font-black text-[#1E3A5F]">${p.price?.toLocaleString('es-CL')}</span>
                    <button 
                      onClick={() => agregarAlCarrito(p)}
                      className="bg-orange-400 hover:bg-orange-500 text-white font-black text-[10px] px-3 py-1.5 rounded-full uppercase tracking-wider transition"
                    >
                      Añadir
                    </button>
                  </div>
                </div>
              ))}
          </div>
        </div>

      </div>

      {/* FOOTER */}
      <footer className="mt-auto bg-[#1E3A5F] text-white/80 text-xs px-8 py-12 border-t border-white/10">
        <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-8">
          <div>
            <h5 className="font-black text-white uppercase tracking-wider text-sm mb-3">Conócenos</h5>
            <ul className="space-y-1.5 text-white/60">
              <li className="hover:text-orange-400 cursor-pointer">Quiénes somos</li>
              <li className="hover:text-orange-400 cursor-pointer">Nuestras tiendas</li>
            </ul>
          </div>
          <div>
            <h5 className="font-black text-white uppercase tracking-wider text-sm mb-3">Ayuda</h5>
            <ul className="space-y-1.5 text-white/60">
              <li className="hover:text-orange-400 cursor-pointer">Envío y devoluciones</li>
              <li className="hover:text-orange-400 cursor-pointer">Contacto</li>
            </ul>
          </div>
          <div>
            <h5 className="font-black text-white uppercase tracking-wider text-sm mb-3">Boletín Purr-fect</h5>
            <p className="text-white/60 mb-2">¡Recibe un 10% de descuento en tu primera compra!</p>
          </div>
        </div>
      </footer>

      {/* MODAL FLOTANTE DE LA RULETA DE PREMIOS */}
      {mostrarRuleta && (
        <div className="fixed inset-0 z-[150] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-gray-950/70 backdrop-blur-md" onClick={() => !girando && setMostrarRuleta(false)}></div>
          <div className="relative bg-white border border-gray-100 w-full max-w-sm rounded-3xl p-8 shadow-2xl text-[#1E3A5F] text-center">
            <button onClick={() => !girando && setMostrarRuleta(false)} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 text-xl">✕</button>
            
            <h2 className="text-xl font-black uppercase tracking-tight mb-2">🎰 Ruleta de Premios 🎰</h2>
            <p className="text-xs text-gray-400 mb-6 font-medium">Prueba tu suerte y gana increíbles ventajas para tu michi</p>

            <div className="relative w-64 h-64 mx-auto mb-6 flex items-center justify-center">
              <div className="absolute -top-2 z-30 text-3xl transform -translate-y-1/4">🔻</div>
              
              <div 
                className="w-full h-full rounded-full border-4 border-[#1E3A5F] relative overflow-hidden bg-gray-100 shadow-inner"
                style={{ 
                  transform: `rotate(${anguloGrados}deg)`,
                  transition: girando ? 'transform 4s cubic-bezier(0.25, 0.1, 0.25, 1)' : 'none'
                }}
              >
                {premios.map((p, index) => (
                  <div 
                    key={index}
                    className="segmento-ruleta"
                    style={{ 
                      backgroundColor: p.color,
                      transform: `rotate(${index * 60}deg)`
                    }}
                  >
                    <span 
                      className="absolute font-black text-[9px] uppercase tracking-tighter text-[#1E3A5F]"
                      style={{
                        transform: 'rotate(30deg) translate(35px, 15px)',
                        display: 'block',
                        whiteSpace: 'nowrap'
                      }}
                    >
                      {p.texto}
                    </span>
                  </div>
                ))}
              </div>
              <div className="absolute w-10 h-10 bg-[#1E3A5F] border-4 border-white rounded-full z-20 flex items-center justify-center text-white text-xs font-bold">🐾</div>
            </div>

            {premioGanado ? (
              <div className="space-y-4">
                <div className="bg-green-50 border border-green-200 text-green-700 p-3 rounded-xl text-xs font-bold">
                  🎉 ¡Felicidades! Ganaste: <span className="text-orange-500 uppercase">{premioGanado}</span>
                </div>
                <p className="text-[10px] text-gray-400">El premio se incluirá automáticamente al enviar tu pedido por WhatsApp.</p>
              </div>
            ) : (
              <button
                onClick={lanzarRuleta}
                disabled={girando || yaGiroRuleta}
                className="w-full bg-orange-400 hover:bg-orange-500 text-white font-black py-3 rounded-xl transition shadow-md uppercase text-xs tracking-wider disabled:bg-gray-200 disabled:text-gray-400 disabled:cursor-not-allowed"
              >
                {girando ? 'Girando la suerte...' : '¡Probar Suerte! 🐾'}
              </button>
            )}
          </div>
        </div>
      )}

      {/* VENTANA MODAL: LOGIN / REGISTRO */}
      {/* VENTANA MODAL: LOGIN / REGISTRO */}
      {mostrarAuth && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-gray-950/70 backdrop-blur-md" onClick={() => setMostrarAuth(false)}></div>
          <div className="relative bg-white border border-gray-100 w-full max-w-md rounded-3xl p-8 shadow-2xl text-[#1E3A5F]">
            <button onClick={() => setMostrarAuth(false)} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 text-xl">✕</button>
            <h2 className="text-2xl font-black mb-6 text-center tracking-tight uppercase">{esLogin ? 'Iniciar Sesión' : 'Crear Cuenta'}</h2>
            {errorAuth && <div className="bg-red-500/10 border border-red-200 text-red-600 p-3 rounded-xl text-xs mb-4 text-center font-semibold">{errorAuth}</div>}
            <form onSubmit={manejarAuth} className="space-y-4">
              {!esLogin && (
                <>
                  <div>
                    <label className="text-[10px] font-black uppercase text-gray-400 tracking-wider">Nombre Completo</label>
                    <input type="text" name="nombre" required onChange={handleInputChange} value={formData.nombre} className="w-full bg-gray-50 border border-gray-200 rounded-xl p-3 mt-1 focus:outline-none focus:border-orange-400 text-xs" />
                  </div>
                  <div>
                    <label className="text-[10px] font-black uppercase text-gray-400 tracking-wider">RUT</label>
                    <input type="text" name="rut" required onChange={handleInputChange} value={formData.rut} className="w-full bg-gray-50 border border-gray-200 rounded-xl p-3 mt-1 focus:outline-none focus:border-orange-400 text-xs" />
                  </div>
                  <div>
                    <label className="text-[10px] font-black uppercase text-gray-400 tracking-wider">Dirección de Envío</label>
                    <input type="text" name="direccion" required onChange={handleInputChange} value={formData.direccion} className="w-full bg-gray-50 border border-gray-200 rounded-xl p-3 mt-1 focus:outline-none focus:border-orange-400 text-xs" />
                  </div>
                  <div>
                    <label className="text-[10px] font-black uppercase text-gray-400 tracking-wider">Teléfono</label>
                    <input type="text" name="telefono" required onChange={handleInputChange} value={formData.telefono} className="w-full bg-gray-50 border border-gray-200 rounded-xl p-3 mt-1 focus:outline-none focus:border-orange-400 text-xs" />
                  </div>
                </>
              )}
              <div>
                <label className="text-[10px] font-black uppercase text-gray-400 tracking-wider">Correo Electrónico</label>
                <input type="email" name="correo" required onChange={handleInputChange} value={formData.correo} className="w-full bg-gray-50 border border-gray-200 rounded-xl p-3 mt-1 focus:outline-none focus:border-orange-400 text-xs" />
              </div>
              <div>
                <label className="text-[10px] font-black uppercase text-gray-400 tracking-wider">Contraseña</label>
                <input type="password" name="password" required onChange={handleInputChange} value={formData.password} className="w-full bg-gray-50 border border-gray-200 rounded-xl p-3 mt-1 focus:outline-none focus:border-orange-400 text-xs" />
              </div>
              <button type="submit" className="w-full bg-orange-400 hover:bg-orange-500 text-white font-black py-3 rounded-xl transition shadow-md mt-4 uppercase text-xs tracking-wider">
                {esLogin ? 'Entrar 🐾' : 'Registrarse 🐾'}
              </button>
            </form>

            {/* 🆕 BOTÓN INTERACTIVO PARA CAMBIAR ENTRE LOGIN Y REGISTRO */}
            <div className="text-center mt-6 pt-4 border-t border-gray-100">
              <p className="text-xs text-gray-400 font-medium">
                {esLogin ? '¿No tienes una cuenta aún?' : '¿Ya tienes una cuenta registrada?'}
              </p>
              <button
                onClick={() => { setEsLogin(!esLogin); setErrorAuth(''); }}
                className="text-orange-400 hover:text-orange-500 font-black text-xs uppercase tracking-wider mt-1 underline transition"
              >
                {esLogin ? 'Crear una Cuenta' : 'Iniciar Sesión'}
              </button>
            </div>

          </div>
        </div>
      )}

      {/* VENTANA MODAL: MI PERFIL */}
      {mostrarPerfil && usuario && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-gray-950/70 backdrop-blur-md" onClick={() => setMostrarPerfil(false)}></div>
          <div className="relative bg-white border border-gray-100 w-full max-w-md rounded-3xl p-8 shadow-2xl text-[#1E3A5F]">
            <button onClick={() => setMostrarPerfil(false)} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 text-xl">✕</button>
            <h2 className="text-2xl font-black mb-2 text-center tracking-tight uppercase">Editar Perfil</h2>
            {mensajePerfil.texto && (
              <div className={`p-3 rounded-xl text-xs mb-4 text-center font-semibold border ${
                mensajePerfil.tipo === 'exito' ? 'bg-green-50 border-green-200 text-green-700' : 'bg-red-50 border-red-200 text-red-700'
              }`}>
                {mensajePerfil.texto}
              </div>
            )}
            <form onSubmit={manejarActualizarPerfil} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-black uppercase text-gray-400 tracking-wider">RUT</label>
                  <input type="text" disabled value={usuario.rut} className="w-full bg-gray-100 border border-gray-200 rounded-xl p-3 mt-1 text-gray-400 text-xs cursor-not-allowed" />
                </div>
                <div>
                  <label className="text-[10px] font-black uppercase text-gray-400 tracking-wider">Correo</label>
                  <input type="text" disabled value={usuario.correo} className="w-full bg-gray-100 border border-gray-200 rounded-xl p-3 mt-1 text-gray-400 text-xs cursor-not-allowed" />
                </div>
              </div>
              <div>
                <label className="text-[10px] font-black uppercase text-gray-400 tracking-wider">Nombre Completo</label>
                <input type="text" name="nombre" required onChange={handlePerfilChange} value={perfilData.nombre} className="w-full bg-gray-50 border border-gray-200 rounded-xl p-3 mt-1 focus:outline-none focus:border-orange-400 text-xs" />
              </div>
              <div>
                <label className="text-[10px] font-black uppercase text-gray-400 tracking-wider">Dirección de Envío</label>
                <input type="text" name="direccion" required onChange={handlePerfilChange} value={perfilData.direccion} className="w-full bg-gray-50 border border-gray-200 rounded-xl p-3 mt-1 focus:outline-none focus:border-orange-400 text-xs" />
              </div>
              <div>
                <label className="text-[10px] font-black uppercase text-gray-400 tracking-wider">Teléfono</label>
                <input type="text" name="telefono" required onChange={handlePerfilChange} value={perfilData.telefono} className="w-full bg-gray-50 border border-gray-200 rounded-xl p-3 mt-1 focus:outline-none focus:border-orange-400 text-xs" />
              </div>
              <button type="submit" className="w-full bg-orange-400 hover:bg-orange-500 text-white font-black py-3 rounded-xl transition shadow-lg mt-4 uppercase text-xs tracking-wider">
                Guardar Cambios 🐾
              </button>
            </form>
          </div>
        </div>
      )}

      {/* PANEL LATERAL DEL CARRITO */}
      {mostrarCarrito && (
        <div className="fixed inset-0 z-[120] flex justify-end">
          <div className="absolute inset-0 bg-gray-950/60 backdrop-blur-sm" onClick={() => setMostrarCarrito(false)}></div>
          <div className="relative w-full max-w-lg bg-white h-full shadow-2xl flex flex-col border-l border-gray-100 text-[#1E3A5F]">
            <div className="p-8 border-b border-gray-100 flex justify-between items-center">
              <h2 className="text-2xl font-black uppercase tracking-tight">Tu Carrito</h2>
              <button onClick={() => setMostrarCarrito(false)} className="text-gray-400 hover:text-gray-600 text-3xl">✕</button>
            </div>
            <div className="flex-grow p-8 overflow-y-auto space-y-6">
              {carrito.length === 0 ? (
                <div className="text-center py-24 text-gray-400"><span className="text-7xl block mb-4">😿</span><p className="text-sm font-bold">Carrito vacío</p></div>
              ) : (
                carrito.map((item, index) => (
                  <div key={index} className="flex gap-4 p-4 rounded-2xl border border-gray-100 bg-gray-50">
                    <div className="w-16 h-16 bg-gray-200 rounded-xl overflow-hidden flex-shrink-0">
                      <img src={`https://loremflickr.com/200/200/cat,${item.id}`} className="w-full h-full object-cover" alt={item.name}/>
                    </div>
                    <div className="flex-grow flex flex-col justify-center">
                      <p className="font-black text-xs uppercase text-[#1E3A5F]">{item.name}</p>
                      <p className="text-orange-400 font-black text-lg">${item.price?.toLocaleString('es-CL')}</p>
                    </div>
                    <button onClick={() => eliminarDelCarrito(index)} className="text-gray-400 hover:text-red-500 text-lg px-2">✕</button>
                  </div>
                ))
              )}
            </div>
            {carrito.length > 0 && (
              <div className="p-8 bg-gray-50 border-t border-gray-100 mt-auto">
                <div className="flex justify-between items-center mb-6">
                  <span className="text-gray-400 font-black uppercase text-xs tracking-wider">Total a Pagar</span>
                  <span className="text-3xl font-black tracking-tight">${totalCompra.toLocaleString('es-CL')}</span>
                </div>
                <button onClick={enviarWhatsApp} className="w-full bg-[#25D366] text-white py-4 rounded-2xl font-black text-md hover:bg-[#20ba56] shadow-md transition uppercase tracking-wider text-center">
                  Finalizar Pedido por WhatsApp 📱
                </button>
              </div>
            )}
          </div>
        </div>
      )}

    </div>
  );
}

export default App;