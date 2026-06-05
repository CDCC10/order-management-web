import { useState } from 'react';

function Navbar() {
  const [printerConnected, setPrinterConnected] = useState(false);

  return (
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
  );
}
