const express = require('express');
const { Pool } = require('pg');
require('dotenv').config();
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

// Configuración de la conexión a la BD
const pool = new Pool({
  user: process.env.DB_USER,
  host: process.env.DB_HOST,
  database: process.env.DB_DATABASE,
  password: process.env.DB_PASSWORD,
  port: process.env.DB_PORT,
});

// ==========================================
// RUTAS DE PRODUCTOS
// ==========================================

// Ruta para obtener todos los productos del catálogo (Corregida de products a productos)
app.get('/productos', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM productos ORDER BY id ASC');
    res.json(result.rows);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Error en el servidor al obtener productos');
  }
});

// ==========================================
// RUTAS DE USUARIOS (REGISTRO, LOGIN Y PUT)
// ==========================================

// 1. Ruta para registrar usuarios con toda su info de envío
app.post('/registrar', async (req, res) => {
  const { nombre, rut, direccion, telefono, correo, password } = req.body;
  
  try {
    const nuevoUsuario = await pool.query(
      'INSERT INTO usuarios (nombre, rut, direccion, telefono, correo, password) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id, nombre, rut, direccion, telefono, correo',
      [nombre, rut, direccion, telefono, correo, password]
    );
    
    res.status(201).json({ 
      mensaje: "Usuario registrado con éxito", 
      usuario: nuevoUsuario.rows[0] 
    });
  } catch (err) {
    console.error(err.message);
    // Código '23505' significa que el RUT o Correo ya existen en la BD
    if (err.code === '23505') {
      return res.status(400).json({ error: "El RUT o el Correo ya están registrados." });
    }
    res.status(500).send('Error en el servidor al registrar');
  }
});

// 2. Ruta para iniciar sesión y rescatar la info de envío
app.post('/login', async (req, res) => {
  const { correo, password } = req.body;
  
  try {
    const result = await pool.query('SELECT * FROM usuarios WHERE correo = $1', [correo]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: "El correo electrónico no existe." });
    }

    const usuario = result.rows[0];

    // Validación simple de contraseña
    if (usuario.password !== password) {
      return res.status(401).json({ error: "Contraseña incorrecta." });
    }

    // Si todo está ok, devolvemos los datos necesarios para los despachos
    res.json({
      mensaje: "Inicio de sesión correcto",
      usuario: {
        id: usuario.id,
        nombre: usuario.nombre,
        rut: usuario.rut,
        direccion: usuario.direccion,
        telefono: usuario.telefono,
        correo: usuario.correo
      }
    });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Error en el servidor al iniciar sesión');
  }
});

// 3. Ruta para ACTUALIZAR el perfil del usuario (Extraída y corregida fuera del bloque login)
app.put('/usuarios/:id', async (req, res) => {
  const { id } = req.params;
  const { nombre, direccion, telefono } = req.body;
  
  try {
    const result = await pool.query(
      'UPDATE usuarios SET nombre = $1, direccion = $2, telefono = $3 WHERE id = $4 RETURNING id, nombre, rut, direccion, telefono, correo',
      [nombre, direccion, telefono, id]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Usuario no encontrado." });
    }
    
    res.json({ mensaje: "Perfil actualizado con éxito", usuario: result.rows[0] });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Error en el servidor al actualizar perfil');
  }
});

// ==========================================
// LEVANTAMIENTO DEL SERVIDOR
// ==========================================
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Servidor de la tienda de gatos corriendo en el puerto ${PORT}`);
});