import { Request, Response } from 'express';
import { query } from '../config/database.js';

export const getAllEjecuciones = async (req: Request, res: Response) => {
  try {
    const { page = 1, limit = 20, estado, proceso } = req.query;
    const offset = (Number(page) - 1) * Number(limit);

    let whereClause = '';
    const params: any[] = [];
    let paramIndex = 1;

    if (estado) {
      whereClause += `WHERE estado = $${paramIndex}`;
      params.push(estado);
      paramIndex++;
    }

    if (proceso) {
      whereClause += whereClause ? ` AND nombre_proceso LIKE $${paramIndex}` : `WHERE nombre_proceso LIKE $${paramIndex}`;
      params.push(`%${proceso}%`);
    }

    // Obtener total
    const countResult = await query(`SELECT COUNT(*) FROM etl_log${whereClause}`, params);
    const total = parseInt(countResult.rows[0].count);

    // Obtener ejecuciones
    const result = await query(
      `SELECT id, nombre_proceso, fuente_datos, fecha_inicio, fecha_fin,
              registros_leidos, registros_insertados, registros_actualizados,
              errores, estado
       FROM etl_log${whereClause}
       ORDER BY fecha_inicio DESC
       LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`,
      [...params, Number(limit), offset]
    );

    res.json({
      success: true,
      data: {
        items: result.rows,
        pagination: {
          page: Number(page),
          limit: Number(limit),
          total,
          total_pages: Math.ceil(total / Number(limit))
        }
      }
    });
  } catch (error) {
    console.error('Error en getAllEjecuciones:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener ejecuciones ETL'
    });
  }
};

export const getEjecucionById = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const result = await query(
      `SELECT id, nombre_proceso, fuente_datos, fecha_inicio, fecha_fin,
              registros_leidos, registros_insertados, registros_actualizados,
              registros_errores, errores, warnings, estado, metadata
       FROM etl_log WHERE id = $1`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Ejecución no encontrada'
      });
    }

    res.json({
      success: true,
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Error en getEjecucionById:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener ejecución ETL'
    });
  }
};

export const triggerETL = async (req: Request, res: Response) => {
  try {
    const { proceso, parametros } = req.body;

    if (!proceso) {
      return res.status(400).json({
        success: false,
        message: 'El nombre del proceso es requerido'
      });
    }

    // Crear registro de ejecución
    const result = await query(
      `INSERT INTO etl_log (nombre_proceso, fuente_datos, fecha_inicio, estado, metadata) 
       VALUES ($1, $2, NOW(), 'RUNNING', $3)
       RETURNING id`,
      [proceso, parametros?.fuente || 'manual', JSON.stringify(parametros || {})]
    );

    const ejecucionId = result.rows[0].id;

    // En un caso real, aquí se dispararía el pipeline ETL
    // Por ahora, simulamos una ejecución exitosa
    setTimeout(async () => {
      await query(
        `UPDATE etl_log 
         SET fecha_fin = NOW(), 
             registros_leidos = 100, 
             registros_insertados = 95, 
             registros_actualizados = 5,
             estado = 'COMPLETED' 
         WHERE id = $1`,
        [ejecucionId]
      );
    }, 1000);

    res.status(202).json({
      success: true,
      message: 'Ejecución iniciada',
      data: {
        ejecution_id: ejecucionId,
        status_url: `/api/v1/etl/ejecuciones/${ejecucionId}`
      }
    });
  } catch (error) {
    console.error('Error en triggerETL:', error);
    res.status(500).json({
      success: false,
      message: 'Error al iniciar ETL'
    });
  }
};
