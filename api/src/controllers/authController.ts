import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { query } from '../config/database.js';
import { AuthRequest, generateAccessToken, generateRefreshToken, verifyRefreshToken } from '../middleware/auth.js';

export const register = async (req: Request, res: Response) => {
  try {
    const { email, password, nombre, unidad_operativa_id } = req.body;

    // Verificar si el usuario ya existe
    const existingUser = await query('SELECT id FROM usuarios WHERE email = $1', [email]);
    if (existingUser.rows.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'El email ya está registrado'
      });
    }

    // Hash de la contraseña
    const passwordHash = await bcrypt.hash(password, 10);

    // Crear usuario
    const result = await query(
      `INSERT INTO usuarios (email, password_hash, nombre, unidad_operativa_id, rol) 
       VALUES ($1, $2, $3, $4, 'user') 
       RETURNING id, email, nombre, unidad_operativa_id, created_at`,
      [email, passwordHash, nombre, unidad_operativa_id || null]
    );

    const user = result.rows[0];

    res.status(201).json({
      success: true,
      message: 'Usuario registrado exitosamente',
      data: {
        id: user.id,
        email: user.email,
        nombre: user.nombre,
        unidad_operativa_id: user.unidad_operativa_id,
        created_at: user.created_at
      }
    });
  } catch (error) {
    console.error('Error en register:', error);
    res.status(500).json({
      success: false,
      message: 'Error al registrar usuario'
    });
  }
};

export const login = async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    // Buscar usuario
    const result = await query(
      `SELECT id, email, password_hash, nombre, unidad_operativa_id, rol, activo, intentos_login, bloqueado_hasta 
       FROM usuarios WHERE email = $1`,
      [email]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({
        success: false,
        message: 'Credenciales inválidas'
      });
    }

    const user = result.rows[0];

    // Verificar si está bloqueado
    if (user.bloqueado_hasta && new Date(user.bloqueado_hasta) > new Date()) {
      return res.status(403).json({
        success: false,
        message: 'Usuario bloqueado. Intenta más tarde.'
      });
    }

    // Verificar contraseña
    const validPassword = await bcrypt.compare(password, user.password_hash);
    if (!validPassword) {
      // Incrementar intentos fallidos
      await query(
        'UPDATE usuarios SET intentos_login = intentos_login + 1 WHERE id = $1',
        [user.id]
      );

      // Bloquear después de 5 intentos
      if (user.intentos_login + 1 >= 5) {
        await query(
          'UPDATE usuarios SET bloqueado_hasta = NOW() + INTERVAL \'30 minutes\' WHERE id = $1',
          [user.id]
        );
      }

      return res.status(401).json({
        success: false,
        message: 'Credenciales inválidas'
      });
    }

    // Verificar si está activo
    if (!user.activo) {
      return res.status(403).json({
        success: false,
        message: 'Usuario inactivo'
      });
    }

    // Resetear intentos de login
    await query(
      'UPDATE usuarios SET intentos_login = 0, ultimo_login = NOW() WHERE id = $1',
      [user.id]
    );

    // Generar tokens
    const payload = {
      sub: user.id,
      email: user.email,
      unidad_operativa_id: user.unidad_operativa_id,
      rol: user.rol
    };

    const accessToken = generateAccessToken(payload);
    const refreshToken = generateRefreshToken(payload);

    // Guardar refresh token en la base de datos
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);

    await query(
      `INSERT INTO refresh_tokens (usuario_id, token, expira_en, ip_address, user_agent) 
       VALUES ($1, $2, $3, $4, $5)`,
      [user.id, refreshToken, expiresAt, req.ip, req.headers['user-agent']]
    );

    // Configurar cookie con refresh token
    res.cookie('refresh_token', refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000 // 7 días
    });

    res.json({
      success: true,
      message: 'Login exitoso',
      data: {
        access_token: accessToken,
        expires_in: 900, // 15 minutos
        token_type: 'Bearer'
      }
    });
  } catch (error) {
    console.error('Error en login:', error);
    res.status(500).json({
      success: false,
      message: 'Error al iniciar sesión'
    });
  }
};

export const refresh = async (req: Request, res: Response) => {
  try {
    const refreshToken = req.cookies?.refresh_token;

    if (!refreshToken) {
      return res.status(401).json({
        success: false,
        message: 'Refresh token no proporcionado'
      });
    }

    // Verificar token en la base de datos
    const tokenResult = await query(
      'SELECT * FROM refresh_tokens WHERE token = $1 AND revoked = false AND expira_en > NOW()',
      [refreshToken]
    );

    if (tokenResult.rows.length === 0) {
      return res.status(403).json({
        success: false,
        message: 'Refresh token inválido o expirado'
      });
    }

    // Verificar token JWT
    const decoded = verifyRefreshToken(refreshToken);

    // Revocar token anterior
    await query('UPDATE refresh_tokens SET revoked = true WHERE token = $1', [refreshToken]);

    // Generar nuevos tokens
    const payload = {
      sub: decoded.sub,
      email: decoded.email,
      unidad_operativa_id: decoded.unidad_operativa_id,
      rol: decoded.rol
    };

    const newAccessToken = generateAccessToken(payload);
    const newRefreshToken = generateRefreshToken(payload);

    // Guardar nuevo refresh token
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);

    await query(
      `INSERT INTO refresh_tokens (usuario_id, token, expira_en, ip_address, user_agent) 
       VALUES ($1, $2, $3, $4, $5)`,
      [decoded.sub, newRefreshToken, expiresAt, req.ip, req.headers['user-agent']]
    );

    // Configurar cookie
    res.cookie('refresh_token', newRefreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000
    });

    res.json({
      success: true,
      data: {
        access_token: newAccessToken,
        expires_in: 900
      }
    });
  } catch (error) {
    console.error('Error en refresh:', error);
    res.status(403).json({
      success: false,
      message: 'Token inválido o expirado'
    });
  }
};

export const logout = async (req: Request, res: Response) => {
  try {
    const refreshToken = req.cookies?.refresh_token;

    if (refreshToken) {
      // Revocar token
      await query('UPDATE refresh_tokens SET revoked = true WHERE token = $1', [refreshToken]);
    }

    // Limpiar cookie
    res.clearCookie('refresh_token');

    res.json({
      success: true,
      message: 'Sesión cerrada exitosamente'
    });
  } catch (error) {
    console.error('Error en logout:', error);
    res.status(500).json({
      success: false,
      message: 'Error al cerrar sesión'
    });
  }
};

export const getCurrentUser = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?.sub;

    const result = await query(
      `SELECT id, email, nombre, unidad_operativa_id, rol, activo, ultimo_login 
       FROM usuarios WHERE id = $1`,
      [userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Usuario no encontrado'
      });
    }

    res.json({
      success: true,
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Error en getCurrentUser:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener usuario'
    });
  }
};
