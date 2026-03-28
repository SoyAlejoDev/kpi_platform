import { Request, Response } from 'express';
import { query } from '../config/database.js';
import { AuthRequest } from '../middleware/auth.js';

export const getAllKPIs = async (req: Request, res: Response) => {
  try {
    const { page = 1, limit = 20, activo, categoria_id } = req.query;
    const offset = (Number(page) - 1) * Number(limit);

    let whereClause = '';
    const params: any[] = [];
    let paramIndex = 1;

    if (activo !== undefined) {
      whereClause += ` WHERE activo = $${paramIndex}`;
      params.push(activo === 'true');
      paramIndex++;
    }

    if (categoria_id) {
      whereClause += whereClause ? ` AND categoria_id = $${paramIndex}` : ` WHERE categoria_id = $${paramIndex}`;
      params.push(categoria_id);
      paramIndex++;
    }

    // Obtener total
    const countResult = await query(`SELECT COUNT(*) FROM kpi_definicion${whereClause}`, params);
    const total = parseInt(countResult.rows[0].count);

    // Obtener KPIs
    const result = await query(
      `SELECT id, codigo, nombre, descripcion, formula, unidad_medida, 
              tipo_grafico_default, categoria_id, activo, created_at
       FROM kpi_definicion${whereClause}
       ORDER BY nombre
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
    console.error('Error en getAllKPIs:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener KPIs'
    });
  }
};

export const getKPIById = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const result = await query(
      `SELECT id, codigo, nombre, descripcion, formula, unidad_medida, 
              tipo_grafico_default, categoria_id, fuente_datos, frecuencia_actualizacion,
              activo, created_at, updated_at
       FROM kpi_definicion WHERE id = $1`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'KPI no encontrado'
      });
    }

    res.json({
      success: true,
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Error en getKPIById:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener KPI'
    });
  }
};

export const createKPI = async (req: AuthRequest, res: Response) => {
  try {
    const { codigo, nombre, descripcion, formula, unidad_medida, tipo_grafico_default, categoria_id } = req.body;

    // Verificar si el código ya existe
    const existing = await query('SELECT id FROM kpi_definicion WHERE codigo = $1', [codigo]);
    if (existing.rows.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'El código del KPI ya existe'
      });
    }

    const result = await query(
      `INSERT INTO kpi_definicion (codigo, nombre, descripcion, formula, unidad_medida, tipo_grafico_default, categoria_id) 
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [codigo, nombre, descripcion, formula, unidad_medida, tipo_grafico_default || 'line', categoria_id]
    );

    res.status(201).json({
      success: true,
      message: 'KPI creado exitosamente',
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Error en createKPI:', error);
    res.status(500).json({
      success: false,
      message: 'Error al crear KPI'
    });
  }
};

export const updateKPI = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { nombre, descripcion, formula, unidad_medida, tipo_grafico_default, categoria_id, activo } = req.body;

    const result = await query(
      `UPDATE kpi_definicion 
       SET nombre = COALESCE($1, nombre),
           descripcion = COALESCE($2, descripcion),
           formula = COALESCE($3, formula),
           unidad_medida = COALESCE($4, unidad_medida),
           tipo_grafico_default = COALESCE($5, tipo_grafico_default),
           categoria_id = COALESCE($6, categoria_id),
           activo = COALESCE($7, activo),
           updated_at = NOW()
       WHERE id = $8
       RETURNING *`,
      [nombre, descripcion, formula, unidad_medida, tipo_grafico_default, categoria_id, activo, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'KPI no encontrado'
      });
    }

    res.json({
      success: true,
      message: 'KPI actualizado exitosamente',
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Error en updateKPI:', error);
    res.status(500).json({
      success: false,
      message: 'Error al actualizar KPI'
    });
  }
};

export const deleteKPI = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const result = await query('DELETE FROM kpi_definicion WHERE id = $1 RETURNING id', [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'KPI no encontrado'
      });
    }

    res.json({
      success: true,
      message: 'KPI eliminado exitosamente'
    });
  } catch (error) {
    console.error('Error en deleteKPI:', error);
    res.status(500).json({
      success: false,
      message: 'Error al eliminar KPI'
    });
  }
};

export const getKPIValues = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { fecha_inicio, fecha_fin, unidad_id, categoria_id, agrupacion = 'mensual' } = req.query;

    if (!fecha_inicio || !fecha_fin) {
      return res.status(400).json({
        success: false,
        message: 'fecha_inicio y fecha_fin son requeridos'
      });
    }

    // Obtener info del KPI
    const kpiResult = await query('SELECT * FROM kpi_definicion WHERE id = $1', [id]);
    if (kpiResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'KPI no encontrado'
      });
    }

    // Construir query para valores
    let whereClause = `WHERE f.kpi_definicion_id = $1 AND t.fecha BETWEEN $2 AND $3`;
    const params: any[] = [id, fecha_inicio, fecha_fin];
    let paramIndex = 4;

    if (unidad_id) {
      whereClause += ` AND f.dim_unidad_id = $${paramIndex}`;
      params.push(unidad_id);
      paramIndex++;
    }

    if (categoria_id) {
      whereClause += ` AND f.dim_categoria_id = $${paramIndex}`;
      params.push(categoria_id);
    }

    const result = await query(
      `SELECT 
        t.fecha,
        f.valor_numerico,
        f.valor_meta,
        f.valor_anterior,
        u.nombre AS unidad_nombre,
        CASE 
          WHEN f.valor_meta > 0 THEN ROUND(((f.valor_numerico - f.valor_meta) / f.valor_meta * 100)::numeric, 2)
          ELSE NULL 
        END AS variacion
       FROM fact_kpi f
       JOIN dim_tiempo t ON f.dim_tiempo_id = t.id
       JOIN dim_unidad u ON f.dim_unidad_id = u.id
       ${whereClause}
       ORDER BY t.fecha`,
      params
    );

    // Calcular totales
    const totales = result.rows.reduce(
      (acc, row) => {
        acc.valor += parseFloat(row.valor_numerico) || 0;
        acc.meta += parseFloat(row.valor_meta) || 0;
        return acc;
      },
      { valor: 0, meta: 0 }
    );

    const variacionPromedio = totales.meta > 0 
      ? ((totales.valor - totales.meta) / totales.meta * 100).toFixed(2)
      : null;

    res.json({
      success: true,
      data: {
        kpi: kpiResult.rows[0],
        periodo: { fecha_inicio, fecha_fin },
        valores: result.rows,
        totales: {
          valor: totales.valor,
          meta: totales.meta,
          variacion_promedio: parseFloat(variacionPromedio as string)
        }
      }
    });
  } catch (error) {
    console.error('Error en getKPIValues:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener valores del KPI'
    });
  }
};
