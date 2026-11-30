USE instrumentarium;

CREATE TABLE IF NOT EXISTS solicitudes_contacto (
  idsolicitud BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  idusuario BIGINT UNSIGNED NULL,
  nombre VARCHAR(120) NOT NULL,
  correo VARCHAR(190) NOT NULL,
  telefono VARCHAR(30) NULL,
  motivo ENUM('cuerdas','viento','percusion','accesorios','devolucion','reembolso') NOT NULL,
  referencia_pedido VARCHAR(80) NULL,
  mensaje TEXT NOT NULL,
  estado ENUM('pendiente','atendida','cerrada') NOT NULL DEFAULT 'pendiente',
  fecha_creacion TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_solicitudes_contacto_estado_fecha (estado,fecha_creacion),
  INDEX idx_solicitudes_contacto_usuario (idusuario),
  CONSTRAINT fk_solicitudes_contacto_usuario FOREIGN KEY (idusuario) REFERENCES usuarios(idusuario) ON DELETE SET NULL
) ENGINE=InnoDB;
