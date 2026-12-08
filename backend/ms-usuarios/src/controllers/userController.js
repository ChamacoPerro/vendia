const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Role = require('../models/Role');
const { isConnected, memoryStore } = require('../db/connection');

exports.getUsuarios = async (req, res) => {
  try {
    const { rol, activo, search } = req.query;

    if (isConnected()) {
      const query = {};
      if (rol) query.rolNombre = rol;
      if (activo !== undefined) query.activo = activo === 'true';
      if (search) {
        query.$or = [
          { nombre: { $regex: search, $options: 'i' } },
          { correo: { $regex: search, $options: 'i' } }
        ];
      }
      const users = await User.find(query).select('-passwordHash').sort({ createdAt: -1 });
      return res.status(200).json(users);
    } else {
      let users = [...memoryStore.usuarios];
      if (rol) users = users.filter(u => u.rolNombre.toLowerCase() === rol.toLowerCase());
      if (activo !== undefined) {
        const boolActivo = activo === 'true';
        users = users.filter(u => u.activo === boolActivo);
      }
      if (search) {
        const s = search.toLowerCase();
        users = users.filter(u => u.nombre.toLowerCase().includes(s) || u.correo.toLowerCase().includes(s));
      }
      const sanitized = users.map(({ passwordHash, ...rest }) => rest);
      return res.status(200).json(sanitized);
    }
  } catch (err) {
    console.error('[ms-usuarios] Error getUsuarios:', err);
    return res.status(500).json({ error: 'Error al obtener usuarios' });
  }
};

exports.getUsuarioById = async (req, res) => {
  try {
    const { id } = req.params;
    if (isConnected()) {
      const user = await User.findById(id).select('-passwordHash');
      if (!user) return res.status(404).json({ error: 'Usuario no encontrado' });
      return res.status(200).json(user);
    } else {
      const user = memoryStore.usuarios.find(u => String(u._id) === String(id));
      if (!user) return res.status(404).json({ error: 'Usuario no encontrado' });
      const { passwordHash, ...sanitized } = user;
      return res.status(200).json(sanitized);
    }
  } catch (err) {
    return res.status(500).json({ error: 'Error al buscar usuario' });
  }
};

exports.actualizarUsuario = async (req, res) => {
  try {
    const { id } = req.params;
    const { nombre, rolNombre, activo, password } = req.body;

    if (isConnected()) {
      const user = await User.findById(id);
      if (!user) return res.status(404).json({ error: 'Usuario no encontrado' });

      if (nombre) user.nombre = nombre.trim();
      if (rolNombre) {
        user.rolNombre = rolNombre;
        const rDoc = await Role.findOne({ nombre: rolNombre });
        if (rDoc) user.rolId = rDoc._id;
      }
      if (activo !== undefined) user.activo = activo;
      if (password) {
        const salt = await bcrypt.genSalt(10);
        user.passwordHash = await bcrypt.hash(password, salt);
      }

      await user.save();
      const updated = user.toObject();
      delete updated.passwordHash;
      return res.status(200).json({ mensaje: 'Usuario actualizado correctamente', usuario: updated });
    } else {
      const idx = memoryStore.usuarios.findIndex(u => String(u._id) === String(id));
      if (idx === -1) return res.status(404).json({ error: 'Usuario no encontrado' });

      if (nombre) memoryStore.usuarios[idx].nombre = nombre.trim();
      if (rolNombre) {
        memoryStore.usuarios[idx].rolNombre = rolNombre;
        const rObj = memoryStore.roles.find(r => r.nombre === rolNombre);
        if (rObj) memoryStore.usuarios[idx].rolId = rObj._id;
      }
      if (activo !== undefined) memoryStore.usuarios[idx].activo = activo;
      if (password) {
        const salt = bcrypt.genSaltSync(10);
        memoryStore.usuarios[idx].passwordHash = bcrypt.hashSync(password, salt);
      }

      const { passwordHash, ...updated } = memoryStore.usuarios[idx];
      return res.status(200).json({ mensaje: 'Usuario actualizado correctamente (resiliente)', usuario: updated });
    }
  } catch (err) {
    return res.status(500).json({ error: 'Error al actualizar usuario' });
  }
};

exports.eliminarUsuario = async (req, res) => {
  try {
    const { id } = req.params;
    // Baja lógica obligatoria (Page 7: activo = false para no perder historial de ventas)
    if (isConnected()) {
      const user = await User.findById(id);
      if (!user) return res.status(404).json({ error: 'Usuario no encontrado' });
      user.activo = false;
      await user.save();
      return res.status(200).json({ mensaje: 'Usuario desactivado correctamente (baja lógica)' });
    } else {
      const idx = memoryStore.usuarios.findIndex(u => String(u._id) === String(id));
      if (idx === -1) return res.status(404).json({ error: 'Usuario no encontrado' });
      memoryStore.usuarios[idx].activo = false;
      return res.status(200).json({ mensaje: 'Usuario desactivado correctamente (baja lógica en memoria)' });
    }
  } catch (err) {
    return res.status(500).json({ error: 'Error al eliminar usuario' });
  }
};

exports.getRoles = async (req, res) => {
  try {
    if (isConnected()) {
      const roles = await Role.find();
      return res.status(200).json(roles);
    } else {
      return res.status(200).json(memoryStore.roles);
    }
  } catch (err) {
    return res.status(500).json({ error: 'Error al obtener roles' });
  }
};
