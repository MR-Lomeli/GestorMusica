import { useState, useEffect } from 'react';
import { ref, push, set, onValue, update, remove } from "firebase/database";
import { db } from './firebase';

function App() {
  // Estados Globales
  const [albumes, setAlbumes] = useState([]);
  const [canciones, setCanciones] = useState([]);
  const [busqueda, setBusqueda] = useState('');
  const [albumSeleccionado, setAlbumSeleccionado] = useState(null);

  // Estado para Notificaciones y UI
  const [notificacion, setNotificacion] = useState({ visible: false, mensaje: '' });
  const [letraExpandida, setLetraExpandida] = useState(null); // Controla qué letra está abierta

  // Estados de Control para Edición
  const [idAlbumEditando, setIdAlbumEditando] = useState(null);
  const [idCancionEditando, setIdCancionEditando] = useState(null);

  // Estados Formulario Álbum
  const [tituloAlbum, setTituloAlbum] = useState('');
  const [artistaAlbum, setArtistaAlbum] = useState('');
  const [anoAlbum, setAnoAlbum] = useState('');

  // Estados Formulario Canción
  const [tituloCancion, setTituloCancion] = useState('');
  const [artistaCancion, setArtistaCancion] = useState('');
  const [version, setVersion] = useState('Original');
  const [calidad, setCalidad] = useState('MP3 - 320kbps');
  const [fuente, setFuente] = useState('');
  const [notas, setNotas] = useState('');
  const [letra, setLetra] = useState(''); // NUEVO: Estado para la letra

  const mostrarToast = (mensaje) => {
    setNotificacion({ visible: true, mensaje });
    setTimeout(() => {
      setNotificacion({ visible: false, mensaje: '' });
    }, 3000);
  };

  const toggleLetra = (id) => {
    setLetraExpandida(letraExpandida === id ? null : id);
  };

  // Cargar datos
  useEffect(() => {
    const albumesRef = ref(db, 'albumes');
    onValue(albumesRef, (snapshot) => {
      const data = snapshot.val();
      setAlbumes(data ? Object.keys(data).map(key => ({ id: key, ...data[key] })) : []);
    });

    const cancionesRef = ref(db, 'canciones');
    onValue(cancionesRef, (snapshot) => {
      const data = snapshot.val();
      setCanciones(data ? Object.keys(data).map(key => ({ id: key, ...data[key] })) : []);
    });
  }, []);

  // Álbum CRUD
  const manejarFormularioAlbum = async (e) => {
    e.preventDefault();
    try {
      const payload = { titulo: tituloAlbum, artista: artistaAlbum, ano: anoAlbum || 'N/A' };
      if (idAlbumEditando) {
        await update(ref(db, `albumes/${idAlbumEditando}`), payload);
        setIdAlbumEditando(null);
        mostrarToast('📝 Álbum actualizado con éxito');
      } else {
        await set(push(ref(db, 'albumes')), payload);
        mostrarToast('💿 Álbum registrado correctamente');
      }
      setTituloAlbum(''); setArtistaAlbum(''); setAnoAlbum('');
    } catch (error) {
      mostrarToast('❌ Error al procesar el álbum');
    }
  };

  const activarEdicionAlbum = (album, e) => {
    e.stopPropagation();
    setIdAlbumEditando(album.id);
    setTituloAlbum(album.titulo);
    setArtistaAlbum(album.artista);
    setAnoAlbum(album.ano === 'N/A' ? '' : album.ano);
  };

  const eliminarAlbum = async (idAlbum, e) => {
    e.stopPropagation();
    if (window.confirm('¿Seguro que deseas eliminar este álbum? También se borrarán sus canciones.')) {
      try {
        await remove(ref(db, `albumes/${idAlbum}`));
        const cancionesAsociadas = canciones.filter(c => c.id_album === idAlbum);
        for (const cancion of cancionesAsociadas) {
          await remove(ref(db, `canciones/${cancion.id}`));
        }
        if (albumSeleccionado?.id === idAlbum) setAlbumSeleccionado(null);
        mostrarToast('🗑️ Álbum y canciones eliminados');
      } catch (error) {
        mostrarToast('❌ Error al eliminar el álbum');
      }
    }
  };

  // Canción CRUD
  const manejarFormularioCancion = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        id_album: albumSeleccionado.id,
        titulo: tituloCancion,
        artista: artistaCancion.trim() !== '' ? artistaCancion : albumSeleccionado.artista,
        version,
        calidad,
        fuente: fuente || 'N/A',
        notas: notas || '',
        letra: letra || '' // Agregamos la letra al payload
      };

      if (idCancionEditando) {
        await update(ref(db, `canciones/${idCancionEditando}`), payload);
        setIdCancionEditando(null);
        mostrarToast('⚡ Pista actualizada con éxito');
      } else {
        await set(push(ref(db, 'canciones')), payload);
        mostrarToast('🎵 Pista añadida al catálogo');
      }

      // Limpiar formulario completo
      setTituloCancion(''); setArtistaCancion(''); setVersion('Original'); setCalidad('MP3 - 320kbps'); setFuente(''); setNotas(''); setLetra('');
    } catch (error) {
      mostrarToast('❌ Error al procesar la pista');
    }
  };

  const activarEdicionCancion = (cancion) => {
    setIdCancionEditando(cancion.id);
    setTituloCancion(cancion.titulo);
    setArtistaCancion(cancion.artista === albumSeleccionado.artista ? '' : cancion.artista);
    setVersion(cancion.version);
    setCalidad(cancion.calidad);
    setFuente(cancion.fuente === 'N/A' ? '' : cancion.fuente);
    setNotas(cancion.notas || '');
    setLetra(cancion.letra || '');
  };

  const eliminarCancion = async (idCancion) => {
    if (window.confirm('¿Seguro que deseas eliminar esta pista del catálogo?')) {
      try {
        await remove(ref(db, `canciones/${idCancion}`));
        mostrarToast('🗑️ Pista eliminada del catálogo');
      } catch (error) {
        mostrarToast('❌ Error al eliminar la pista');
      }
    }
  };

  const cancelarEdicion = () => {
    setIdAlbumEditando(null); setTituloAlbum(''); setArtistaAlbum(''); setAnoAlbum('');
    setIdCancionEditando(null); setTituloCancion(''); setArtistaCancion(''); setVersion('Original'); setCalidad('MP3 - 320kbps'); setFuente(''); setNotas(''); setLetra('');
  };

  const resultadosBusqueda = canciones.filter(cancion => {
    const termino = busqueda.toLowerCase();
    const albumDeCancion = albumes.find(a => a.id === cancion.id_album);
    const nombreAlbum = albumDeCancion ? albumDeCancion.titulo.toLowerCase() : '';

    return (
      cancion.titulo.toLowerCase().includes(termino) ||
      cancion.artista.toLowerCase().includes(termino) ||
      nombreAlbum.includes(termino)
    );
  });

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans p-6 selection:bg-red-500/30 relative">
      
      {/* ALERTA TOAST */}
      {notificacion.visible && (
        <div className="fixed top-5 right-5 z-50 bg-slate-900 text-red-400 px-5 py-3 rounded-xl border border-red-500/40 shadow-[0_0_20px_rgba(239,68,68,0.3)] animate-bounce font-medium text-sm flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-red-500 animate-ping"></span>
          {notificacion.mensaje}
        </div>
      )}

      <header className="max-w-5xl mx-auto mb-6 border-b border-red-900/50 pb-4">
        <h1 className="text-4xl font-black bg-gradient-to-r from-red-500 via-rose-500 to-orange-500 bg-clip-text text-transparent drop-shadow-[0_0_15px_rgba(239,68,68,0.5)]">
          Gestor Musical
        </h1>
      </header>

      <main className="max-w-5xl mx-auto flex flex-col gap-6">
        
        {/* BUSCADOR GLOBAL */}
        <section className="bg-slate-900 p-4 rounded-xl border border-red-500/20 shadow-[0_0_15px_rgba(239,68,68,0.05)]">
          <input 
            type="text" 
            placeholder="🔍 Buscar canción, artista o álbum para comprobar duplicados..." 
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            className="w-full bg-slate-950 border border-red-500/30 rounded-lg p-3 text-sm focus:outline-none focus:border-red-500 text-red-400 placeholder-slate-600 transition-all"
          />
        </section>

        {/* RESULTADOS BÚSQUEDA */}
        {busqueda ? (
          <section className="bg-slate-900 p-6 rounded-xl border border-red-500/20">
            <h2 className="text-red-400 font-bold mb-4">Resultados Globales ({resultadosBusqueda.length})</h2>
            <div className="flex flex-col gap-3">
              {resultadosBusqueda.length === 0 ? (
                <p className="text-emerald-400 bg-emerald-950/30 p-4 rounded border border-emerald-900/50">✨ No tienes esta pista. Puedes descargarla de forma segura.</p>
              ) : (
                resultadosBusqueda.map(cancion => {
                  const album = albumes.find(a => a.id === cancion.id_album);
                  return (
                    <div key={cancion.id} className="bg-slate-950 rounded-xl border border-slate-800 flex flex-col overflow-hidden transition-all hover:border-slate-700">
                      <div className="flex">
                        {cancion.letra && cancion.letra.trim() !== '' && (
                          <button onClick={() => toggleLetra(cancion.id)} title="Ver Letra" className="w-14 flex-shrink-0 bg-slate-900 border-r border-slate-800 flex items-center justify-center text-slate-500 hover:text-cyan-400 hover:bg-slate-800 transition-all cursor-pointer">
                            <span className="text-xl">📖</span>
                          </button>
                        )}
                        <div className="p-4 flex-grow flex flex-col gap-2">
                          <div className="flex justify-between items-center">
                            <div>
                              <span className="font-bold text-slate-200">{cancion.titulo}</span>
                              <span className="ml-2 text-xs bg-red-500/10 text-red-400 px-2 py-0.5 rounded border border-red-500/20">{cancion.version}</span>
                              <p className="text-xs text-slate-500 mt-1">
                                {cancion.artista} • <span className="italic">{album?.titulo}</span>
                                {cancion.fuente && cancion.fuente !== 'N/A' && (
                                  <> • {cancion.fuente.startsWith('http') ? <a href={cancion.fuente} target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:underline">Link fuente</a> : <span className="text-slate-400">{cancion.fuente}</span>}</>
                                )}
                              </p>
                            </div>
                            <span className="text-xs text-slate-400 font-mono bg-slate-900 px-2 py-1 rounded">{cancion.calidad}</span>
                          </div>
                          {cancion.notas && <p className="text-xs text-slate-400 bg-slate-900/50 p-2 rounded border border-slate-800/60 italic">📝 Notas: {cancion.notas}</p>}
                        </div>
                      </div>
                      
                      {/* PANEL DESPLEGABLE DE LETRA */}
                      {letraExpandida === cancion.id && (
                        <div className="bg-slate-900 border-t border-slate-800 p-5">
                          <h4 className="text-xs font-bold text-cyan-500 mb-3 uppercase tracking-wider">Letra de la canción</h4>
                          <pre className="text-sm text-slate-300 font-sans whitespace-pre-wrap leading-relaxed max-h-60 overflow-y-auto pr-2 custom-scrollbar">
                            {cancion.letra}
                          </pre>
                        </div>
                      )}
                    </div>
                  )
                })
              )}
            </div>
          </section>
        ) : 

        /* VISTA 2: DENTRO DE UN ÁLBUM */
        albumSeleccionado ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <section className="md:col-span-1 bg-slate-900 p-6 rounded-xl border border-red-500/20 h-fit">
              <button onClick={() => { setAlbumSeleccionado(null); cancelarEdicion(); }} className="text-xs text-red-400 hover:text-red-300 mb-4 flex items-center gap-1">
                ← Volver a Álbumes
              </button>
              <h2 className="text-xl font-bold text-slate-200 mb-1">{albumSeleccionado.titulo}</h2>
              <p className="text-sm text-red-400 mb-6">{albumSeleccionado.artista}</p>
              
              <form onSubmit={manejarFormularioCancion} className="flex flex-col gap-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  {idCancionEditando ? '⚡ Modo Edición' : '➕ Agregar Nueva Pista'}
                </h3>
                
                <input type="text" value={tituloCancion} onChange={(e) => setTituloCancion(e.target.value)} required placeholder="Título de la pista *" className="bg-slate-950 border border-slate-700 rounded p-2 text-sm focus:outline-none focus:border-red-500" />
                <input type="text" value={artistaCancion} onChange={(e) => setArtistaCancion(e.target.value)} placeholder={`Artista (Opcional: ${albumSeleccionado.artista})`} className="bg-slate-950 border border-slate-700 rounded p-2 text-sm focus:outline-none focus:border-red-500" />
                
                <div className="grid grid-cols-2 gap-2">
                  <select value={version} onChange={(e) => setVersion(e.target.value)} className="bg-slate-950 border border-slate-700 rounded p-2 text-sm focus:outline-none focus:border-red-500 text-slate-300">
                    <option value="Original">Original</option>
                    <option value="Acapella">Acapella</option>
                    <option value="Instrumental">Instrumental</option>
                    <option value="Remaster">Remaster</option>
                  </select>
                  <select value={calidad} onChange={(e) => setCalidad(e.target.value)} className="bg-slate-950 border border-slate-700 rounded p-2 text-sm focus:outline-none focus:border-red-500 text-slate-300">
                    <option value="FLAC / Lossless">FLAC</option>
                    <option value="WAV">WAV</option>
                    <option value="MP3 - 320kbps">MP3 320</option>
                  </select>
                </div>
                
                <input type="text" value={fuente} onChange={(e) => setFuente(e.target.value)} placeholder="App, carpeta o link" className="bg-slate-950 border border-slate-700 rounded p-2 text-sm focus:outline-none focus:border-red-500" />
                <textarea value={notas} onChange={(e) => setNotas(e.target.value)} rows="2" placeholder="Notas adicionales..." className="bg-slate-950 border border-slate-700 rounded p-2 text-sm focus:outline-none focus:border-red-500"></textarea>
                
                {/* NUEVO CAMPO DE TEXTO PARA LA LETRA */}
                <textarea value={letra} onChange={(e) => setLetra(e.target.value)} rows="4" placeholder="Pegar letra de la canción (Opcional)" className="bg-slate-950 border border-slate-700 rounded p-2 text-sm focus:outline-none focus:border-red-500 text-slate-300"></textarea>
                
                <div className="flex flex-col gap-2 mt-2">
                  <button type="submit" className="bg-red-600 hover:bg-red-500 text-white font-bold py-2 rounded text-sm transition-all shadow-[0_0_10px_rgba(220,38,38,0.4)]">
                    {idCancionEditando ? 'Actualizar Pista' : 'Agregar Pista'}
                  </button>
                  {idCancionEditando && (
                    <button type="button" onClick={cancelarEdicion} className="bg-slate-800 hover:bg-slate-700 text-slate-300 py-1.5 rounded text-xs transition-all">
                      Cancelar Edición
                    </button>
                  )}
                </div>
              </form>
            </section>

            <section className="md:col-span-2 bg-slate-900 p-6 rounded-xl border border-slate-800">
              <h3 className="text-slate-300 font-bold mb-4">Pistas en este Álbum</h3>
              <div className="flex flex-col gap-3">
                {canciones.filter(c => c.id_album === albumSeleccionado.id).map(cancion => (
                  <div key={cancion.id} className="bg-slate-950 rounded-xl border border-slate-800 flex flex-col group transition-all hover:border-slate-700 overflow-hidden">
                    
                    <div className="flex">
                      {/* BOTÓN LATERAL IZQUIERDO PARA LETRA */}
                      {cancion.letra && cancion.letra.trim() !== '' && (
                        <button onClick={() => toggleLetra(cancion.id)} title="Ver Letra" className="w-14 flex-shrink-0 bg-slate-900 border-r border-slate-800 flex items-center justify-center text-slate-500 hover:text-cyan-400 hover:bg-slate-800 transition-all cursor-pointer">
                          <span className="text-xl">📖</span>
                        </button>
                      )}

                      <div className="p-4 flex-grow flex flex-col gap-2">
                        <div className="flex justify-between items-center">
                          <div>
                            <span className="font-medium text-slate-200 text-base">{cancion.titulo}</span>
                            <span className="ml-2 text-[10px] bg-red-950 text-red-400 border border-red-900 px-2 py-0.5 rounded font-bold uppercase">{cancion.version}</span>
                            
                            <p className="text-xs text-slate-500 mt-0.5">
                              {cancion.artista} • <span className="text-slate-600 font-mono">{cancion.calidad}</span>
                              {cancion.fuente && cancion.fuente !== 'N/A' && (
                                <> • {cancion.fuente.startsWith('http') ? <a href={cancion.fuente} target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:underline">Link fuente</a> : <span className="text-slate-400">{cancion.fuente}</span>}</>
                              )}
                            </p>
                          </div>
                          
                          <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button onClick={() => activarEdicionCancion(cancion)} className="text-xs bg-slate-900 hover:bg-slate-800 text-cyan-400 px-2.5 py-1 rounded border border-slate-800">
                              Editar
                            </button>
                            <button onClick={() => eliminarCancion(cancion.id)} className="text-xs bg-slate-900 hover:bg-red-950 text-red-400 px-2.5 py-1 rounded border border-slate-800 hover:border-red-900/40">
                              Eliminar
                            </button>
                          </div>
                        </div>

                        {cancion.notas && (
                          <div className="text-xs text-slate-400 bg-slate-900/40 p-2 rounded border border-slate-900 font-sans mt-1">
                            <span className="text-red-400/80 font-bold">Notas:</span> {cancion.notas}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* PANEL DESPLEGABLE DE LETRA */}
                    {letraExpandida === cancion.id && (
                      <div className="bg-slate-900 border-t border-slate-800 p-5">
                        <h4 className="text-xs font-bold text-cyan-500 mb-3 uppercase tracking-wider">Letra de la canción</h4>
                        <pre className="text-sm text-slate-300 font-sans whitespace-pre-wrap leading-relaxed max-h-60 overflow-y-auto pr-2">
                          {cancion.letra}
                        </pre>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </section>
          </div>
        ) : 

        /* VISTA 1: LISTADO DE ÁLBUMES (Se mantiene igual) */
        (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <section className="md:col-span-1 bg-slate-900 p-6 rounded-xl border border-red-500/20 h-fit">
              <h2 className="text-lg font-bold text-red-400 mb-4">
                {idAlbumEditando ? '⚡ Editar Álbum' : 'Crear Nuevo Álbum'}
              </h2>
              <form onSubmit={manejarFormularioAlbum} className="flex flex-col gap-4">
                <input type="text" value={tituloAlbum} onChange={(e) => setTituloAlbum(e.target.value)} required placeholder="Nombre del Álbum *" className="bg-slate-950 border border-slate-700 rounded p-2 text-sm focus:outline-none focus:border-red-500" />
                <input type="text" value={artistaAlbum} onChange={(e) => setArtistaAlbum(e.target.value)} required placeholder="Artista *" className="bg-slate-950 border border-slate-700 rounded p-2 text-sm focus:outline-none focus:border-red-500" />
                <input type="number" value={anoAlbum} onChange={(e) => setAnoAlbum(e.target.value)} placeholder="Año (Opcional)" className="bg-slate-950 border border-slate-700 rounded p-2 text-sm focus:outline-none focus:border-red-500" />
                
                <div className="flex flex-col gap-2">
                  <button type="submit" className="bg-red-600 hover:bg-red-500 text-white font-bold py-2 rounded text-sm transition-all shadow-[0_0_10px_rgba(220,38,38,0.4)]">
                    {idAlbumEditando ? 'Actualizar Álbum' : 'Registrar Álbum'}
                  </button>
                  {idAlbumEditando && (
                    <button type="button" onClick={cancelarEdicion} className="bg-slate-800 hover:bg-slate-700 text-slate-300 py-1.5 rounded text-xs transition-all">
                      Cancelar
                    </button>
                  )}
                </div>
              </form>
            </section>

            <section className="md:col-span-2 flex flex-col gap-3">
              {albumes.map((album) => (
                <div key={album.id} onClick={() => setAlbumSeleccionado(album)} className="bg-slate-900 p-4 rounded-xl border border-slate-800 hover:border-red-500/50 cursor-pointer transition-all flex justify-between items-center group">
                  <div>
                    <h3 className="font-bold text-slate-200 group-hover:text-red-400 transition-colors">{album.titulo}</h3>
                    <p className="text-sm text-slate-500">{album.artista} {album.ano !== 'N/A' && `(${album.ano})`}</p>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button onClick={(e) => activarEdicionAlbum(album, e)} className="text-xs bg-slate-950 hover:bg-slate-800 text-cyan-400 px-3 py-1.5 rounded border border-slate-800">
                        Editar
                      </button>
                      <button onClick={(e) => eliminarAlbum(album.id, e)} className="text-xs bg-slate-950 hover:bg-red-950 text-red-500 px-3 py-1.5 rounded border border-slate-800 hover:border-red-950/50">
                        Eliminar
                      </button>
                    </div>
                    <span className="text-xs text-red-500 bg-red-500/10 px-3 py-1.5 rounded-full group-hover:bg-red-500 group-hover:text-white transition-all">
                      Abrir →
                    </span>
                  </div>
                </div>
              ))}
            </section>
          </div>
        )}
      </main>
    </div>
  );
}

export default App;