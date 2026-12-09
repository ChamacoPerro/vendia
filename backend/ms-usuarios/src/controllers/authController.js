const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Role = require('../models/Role');
const { isConnected, memoryStore } = require('../db/connection');

const JWT_SECRET = process.env.JWT_SECRET || 'vendia_super_secret_jwt_key_2026_up_pachuca_awos';

exports.login = async (req, res) => {
  try {
    const { correo, password } = req.body;

    if (!correo || !password) {
      return res.status(400).json({
        error: 'Datos incompletos',
        mensaje: 'Debe ingresar correo y contraseña'
      });
    }

    const cleanEmail = correo.trim().toLowerCase();

    let user;
    if (isConnected()) {
      user = await User.findOne({ correo: cleanEmail });
    } else {
      user = memoryStore.usuarios.find(u => u.correo.toLowerCase() === cleanEmail);
    }

    if (!user) {
      return res.status(401).json({
        error: 'Credenciales inválidas',
        mensaje: 'El correo electrónico o la contraseña son incorrectos'
      });
    }

    if (!user.activo) {
      return res.status(403).json({
        error: 'Cuenta desactivada',
        mensaje: 'El usuario ha sido dado de baja. Contacte al Administrador.'
      });
    }

    const match = await bcrypt.compare(password, user.passwordHash);
    if (!match) {
      return res.status(401).json({
        error: 'Credenciales inválidas',
        mensaje: 'El correo electrónico o la contraseña son incorrectos'
      });
    }

    // Generar Token JWT
    const payload = {
      id: String(user._id),
      correo: user.correo,
      nombre: user.nombre,
      rol: user.rolNombre
    };

    const token = jwt.sign(payload, JWT_SECRET, { expiresIn: '8h' });

    return res.status(200).json({
      mensaje: 'Autenticación exitosa',
      token,
      usuario: {
        id: String(user._id),
        nombre: user.nombre,
        correo: user.correo,
        rol: user.rolNombre
      }
    });
  } catch (err) {
    console.error('[ms-usuarios] Error en login:', err);
    return res.status(500).json({ error: 'Error del servidor al procesar inicio de sesión' });
  }
};

exports.register = async (req, res) => {
  try {
    const { nombre, correo, password, rolNombre = 'Comprador' } = req.body;

    if (!nombre || !correo || !password) {
      return res.status(400).json({
        error: 'Datos incompletos',
        mensaje: 'Campos obligatorios: nombre, correo, password'
      });
    }

    const cleanEmail = correo.trim().toLowerCase();

    // Validar rol válido
    const validRoles = ['Administrador', 'Vendedor', 'Consultor', 'Comprador'];
    if (!validRoles.includes(rolNombre)) {
      return res.status(400).json({
        error: 'Rol no válido',
        mensaje: `Los roles permitidos son: ${validRoles.join(', ')}`
      });
    }

    if (isConnected()) {
      const existing = await User.findOne({ correo: cleanEmail });
      if (existing) {
        return res.status(409).json({ error: 'El correo electrónico ya está registrado' });
      }

      const roleDoc = await Role.findOne({ nombre: rolNombre });
      const salt = await bcrypt.genSalt(10);
      const passwordHash = await bcrypt.hash(password, salt);

      const newUser = new User({
        nombre: nombre.trim(),
        correo: cleanEmail,
        passwordHash,
        rolId: roleDoc ? roleDoc._id : undefined,
        rolNombre: rolNombre,
        activo: true
      });

      await newUser.save();

      const regToken = jwt.sign({
        id: String(newUser._id),
        correo: newUser.correo,
        nombre: newUser.nombre,
        rol: newUser.rolNombre
      }, JWT_SECRET, { expiresIn: '8h' });

      return res.status(201).json({
        mensaje: 'Usuario registrado exitosamente',
        token: regToken,
        usuario: {
          id: String(newUser._id),
          nombre: newUser.nombre,
          correo: newUser.correo,
          rol: newUser.rolNombre
        }
      });
    } else {
      const existing = memoryStore.usuarios.find(u => u.correo.toLowerCase() === cleanEmail);
      if (existing) {
        return res.status(409).json({ error: 'El correo electrónico ya está registrado' });
      }

      const roleObj = memoryStore.roles.find(r => r.nombre === rolNombre);
      const salt = bcrypt.genSaltSync(10);
      const passwordHash = bcrypt.hashSync(password, salt);

      const newUser = {
        _id: `6739000000000000000000${memoryStore.usuarios.length + 10}`,
        nombre: nombre.trim(),
        correo: cleanEmail,
        passwordHash,
        rolId: roleObj ? roleObj._id : "673900000000000000000002",
        rolNombre,
        activo: true,
        createdAt: new Date()
      };

      memoryStore.usuarios.push(newUser);

      const regToken = jwt.sign({
        id: String(newUser._id),
        correo: newUser.correo,
        nombre: newUser.nombre,
        rol: newUser.rolNombre
      }, JWT_SECRET, { expiresIn: '8h' });

      return res.status(201).json({
        mensaje: 'Usuario registrado exitosamente (resiliente)',
        token: regToken,
        usuario: {
          id: newUser._id,
          nombre: newUser.nombre,
          correo: newUser.correo,
          rol: newUser.rolNombre
        }
      });
    }
  } catch (err) {
    console.error('[ms-usuarios] Error en register:', err);
    return res.status(500).json({ error: 'Error al registrar usuario', detalle: err.message });
  }
};
