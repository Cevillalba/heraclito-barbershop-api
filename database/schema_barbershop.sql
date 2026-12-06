-- ============================================================================
-- BASE DE DATOS: BarberShop PRO (Heráclito Barbershop)
-- Programa: Análisis y Desarrollo de Software (ADSO) - Ficha 3336171 - SENA
-- Autor: César Enrique Villalba Sánchez
-- ============================================================================

DROP DATABASE IF EXISTS heraclito_barbershop;
CREATE DATABASE heraclito_barbershop CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE heraclito_barbershop;

CREATE TABLE usuarios (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(120) NOT NULL,
    correo VARCHAR(120) NOT NULL UNIQUE,
    telefono VARCHAR(25),
    password_hash VARCHAR(255) NOT NULL,
    rol ENUM('ADMIN', 'RECEPCION', 'BARBERO', 'CLIENTE') NOT NULL DEFAULT 'CLIENTE',
    especialidad VARCHAR(120) NULL,
    activo TINYINT(1) NOT NULL DEFAULT 1,
    creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE servicios (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    descripcion VARCHAR(255),
    precio DECIMAL(10, 2) NOT NULL,
    duracion_min INT NOT NULL DEFAULT 30,
    activo TINYINT(1) NOT NULL DEFAULT 1,
    creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE citas (
    id INT AUTO_INCREMENT PRIMARY KEY,
    cliente_id INT NOT NULL,
    barbero_id INT NOT NULL,
    servicio_id INT NOT NULL,
    fecha DATE NOT NULL,
    hora_inicio TIME NOT NULL,
    estado ENUM('PENDIENTE', 'CONFIRMADA', 'COMPLETADA', 'CANCELADA') NOT NULL DEFAULT 'PENDIENTE',
    observaciones VARCHAR(255),
    creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_citas_cliente FOREIGN KEY (cliente_id) REFERENCES usuarios(id),
    CONSTRAINT fk_citas_barbero FOREIGN KEY (barbero_id) REFERENCES usuarios(id),
    CONSTRAINT fk_citas_servicio FOREIGN KEY (servicio_id) REFERENCES servicios(id),
    INDEX idx_barbero_fecha_hora (barbero_id, fecha, hora_inicio)
) ENGINE=InnoDB;

CREATE TABLE pagos_facturas (
    id INT AUTO_INCREMENT PRIMARY KEY,
    cita_id INT NOT NULL UNIQUE,
    monto DECIMAL(10, 2) NOT NULL,
    metodo_pago ENUM('EFECTIVO', 'NEQUI', 'DAVIPLATA', 'TARJETA') NOT NULL DEFAULT 'EFECTIVO',
    referencia VARCHAR(80),
    registrado_por INT NOT NULL,
    fecha_pago TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_pagos_cita FOREIGN KEY (cita_id) REFERENCES citas(id),
    CONSTRAINT fk_pagos_usuario FOREIGN KEY (registrado_por) REFERENCES usuarios(id)
) ENGINE=InnoDB;

INSERT INTO usuarios (nombre, correo, telefono, password_hash, rol, especialidad) VALUES
('César Villalba (Admin)', 'admin@heraclito.com', '3105550101', '$2a$10$Vm/wBbVLyeG9bdsHTixCIOmSexE2iZaeLoNXA4PSZWBjcNtDwNfue', 'ADMIN', NULL),
('Natalia Recepción', 'recepcion@heraclito.com', '3105550102', '$2a$10$Vm/wBbVLyeG9bdsHTixCIOmSexE2iZaeLoNXA4PSZWBjcNtDwNfue', 'RECEPCION', NULL),
('Mateo Silva', 'mateo.barbero@heraclito.com', '3105550103', '$2a$10$Vm/wBbVLyeG9bdsHTixCIOmSexE2iZaeLoNXA4PSZWBjcNtDwNfue', 'BARBERO', 'Fade, Navaja y Barba Clásica'),
('Julián Torres', 'julian.barbero@heraclito.com', '3105550104', '$2a$10$Vm/wBbVLyeG9bdsHTixCIOmSexE2iZaeLoNXA4PSZWBjcNtDwNfue', 'BARBERO', 'Cortes Urbanos y Diseño'),
('Alejo Mendoza', 'cliente@heraclito.com', '3105550105', '$2a$10$Vm/wBbVLyeG9bdsHTixCIOmSexE2iZaeLoNXA4PSZWBjcNtDwNfue', 'CLIENTE', NULL),
('Valeria Rojas', 'valeria@heraclito.com', '3105550106', '$2a$10$Vm/wBbVLyeG9bdsHTixCIOmSexE2iZaeLoNXA4PSZWBjcNtDwNfue', 'CLIENTE', NULL);

INSERT INTO servicios (nombre, descripcion, precio, duracion_min) VALUES
('Corte Clásico / Degradado (Fade)', 'Corte personalizado con máquina, tijera y acabado a navaja.', 25000.00, 30),
('Perfilado y Ritual de Barba', 'Toalla caliente, aceites esenciales y perfilado a navaja.', 18000.00, 25),
('Combo Heráclito VIP (Corte + Barba)', 'Servicio integral completo con lavado capilar y mascarilla.', 38000.00, 50),
('Cejas y Limpieza Facial Express', 'Perfilado de cejas con navaja y exfoliación rápida.', 12000.00, 15);

INSERT INTO citas (cliente_id, barbero_id, servicio_id, fecha, hora_inicio, estado, observaciones) VALUES
(5, 3, 3, CURDATE(), '09:00:00', 'COMPLETADA', 'Degradado medio con barba'),
(6, 4, 1, CURDATE(), '10:00:00', 'CONFIRMADA', 'Corte en capas'),
(5, 3, 1, DATE_ADD(CURDATE(), INTERVAL 1 DAY), '14:00:00', 'PENDIENTE', 'Reserva web');

INSERT INTO pagos_facturas (cita_id, monto, metodo_pago, referencia, registrado_por) VALUES
(1, 38000.00, 'NEQUI', 'NQ-984512', 2);
