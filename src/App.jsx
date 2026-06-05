import { useState, useEffect } from 'react';
import PRODUCTS from './mocks/products';
import logoDelicious from './assets/delicious-chicken-logo-gradial-oficial.svg';
import qz from 'qz-tray';
import './App.css';

function App() {
  const [cart, setCart] = useState([]);
  const [ci, setCi] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [printerConnected, setPrinterConnected] = useState(false);
  const NAME_OF_PRINTER = 'EPSON TM-T20IV Receipt';

  const agregarAlPedido = (producto) => {
    setCart((actualCart) => {
      const existe = actualCart.find((item) => item.id === producto.id);
      if (existe) {
        return actualCart.map((item) =>
          item.id === producto.id
            ? { ...item, cantidad: item.cantidad + 1 }
            : item
        );
      }
      return [...actualCart, { ...producto, cantidad: 1 }];
    });
  };

  const totalOrden = cart.reduce(
    (acc, item) => acc + item.price * item.cantidad,
    0
  );

  const enviarImpresionEscPos = async () => {
    try {
      // 1. Decirle a QZ cuál impresora usar
      const config = qz.configs.create(NAME_OF_PRINTER);

      // 2. Definir los comandos físicos de la Epson
      const comandos = [
        '\x1B' + '\x40', // Init: Inicializa la impresora (Limpia basura)
        '\x1B' + '\x61' + '\x01', // Center: Centrar texto
        '\x1B' + '\x45' + '\x01', // Bold On: Activa negrita gruesa
        'DELICIOUS CHICKEN\n', // Texto
        '\x1B' + '\x45' + '\x00', // Bold Off: Apaga negrita
        'Nota de Venta\n',
        '------------------------------------------\n', // 42 caracteres (Estándar 80mm)
        '\x1B' + '\x61' + '\x00', // Left: Alinear a la izquierda
        `Cliente: ${customerName || 'S/N'}\n`,
        `CI/NIT:  ${ci || 'S/N'}\n`,
        `Fecha:   ${new Date().toLocaleString()}\n`,
        '------------------------------------------\n',
        'Cant.  Producto                 Subtotal\n',
        '------------------------------------------\n',

        // Recorremos el carrito usando map y formateando líneas
        ...cart.map((item) => {
          const cantStr = `${item.cantidad}x`.padEnd(7);
          const nameStr = item.name.padEnd(25).substring(0, 25);
          const subtotalStr =
            `Bs.${(item.price * item.cantidad).toFixed(2)}`.padStart(10);
          return cantStr + nameStr + subtotalStr + '\n';
        }),

        '------------------------------------------\n',
        '\x1B' + '\x61' + '\x02', // Right: Alinear a la derecha
        '\x1B' + '\x45' + '\x01', // Bold On
        `TOTAL: Bs. ${totalOrden.toFixed(2)}\n\n`,
        '\x1B' + '\x45' + '\x00', // Bold Off
        '\x1B' + '\x61' + '\x01', // Center: Centrar texto
        '¡Gracias por su preferencia!\n',
        'Cochabamba - Bolivia\n\n\n', // Espacio en blanco antes de cortar

        '\x1D' + '\x56' + '\x41' + '\x00', // CUT: Comando físico de corte total de papel
      ];

      // 3. Enviar los comandos crudos (RAW) a la impresora
      await qz.print(config, comandos);

      // Limpiar el estado de la caja tras el éxito
      setCart([]);
      setCi('');
      setCustomerName('');
    } catch (error) {
      console.error('Error físico de impresión:', error);
      alert(
        'Error al mandar el comando a la Epson. Verifica que QZ Tray esté abierto.'
      );
    }
  };

  const gestionarCobro = (e) => {
    e.preventDefault();
    if (cart.length === 0) {
      alert('El pedido está vacío. Añade productos primero.');
      return;
    }
    if (!printerConnected) {
      alert(
        'QZ Tray no está respondiendo. Abre el programa en tu barra de tareas.'
      );
      return;
    }
    enviarImpresionEscPos();
  };

  useEffect(() => {
    let isMounted = true;

    async function iniciarConexionQZ() {
      // 1. Si ya está conectado, solo actualizamos el estado visual y salimos
      if (qz.websocket.isActive()) {
        if (isMounted) setPrinterConnected(true);
        return;
      }

      // 2. Control crucial: Si la librería interna ya está intentando conectar (o desconectar),
      // evitamos lanzar un segundo intento que rompa el puerto
      if (
        qz.websocket.getConnectionState &&
        qz.websocket.getConnectionState() !== 'CLOSED'
      ) {
        console.log('QZ Tray ya está procesando una conexión, esperando...');
        return;
      }

      try {
        console.log('Iniciando conexión limpia con QZ Tray...');
        await qz.websocket.connect();

        if (isMounted) {
          setPrinterConnected(true);
          console.log('¡Conectado exitosamente a QZ Tray!');
        }
      } catch (error) {
        // Ignoramos los errores provocados si React desmonta el componente a la fuerza
        if (isMounted) {
          console.error('Error real de conexión con QZ Tray:', error);
          setPrinterConnected(false);
        }
      }
    }

    iniciarConexionQZ();

    return () => {
      isMounted = false;
    };
  }, []);

  // useEffect(() => {
  //   let isMounted = true;
  //   async function iniciarConexionQZ() {
  //     try {
  //       if (!qz.websocket.isActive()) {
  //         console.log("Intentando conexion limpia con QZ Tray...");
  //         await qz.websocket.connect();
  //         if (isMounted) {
  //           setPrinterConnected(true);
  //           console.log("Conectado exitosamente a QZ Tray");
  //         }
  //       } else {
  //         if (isMounted) {
  //           setPrinterConnected(true);
  //           console.log("Ya estaba conectado a QZ Tray");
  //         }
  //       }

  //     } catch (error) {
  //       console.error("Error al conectar con QZ Tray:", error);
  //       setPrinterConnected(false);
  //     }
  //   }
  //   iniciarConexionQZ();
  //   return () => {
  //     if (qz.websocket.isActive()) { qz.websocket.disconnect(); }
  //   };
  // }, []);

  useEffect(() => {
    if (ci.length >= 7 && ci === '7940285') {
      setCustomerName('Canizares');
    }
  }, [ci]);

  return (
    <>
      <div className="app-container">
        <header className="navbar">
          <div className="logo-container">
            <h1>Delicious Chicken</h1>
            <img
              src={logoDelicious}
              alt="Delicious Chicken Logo"
              className="logo-img"
            />
          </div>

          <span
            className={`status-badge ${printerConnected ? 'online' : 'offline'}`}
          >
            {printerConnected
              ? '🟢 Epson Lista'
              : '🔴 Epson Desconectada (Abre QZ Tray)'}
          </span>
        </header>
        <main className="main-content">
          {/* SECCIÓN IZQUIERDA: CONTROL DEL PEDIDO */}
          <section className="order">
            <h2>Detalle del Pedido</h2>

            {/* Formulario de Cliente */}
            <div className="cliente-form">
              <div className="form-group">
                <label>CI / NIT</label>
                <input
                  type="text"
                  placeholder="Buscar carnet..."
                  value={ci}
                  onChange={(e) => setCi(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label>Cliente / Apellido</label>
                <input
                  type="text"
                  placeholder="Nombre del cliente"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                />
              </div>
            </div>

            {/* Tabla de Items Agregados */}
            <div className="carrito-items">
              {cart.length === 0 ? (
                <p className="carrito-vacio">No hay productos en el pedido</p>
              ) : (
                <table className="tabla-pedido">
                  <thead>
                    <tr>
                      <th>Cant.</th>
                      <th>Producto</th>
                      <th className="text-right">Subtotal</th>
                    </tr>
                  </thead>
                  <tbody>
                    {cart.map((item) => (
                      <tr key={item.id}>
                        <td>{item.cantidad}x</td>
                        <td>{item.name}</td>
                        <td className="text-right">
                          Bs. {(item.price * item.cantidad).toFixed(2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            {/* Totalizador y Acción de Impresión */}
            <div className="orden-footer">
              <div className="total-box">
                <span>TOTAL A COBRAR:</span>
                <strong>Bs. {totalOrden.toFixed(2)}</strong>
              </div>
              <button className="btn-cobrar" onClick={gestionarCobro}>
                COBRAR E IMPRIMIR AL INSTANTE ⚡
              </button>
            </div>
          </section>

          {/* SECCIÓN DERECHA: LISTA DE PRODUCTOS DISPONIBLES */}
          <section className="product-list">
            <h2>Menú de Productos</h2>
            <div className="grid-productos">
              {PRODUCTS.map((producto) => (
                <div
                  key={producto.id}
                  className="tarjeta-producto"
                  onClick={() => agregarAlPedido(producto)}
                >
                  <span className="categoria-tag">{producto.category}</span>
                  <h3>{producto.name}</h3>
                  <p className="precio">Bs. {producto.price.toFixed(2)}</p>
                  <button className="btn-add">+ Añadir</button>
                </div>
              ))}
            </div>
          </section>
        </main>
        <footer className="footer">
          <p>© 2023 Delicious Chicken. Todos los derechos reservados.</p>
        </footer>
      </div>

      {/* <section id="center">
        <div className="hero">
          <img src={heroImg} className="base" width="170" height="179" alt="" />
          <img src={reactLogo} className="framework" alt="React logo" />
          <img src={viteLogo} className="vite" alt="Vite logo" />
        </div>
        <div>
          <h1>Get started</h1>
          <p>
            Edit <code>src/App.jsx</code> and save to test <code>HMR</code>
          </p>
        </div>
        <button
          type="button"
          className="counter"
          onClick={() => setCount((count) => count + 1)}
        >
          Count is {count}
        </button>
      </section>

      <div className="ticks"></div>

      <section id="next-steps">
        <div id="docs">
          <svg className="icon" role="presentation" aria-hidden="true">
            <use href="/icons.svg#documentation-icon"></use>
          </svg>
          <h2>Documentation</h2>
          <p>Your questions, answered</p>
          <ul>
            <li>
              <a href="https://vite.dev/" target="_blank">
                <img className="logo" src={viteLogo} alt="" />
                Explore Vite
              </a>
            </li>
            <li>
              <a href="https://react.dev/" target="_blank">
                <img className="button-icon" src={reactLogo} alt="" />
                Learn more
              </a>
            </li>
          </ul>
        </div>
        <div id="social">
          <svg className="icon" role="presentation" aria-hidden="true">
            <use href="/icons.svg#social-icon"></use>
          </svg>
          <h2>Connect with us</h2>
          <p>Join the Vite community</p>
          <ul>
            <li>
              <a href="https://github.com/vitejs/vite" target="_blank">
                <svg
                  className="button-icon"
                  role="presentation"
                  aria-hidden="true"
                >
                  <use href="/icons.svg#github-icon"></use>
                </svg>
                GitHub
              </a>
            </li>
            <li>
              <a href="https://chat.vite.dev/" target="_blank">
                <svg
                  className="button-icon"
                  role="presentation"
                  aria-hidden="true"
                >
                  <use href="/icons.svg#discord-icon"></use>
                </svg>
                Discord
              </a>
            </li>
            <li>
              <a href="https://x.com/vite_js" target="_blank">
                <svg
                  className="button-icon"
                  role="presentation"
                  aria-hidden="true"
                >
                  <use href="/icons.svg#x-icon"></use>
                </svg>
                X.com
              </a>
            </li>
            <li>
              <a href="https://bsky.app/profile/vite.dev" target="_blank">
                <svg
                  className="button-icon"
                  role="presentation"
                  aria-hidden="true"
                >
                  <use href="/icons.svg#bluesky-icon"></use>
                </svg>
                Bluesky
              </a>
            </li>
          </ul>
        </div>
      </section>

      <div className="ticks"></div>
      <section id="spacer"></section> */}
    </>
  );
}

export default App;
