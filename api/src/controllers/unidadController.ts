import { Request, Response } from 'express';
import { query } from '../config/database.js';

export const getAllUnidades = async (req: Request, res: Response) => {
  try {
    const { activo } = req.query;

    let whereClause = '';
    const params: any[] = [];

    if (activo !== undefined) {
      whereClause = 'WHERE activo = $1';
      params.push(activo === 'true');
    }

    const result = await query(
      `SELECT id, codigo, nombre, descripcion, padre_id, nivel, activo, orden
       FROM dim_unidad ${whereClause}
       ORDER BY nivel, orden, nombre`,
      params
    );

    // Construir jerarquía
    const unidades = result.rows;
    const unidadesMap = new Map(unidades.map(u => [u.id, { ...u, hijos: [] }]));

    const raiz: any[] = [];
    unidadesMap.forEach(u => {
      if (u.padre_id === null) {
        raiz.push(u);
      } else {
        const padre = unidadesMap.get(u.padre_id);
        if (padre) {
          padre.hijos.push(u);
        }
      }
    });

    res.json({
      success: true,
      data: raiz
    });
  } catch (error) {
    console.error('Error en getAllUnidades:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener unidades'
    });
  }
};

export const getUnidadById = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const result = await query(
      `SELECT id, codigo, nombre, descripcion, padre_id, nivel, activo, orden
       FROM dim_unidad WHERE id = $1`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Unidad no encontrada'
      });
    }

    res.json({
      success: true,
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Error en getUnidadById:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener unidad'
    });
  }
};

export const getAllCategorias = async (req: Request, res: Response) => {
  try {
    const { activo } = req.query;

    let whereClause = '';
    const params: any[] = [];

    if (activo !== undefined) {
      whereClause = 'WHERE activo = $1';
      params.push(activo === 'true');
    }

    const result = await query(
      `SELECT id, codigo, nombre, descripcion, padre_id, color_hex, icono, activo, orden
       FROM dim_categoria ${whereClause}
       ORDER BY orden, nombre`,
      params
    );

    // Construir jerarquía
    const categorias = result.rows;
    const categoriasMap = new Map(categorias.map(c => [c.id, { ...c, hijos: [] }]));

    const raiz: any[] = [];
    categoriasMap.forEach(c => {
      if (c.padre_id === null) {
        raiz.push(c);
      } else {
        const padre = categoriasMap.get(c.padre_id);
        if (padre) {
          padre.hijos.push(c);
        }
      }
    });

    res.json({
      success: true,
      data: raiz
    });
  } catch (error) {
    console.error('Error en getAllCategorias:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener categorías'
    });
  }
};

export const getPeriodos = async (req: Request, res: Response) => {
  try {
    const { anio, tipo = 'mensual' } = req.query;

    let whereClause = '';
    const params: any[] = [];
    let paramIndex = 1;

    if (anio) {
      whereClause = `WHERE anio = $${paramIndex}`;
      params.push(anio);
    }

    let selectFields = 'id, fecha, anio, mes, trimestre, nombre_mes, nombre_dia';
    
    let groupBy = '';
    let orderBy = 'fecha';

    if (tipo === 'mensual') {
      groupBy = 'GROUP BY id, anio, mes, nombre_mes';
      orderBy = 'anio, mes';
    } else if (tipo === 'trimestral') {
      groupBy = 'GROUP BY id, anio, trimestre';
      orderBy = 'anio, trimestre';
    } else if (tipo === 'anual') {
      groupBy = 'GROUP BY id, anio';
      orderBy = 'anio';
    }

    const result = await query(
      `SELECT ${selectFields}
       FROM dim_tiempo
       ${whereClause}
       ${groupBy}
       ORDER BY ${orderBy}`,
      params
    );

    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    console.error('Error en getPeriodos:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener períodos'
    });
  }
};
